/**
 * The app's live relay session: one client, persisted pairing, restore on boot.
 *
 * A relay pairing replaces the LAN base URL. The REST client still runs, but
 * its `fetch` is routed through the sealed socket, so every existing API call
 * works without knowing about the relay.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { RelayClient, type RelayPairing } from './relay';
import { RelayXhr } from './relay-xhr';
import { createRelayFetch } from './relay-fetch';

const STORAGE_KEY = 'dsh.relay.pairing.v1';
const READY_TIMEOUT_MS = 15_000;

let active: RelayClient | null = null;

export async function saveRelayPairing(pairing: RelayPairing): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pairing));
}

export async function loadRelayPairing(): Promise<RelayPairing | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as Partial<RelayPairing>;
    if (
      typeof parsed.relayBase === 'string' &&
      typeof parsed.room === 'string' &&
      typeof parsed.secret === 'string' &&
      typeof parsed.pub === 'string'
    ) {
      return parsed as RelayPairing;
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearRelayPairing(): Promise<void> {
  active?.disconnect();
  active = null;
  await AsyncStorage.removeItem(STORAGE_KEY);
}

function waitUntilReady(client: RelayClient, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = setInterval(() => {
      if (client.status === 'ready') {
        clearInterval(tick);
        resolve();
        return;
      }
      if (Date.now() - started > timeoutMs) {
        clearInterval(tick);
        reject(new Error('relay did not become ready'));
      }
    }, 100);
  });
}

/** Dial the relay and wait for the sealed handshake. */
export async function connectRelay(pairing: RelayPairing, options: { persist?: boolean } = {}): Promise<RelayClient> {
  active?.disconnect();
  const client = new RelayClient();
  client.connect(pairing);
  await waitUntilReady(client, READY_TIMEOUT_MS);
  active = client;
  if (options.persist !== false) await saveRelayPairing(pairing);
  return client;
}

/**
 * Pairing URIs the host renders into its QR:
 *   dshrelay://pair?b=<relay base>&r=<room>&s=<secret>&p=<host public key>
 */
export function parseRelayUri(text: string): RelayPairing | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('dshrelay://')) return null;
  try {
    const query = trimmed.slice(trimmed.indexOf('?') + 1);
    const params = new URLSearchParams(query);
    const relayBase = params.get('b');
    const room = params.get('r');
    const secret = params.get('s');
    const pub = params.get('p');
    if (!relayBase || !room || !secret || !pub) return null;
    return { relayBase, room, secret, pub };
  } catch {
    return null;
  }
}

export function relayUri(pairing: RelayPairing): string {
  const params = new URLSearchParams({
    b: pairing.relayBase,
    r: pairing.room,
    s: pairing.secret,
    p: pairing.pub,
  });
  return `dshrelay://pair?${params.toString()}`;
}

/** Client options that route REST + SSE through the active relay. */
export function relayClientOptions(): { fetchImpl?: typeof fetch; createXhr?: () => XMLHttpRequest } {
  const relay = active;
  if (relay === null) return {};
  return {
    fetchImpl: createRelayFetch(relay),
    createXhr: () => new RelayXhr(relay) as unknown as XMLHttpRequest,
  };
}

export function activeRelay(): RelayClient | null {
  return active;
}

/** The `fetchImpl` to hand the REST client, or undefined when not on a relay. */
export function relayFetchImpl(): typeof fetch | undefined {
  return active === null ? undefined : createRelayFetch(active);
}
