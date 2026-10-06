// Polyfills for React Native (Hermes) compatibility with isomorphic libraries
if (typeof globalThis !== 'undefined') {
  if (typeof (globalThis as any).self === 'undefined') {
    (globalThis as any).self = globalThis;
  }
  if (typeof (globalThis as any).window === 'undefined') {
    (globalThis as any).window = globalThis;
  }
  if (typeof (globalThis as any).document === 'undefined') {
    (globalThis as any).document = {
      createElement: () => ({
        setAttribute: () => {},
        style: {},
      }),
      addEventListener: () => {},
      removeEventListener: () => {},
      head: {},
      body: {},
      documentElement: {},
      getElementsByTagName: () => [],
      getElementById: () => null,
      querySelector: () => null,
    };
  }
  if (typeof (globalThis as any).navigator === 'undefined') {
    (globalThis as any).navigator = {
      onLine: true,
      userAgent: 'ReactNative',
    };
  }
}

// Global Uncaught Exception Handler for React Native
if ((globalThis as any).ErrorUtils) {
  const originalHandler = (globalThis as any).ErrorUtils.getGlobalHandler();
  (globalThis as any).ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
    console.error('🔥 [GLOBAL FATAL ERROR CAUGHT IN INDEX.TS]:', {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
      isFatal,
      raw: error,
    });
    if (originalHandler) {
      originalHandler(error, isFatal);
    }
  });
}

import { registerRootComponent } from 'expo';
import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
registerRootComponent(App);
