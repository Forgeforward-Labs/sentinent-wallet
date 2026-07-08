/// Password-based encryption of the EOA private key using the WebCrypto API
/// (available in MV3 service workers). PBKDF2 derives an AES-GCM key from
/// the user's password; the private key never leaves the extension.

const PBKDF2_ITERATIONS = 250_000;

interface EncryptedBlob {
  salt: string; // hex
  iv: string; // hex
  ciphertext: string; // hex
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    passwordKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptPrivateKey(privateKeyHex: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    new TextEncoder().encode(privateKeyHex)
  );
  const blob: EncryptedBlob = {
    salt: toHex(salt.buffer as ArrayBuffer),
    iv: toHex(iv.buffer as ArrayBuffer),
    ciphertext: toHex(ciphertext),
  };
  return JSON.stringify(blob);
}

/// Throws if the password is wrong (AES-GCM authentication failure).
export async function decryptPrivateKey(encryptedJson: string, password: string): Promise<string> {
  const blob = JSON.parse(encryptedJson) as EncryptedBlob;
  const salt = fromHex(blob.salt);
  const iv = fromHex(blob.iv);
  const key = await deriveKey(password, salt);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    fromHex(blob.ciphertext) as BufferSource
  );
  return new TextDecoder().decode(plaintext);
}
