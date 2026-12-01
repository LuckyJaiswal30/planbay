/**
 * The file vault: files are encrypted in the browser with AES-256-GCM before upload, using a key derived
 * from a passphrase with PBKDF2-SHA256. Only the salt and an encrypted check value are stored, so the
 * server never sees the passphrase or the key, and a forgotten passphrase can't be reset.
 */
const CHECK = "shipdeck-vault-v1";
export const ITERATIONS = 600_000;
export const MIN_PASSPHRASE = 12;

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}

async function seal(key: CryptoKey, data: BufferSource) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: toBase64(iv), data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data) };
}

const unseal = (key: CryptoKey, iv: string, data: BufferSource) => crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) as BufferSource }, key, data);

export async function createVault(passphrase: string, iterations = ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(passphrase, salt, iterations);
  const check = await seal(key, new TextEncoder().encode(CHECK));
  return { key, salt: toBase64(salt), check: `${check.iv}.${toBase64(new Uint8Array(check.data))}` };
}

/** Re-derives the key and proves it by decrypting the check value. Returns null for a wrong passphrase. */
export async function unlockVault(passphrase: string, salt: string, check: string, iterations = ITERATIONS) {
  const key = await deriveKey(passphrase, fromBase64(salt), iterations);
  const [iv, data] = check.split(".");
  try {
    return new TextDecoder().decode(await unseal(key, iv, fromBase64(data) as BufferSource)) === CHECK ? key : null;
  } catch {
    return null;
  }
}

export async function encryptFile(key: CryptoKey, file: Blob) {
  const sealed = await seal(key, await file.arrayBuffer());
  return { iv: sealed.iv, blob: new Blob([sealed.data], { type: "application/octet-stream" }) };
}

export async function decryptFile(key: CryptoKey, iv: string, blob: Blob, mime: string) {
  return new Blob([await unseal(key, iv, await blob.arrayBuffer())], { type: mime || "application/octet-stream" });
}
