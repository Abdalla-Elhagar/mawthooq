export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export type Category = {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  parentId: string | null;
  icon?: string | null;
  description?: string | null;
};

export type Business = {
  id: string;
  nameAr: string;
  nameEn: string;
  categoryId: string | null;
  status: string;
  trustScore: number;
  verificationStatus: "pending" | "verified" | "suspended" | "revoked" | "expired" | "under_review";
  branchesCount: number;
  category?: Category | null;
};

export type Me = { id: string; email: string; nameAr: string | null; nameEn: string | null; role: string | null };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const TOKEN_KEY = "mawthooq.tokens";
const AUTH_EVENT = "mawthooq:auth";
type Tokens = { accessToken: string; refreshToken: string };

export const tokenStore = {
  get(): Tokens | null {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      return raw ? (JSON.parse(raw) as Tokens) : null;
    } catch {
      return null;
    }
  },
  set(tokens: Tokens) {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
    window.dispatchEvent(new Event(AUTH_EVENT));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event(AUTH_EVENT));
  },
  subscribe(onChange: () => void) {
    window.addEventListener(AUTH_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(AUTH_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  },
};

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join(", ") : (body.message ?? message);
    } catch {}
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export const api = {
  categories: () => request<Category[]>("/api/v1/categories"),
  businesses: (limit = 100) => request<Business[]>(`/api/v1/businesses?limit=${limit}`),
  signin: (email: string, password: string) =>
    request<Tokens>("/api/v1/auth/signin", { method: "POST", body: JSON.stringify({ email, password }) }),
  signup: (data: { email: string; password: string; nameAr: string; nameEn: string }) =>
    request<Tokens>("/api/v1/auth/signup", { method: "POST", body: JSON.stringify(data) }),
};

// refresh واحد مشترك: طلبين متوازيين بنفس الـ refresh token الـ API هيعتبرهم إعادة استخدام ويلغي الجلسة.
let refreshing: Promise<Tokens> | null = null;
function refreshTokens(refreshToken: string): Promise<Tokens> {
  refreshing ??= request<Tokens>("/api/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  }).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** طلب محمي: لو الـ access token انتهى بيجدد بالـ refresh token مرة واحدة ويعيد المحاولة. */
export async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  const tokens = tokenStore.get();
  if (!tokens) throw new ApiError(401, "Not signed in");
  try {
    return await request<T>(path, init, tokens.accessToken);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    try {
      const current = tokenStore.get();
      // لو طلب تاني جدد بالفعل، استخدم الـ tokens الجديدة.
      const fresh =
        current && current.refreshToken !== tokens.refreshToken ? current : await refreshTokens(tokens.refreshToken);
      tokenStore.set(fresh);
      return await request<T>(path, init, fresh.accessToken);
    } catch {
      tokenStore.clear();
      throw new ApiError(401, "Session expired");
    }
  }
}

export const fetchMe = () => authed<Me>("/api/v1/auth/me");
export const signout = async () => {
  try {
    await authed("/api/v1/auth/signout", { method: "POST" });
  } finally {
    tokenStore.clear();
  }
};

export type Place = { id: string; nameAr: string; nameEn: string };

export type Branch = {
  id: string;
  businessId: string;
  nameAr: string;
  nameEn: string;
  address: string;
  latitude: string;
  longitude: string;
  verificationStatus: Business["verificationStatus"];
  verificationScore?: string | number | null;
  verificationExpires: string | null;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  openingHours?: string | null;
  averageRating?: number | null;
  reviewsCount?: number;
  isOpenNow?: boolean | null;
  distanceKm?: number | null;
  business?: {
    id: string;
    nameAr: string;
    nameEn: string;
    trustScore?: string | number;
    category?: { id: string; nameAr: string; nameEn: string; slug: string; icon?: string | null } | null;
  };
  governorate?: Place | null;
  city?: Place | null;
  area?: Place | null;
  branchMedia?: Array<{ id: string; url: string; type: string }>;
  latestInspection?: {
    id: string;
    overallScore: string | number;
    submittedAt: string | null;
    template?: { nameAr: string; nameEn: string } | null;
  } | null;
};

export type Review = {
  id: string;
  rating: number;
  titleAr: string;
  contentAr: string | null;
  createdAt: string;
  isVerified?: boolean;
  helpfulCount?: number;
  customer: { nameAr: string | null };
  replies: Array<{ id: string; contentAr: string }>;
};

export const get = <T,>(path: string) => request<T>(`/api/v1${path}`);
export const post = <T,>(path: string, body: unknown) =>
  request<T>(`/api/v1${path}`, { method: "POST", body: JSON.stringify(body) });
export const authedSend = <T,>(method: "POST" | "PATCH", path: string, body: unknown) =>
  authed<T>(`/api/v1${path}`, { method, body: JSON.stringify(body) });
export const errorText = (e: unknown) =>
  e instanceof ApiError ? (e.status === 401 ? "لازم تسجّل دخول الأول" : e.message) : "تعذّر الاتصال بالسيرفر";
