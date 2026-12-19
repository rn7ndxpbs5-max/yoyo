import { createInitialAppState, createInitialPrivateData } from '../data/defaultData';
import { AppState, PrivateDataState } from '../types/yoyo';

export const APP_STORAGE_KEY = 'yoyo_haya_app_v1';
export const PRIVATE_STORAGE_KEY = 'yoyo_haya_private_v1';

export function loadAppState(): AppState {
  const defaults = createInitialAppState();
  try {
    const raw = localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...defaults,
      ...parsed,
      preferences: { ...defaults.preferences, ...(parsed.preferences || {}) },
      adaptive: { ...defaults.adaptive, ...(parsed.adaptive || {}) },
      reminders: { ...defaults.reminders, ...(parsed.reminders || {}) },
    };
  } catch {
    return defaults;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save app state to localStorage:', err);
  }
}

export function loadPrivateData(): PrivateDataState {
  const defaults = createInitialPrivateData();
  try {
    const raw = localStorage.getItem(PRIVATE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PrivateDataState>;
    return {
      ...defaults,
      ...parsed,
      cycles: Array.isArray(parsed.cycles) ? parsed.cycles : [],
      privateNotes: Array.isArray(parsed.privateNotes) ? parsed.privateNotes : [],
    };
  } catch {
    return defaults;
  }
}

export function savePrivateData(data: PrivateDataState): void {
  try {
    localStorage.setItem(PRIVATE_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save private data to localStorage:', err);
  }
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `yoyo_haya_pin_${pin}_salt_v1`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fallback_${(h >>> 0).toString(16)}`;
}

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  appState: AppState;
  privateData?: PrivateDataState;
}

export function exportBackupJson(appState: AppState, privateData: PrivateDataState, includePrivate: boolean): string {
  const payload: FullBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    appState,
    ...(includePrivate ? { privateData } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(jsonText: string): FullBackupPayload {
  const parsed = JSON.parse(jsonText) as Partial<FullBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.appState) {
    throw new Error('ملف النسخة الاحتياطية غير صالح أو لا يحتوي على بيانات التطبيق.');
  }
  const defaults = createInitialAppState();
  const mergedApp: AppState = {
    ...defaults,
    ...parsed.appState,
    preferences: { ...defaults.preferences, ...(parsed.appState.preferences || {}) },
    adaptive: { ...defaults.adaptive, ...(parsed.appState.adaptive || {}) },
    reminders: { ...defaults.reminders, ...(parsed.appState.reminders || {}) },
  };
  const mergedPrivate = parsed.privateData
    ? { ...createInitialPrivateData(), ...parsed.privateData }
    : undefined;

  return {
    version: parsed.version || 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    appState: mergedApp,
    privateData: mergedPrivate,
  };
}

export function clearAllLocalData(): void {
  localStorage.removeItem(APP_STORAGE_KEY);
  localStorage.removeItem(PRIVATE_STORAGE_KEY);
}
