import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { AUTH_COOKIE, cookieOptions, signToken } from '../middleware/auth.js';
import { httpError } from '../middleware/error.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setSession(res, user) {
  res.cookie(AUTH_COOKIE, signToken(user._id), cookieOptions());
}

/** POST /api/auth/signup */
export async function signup(req, res) {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (name.length < 2) throw httpError(400, 'Please enter your name (at least 2 characters).');
  if (!EMAIL_RE.test(email)) throw httpError(400, 'Please enter a valid email address.');
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');

  if (await User.exists({ email })) throw httpError(409, 'An account with this email already exists.');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  setSession(res, user);
  res.status(201).json({ user: user.toPublic() });
}

/** POST /api/auth/signin */
export async function signin(req, res) {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!email || !password) throw httpError(400, 'Email and password are required.');

  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw httpError(401, 'Incorrect email or password.');

  setSession(res, user);
  res.json({ user: user.toPublic() });
}

/** POST /api/auth/logout */
export function logout(_req, res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(AUTH_COOKIE, options);
  res.json({ message: 'Signed out' });
}

/** GET /api/auth/me */
export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw httpError(401, 'Account not found. Please sign in again.');
  res.json({ user: user.toPublic() });
}
