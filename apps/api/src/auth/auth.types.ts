export type AccessTokenPayload = {
  sub: string;
  role: string | null;
  type: 'access';
};

export type RefreshTokenPayload = {
  sub: string;
  jti: string;
  type: 'refresh';
};

/** المستخدم الحالي بعد التحقق من الـ access token. */
export type AuthUser = {
  id: string;
  role: string | null;
};

export type AuthenticatedRequest = {
  user?: AuthUser;
  headers: Record<string, string | string[] | undefined>;
};
