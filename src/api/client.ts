import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';

function getApiBaseUrl(): string {
  // 1. Explicit env variable takes highest precedence (e.g. Cloudflare tunnel or fixed IP)
  if (process.env.EXPO_PUBLIC_API_URL) {
    const url = process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
    return url.endsWith('/api/v1') ? url : `${url}/api/v1`;
  }

  const port = process.env.EXPO_PUBLIC_API_PORT || '8001';

  // 2. Check Expo hostUri (only if on LAN, not when running via expo tunnel *.exp.direct)
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoClient?.hostUri;
  if (hostUri && !hostUri.includes('exp.direct')) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:${port}/api/v1`;
    }
  }

  // 3. Android emulator fallback
  if (Platform.OS === 'android' && !Constants.isDevice) {
    return `http://10.0.2.2:${port}/api/v1`;
  }

  // 4. Default LAN IP
  return `http://192.168.1.11:${port}/api/v1`;
}

export const API_BASE_URL = getApiBaseUrl();
export const API_HOST = API_BASE_URL;

// Base API client configured for Laravel 13 backend
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 10000,
});

// Inject transient bearer session token on every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers['X-Session-Token'] = token;
    }
    return config;
  },
  (error) => {
    console.warn('⚠️ [API Request Config Error]:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const data = error?.response?.data;
    const url = error?.config?.url;
    const msg = data?.message || error.message || 'Unknown network error';

    console.warn(`❌ [API Error ${status || 'NETWORK'}] ${url}:`, {
      message: msg,
      details: data,
      status: status,
      rawError: error,
    });

    const errorPayload = typeof data === 'object' && data !== null ? { ...data, status: status ?? error?.status } : error;
    return Promise.reject(errorPayload);
  }
);
