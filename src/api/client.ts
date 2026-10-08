import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';

export function getApiBaseUrl(): string {
  const port = process.env.EXPO_PUBLIC_API_PORT || '8000';

  // 1. Explicit custom URL (e.g. Laravel Cloud, Cloudflare tunnel, ngrok, production API)
  if (process.env.EXPO_PUBLIC_API_URL) {
    let url = process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    // Only append port if it's an IP address without port or localhost without port (not a full domain or https url)
    if (!url.match(/:\d+$/) && !url.startsWith('https://') && !url.includes('.') && !url.includes('localhost')) {
      url = `${url}:${port}`;
    }
    return url.endsWith('/api/v1') ? url : `${url}/api/v1`;
  }

  // 2. Web browser environment
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:${port}/api/v1`;
  }

  // 3. Dynamic Expo hostUri (automatically matches the exact IP the phone used to download Expo bundle)
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoClient?.hostUri;
  if (hostUri && !hostUri.includes('exp.direct')) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:${port}/api/v1`;
    }
  }

  // 4. Android emulator fallback
  if (Platform.OS === 'android' && !Constants.isDevice) {
    return `http://10.0.2.2:${port}/api/v1`;
  }

  // 5. Fallback default
  return `http://10.177.37.191:${port}/api/v1`;
}

export const API_BASE_URL = getApiBaseUrl();
export const API_HOST = API_BASE_URL;

console.log('🚀 [API Config Initialized]: baseURL =', API_BASE_URL);

// Base API client configured for Laravel 13 backend
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 20000,
});

// Inject transient bearer session token and dynamic baseURL on every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl();
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers['X-Session-Token'] = token;
    }
    const fullUrl = config.baseURL ? `${config.baseURL.replace(/\/+$/, '')}/${(config.url || '').replace(/^\/+/, '')}` : config.url;
    console.log(`🌐 [API Request -> ${config.method?.toUpperCase()}]: ${fullUrl}`);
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
