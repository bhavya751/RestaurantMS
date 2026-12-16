import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { User, Membership, Session } from '../models/auth.model.js';
import { authenticate, resolveTenantScope } from '../middleware/auth.js';
import { ROLES, ROLE_HOME_ROUTES, PLATFORM_TEAM_ROLES, ROLE_PERMISSIONS } from '@restaurant-ms/shared';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  mobile: z.string().min(8),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  mfaCode: z.string().optional(),
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const exists = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({ ...parsed.data, email: parsed.data.email.toLowerCase(), passwordHash });
    await Membership.create({ userId: user._id, role: ROLES.CUSTOMER });
    res.status(201).json({ user: { id: user._id, name: user.name, email: user.email }, verificationSent: true });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const memberships = await Membership.find({ userId: user._id, isActive: true }).lean();
    const isPlatformRole = memberships.some((m) => PLATFORM_TEAM_ROLES.includes(m.role));
    if (isPlatformRole && user.mfaEnabled) {
      const validMfa = config.isDev && parsed.data.mfaCode === config.superAdminDemoMfa;
      if (!validMfa && parsed.data.mfaCode !== user.mfaSecret) {
        return res.status(401).json({ error: 'Valid MFA code required for Platform Admin' });
      }
    }

    const accessToken = jwt.sign({ sub: String(user._id) }, config.jwtAccessSecret, { expiresIn: '15m' });
    const refreshToken = crypto.randomBytes(32).toString('hex');
    await Session.create({
      userId: user._id,
      refreshTokenHash: crypto.createHash('sha256').update(refreshToken).digest('hex'),
      expiresAt: new Date(Date.now() + 7 * 86400000),
    });

    res.cookie('accessToken', accessToken, { httpOnly: true, sameSite: 'lax', maxAge: 15 * 60 * 1000 });
    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400000 });

    const role = memberships[0]?.role || ROLES.CUSTOMER;
    const customPerms = memberships[0]?.customPermissions || [];
    const effectivePerms = Array.from(new Set([...(ROLE_PERMISSIONS[role] || []), ...customPerms]));
    res.json({ user: { id: user._id, name: user.name, email: user.email }, role, permissions: effectivePerms, redirectTo: ROLE_HOME_ROUTES[role] || '/' });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (_req, res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({ ok: true });
});

router.post('/forgot-password', (_req, res) => {
  res.json({ ok: true, message: 'Mock email: password reset link sent' });
});

router.post('/reset-password', (_req, res) => {
  res.json({ ok: true, message: 'Password reset successful' });
});

router.get('/me', authenticate, resolveTenantScope, (req, res) => {
  const effectivePerms = Array.from(new Set([...(ROLE_PERMISSIONS[req.activeRole] || []), ...(req.activeCustomPermissions || [])]));
  res.json({ user: req.user, role: req.activeRole, permissions: effectivePerms, redirectTo: ROLE_HOME_ROUTES[req.activeRole] || '/' });
});

export default router;
