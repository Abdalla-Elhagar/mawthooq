import { validateEnv } from './env.js';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('validateEnv', () => {
  it('applies defaults in development', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.JWT_ACCESS_EXPIRES_IN).toBe('15m');
  });

  it('rejects short or missing secrets', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'short' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv({ DATABASE_URL: base.DATABASE_URL })).toThrow(/Invalid environment/);
  });

  it('rejects identical access and refresh secrets', () => {
    expect(() => validateEnv({ ...base, JWT_REFRESH_SECRET: base.JWT_ACCESS_SECRET })).toThrow(/must differ/);
  });

  it('is strict in production', () => {
    const prod = { ...base, NODE_ENV: 'production' };
    expect(() => validateEnv(prod)).toThrow(/CORS_ORIGINS/);
    expect(() => validateEnv({ ...prod, CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
    expect(() =>
      validateEnv({ ...prod, JWT_ACCESS_SECRET: 'change-me-'.padEnd(40, 'x'), CORS_ORIGINS: 'https://a.com' }),
    ).toThrow(/change-me/);
    expect(validateEnv({ ...prod, CORS_ORIGINS: 'https://a.com' }).NODE_ENV).toBe('production');
  });
});
