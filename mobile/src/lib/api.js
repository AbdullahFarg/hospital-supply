import Constants from 'expo-constants';
import { demoApi } from '../demo/server';

// Offline demo build: data lives on the device and no server is needed.
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';

// A phone running the dev build reaches the API on the same computer that serves
// the app. Override with EXPO_PUBLIC_API_URL.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${devHost}:3000`;

let token = null;
let onUnauthorized = () => {};

export const setToken = (value) => {
  token = value;
};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export class ApiError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  if (DEMO) {
    try {
      return await demoApi(path, { method, body }, token);
    } catch (err) {
      if (err.status === 401 && token) onUnauthorized();
      throw new ApiError(err.code ?? 'internal_error', err.status ?? 500);
    }
  }
  let res;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    res = await fetch(API_URL + path, {
      method,
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network', 0);
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data.error ?? 'internal_error', res.status);
  }
  return data;
}
