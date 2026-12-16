import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User, Membership } from '../models/auth.model.js';
import { hasPermission, ROLES, PLATFORM_TEAM_ROLES } from '@restaurant-ms/shared';

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.accessToken || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    const payload = jwt.verify(token, config.jwtAccessSecret);
    const user = await User.findById(payload.sub).select('-passwordHash -mfaSecret');
    if (!user || !user.isActive) return res.status(401).json({ error: 'Account inactive' });
    req.user = user;
    req.memberships = await Membership.find({ userId: user._id, isActive: true }).lean();
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function resolveTenantScope(req, res, next) {
  const reqRestId = req.headers['x-restaurant-id'] || req.query.restaurantId;
  const platformMembership = req.memberships.find((m) => PLATFORM_TEAM_ROLES.includes(m.role));
  if (platformMembership) {
    req.activeRole = platformMembership.role;
    req.activeCustomPermissions = platformMembership.customPermissions || [];
    req.tenantScope = { restaurantId: reqRestId || null };
    return next();
  }
  const matched = reqRestId
    ? req.memberships.find((m) => String(m.restaurantId) === String(reqRestId))
    : req.memberships[0];
  if (reqRestId && !matched) return res.status(403).json({ error: 'Cross-restaurant access forbidden' });
  req.activeRole = matched?.role || ROLES.CUSTOMER;
  req.activeCustomPermissions = matched?.customPermissions || [];
  req.tenantScope = { restaurantId: matched?.restaurantId || null };
  next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!hasPermission(req.activeRole, permission, req.activeCustomPermissions)) {
      return res.status(403).json({ error: `Forbidden: missing ${permission}` });
    }
    next();
  };
}
