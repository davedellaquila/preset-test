import { getAuth } from 'firebase/auth';
import { app } from './firebase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

// Functional error type instead of class
interface APIError extends Error {
  status: number;
  code?: string;
  user_id?: string;
}

function createAPIError(status: number, message: string, code?: string, user_id?: string): APIError {
  const error = new Error(message) as APIError;
  error.name = 'APIError';
  error.status = status;
  error.code = code;
  error.user_id = user_id;
  return error;
}

async function getAuthToken(): Promise<string | null> {
  const auth = getAuth(app);
  const user = auth.currentUser;
  if (!user) {
    return null;
  }
  return user.getIdToken();
}

async function fetchWithAuth(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAuthToken();
  const headers = new Headers(options.headers);
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    
    // Combine error message and details for better error reporting
    const errorMessage = errorData.details 
      ? `${errorData.error || errorData.message || 'API request failed'}: ${errorData.details}`
      : errorData.error || errorData.message || `API request failed: ${response.statusText}`;
    
    throw createAPIError(
      response.status,
      errorMessage,
      errorData.code,
      errorData.user_id
    );
  }

  return response;
}

// API endpoints
export async function getCurrentUser(): Promise<{
  user: {
    id: string;
    email: string | null;
    display_name: string | null;
    photo_url: string | null;
    created_at: string;
    updated_at: string;
  };
  message: string;
}> {
  const response = await fetchWithAuth('/api/v1/protected/me');
  return response.json();
}

export async function updateUserProfile(data: {
  display_name?: string | null;
  email?: string | null;
}): Promise<{
  user: {
    id: string;
    email: string | null;
    display_name: string | null;
    photo_url: string | null;
    created_at: string;
    updated_at: string;
  };
  message: string;
}> {
  const response = await fetchWithAuth('/api/v1/protected/me', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  return response.json();
}

// Preset types
export interface Preset {
  id: string;
  user_id: string;
  name: string;
  configuration: any;
  created_at: string;
  updated_at: string;
}

export interface PresetsResponse {
  presets: Preset[];
}

export interface PresetResponse {
  preset: Preset;
}

// Preset API endpoints
export async function getPresets(): Promise<PresetsResponse> {
  const response = await fetchWithAuth('/api/v1/protected/presets');
  return response.json();
}

export async function createPreset(name: string, configuration: any): Promise<PresetResponse> {
  const response = await fetchWithAuth('/api/v1/protected/presets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, configuration }),
  });
  return response.json();
}

export async function updatePreset(
  id: string,
  name: string,
  configuration: any,
  overwriteConfig: boolean
): Promise<PresetResponse> {
  const response = await fetchWithAuth(`/api/v1/protected/presets/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, configuration, overwriteConfig }),
  });
  return response.json();
}

export async function deletePreset(id: string): Promise<{ message: string }> {
  const response = await fetchWithAuth(`/api/v1/protected/presets/${id}`, {
    method: 'DELETE',
  });
  return response.json();
}

export const api = {
  getCurrentUser,
  updateUserProfile,
  getPresets,
  createPreset,
  updatePreset,
  deletePreset,
}; 