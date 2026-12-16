import crypto from 'crypto';
import { config } from '../config.js';
import { AuditLog } from '../models/admin.model.js';
import { Notification } from '../models/operations.model.js';

function getEncryptionKey() {
  return crypto.createHash('sha256').update(String(config.jwtAccessSecret)).digest();
}

export function encryptSecret(plain) {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function maskSecret(plain) {
  const s = String(plain || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '******';
  return `${s.slice(0, 4)}****${s.slice(-4)}`;
}

export async function logAdminActivity({
  req,
  action,
  moduleName = 'Platform',
  targetType,
  targetId,
  restaurantId = null,
  description = '',
  previousValue = null,
  updatedValue = null,
  metadata = {},
}) {
  if (!req?.user?._id) return null;
  return AuditLog.create({
    actorId: req.user._id,
    actorName: req.user.name || 'Super Admin',
    actorRole: req.activeRole || 'SUPER_ADMIN',
    restaurantId: restaurantId || null,
    action,
    moduleName,
    description,
    targetType,
    targetId: String(targetId),
    ipAddress: req.headers['x-forwarded-for'] || req.ip || '127.0.0.1',
    deviceInfo: req.headers['user-agent']?.slice(0, 120) || 'Admin Web Portal',
    previousValue,
    updatedValue,
    metadata,
  });
}

export async function notifyRestaurantOwner({
  restaurantId,
  title,
  message,
  category = 'System',
  link = '/owner',
}) {
  if (!restaurantId) return null;
  try {
    return await Notification.create({ restaurantId, title, message, category, link });
  } catch {
    return null;
  }
}

export function computeDaysLeft(endDate) {
  if (!endDate) return 0;
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export function nextCode(prefix) {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = String(Date.now()).slice(-4);
  return `${prefix}-${ts}${rand}`;
}
