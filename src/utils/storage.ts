import AsyncStorage from '@react-native-async-storage/async-storage';
import { StateStorage } from 'zustand/middleware';
import { Platform } from 'react-native';

// A broken storage backend means sessions silently vanish on reload; say so once instead of failing quietly
let hasWarnedStorageFailure = false;
const warnStorageFailure = (error: unknown) => {
  if (hasWarnedStorageFailure) return;
  hasWarnedStorageFailure = true;
  console.warn('⚠️ [Storage Error] Session will not survive a reload:', error);
};

export const appStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(name);
      }
      return await AsyncStorage.getItem(name);
    } catch (e) {
      warnStorageFailure(e);
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(name, value);
      }
      await AsyncStorage.setItem(name, value);
    } catch (e) {
      warnStorageFailure(e);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(name);
      }
      await AsyncStorage.removeItem(name);
    } catch (e) {
      warnStorageFailure(e);
    }
  },
};
