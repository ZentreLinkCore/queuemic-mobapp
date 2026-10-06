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

export function getEcho(): any {
  if (echoInstance) return echoInstance;

  try {
    const appKey = process.env.EXPO_PUBLIC_REVERB_APP_KEY || 'hspbysq06uer8o1okops';
    
    // 1. Explicit Reverb Host / URL takes highest precedence
    let wsHost = process.env.EXPO_PUBLIC_REVERB_HOST || '';
    let wsPort = Number(process.env.EXPO_PUBLIC_REVERB_PORT || '8080');
    let forceTLS = false;

    if (process.env.EXPO_PUBLIC_REVERB_HOST) {
      wsHost = process.env.EXPO_PUBLIC_REVERB_HOST.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (wsHost.includes('trycloudflare.com') || process.env.EXPO_PUBLIC_REVERB_SCHEME === 'https') {
        forceTLS = true;
        wsPort = 443;
      }
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      // On Web browser, connect directly to local Reverb instance
      wsHost = window.location.hostname || 'localhost';
      wsPort = 8080;
      forceTLS = false;
    } else {
      // Default to LAN IP or local IP for Reverb on port 8080
      wsHost = '10.177.37.191';
      wsPort = 8080;
      forceTLS = false;
    }

    const authUrl = `${API_BASE_URL}/broadcasting/auth`;

    const PusherClass = resolveConstructor(PusherConstructor, 'Pusher');
    const pusherClient = new PusherClass(appKey, {
      cluster: 'mt1',
      wsHost: wsHost,
      wsPort: wsPort,
      wssPort: wsPort,
      forceTLS: forceTLS,
      disableStats: true,
      enabledTransports: ['ws', 'wss'],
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

    pusherClient.connection.bind('error', (err: any) => {
      console.warn(`🔴 [Reverb WebSocket Connection Error]:`, err);
    });

    const EchoClass = resolveConstructor(EchoConstructor, 'Echo');

    echoInstance = new EchoClass({
      broadcaster: 'reverb',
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
