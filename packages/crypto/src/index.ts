import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

export interface EncryptResult {
    ciphertext: string;
    nonce: string;
    tag: string;
}

export interface EnvelopeEncryptResult {
    payload: EncryptResult;
    wrappedDek: EncryptResult;
}

/**
 * Basic AES-256-GCM encryption
 */
export function encrypt(data: Buffer, key: Buffer): EncryptResult {
    const nonce = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, nonce, { authTagLength: TAG_LENGTH });

    const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
    const tag = cipher.getAuthTag();

    return {
        ciphertext: ciphertext.toString('hex'),
        nonce: nonce.toString('hex'),
        tag: tag.toString('hex'),
    };
}

/**
 * Basic AES-256-GCM decryption
 */
export function decrypt(ciphertextHex: string, key: Buffer, nonceHex: string, tagHex: string): Buffer {
    const ciphertext = Buffer.from(ciphertextHex, 'hex');
    const nonce = Buffer.from(nonceHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');

    if (nonce.length !== IV_LENGTH) {
        throw new Error(`Invalid nonce length: expected ${IV_LENGTH}, got ${nonce.length}`);
    }
    if (tag.length !== TAG_LENGTH) {
        throw new Error(`Invalid tag length: expected ${TAG_LENGTH}, got ${tag.length}`);
    }

    const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce, { authTagLength: TAG_LENGTH });
    decipher.setAuthTag(tag);

    try {
        return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    } catch (err) {
        throw new Error('Decryption failed: possible tampering or incorrect key/nonce/tag');
    }
}

/**
 * Envelope Encryption: Encrypt payload with DEK, then wrap DEK with Master Key
 */
export function encryptEnvelope(payload: string, masterKey: Buffer): EnvelopeEncryptResult {
    const dek = crypto.randomBytes(KEY_LENGTH);

    const encryptedPayload = encrypt(Buffer.from(payload), dek);
    const wrappedDek = encrypt(dek, masterKey);

    return {
        payload: encryptedPayload,
        wrappedDek,
    };
}

/**
 * Envelope Decryption: Unwrap DEK with Master Key, then decrypt payload with DEK
 */
export function decryptEnvelope(
    payload_ct: string,
    payload_nonce: string,
    payload_tag: string,
    wrapped_dek_ct: string,
    wrapped_dek_nonce: string,
    wrapped_dek_tag: string,
    masterKey: Buffer
): string {
    const dek = decrypt(wrapped_dek_ct, masterKey, wrapped_dek_nonce, wrapped_dek_tag);
    const payload = decrypt(payload_ct, dek, payload_nonce, payload_tag);

    return payload.toString('utf-8');
}
