import * as SecureStore from 'expo-secure-store';

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };
const BASE = `${process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'}/api/v1`;
const REFRESH_KEY = 'mawthooq.refreshToken';

type Tokens = { accessToken: string; refreshToken: string };

export type Branch = {
  id: string;
  nameAr: string;
  address: string;
  verificationStatus: string;
  description: string | null;
  phone: string | null;
  whatsapp: string | null;
  openingHours: string | null;
};
export type Review = { id: string; rating: number; titleAr: string; contentAr: string | null };
export type Me = { id: string; email: string; nameAr: string | null };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const errorText = (e: unknown) =>
  e instanceof ApiError ? (e.status === 401 ? 'لازم تسجّل دخول الأول' : e.message) : 'تعذّر الاتصال بالسيرفر';

// الـ access token في الذاكرة فقط، والـ refresh token في SecureStore.
let accessToken: string | null = null;
let refreshing: Promise<void> | null = null;

async function raw<T>(path: string, method: string, body?: unknown, token?: string | null): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(res.status, data?.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function store(tokens: Tokens) {
  accessToken = tokens.accessToken;
  await SecureStore.setItemAsync(REFRESH_KEY, tokens.refreshToken);
}

/** refresh واحد مشترك: استخدام نفس الـ token مرتين بيلغي الجلسة على السيرفر. */
function refresh(): Promise<void> {
  refreshing ??= (async () => {
    const token = await SecureStore.getItemAsync(REFRESH_KEY);
    if (!token) throw new ApiError(401, 'Not signed in');
    try {
      await store(await raw<Tokens>('/auth/refresh', 'POST', { refreshToken: token }));
    } catch (e) {
      // نمسح الجلسة بس لو السيرفر رفضها، مش لو النت قطع.
      if (e instanceof ApiError && e.status === 401) await SecureStore.deleteItemAsync(REFRESH_KEY);
      throw e;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export const get = <T>(path: string) => raw<T>(path, 'GET');

export async function authed<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!accessToken) await refresh();
  const used = accessToken;
  try {
    return await raw<T>(path, method, body, used);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    if (accessToken === used) await refresh();
    return raw<T>(path, method, body, accessToken);
  }
}

export async function signIn(email: string, password: string) {
  await store(await raw<Tokens>('/auth/signin', 'POST', { email, password }));
}

export async function signUp(data: { email: string; password: string; nameAr: string; nameEn: string }) {
  await store(await raw<Tokens>('/auth/signup', 'POST', data));
}

export async function signOut() {
  try {
    await authed('/auth/signout', 'POST');
  } finally {
    accessToken = null;
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  }
}
