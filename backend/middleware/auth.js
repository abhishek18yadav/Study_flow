import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE = 'studyflow_token';
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

// Fall back to a random per-process secret in development so the app still boots.
// Sessions will reset on every restart until JWT_SECRET is set.
const fallbackSecret = crypto.randomBytes(48).toString('hex');
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  return fallbackSecret;
}

/**
 * Cookie settings. SameSite=None + Secure lets the cookie work when the frontend
 * and API live on different domains (and inside embedded previews).
 * Set COOKIE_SECURE=false only for plain-http setups that are not localhost.
 */
export function cookieOptions() {
  const secure = process.env.COOKIE_SECURE !== 'false';
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
    maxAge: TOKEN_TTL_SECONDS * 1000,
  };
}

export function signToken(userId) {
  return jwt.sign({ id: String(userId) }, getSecret(), { expiresIn: TOKEN_TTL_SECONDS });
}

/** Protects routes: requires a valid JWT in the httpOnly cookie and sets req.userId. */
export function protect(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });

  try {
    const payload = jwt.verify(token, getSecret());
    req.userId = payload.id;
    return next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}
