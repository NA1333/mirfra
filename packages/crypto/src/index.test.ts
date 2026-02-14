import { describe, it, expect } from 'vitest';
import * as crypto from 'crypto';
import { encrypt, decrypt, encryptEnvelope, decryptEnvelope } from './index';

const MASTER_KEY = crypto.randomBytes(32);

describe('Crypto Package', () => {
    describe('Basic AES-256-GCM', () => {
        it('should encrypt and decrypt correctly', () => {
            const data = Buffer.from('hello world');
            const key = crypto.randomBytes(32);

            const { ciphertext, nonce, tag } = encrypt(data, key);
            const decrypted = decrypt(ciphertext, key, nonce, tag);

            expect(decrypted.toString()).toBe('hello world');
        });

        it('should fail if ciphertext is tampered', () => {
            const data = Buffer.from('hello world');
            const key = crypto.randomBytes(32);

            const { ciphertext, nonce, tag } = encrypt(data, key);
            const tampered = ciphertext.slice(0, -2) + (ciphertext.slice(-2) === '00' ? 'ff' : '00');

            expect(() => decrypt(tampered, key, nonce, tag)).toThrow('Decryption failed');
        });

        it('should fail if tag is tampered', () => {
            const data = Buffer.from('hello world');
            const key = crypto.randomBytes(32);

            const { ciphertext, nonce, tag } = encrypt(data, key);
            const tamperedTag = tag.slice(0, -2) + (tag.slice(-2) === '00' ? 'ff' : '00');

            expect(() => decrypt(ciphertext, key, nonce, tamperedTag)).toThrow('Decryption failed');
        });

        it('should fail if nonce length is invalid', () => {
            const data = Buffer.from('hello world');
            const key = crypto.randomBytes(32);

            const { ciphertext, tag } = encrypt(data, key);
            const invalidNonce = crypto.randomBytes(10).toString('hex');

            expect(() => decrypt(ciphertext, key, invalidNonce, tag)).toThrow('Invalid nonce length');
        });
    });

    describe('Envelope Encryption', () => {
        it('should perform envelope encryption and decryption correctly', () => {
            const payload = JSON.stringify({ amount: 100, currency: 'AED' });

            const result = encryptEnvelope(payload, MASTER_KEY);

            const decrypted = decryptEnvelope(
                result.payload.ciphertext,
                result.payload.nonce,
                result.payload.tag,
                result.wrappedDek.ciphertext,
                result.wrappedDek.nonce,
                result.wrappedDek.tag,
                MASTER_KEY
            );

            expect(decrypted).toBe(payload);
            expect(JSON.parse(decrypted)).toEqual({ amount: 100, currency: 'AED' });
        });

        it('should fail envelope decryption if Master Key is wrong', () => {
            const payload = 'sensitive data';
            const result = encryptEnvelope(payload, MASTER_KEY);
            const wrongKey = crypto.randomBytes(32);

            expect(() => decryptEnvelope(
                result.payload.ciphertext,
                result.payload.nonce,
                result.payload.tag,
                result.wrappedDek.ciphertext,
                result.wrappedDek.nonce,
                result.wrappedDek.tag,
                wrongKey
            )).toThrow();
        });
    });
});
