import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { Platform } from 'react-native';
import { API_BASE_URL } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';

function resolveConstructor(imported: any, name: string): any {
  if (typeof imported === 'function') return imported;
  if (imported && typeof imported.default === 'function') return imported.default;
  if (imported && typeof imported[name] === 'function') return imported[name];
  if (imported && imported.default && typeof imported.default[name] === 'function') return imported.default[name];
  if (imported && imported.default && typeof imported.default.default === 'function') return imported.default.default;
  return imported;
}

const EchoConstructor: any = resolveConstructor(Echo, 'Echo');
const PusherConstructor: any = resolveConstructor(Pusher, 'Pusher');

// Attach Pusher globally for React Native and Web environments
if (typeof globalThis !== 'undefined') {
  (globalThis as any).Pusher = PusherConstructor;
}
if (typeof window !== 'undefined') {
  (window as any).Pusher = PusherConstructor;
}

let echoInstance: any = null;
// Which server the live connection points at (see describeConnection)
let activeConnection = '';

// Room hooks re-subscribe when the connection is rebuilt — e.g. the backend's Reverb config arrived after a
// room had already joined on the fallback host. Without this, that room is left on a disconnected socket.
const echoResetListeners = new Set<() => void>();

export function onEchoReset(listener: () => void): () => void {
  echoResetListeners.add(listener);
  return () => {
    echoResetListeners.delete(listener);
  };
}

let serverConfig: {
  broadcaster?: 'reverb' | 'pusher';
  key?: string;
  cluster?: string;
  host?: string;
  port?: number;
  scheme?: string;
  useTLS?: boolean;
} | null = null;

// Identifies the server a backend config points at, to tell whether a running connection must be rebuilt.
// Empty when the config does not name one.
function describeConnection(config: typeof serverConfig): string {
  if (config?.broadcaster === 'pusher') return `pusher:${config.cluster || 'mt1'}:${config.key}`;
  const host = (config?.host || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  return host ? `reverb:${host}` : '';
}

let isFetchingConfig = false;

export async function fetchBroadcastingConfig(): Promise<any> {
  if (serverConfig) return serverConfig;
  if (isFetchingConfig) return null;
  isFetchingConfig = true;

  try {
    const res = await fetch(`${API_BASE_URL}/broadcasting/config`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      serverConfig = data;
      console.log('📡 [Broadcasting Config Loaded from Backend]:', serverConfig);
      // Echo already connected using fallbacks: rebuild it on the backend's broadcaster and let rooms re-subscribe
      const configConnection = describeConnection(serverConfig);
      if (echoInstance && configConnection && configConnection !== activeConnection) {
        disconnectEcho();
        echoResetListeners.forEach((listener) => listener());
      }
      return serverConfig;
    }
  } catch (e) {
    console.log('ℹ️ [Broadcasting Config Fallback to Local Defaults]');
  } finally {
    isFetchingConfig = false;
  }
  return null;
}

// Eagerly initiate config fetch
fetchBroadcastingConfig();

export function getEcho(): any {
  if (echoInstance) return echoInstance;

  // The eager config fetch may have failed (tunnel hiccup); try again — a late answer triggers a reset
  if (!serverConfig && !isFetchingConfig) {
    fetchBroadcastingConfig();
  }

  try {
    // 1. Highest priority: Dynamic config sent by backend API
    // 2. Next: Explicit .env overrides
    // 3. Fallback: Sensible defaults
    const appKey = serverConfig?.key || process.env.EXPO_PUBLIC_REVERB_APP_KEY || '2n9ub0vuljc3wvqv0tgl';
    const isPusher = serverConfig?.broadcaster === 'pusher';
    let connectionOptions: Record<string, any>;

    if (isPusher) {
      // Pusher Channels (hosted): pusher-js derives ws-<cluster>.pusher.com from the cluster
      connectionOptions = { cluster: serverConfig?.cluster || 'mt1', forceTLS: true };
      activeConnection = describeConnection(serverConfig);
    } else {
      // Reverb (self-hosted)
      let wsHost = serverConfig?.host || process.env.EXPO_PUBLIC_REVERB_HOST || '';
      let wsPort = serverConfig?.port ? Number(serverConfig.port) : Number(process.env.EXPO_PUBLIC_REVERB_PORT || '8082');
      let forceTLS = serverConfig?.useTLS ?? (serverConfig?.scheme === 'https');

      if (wsHost) {
        wsHost = wsHost.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
        if (wsHost.includes('trycloudflare.com') || wsPort === 443 || process.env.EXPO_PUBLIC_REVERB_SCHEME === 'https') {
          forceTLS = true;
          wsPort = 443;
        }
      } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
        wsHost = window.location.hostname || 'localhost';
        wsPort = 8082;
        forceTLS = false;
      } else {
        try {
          const parsedUrl = new URL(API_BASE_URL);
          wsHost = parsedUrl.hostname;
          if (wsHost.includes('trycloudflare.com') || parsedUrl.protocol === 'https:') {
            forceTLS = true;
            wsPort = 443;
          } else {
            wsPort = 8082;
            forceTLS = false;
          }
        } catch (e) {
          wsHost = '10.177.37.191';
          wsPort = 8082;
          forceTLS = false;
        }
      }

      connectionOptions = {
        cluster: 'mt1',
        wsHost: wsHost,
        wsPort: wsPort,
        wssPort: wsPort,
        forceTLS: forceTLS,
        enabledTransports: ['ws', 'wss'],
      };
      activeConnection = `reverb:${wsHost}`;
    }

    const authUrl = `${API_BASE_URL}/broadcasting/auth`;

    const PusherClass = resolveConstructor(PusherConstructor, 'Pusher');
    const pusherClient = new PusherClass(appKey, {
      ...connectionOptions,
      disableStats: true,
      authorizer: (channel: any) => ({
        authorize: (socketId: string, callback: (error: any, authData?: any) => void) => {
          const token = useAuthStore.getState().token;
          fetch(authUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              ...(token ? { Authorization: `Bearer ${token}`, 'X-Session-Token': token } : {}),
            },
            body: JSON.stringify({
              socket_id: socketId,
              channel_name: channel.name,
              token: token,
            }),
          })
            .then(async (res) => {
              if (!res.ok) {
                const err = await res.text();
                throw new Error(`Broadcast Auth Error ${res.status}: ${err}`);
              }
              return res.json();
            })
            .then((data) => {
              callback(null, data);
            })
            .catch((error) => {
              console.warn('❌ [Echo Authorizer Failed]:', error);
              callback(error);
            });
        },
      }),
    });

    pusherClient.connection.bind('state_change', (states: any) => {
      console.log(`📡 [Reverb WebSocket State]: ${states.previous} -> ${states.current}`);
    });

    pusherClient.connection.bind('connected', () => {
      console.log(`🟢 [Reverb WebSocket Connected Successfully] (${activeConnection})`);
    });

    pusherClient.connection.bind('error', (err: any) => {
      console.warn(`🔴 [Reverb WebSocket Connection Error]:`, err);
    });

    const EchoClass = resolveConstructor(EchoConstructor, 'Echo');

    echoInstance = new EchoClass({
      broadcaster: isPusher ? 'pusher' : 'reverb',
      client: pusherClient,
      Pusher: PusherClass,
    });

    return echoInstance;
  } catch (err) {
    console.warn('⚠️ [Echo Init Error]:', err);
    // Safe dummy fallback channel to prevent unhandled exceptions
    return {
      join: () => ({
        here: () => ({ joining: () => ({ leaving: () => ({ error: () => ({}) }) }) }),
        listen: () => ({ listen: () => ({}) }),
      }),
      leave: () => {},
      disconnect: () => {},
    };
  }
}

export function disconnectEcho() {
  if (echoInstance) {
    try {
      echoInstance.disconnect();
    } catch (e) {}
    echoInstance = null;
  }
}
