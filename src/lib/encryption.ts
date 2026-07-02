import crypto from 'crypto';

// Token Encryption using AES-256-GCM
// We use a 32-byte key generated from ENCRYPTION_KEY (or a default for dev fallback)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-dev-fallback-encryption-key-must-be-changed-in-prod-32';
// We use sha256 to ensure we always get a valid 32-byte (256-bit) buffer
const KEY = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard IV length for AES-GCM

/**
 * Encrypts a string using AES-256-GCM.
 * Output format is `iv_hex:tag_hex:encrypted_hex`.
 */
export function encrypt(text: string): string {
  if (!text) return text;
  
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag().toString('hex');
    
    // Format: iv_hex:auth_tag_hex:encrypted_hex
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (err: any) {
    console.error('[Encryption] Failed to encrypt text:', err);
    throw new Error('Encryption failed');
  }
}

/**
 * Decrypts a string using AES-256-GCM.
 * Falls back to returning the text as-is if it's not in the encrypted format or fails decryption.
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return encryptedText;
  
  const parts = encryptedText.split(':');
  // If not matching our format (iv:tag:encrypted), it's a legacy unencrypted token.
  // Return it as-is to preserve backward compatibility.
  if (parts.length !== 3) {
    return encryptedText;
  }
  
  try {
    const [ivHex, tagHex, encrypted] = parts;
    if (ivHex.length !== 24 || tagHex.length !== 32) {
      // Basic sanity check on hex string lengths to avoid unnecessary try/catch if formatting is coincidentally similar
      return encryptedText;
    }

    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (err: any) {
    // If decryption fails, it could be that it wasn't actually encrypted 
    // or the key is different. Return as-is for legacy fallback safety.
    console.warn('[Encryption] Decryption failed, returning input as-is. Error:', err.message);
    return encryptedText;
  }
}
