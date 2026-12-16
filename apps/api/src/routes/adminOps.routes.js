import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES, PLATFORM_TEAM_ROLES } from '@restaurant-ms/shared';
import { User, Membership } from '../models/auth.model.js';
import { Restaurant } from '../models/restaurant.model.js';
import {
  AuditLog,
  SupportTicket,
  SupportFaq,
  PlatformIntegration,
  MarketplaceApp,
  PlatformTeamMember,
  ContactInquiry,
  PlatformFeedback,
  PlatformSetting,
} from '../models/admin.model.js';
import { encryptSecret, maskSecret, logAdminActivity, notifyRestaurantOwner, nextCode } from '../utils/adminHelpers.js';

const router = express.Router();

// ==========================================
// MODULE 6: SUPPORT TICKETS, SLA & KNOWLEDGE BASE
// ==========================================
router.get('/support', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    const { status, priority, category, q, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (priority && priority !== 'All') filter.priority = priority;
    if (category && category !== 'All') filter.category = category;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ ticketNumber: rx }, { subject: rx }, { restaurantName: rx }, { ownerEmail: rx }];
    }
    const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
    const [tickets, total, faqs] = await Promise.all([
      SupportTicket.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      SupportTicket.countDocuments(filter),
      SupportFaq.find().sort({ createdAt: -1 }).lean(),
    ]);
    const stats = {
      total: await SupportTicket.countDocuments(),
      open: await SupportTicket.countDocuments({ status: { $in: ['New', 'Open', 'In Progress', 'Waiting for Customer'] } }),
      highPriority: await SupportTicket.countDocuments({ priority: { $in: ['High', 'Urgent'] }, status: { $nin: ['Resolved', 'Closed'] } }),
      resolved: await SupportTicket.countDocuments({ status: { $in: ['Resolved', 'Closed'] } }),
    };
    res.json({ tickets, total, faqs, stats });
  } catch (err) {
    next(err);
  }
});

router.post('/support', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    const { restaurantId, restaurantName, ownerName, ownerEmail, category, subject, description, priority, assignedAgent, slaHours } = req.body;
    if (!subject?.trim()) return res.status(400).json({ error: 'Subject is required' });
    let rName = restaurantName;
    if (!rName && restaurantId) {
      const r = await Restaurant.findById(restaurantId).lean();
      rName = r?.name;
    }
    const ticket = await SupportTicket.create({
      ticketNumber: nextCode('TKT'),
      restaurantId: restaurantId || null,
      restaurantName: rName || 'Platform Partner',
      ownerName: ownerName || '',
      ownerEmail: ownerEmail || '',
      category: category || 'Other',
      subject: subject.trim(),
      description: description || '',
      priority: priority || 'Medium',
      status: 'New',
      assignedAgent: assignedAgent || req.user.name,
      slaHours: Number(slaHours || (priority === 'Urgent' ? 4 : priority === 'High' ? 12 : 24)),
      messages: description ? [{ from: ownerName || 'Owner', text: description, isInternal: false }] : [],
    });
    await logAdminActivity({ req, action: 'support.create', moduleName: 'Support', targetType: 'SupportTicket', targetId: ticket._id, restaurantId, description: `Created ticket ${ticket.ticketNumber}: ${ticket.subject}` });
    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.post('/support/:id/reply', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    const { text, status, isInternal, attachmentName } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
    const prevStatus = ticket.status;
    if (text?.trim()) {
      ticket.messages.push({
        from: isInternal ? `${req.user.name} (Internal Note)` : req.user.name || 'Super Admin',
        text: text.trim(),
        isInternal: Boolean(isInternal),
        attachmentName: attachmentName || '',
      });
      if (!ticket.firstResponseAt && !isInternal) ticket.firstResponseAt = new Date();
    }
    if (status) {
      ticket.status = status;
      if (status === 'Resolved' || status === 'Closed') ticket.resolvedAt = new Date();
    } else if (!isInternal && ticket.status === 'New') {
      ticket.status = 'In Progress';
    }
    await ticket.save();

    if (!isInternal && ticket.restaurantId) {
      await notifyRestaurantOwner({
        restaurantId: ticket.restaurantId,
        category: 'System',
        title: `Support Update (${ticket.ticketNumber})`,
        message: status === 'Resolved' ? `Ticket "${ticket.subject}" has been marked Resolved.` : `New reply on "${ticket.subject}": ${String(text || '').slice(0, 80)}`,
        link: '/owner/settings',
      });
    }
    await logAdminActivity({ req, action: 'support.reply', moduleName: 'Support', targetType: 'SupportTicket', targetId: ticket._id, restaurantId: ticket.restaurantId, previousValue: { status: prevStatus }, updatedValue: { status: ticket.status }, description: `${isInternal ? 'Internal note' : 'Replied'} on ${ticket.ticketNumber}` });
    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.patch('/support/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    const { status, priority, assignedAgent, slaHours } = req.body;
    const existing = await SupportTicket.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Ticket not found' });
    const prev = { status: existing.status, priority: existing.priority, assignedAgent: existing.assignedAgent };
    if (status) {
      existing.status = status;
      if (status === 'Resolved' || status === 'Closed') existing.resolvedAt = new Date();
      if (status === 'Open' || status === 'In Progress') existing.resolvedAt = null;
    }
    if (priority) existing.priority = priority;
    if (assignedAgent !== undefined) existing.assignedAgent = assignedAgent;
    if (slaHours) existing.slaHours = Number(slaHours);
    await existing.save();

    if (status && existing.restaurantId && ['Resolved', 'Closed', 'Open'].includes(status)) {
      await notifyRestaurantOwner({
        restaurantId: existing.restaurantId,
        title: `Support Ticket ${existing.ticketNumber} ${status}`,
        message: `Ticket "${existing.subject}" status changed to ${status}.`,
        link: '/owner/settings',
      });
    }
    await logAdminActivity({ req, action: 'support.update', moduleName: 'Support', targetType: 'SupportTicket', targetId: existing._id, restaurantId: existing.restaurantId, previousValue: prev, updatedValue: { status: existing.status, priority: existing.priority, assignedAgent: existing.assignedAgent }, description: `Updated ticket ${existing.ticketNumber}` });
    res.json({ ticket: existing });
  } catch (err) {
    next(err);
  }
});

router.post('/support-faqs', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    const { category, question, answer, isSavedResponse } = req.body;
    if (!question?.trim() || !answer?.trim()) return res.status(400).json({ error: 'Question and answer required' });
    const faq = await SupportFaq.create({ category: category || 'General', question: question.trim(), answer: answer.trim(), isSavedResponse: Boolean(isSavedResponse) });
    res.status(201).json({ faq });
  } catch (err) {
    next(err);
  }
});

router.delete('/support-faqs/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SUPPORT), async (req, res, next) => {
  try {
    await SupportFaq.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 8: INTEGRATIONS & API CREDENTIALS
// ==========================================
router.get('/integrations', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_INTEGRATIONS), async (req, res, next) => {
  try {
    const filter = req.query.category && req.query.category !== 'All' ? { category: req.query.category } : {};
    const integrations = await PlatformIntegration.find(filter).select('-apiKeyEncrypted').sort({ category: 1, name: 1 }).lean();
    res.json({ integrations });
  } catch (err) {
    next(err);
  }
});

router.post('/integrations', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_INTEGRATIONS), async (req, res, next) => {
  try {
    const { key, name, category, mode, apiKey, webhookUrl, enabled } = req.body;
    if (!key?.trim() || !name?.trim()) return res.status(400).json({ error: 'Integration key and name required' });
    const update = {
      name: name.trim(),
      category: category || 'Payment',
      mode: mode || 'Test',
      webhookUrl: webhookUrl || '',
      enabled: Boolean(enabled),
      status: enabled ? 'Connected' : 'Disconnected',
    };
    if (apiKey?.trim()) {
      update.apiKeyEncrypted = encryptSecret(apiKey.trim());
      update.apiKeyMasked = maskSecret(apiKey.trim());
    }
    const item = await PlatformIntegration.findOneAndUpdate(
      { key: key.trim().toLowerCase() },
      { ...update, key: key.trim().toLowerCase() },
      { upsert: true, new: true }
    ).select('-apiKeyEncrypted');
    await logAdminActivity({ req, action: 'integration.upsert', moduleName: 'Integrations', targetType: 'PlatformIntegration', targetId: item._id, description: `Configured integration ${item.name} (${item.mode})` });
    res.json({ integration: item });
  } catch (err) {
    next(err);
  }
});

router.put('/integrations/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_INTEGRATIONS), async (req, res, next) => {
  try {
    const { mode, enabled, apiKey, webhookUrl, configJson } = req.body;
    const item = await PlatformIntegration.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Integration not found' });
    const prev = { mode: item.mode, enabled: item.enabled, status: item.status };
    if (mode) item.mode = mode;
    if (enabled !== undefined) {
      item.enabled = Boolean(enabled);
      item.status = item.enabled ? 'Connected' : 'Disconnected';
    }
    if (webhookUrl !== undefined) item.webhookUrl = webhookUrl;
    if (configJson) item.configJson = configJson;
    if (apiKey?.trim()) {
      item.apiKeyEncrypted = encryptSecret(apiKey.trim());
      item.apiKeyMasked = maskSecret(apiKey.trim());
    }
    await item.save();
    await logAdminActivity({ req, action: 'integration.update', moduleName: 'Integrations', targetType: 'PlatformIntegration', targetId: item._id, previousValue: prev, updatedValue: { mode: item.mode, enabled: item.enabled }, description: `Updated ${item.name}` });
    const safe = await PlatformIntegration.findById(item._id).select('-apiKeyEncrypted').lean();
    res.json({ integration: safe });
  } catch (err) {
    next(err);
  }
});

router.post('/integrations/:id/test', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_INTEGRATIONS), async (req, res, next) => {
  try {
    const item = await PlatformIntegration.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Integration not found' });
    item.lastTestedAt = new Date();
    item.usageCount += 1;
    const ok = Boolean(item.apiKeyMasked || item.webhookUrl);
    item.status = ok ? 'Connected' : 'Error';
    if (!ok) {
      item.errorLogs.push({ message: 'Missing API key or webhook URL during connection test.' });
    }
    await item.save();
    await logAdminActivity({ req, action: 'integration.test', moduleName: 'Integrations', targetType: 'PlatformIntegration', targetId: item._id, description: `Tested connection for ${item.name}: ${ok ? 'OK' : 'Failed'}` });
    res.json({ ok, integration: await PlatformIntegration.findById(item._id).select('-apiKeyEncrypted').lean() });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 9: APPS MARKETPLACE
// ==========================================
router.get('/apps', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_APPS), async (req, res, next) => {
  try {
    const { category, q } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (q) filter.name = { $regex: String(q).trim(), $options: 'i' };
    const apps = await MarketplaceApp.find(filter).sort({ featured: -1, installsCount: -1 }).lean();
    res.json({ apps });
  } catch (err) {
    next(err);
  }
});

router.post('/apps', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_APPS), async (req, res, next) => {
  try {
    const { name, category, description, version, compatibility, pricePaise, isFree, featured, popular } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'App name required' });
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const app = await MarketplaceApp.create({
      slug: `${slug}-${String(Date.now()).slice(-3)}`,
      name: name.trim(),
      category: category || 'Online Ordering',
      description: description || '',
      logo: name.trim().slice(0, 2).toUpperCase(),
      version: version || 'v1.0.0',
      compatibility: compatibility || 'RMS v2.4+',
      pricePaise: isFree ? 0 : Number(pricePaise || 0),
      isFree: Boolean(isFree ?? true),
      featured: Boolean(featured),
      popular: Boolean(popular),
      status: 'Enabled',
      isPublished: true,
    });
    await logAdminActivity({ req, action: 'app.create', moduleName: 'Apps', targetType: 'MarketplaceApp', targetId: app._id, description: `Added app ${app.name}` });
    res.status(201).json({ app });
  } catch (err) {
    next(err);
  }
});

router.patch('/apps/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_APPS), async (req, res, next) => {
  try {
    const item = await MarketplaceApp.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'App not found' });
    const fields = ['name', 'category', 'description', 'version', 'compatibility', 'pricePaise', 'isFree', 'featured', 'popular', 'isPublished', 'status'];
    for (const f of fields) {
      if (req.body[f] !== undefined) item[f] = req.body[f];
    }
    await item.save();
    await logAdminActivity({ req, action: 'app.update', moduleName: 'Apps', targetType: 'MarketplaceApp', targetId: item._id, description: `Updated app ${item.name} (${item.status})` });
    res.json({ app: item });
  } catch (err) {
    next(err);
  }
});

router.patch('/apps/:id/toggle', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_APPS), async (req, res, next) => {
  try {
    const item = await MarketplaceApp.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'App not found' });
    const prevStatus = item.status;
    item.status = item.status === 'Disabled' ? 'Enabled' : 'Disabled';
    await item.save();
    await logAdminActivity({ req, action: 'app.toggle', moduleName: 'Apps', targetType: 'MarketplaceApp', targetId: item._id, previousValue: { status: prevStatus }, updatedValue: { status: item.status }, description: `Toggled ${item.name} to ${item.status}` });
    const apps = await MarketplaceApp.find().sort({ featured: -1, installsCount: -1 }).lean();
    res.json({ app: item, apps });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 10: PLATFORM TEAM & RBAC
// ==========================================
router.get('/users', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TEAM), async (req, res, next) => {
  try {
    const { q, role } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }, { department: rx }];
    }
    const members = await PlatformTeamMember.find(filter).sort({ createdAt: -1 }).lean();
    const recentLogs = await AuditLog.find({ moduleName: { $in: ['Platform Team', 'Auth', 'Restaurants', 'Payments', 'Plans', 'Support'] } })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ users: members, recentLogs, availableRoles: PLATFORM_TEAM_ROLES });
  } catch (err) {
    next(err);
  }
});

router.post('/users', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TEAM), async (req, res, next) => {
  try {
    const { name, email, phone, department, role, password, mfaEnabled, permissions } = req.body;
    if (!name?.trim() || !email?.trim() || !PLATFORM_TEAM_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Valid name, email, and Platform role required' });
    }
    const cleanEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      const passwordHash = await bcrypt.hash(password || 'Admin@1234', 12);
      user = await User.create({
        name: name.trim(),
        email: cleanEmail,
        mobile: phone || '',
        passwordHash,
        emailVerified: true,
        mfaEnabled: Boolean(mfaEnabled ?? true),
        mfaSecret: '123456',
        isActive: true,
      });
    }
    await Membership.findOneAndUpdate(
      { userId: user._id, restaurantId: null },
      { userId: user._id, restaurantId: null, role, customPermissions: Array.isArray(permissions) ? permissions : [], isActive: true },
      { upsert: true, new: true }
    );
    const member = await PlatformTeamMember.findOneAndUpdate(
      { userId: user._id },
      {
        userId: user._id,
        name: name.trim(),
        email: cleanEmail,
        phone: phone || '',
        department: department || 'Operations',
        role,
        permissions: Array.isArray(permissions) ? permissions : [],
        isActive: true,
        isArchived: false,
        status: req.body.status || 'Invited',
        twoFactorMethod: req.body.twoFactorMethod || 'Email',
        hasBackupCodes: Boolean(req.body.hasBackupCodes ?? false),
        invitedAt: new Date(),
        mfaEnabled: Boolean(mfaEnabled ?? true),
      },
      { upsert: true, new: true }
    );
    await logAdminActivity({ req, action: 'team.create', moduleName: 'Platform Team', targetType: 'PlatformTeamMember', targetId: member._id, description: `Added team member ${member.name} as ${member.role}` });
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TEAM), async (req, res, next) => {
  try {
    const member = await PlatformTeamMember.findById(req.params.id);
    if (!member) return res.status(404).json({ error: 'Team member not found' });
    const prev = { role: member.role, isActive: member.isActive, department: member.department };
    const { name, phone, department, role, permissions, isActive, isArchived, status, twoFactorMethod, hasBackupCodes, mfaEnabled, attendanceStatus, resetPassword, addTask } = req.body;
    if (name) member.name = name.trim();
    if (phone !== undefined) member.phone = phone;
    if (department) member.department = department;
    if (role && PLATFORM_TEAM_ROLES.includes(role)) member.role = role;
    if (Array.isArray(permissions)) member.permissions = permissions;
    if (isArchived !== undefined) {
      member.isArchived = Boolean(isArchived);
      member.isActive = !member.isArchived;
      member.status = member.isArchived ? 'Archived' : 'Active';
    }
    if (status) member.status = status;
    if (twoFactorMethod) member.twoFactorMethod = twoFactorMethod;
    if (hasBackupCodes !== undefined) member.hasBackupCodes = Boolean(hasBackupCodes);
    if (isActive !== undefined) member.isActive = Boolean(isActive);
    if (mfaEnabled !== undefined) member.mfaEnabled = Boolean(mfaEnabled);
    if (attendanceStatus) member.attendanceStatus = attendanceStatus;
    if (addTask?.title) member.tasksAssigned.push({ title: addTask.title, status: 'Open', due: addTask.due || 'This Week' });
    await member.save();

    const userUpdate = { isActive: member.isActive, mfaEnabled: member.mfaEnabled };
    if (resetPassword?.trim()) userUpdate.passwordHash = await bcrypt.hash(resetPassword.trim(), 12);
    await User.findByIdAndUpdate(member.userId, userUpdate);
    await Membership.findOneAndUpdate(
      { userId: member.userId, restaurantId: null },
      { role: member.role, customPermissions: member.permissions, isActive: member.isActive }
    );

    await logAdminActivity({ req, action: resetPassword ? 'team.password_reset' : 'team.update', moduleName: 'Platform Team', targetType: 'PlatformTeamMember', targetId: member._id, previousValue: prev, updatedValue: { role: member.role, isActive: member.isActive }, description: `Updated team member ${member.name}` });
    res.json({ member });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TEAM), async (req, res, next) => {
  try {
    const member = await PlatformTeamMember.findById(req.params.id);
    if (!member) return res.status(404).json({ error: 'Team member not found' });
    if (String(member.userId) === String(req.user._id)) {
      return res.status(400).json({ error: 'Cannot remove your own active Super Admin account' });
    }
    member.isActive = false;
    await member.save();
    await User.findByIdAndUpdate(member.userId, { isActive: false });
    await Membership.updateMany({ userId: member.userId }, { isActive: false });
    await logAdminActivity({ req, action: 'team.deactivate', moduleName: 'Platform Team', targetType: 'PlatformTeamMember', targetId: member._id, description: `Archived team member ${member.name}` });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/resend-invite', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TEAM), async (req, res, next) => {
  try {
    const member = await PlatformTeamMember.findByIdAndUpdate(
      req.params.id,
      { invitedAt: new Date(), status: 'Invited' },
      { new: true }
    );
    if (!member) return res.status(404).json({ error: 'Team member not found' });
    await logAdminActivity({ req, action: 'team.resend_invite', moduleName: 'Platform Team', targetType: 'PlatformTeamMember', targetId: member._id, description: `Resent invite to ${member.email}` });
    res.json({ member });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 11: CONTACT US INQUIRIES
// ==========================================
router.get('/contact', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_CONTACT), async (req, res, next) => {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }, { restaurantName: rx }, { subject: rx }];
    }
    const contacts = await ContactInquiry.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ contacts });
  } catch (err) {
    next(err);
  }
});

router.patch('/contact/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_CONTACT), async (req, res, next) => {
  try {
    const inquiry = await ContactInquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    const { status, assignedTo, internalNote, replyText, followUpDate } = req.body;
    if (status) inquiry.status = status;
    if (assignedTo !== undefined) inquiry.assignedTo = assignedTo;
    if (followUpDate !== undefined) inquiry.followUpDate = followUpDate;
    if (internalNote?.trim()) inquiry.internalNotes.push({ note: internalNote.trim(), by: req.user.name });
    if (replyText?.trim()) {
      inquiry.replies.push({ text: replyText.trim(), by: req.user.name });
      inquiry.status = status || 'Responded';
    }
    await inquiry.save();
    await logAdminActivity({ req, action: 'contact.update', moduleName: 'Contact Us', targetType: 'ContactInquiry', targetId: inquiry._id, description: `Updated inquiry from ${inquiry.name} (${inquiry.status})` });
    res.json({ contact: inquiry });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 12: PLATFORM FEEDBACK & ANALYTICS
// ==========================================
router.get('/feedback', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_FEEDBACK), async (req, res, next) => {
  try {
    const { category, status, q } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ userName: rx }, { restaurantName: rx }, { comment: rx }];
    }
    const [feedback, all] = await Promise.all([
      PlatformFeedback.find(filter).sort({ createdAt: -1 }).lean(),
      PlatformFeedback.find().lean(),
    ]);
    const total = all.length || 1;
    const avgRating = Number((all.reduce((s, f) => s + Number(f.rating || 5), 0) / total).toFixed(1));
    const positivePct = Math.round((all.filter((f) => f.rating >= 4 || f.category === 'Positive').length / total) * 100);
    const negativePct = Math.round((all.filter((f) => f.rating <= 2 || f.category === 'Negative' || f.category === 'Bug Report').length / total) * 100);
    const featureCount = all.filter((f) => f.category === 'Feature Request').length;
    res.json({ feedback, analytics: { total: all.length, avgRating, positivePct, negativePct, featureCount } });
  } catch (err) {
    next(err);
  }
});

router.patch('/feedback/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_FEEDBACK), async (req, res, next) => {
  try {
    const item = await PlatformFeedback.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Feedback not found' });
    const { status, assignedTo, reply } = req.body;
    if (status) item.status = status;
    if (assignedTo !== undefined) item.assignedTo = assignedTo;
    if (reply !== undefined) item.reply = reply;
    await item.save();
    await logAdminActivity({ req, action: 'feedback.update', moduleName: 'Feedback', targetType: 'PlatformFeedback', targetId: item._id, description: `Updated feedback from ${item.restaurantName} (${item.status})` });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback/:id/convert-ticket', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_FEEDBACK), async (req, res, next) => {
  try {
    const fb = await PlatformFeedback.findById(req.params.id);
    if (!fb) return res.status(404).json({ error: 'Feedback not found' });
    if (fb.convertedTicketId) return res.status(400).json({ error: `Already converted to ${fb.convertedTicketId}` });
    const rest = await Restaurant.findOne({ name: fb.restaurantName }).lean();
    const ticket = await SupportTicket.create({
      ticketNumber: nextCode('TKT'),
      restaurantId: rest?._id || null,
      restaurantName: fb.restaurantName || 'Platform User',
      ownerName: fb.userName,
      ownerEmail: fb.email,
      category: fb.category === 'Bug Report' ? 'KDS / Orders' : 'Other',
      subject: `[Feedback] ${fb.category}: ${fb.comment.slice(0, 50)}`,
      description: fb.comment,
      priority: fb.rating <= 2 ? 'High' : 'Medium',
      status: 'Open',
      assignedAgent: req.user.name || 'Support Team',
      messages: [{ from: fb.userName, text: fb.comment, isInternal: false }],
    });
    fb.convertedTicketId = ticket.ticketNumber;
    fb.status = 'Reviewed';
    await fb.save();
    await logAdminActivity({ req, action: 'feedback.convert_ticket', moduleName: 'Feedback', targetType: 'SupportTicket', targetId: ticket._id, description: `Converted feedback into ticket ${ticket.ticketNumber}` });
    res.json({ item: fb, ticket });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// GLOBAL SETTINGS
// ==========================================
router.get('/settings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SETTINGS), async (_req, res, next) => {
  try {
    let settings = await PlatformSetting.findOne({ key: 'global' }).lean();
    if (!settings) settings = await PlatformSetting.create({ key: 'global', cuisines: ['Indian', 'Italian', 'Chinese', 'Continental', 'Cafe'], categories: ['Fine Dining', 'Casual Dining', 'Fast Casual', 'Cafe'] });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_SETTINGS), async (req, res, next) => {
  try {
    const prev = await PlatformSetting.findOne({ key: 'global' }).lean();
    const settings = await PlatformSetting.findOneAndUpdate({ key: 'global' }, { ...req.body, key: 'global' }, { upsert: true, new: true }).lean();
    await logAdminActivity({ req, action: 'settings.update', moduleName: 'Settings', targetType: 'PlatformSetting', targetId: settings._id, previousValue: prev, updatedValue: settings, description: 'Updated global platform settings' });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

export default router;
