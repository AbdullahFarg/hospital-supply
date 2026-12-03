// SecureStore does not exist on web, so the web build falls back to localStorage.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

export const storage = {
  get: async (key) => (web ? globalThis.localStorage?.getItem(key) : SecureStore.getItemAsync(key)),
  set: async (key, value) =>
    web ? globalThis.localStorage?.setItem(key, value) : SecureStore.setItemAsync(key, value),
  remove: async (key) =>
    web ? globalThis.localStorage?.removeItem(key) : SecureStore.deleteItemAsync(key),
};
