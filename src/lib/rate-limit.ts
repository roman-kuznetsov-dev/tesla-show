import { RateLimiterMemory } from 'rate-limiter-flexible';

// Сохраняем лимитеры в глобальном объекте, чтобы они не сбрасывались при перезагрузке модулей Next.js
const globalForRateLimit = globalThis as unknown as {
  leadLimiter: RateLimiterMemory | undefined;
  loginLimiter: RateLimiterMemory | undefined;
};

export const leadRateLimiter =
  globalForRateLimit.leadLimiter ??
  new RateLimiterMemory({ points: 5, duration: 60 });

export const loginRateLimiter =
  globalForRateLimit.loginLimiter ??
  new RateLimiterMemory({ points: 5, duration: 60 * 15 });

if (process.env.NODE_ENV !== 'production') {
  globalForRateLimit.leadLimiter = leadRateLimiter;
  globalForRateLimit.loginLimiter = loginRateLimiter;
}