const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const DEFAULT_KEY_FILENAME = '.dead-drop-key';

/**
 * Resolve the encryption key from CLI option or default file location.
 * Returns { key: Buffer, source: string } or null if no key found.
 */
function resolveKey(keyPathOption) {
  // Explicit --key-path takes priority
  if (keyPathOption) {
    const resolved = path.resolve(keyPathOption);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Key file not found: ${resolved}`);
    }
    const key = loadKeyFromFile(resolved);
    return { key, source: resolved };
  }

  // Fall back to .dead-drop-key in cwd
  const defaultPath = path.resolve(process.cwd(), DEFAULT_KEY_FILENAME);
  if (fs.existsSync(defaultPath)) {
    const key = loadKeyFromFile(defaultPath);
    return { key, source: defaultPath };
  }

  return null;
}

/**
 * Load a raw 256-bit key from a file (hex-encoded or raw 32 bytes).
 */
function loadKeyFromFile(filePath) {
  const raw = fs.readFileSync(filePath);

  // If file is exactly 32 bytes, treat as raw key
  if (raw.length === KEY_LENGTH) {
    return raw;
  }

  // Otherwise try hex-encoded (64 hex chars, optionally with trailing newline)
  const hex = raw.toString('utf8').trim();
  if (/^[0-9a-fA-F]{64}$/.test(hex)) {
    return Buffer.from(hex, 'hex');
  }

  throw new Error(
    `Invalid key file: ${filePath}. Expected 32 raw bytes or 64 hex characters.`
  );
}

/**
 * Generate a new random 256-bit key and save it to a file.
 */
function generateKey(outputPath) {
  const key = crypto.randomBytes(KEY_LENGTH);
  const dest = outputPath
    ? path.resolve(outputPath)
    : path.resolve(process.cwd(), DEFAULT_KEY_FILENAME);
  fs.writeFileSync(dest, key.toString('hex') + '\n', { mode: 0o600 });
  return dest;
}

/**
 * Encrypt a buffer with AES-256-GCM.
 * Returns a single buffer: [iv (16)] [authTag (16)] [ciphertext (...)]
 */
function encrypt(plaintext, key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]);
}

/**
 * Decrypt a buffer produced by encrypt().
 */
function decrypt(packed, key) {
  if (packed.length < IV_LENGTH + AUTH_TAG_LENGTH + 1) {
    throw new Error('Encrypted data is too short');
  }
  const iv = packed.subarray(0, IV_LENGTH);
  const authTag = packed.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = packed.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Encrypt a file on disk, writing the result to outputPath.
 */
function encryptFile(inputPath, outputPath, key) {
  const plaintext = fs.readFileSync(inputPath);
  const encrypted = encrypt(plaintext, key);
  fs.writeFileSync(outputPath, encrypted);
}

/**
 * Decrypt a file on disk, writing the result to outputPath.
 */
function decryptFile(inputPath, outputPath, key) {
  const packed = fs.readFileSync(inputPath);
  const decrypted = decrypt(packed, key);
  fs.writeFileSync(outputPath, decrypted);
}

module.exports = {
  ALGORITHM,
  KEY_LENGTH,
  DEFAULT_KEY_FILENAME,
  resolveKey,
  loadKeyFromFile,
  generateKey,
  encrypt,
  decrypt,
  encryptFile,
  decryptFile,
};
