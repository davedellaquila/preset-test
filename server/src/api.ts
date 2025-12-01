import 'dotenv/config';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { authMiddleware } from './middleware/auth';
import { getDatabase, testDatabaseConnection } from './lib/db';
import { setEnvContext, clearEnvContext, getDatabaseUrl } from './lib/env';
import * as schema from './schema/users';
import * as presetsSchema from './schema/presets';
import { eq, and, sql, ne } from 'drizzle-orm';

type Env = {
  RUNTIME?: string;
  [key: string]: any;
};

const app = new Hono<{ Bindings: Env }>();

// In Node.js environment, set environment context from process.env
if (typeof process !== 'undefined' && process.env) {
  setEnvContext(process.env);
}

// Environment context middleware - detect runtime using RUNTIME env var
app.use('*', async (c, next) => {
  if (c.env?.RUNTIME === 'cloudflare') {
    setEnvContext(c.env);
  }
  
  await next();
  // No need to clear context - env vars are the same for all requests
  // In fact, clearing the context would cause the env vars to potentially be unset for parallel requests
});

// Middleware
app.use('*', logger());
app.use('*', cors());

// Health check route - public
app.get('/', (c) => c.json({ status: 'ok', message: 'API is running' }));

// API routes
const api = new Hono();

// Public routes go here (if any)
api.get('/hello', (c) => {
  return c.json({
    message: 'Hello from Hono!',
  });
});

// Database test route - public for testing
api.get('/db-test', async (c) => {
  try {
    // Use external DB URL if available, otherwise use local PostgreSQL database server
    // Note: In development, the port is dynamically allocated by port-manager.js
    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    
    const db = await getDatabase(dbUrl);
    const isHealthy = await testDatabaseConnection();
    
    if (!isHealthy) {
      return c.json({
        error: 'Database connection is not healthy',
        timestamp: new Date().toISOString(),
      }, 500);
    }
    
    const result = await db.select().from(schema.users).limit(5);
    
    return c.json({
      message: 'Database connection successful!',
      users: result,
      connectionHealthy: isHealthy,
      usingLocalDatabase: !getDatabaseUrl(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Database test error:', error);
    return c.json({
      error: 'Database connection failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }, 500);
  }
});

// Protected routes - require authentication
const protectedRoutes = new Hono();

protectedRoutes.use('*', authMiddleware);

protectedRoutes.get('/me', (c) => {
  const user = c.get('user');
  return c.json({
    user: {
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      photo_url: user.photo_url,
      created_at: user.created_at,
      updated_at: user.updated_at,
    },
    message: 'You are authenticated!',
  });
});

protectedRoutes.put('/me', async (c) => {
  try {
    const user = c.get('user');
    const body = await c.req.json();
    const { display_name, email } = body;

    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    const db = await getDatabase(dbUrl);

    // Check if email is being changed and if it already exists (for another user)
    if (email !== undefined && email !== null && email !== user.email) {
      const existingUser = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);

      if (existingUser.length > 0 && existingUser[0].id !== user.id) {
        return c.json(
          { error: 'Email already in use', details: 'This email address is already associated with another account.' },
          409
        );
      }
    }

    const updateData: any = {
      updated_at: new Date(),
    };

    if (display_name !== undefined) {
      updateData.display_name = display_name || null;
    }

    if (email !== undefined) {
      updateData.email = email || null;
    }

    const [updatedUser] = await db
      .update(schema.users)
      .set(updateData)
      .where(eq(schema.users.id, user.id))
      .returning();

    if (!updatedUser) {
      return c.json(
        { error: 'User not found', details: 'The user account could not be found.' },
        404
      );
    }

    return c.json({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        display_name: updatedUser.display_name,
        photo_url: updatedUser.photo_url,
        created_at: updatedUser.created_at,
        updated_at: updatedUser.updated_at,
      },
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    
    // Handle unique constraint violations (e.g., duplicate email)
    if (error instanceof Error) {
      if (error.message.includes('unique') || error.message.includes('duplicate')) {
        return c.json(
          { error: 'Email already in use', details: 'This email address is already associated with another account.' },
          409
        );
      }
    }
    
    return c.json(
      { error: 'Failed to update profile', details: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// Preset routes
protectedRoutes.get('/presets', async (c) => {
  try {
    const user = c.get('user');
    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    const db = await getDatabase(dbUrl);

    const presets = await db
      .select()
      .from(presetsSchema.presets)
      .where(eq(presetsSchema.presets.user_id, user.id));

    return c.json({ presets });
  } catch (error) {
    console.error('Error fetching presets:', error);
    return c.json(
      { error: 'Failed to fetch presets', details: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

protectedRoutes.post('/presets', async (c) => {
  try {
    const user = c.get('user');
    const body = await c.req.json();
    const { name, configuration } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return c.json({ error: 'Preset name is required' }, 400);
    }

    if (!configuration) {
      return c.json({ error: 'Configuration is required' }, 400);
    }

    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    const db = await getDatabase(dbUrl);

    // Check for duplicate name (case-insensitive)
    const trimmedName = name.trim();
    const existing = await db
      .select()
      .from(presetsSchema.presets)
      .where(
        and(
          eq(presetsSchema.presets.user_id, user.id),
          sql`LOWER(${presetsSchema.presets.name}) = LOWER(${trimmedName})`
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return c.json({ error: 'That name already exists. Please enter a different name.' }, 409);
    }

    const id = crypto.randomUUID();
    const now = new Date();

    const [preset] = await db
      .insert(presetsSchema.presets)
      .values({
        id,
        user_id: user.id,
        name: name.trim(),
        configuration,
        created_at: now,
        updated_at: now,
      })
      .returning();

    return c.json({ preset }, 201);
  } catch (error) {
    console.error('Error creating preset:', error);
    if (error instanceof Error && error.message.includes('unique')) {
      return c.json({ error: 'That name already exists. Please enter a different name.' }, 409);
    }
    return c.json(
      { error: 'Failed to create preset', details: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

protectedRoutes.put('/presets/:id', async (c) => {
  try {
    const user = c.get('user');
    const id = c.req.param('id');
    const body = await c.req.json();
    const { name, configuration, overwriteConfig } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return c.json({ error: 'Preset name is required' }, 400);
    }

    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    const db = await getDatabase(dbUrl);

    // Check if preset exists and belongs to user
    const [existing] = await db
      .select()
      .from(presetsSchema.presets)
      .where(
        and(
          eq(presetsSchema.presets.id, id),
          eq(presetsSchema.presets.user_id, user.id)
        )
      )
      .limit(1);

    if (!existing) {
      return c.json({ error: 'Preset not found' }, 404);
    }

    // Check for duplicate name (if name is changing, case-insensitive)
    const trimmedName = name.trim();
    if (existing.name.toLowerCase() !== trimmedName.toLowerCase()) {
      const duplicate = await db
        .select()
        .from(presetsSchema.presets)
        .where(
          and(
            eq(presetsSchema.presets.user_id, user.id),
            sql`LOWER(${presetsSchema.presets.name}) = LOWER(${trimmedName})`,
            ne(presetsSchema.presets.id, id)
          )
        )
        .limit(1);

      if (duplicate.length > 0) {
        return c.json({ error: 'That name already exists. Please enter a different name.' }, 409);
      }
    }

    // Update preset
    const updateData: any = {
      name: name.trim(),
      updated_at: new Date(),
    };

    if (overwriteConfig && configuration) {
      updateData.configuration = configuration;
    }

    const [preset] = await db
      .update(presetsSchema.presets)
      .set(updateData)
      .where(eq(presetsSchema.presets.id, id))
      .returning();

    return c.json({ preset });
  } catch (error) {
    console.error('Error updating preset:', error);
    if (error instanceof Error && error.message.includes('unique')) {
      return c.json({ error: 'That name already exists. Please enter a different name.' }, 409);
    }
    return c.json(
      { error: 'Failed to update preset', details: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

protectedRoutes.delete('/presets/:id', async (c) => {
  try {
    const user = c.get('user');
    const id = c.req.param('id');

    const defaultLocalConnection = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5502/postgres';
    const dbUrl = getDatabaseUrl() || defaultLocalConnection;
    const db = await getDatabase(dbUrl);

    // Check if preset exists and belongs to user
    const [existing] = await db
      .select()
      .from(presetsSchema.presets)
      .where(
        and(
          eq(presetsSchema.presets.id, id),
          eq(presetsSchema.presets.user_id, user.id)
        )
      )
      .limit(1);

    if (!existing) {
      return c.json({ error: 'Preset not found' }, 404);
    }

    await db
      .delete(presetsSchema.presets)
      .where(eq(presetsSchema.presets.id, id));

    return c.json({ message: 'Preset deleted successfully' });
  } catch (error) {
    console.error('Error deleting preset:', error);
    return c.json(
      { error: 'Failed to delete preset', details: error instanceof Error ? error.message : 'Unknown error' },
      500
    );
  }
});

// Mount the protected routes under /protected
api.route('/protected', protectedRoutes);

// Mount the API router
app.route('/api/v1', api);

export default app; 