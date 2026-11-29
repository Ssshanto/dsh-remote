/**
 * End-to-end envelope, app side.
 *
 * Mirrors `dsh-mobile-plugin/src/crypto.mjs` exactly: X25519 key agreement,
 * HKDF-SHA256 to a 32-byte key, XChaCha20-Poly1305 per frame with a random
 * 24-byte nonce. Randomness comes from expo-crypto because Hermes has no
 * WebCrypto; Buffer comes from the `buffer` package because Hermes has no
 * Node Buffer.
 */

import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { Buffer } from 'buffer';
import { getRandomBytes } from 'expo-crypto';

const INFO = new TextEncoder().encode('dsh-mobile/e2e/v1');
const NONCE_BYTES = 24;
const KEY_BYTES = 32;

export type Keypair = { secretKey: Uint8Array; publicKey: Uint8Array };

export const toB64 = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64');
export const fromB64 = (text: string): Uint8Array => new Uint8Array(Buffer.from(text, 'base64'));

export function generateKeypair(): Keypair {
  const secretKey = new Uint8Array(getRandomBytes(KEY_BYTES));
  return { secretKey, publicKey: x25519.getPublicKey(secretKey) };
}

export function deriveKey(secretKey: Uint8Array, peerPublicKey: Uint8Array): Uint8Array {
  const shared = x25519.getSharedSecret(secretKey, peerPublicKey);
  return hkdf(sha256, shared, undefined, INFO, KEY_BYTES);
}

/** JSON value -> [24-byte nonce || ciphertext || tag]. */
export function seal(key: Uint8Array, value: unknown): Uint8Array {
  const nonce = new Uint8Array(getRandomBytes(NONCE_BYTES));
  const plaintext = new TextEncoder().encode(JSON.stringify(value));
  const sealed = xchacha20poly1305(key, nonce).encrypt(plaintext);
  const out = new Uint8Array(NONCE_BYTES + sealed.length);
  out.set(nonce, 0);
  out.set(sealed, NONCE_BYTES);
  return out;
}

/** Inverse of seal; throws on a tampered frame or the wrong key. */
export function open(key: Uint8Array, frame: Uint8Array | ArrayBuffer): unknown {
  const bytes = frame instanceof Uint8Array ? frame : new Uint8Array(frame);
  if (bytes.length <= NONCE_BYTES) throw new Error('frame too short');
  const nonce = bytes.subarray(0, NONCE_BYTES);
  const sealed = bytes.subarray(NONCE_BYTES);
  const plaintext = xchacha20poly1305(key, nonce).decrypt(sealed);
  return JSON.parse(Buffer.from(plaintext).toString('utf8'));
}
