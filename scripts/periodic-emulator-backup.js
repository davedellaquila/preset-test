#!/usr/bin/env node

/**
 * Periodic Firebase Emulator Backup Script
 * 
 * This script runs alongside the Firebase emulator and automatically exports
 * data every 60 seconds to prevent data loss during crashes or forced shutdowns.
 * 
 * Uses the Firebase Emulator Hub REST API to trigger exports while running.
 */

import { setTimeout as sleep } from 'timers/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKUP_INTERVAL = 60000; // 60 seconds
const EMULATOR_HUB_PORT = 4400; // Default Firebase Emulator Hub port
const EXPORT_PATH = './data/firebase-emulator';

let backupCount = 0;
let isBackupRunning = false;
let hubAvailable = false;
let hubCheckAttempts = 0;
const MAX_HUB_CHECK_ATTEMPTS = 10; // Check for hub for up to 20 seconds (10 * 2s)

/**
 * Check if emulator hub export endpoint is available
 * We test the export endpoint directly since the hub might be running
 * but the export endpoint might not be available
 */
async function checkExportEndpointAvailable() {
  try {
    // Test the export endpoint with an OPTIONS request or a test POST
    // If it returns 404, the endpoint doesn't exist
    const response = await fetch(`http://localhost:${EMULATOR_HUB_PORT}/emulators/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        path: EXPORT_PATH
      }),
      signal: AbortSignal.timeout(2000), // 2 second timeout
    });
    
    // If we get 404, the endpoint doesn't exist
    if (response.status === 404) {
      return false;
    }
    
    // Any other response (including errors) means the endpoint exists
    // We'll handle actual export errors separately
    return true;
  } catch (error) {
    // Connection errors mean hub might not be ready yet
    return false;
  }
}

/**
 * Check if emulator hub is running (basic check)
 */
async function checkHubAvailability() {
  try {
    const response = await fetch(`http://localhost:${EMULATOR_HUB_PORT}/emulators`, {
      method: 'GET',
      signal: AbortSignal.timeout(2000), // 2 second timeout
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

/**
 * Export emulator data via REST API
 */
async function exportEmulatorData() {
  if (isBackupRunning) {
    return; // Silently skip if backup already in progress
  }

  // If hub is not available, don't attempt backup
  if (!hubAvailable) {
    return;
  }

  try {
    isBackupRunning = true;
    backupCount++;
    
    const response = await fetch(`http://localhost:${EMULATOR_HUB_PORT}/emulators/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        path: EXPORT_PATH
      }),
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (response.ok) {
      console.log(`💾 Emulator data backed up (#${backupCount}) - ${new Date().toISOString()}`);
    } else if (response.status === 404) {
      // This shouldn't happen if we checked at startup, but handle it gracefully
      if (backupCount === 1) {
        // Only log on first attempt if we somehow got here
        console.warn(`⚠️  Emulator Hub export endpoint not available (404). Periodic backups disabled.`);
        console.warn(`   Note: Data will still be exported on emulator shutdown via --export-on-exit`);
      }
      hubAvailable = false; // Disable future attempts
    } else {
      console.warn(`⚠️  Backup failed (HTTP ${response.status}): ${response.statusText}`);
    }
  } catch (error) {
    // Only log errors after initial attempts, and only if hub was previously available
    if (backupCount > 3 && hubAvailable) {
      if (error.name === 'AbortError') {
        console.warn(`⚠️  Backup request timed out`);
      } else if (error.message.includes('ECONNREFUSED') || error.message.includes('fetch failed')) {
        // Connection refused means hub is no longer available
        hubAvailable = false;
        console.warn(`⚠️  Emulator Hub no longer available. Periodic backups disabled.`);
      }
    }
  } finally {
    isBackupRunning = false;
  }
}

/**
 * Check if emulator hub is running
 */
async function isEmulatorRunning() {
  try {
    const response = await fetch(`http://localhost:${EMULATOR_HUB_PORT}/emulators`, {
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Main backup loop
 */
async function startPeriodicBackup() {
  console.log('🔄 Starting periodic Firebase emulator backup (every 60s)...');
  
  // Wait for emulator to be ready
  console.log('⏳ Waiting for Firebase emulator to start...');
  while (!(await isEmulatorRunning()) && hubCheckAttempts < MAX_HUB_CHECK_ATTEMPTS) {
    await sleep(2000); // Check every 2 seconds
    hubCheckAttempts++;
  }
  
  // Check if hub is running first
  const hubRunning = await checkHubAvailability();
  
  if (!hubRunning) {
    console.log('ℹ️  Firebase Emulator Hub not detected');
    console.log('   Periodic backups disabled. Data will be exported on emulator shutdown.');
    hubAvailable = false;
  } else {
    // Hub is running, now check if export endpoint is available
    console.log('✅ Firebase Emulator Hub detected, checking export endpoint...');
    hubAvailable = await checkExportEndpointAvailable();
    
    if (hubAvailable) {
      console.log('✅ Export endpoint available, starting periodic backups');
    } else {
      console.log('ℹ️  Export endpoint not available (404). Periodic backups disabled.');
      console.log('   Note: Data will still be exported on emulator shutdown via --export-on-exit');
      console.log('   This is normal if the Emulator Hub export API is not enabled.');
    }
  }
  
  // Start periodic backups (will skip if hub not available)
  while (true) {
    await exportEmulatorData();
    await sleep(BACKUP_INTERVAL);
  }
}

/**
 * Handle graceful shutdown
 */
function setupShutdownHandlers() {
  const shutdown = () => {
    console.log('\n🛑 Stopping periodic backup...');
    process.exit(0);
  };

  const signals = process.platform === 'win32' 
    ? ['SIGINT', 'SIGTERM', 'SIGBREAK']
    : ['SIGINT', 'SIGTERM'];
  
  signals.forEach(signal => {
    process.on(signal, shutdown);
  });
}

// Start the backup process
if (import.meta.url === `file://${process.argv[1]}`) {
  setupShutdownHandlers();
  startPeriodicBackup().catch((error) => {
    console.error('❌ Periodic backup failed:', error);
    process.exit(1);
  });
} 