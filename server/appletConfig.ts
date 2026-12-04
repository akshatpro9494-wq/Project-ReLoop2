import fs from 'node:fs';
import path from 'node:path';

export interface AppletFirebaseConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  oAuthClientId?: string;
}

let cached: AppletFirebaseConfig | null = null;

export function getAppletFirebaseConfig(): AppletFirebaseConfig {
  if (cached) return cached;
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as AppletFirebaseConfig;
    cached = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cached = {};
  }
  return cached;
}
