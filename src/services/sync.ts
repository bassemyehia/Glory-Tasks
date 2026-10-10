import { Task, VaultMeta, EncryptedBundle } from '../types';
import { encryptData, decryptData, generateVaultPasskey, generateVaultId } from './crypto';
import { getVaultMeta, saveVaultMeta, saveAllTasks } from './db';

const VAULT_STORAGE_KEY = 'auratask_active_vault';

export interface ActiveVault {
  vaultId: string;
  passkey: string;
  salt: string;
  revision: number;
}

export function getStoredActiveVault(): ActiveVault | null {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveStoredActiveVault(vault: ActiveVault): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch (e) {
    console.error('Failed to store active vault:', e);
  }
}

/**
 * Initialize or retrieve the active vault on this device
 */
export async function initializeVault(): Promise<ActiveVault> {
  let stored = getStoredActiveVault();
  if (stored && stored.vaultId && stored.passkey) {
    return stored;
  }

  const existingMeta = await getVaultMeta();
  if (existingMeta && existingMeta.vaultId) {
    const passkey = existingMeta.keyHint || generateVaultPasskey();
    stored = {
      vaultId: existingMeta.vaultId,
      passkey,
      salt: existingMeta.salt,
      revision: existingMeta.revision || 1,
    };
    saveStoredActiveVault(stored);
    return stored;
  }

  // Create brand new vault
  const vaultId = generateVaultId();
  const passkey = generateVaultPasskey();
  const dummySalt = await encryptData({ init: true }, passkey);

  const newVault: ActiveVault = {
    vaultId,
    passkey,
    salt: dummySalt.salt,
    revision: 1,
  };

  saveStoredActiveVault(newVault);

  const meta: VaultMeta = {
    vaultId,
    salt: dummySalt.salt,
    keyHint: passkey,
    createdAt: new Date().toISOString(),
    revision: 1,
  };
  await saveVaultMeta(meta);

  return newVault;
}

/**
 * Connect to an existing vault on another device
 */
export async function connectExistingVault(
  vaultId: string,
  passkey: string
): Promise<{ success: boolean; tasks?: Task[]; error?: string }> {
  try {
    const res = await fetch(`/api/sync/${encodeURIComponent(vaultId)}`);
    if (!res.ok) {
      throw new Error(`Sync server responded with ${res.status}`);
    }
    const data = await res.json();
    if (!data.found || !data.payload) {
      // Vault empty or new
      const dummySalt = await encryptData({ init: true }, passkey);
      const newActive: ActiveVault = {
        vaultId,
        passkey,
        salt: dummySalt.salt,
        revision: 1,
      };
      saveStoredActiveVault(newActive);
      return { success: true, tasks: [] };
    }

    const bundle: EncryptedBundle = JSON.parse(data.payload);
    const decryptedTasks = await decryptData<Task[]>(bundle, passkey);

    const activeVault: ActiveVault = {
      vaultId,
      passkey,
      salt: bundle.salt,
      revision: data.revision || 1,
    };
    saveStoredActiveVault(activeVault);
    await saveAllTasks(decryptedTasks);

    const meta: VaultMeta = {
      vaultId,
      salt: bundle.salt,
      keyHint: passkey,
      createdAt: new Date().toISOString(),
      lastSyncedAt: new Date().toISOString(),
      revision: data.revision || 1,
    };
    await saveVaultMeta(meta);

    return { success: true, tasks: decryptedTasks };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Decryption failed or invalid sync passkey';
    return {
      success: false,
      error: message.includes('operation failed') ? 'Invalid passkey for this vault' : message,
    };
  }
}

/**
 * Push encrypted tasks to server
 */
export async function pushEncryptedTasks(
  vault: ActiveVault,
  tasks: Task[]
): Promise<{ success: boolean; revision?: number; error?: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { success: false, error: 'Offline' };
  }

  try {
    const encryptedBundle = await encryptData(tasks, vault.passkey, vault.salt);
    const payloadStr = JSON.stringify(encryptedBundle);
    const nextRevision = vault.revision + 1;

    const res = await fetch(`/api/sync/${encodeURIComponent(vault.vaultId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: payloadStr,
        revision: nextRevision,
      }),
    });

    if (!res.ok) {
      throw new Error(`Sync server error ${res.status}`);
    }

    const json = await res.json();
    vault.revision = json.revision || nextRevision;
    saveStoredActiveVault(vault);

    return { success: true, revision: vault.revision };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Push failed',
    };
  }
}

/**
 * Pull latest encrypted tasks from server
 */
export async function pullEncryptedTasks(
  vault: ActiveVault
): Promise<{ success: boolean; tasks?: Task[]; revision?: number; updated?: boolean; error?: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { success: false, error: 'Offline' };
  }

  try {
    const res = await fetch(`/api/sync/${encodeURIComponent(vault.vaultId)}`);
    if (!res.ok) {
      throw new Error(`Sync fetch error ${res.status}`);
    }

    const data = await res.json();
    if (!data.found || !data.payload) {
      return { success: true, updated: false, revision: vault.revision };
    }

    if (data.revision <= vault.revision) {
      return { success: true, updated: false, revision: vault.revision };
    }

    const bundle: EncryptedBundle = JSON.parse(data.payload);
    const tasks = await decryptData<Task[]>(bundle, vault.passkey);

    vault.revision = data.revision;
    saveStoredActiveVault(vault);
    await saveAllTasks(tasks);

    return { success: true, tasks, revision: data.revision, updated: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Pull failed',
    };
  }
}
