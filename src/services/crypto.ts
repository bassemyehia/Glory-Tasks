import { EncryptedBundle } from '../types';

/**
 * Web Crypto API AES-GCM 256-bit with PBKDF2 (100,000 iterations SHA-256)
 * Zero plain text tasks ever leave the client unencrypted.
 */

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function deriveKey(passphrase: string, saltBuffer: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passphraseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBuffer as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    passphraseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptData(
  plainData: unknown,
  passphrase: string,
  existingSaltBase64?: string
): Promise<EncryptedBundle> {
  const salt = existingSaltBase64
    ? new Uint8Array(base64ToArrayBuffer(existingSaltBase64))
    : crypto.getRandomValues(new Uint8Array(16));

  const key = await deriveKey(passphrase, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encoder = new TextEncoder();
  const plainText = JSON.stringify(plainData);
  const encodedData = encoder.encode(plainText);

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as unknown as BufferSource,
    },
    key,
    encodedData
  );

  return {
    ciphertext: arrayBufferToBase64(encryptedBuffer),
    iv: arrayBufferToBase64(iv.buffer),
    salt: arrayBufferToBase64(salt.buffer),
    version: 1,
  };
}

export async function decryptData<T = unknown>(
  bundle: EncryptedBundle,
  passphrase: string
): Promise<T> {
  const salt = new Uint8Array(base64ToArrayBuffer(bundle.salt));
  const iv = new Uint8Array(base64ToArrayBuffer(bundle.iv));
  const ciphertextBuffer = base64ToArrayBuffer(bundle.ciphertext);

  const key = await deriveKey(passphrase, salt);

  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv as unknown as BufferSource,
    },
    key,
    ciphertextBuffer
  );

  const decoder = new TextDecoder();
  const decryptedText = decoder.decode(decryptedBuffer);
  return JSON.parse(decryptedText) as T;
}

/**
 * Generate a friendly 16-character alphanumeric vault passphrase
 */
export function generateVaultPasskey(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const randomBytes = crypto.getRandomValues(new Uint8Array(16));
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars[randomBytes[i] % chars.length];
    if ((i + 1) % 4 === 0 && i !== 15) {
      result += '-';
    }
  }
  return result;
}

/**
 * Generate a unique vault ID
 */
export function generateVaultId(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
