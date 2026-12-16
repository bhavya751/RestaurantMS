import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '@restaurant-ms/shared';
import { Restaurant } from '../models/restaurant.model.js';
import { Membership } from '../models/auth.model.js';
import { Branch } from '../models/branch.model.js';
import { MenuItem } from '../models/menu.model.js';
import { Floor } from '../models/floor.model.js';

const router = express.Router();

router.get('/generate-slug', async (req, res) => {
  const base = String(req.query.name || 'restaurant').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'restaurant';
  let candidate = base;
  let i = 1;
  while (await Restaurant.exists({ slug: candidate })) candidate = `${base}-${i++}`;
  res.json({ slug: candidate });
});

router.post('/onboarding', authenticate, async (req, res, next) => {
  try {
    const { name, slug, cuisines = ['Indian'], description = '', restaurantType = 'Casual Dining', contact = {}, address = {}, hours = {}, taxConfig = {}, paymentConfig = {}, images = [], logo = '' } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Restaurant name is required' });
    const baseSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `rest-${Date.now()}`;
    let finalSlug = baseSlug;
    let i = 1;
    while (await Restaurant.exists({ slug: finalSlug })) finalSlug = `${baseSlug}-${i++}`;

    const restaurant = await Restaurant.create({
      name: name.trim(),
      slug: finalSlug,
      description,
      restaurantType,
      cuisines,
      logo,
      images,
      contact,
      address,
      hours,
      taxConfig,
      paymentConfig,
      ownerId: req.user._id,
      status: 'Published',
    });
    await Membership.findOneAndUpdate(
      { userId: req.user._id, restaurantId: restaurant._id },
      { userId: req.user._id, restaurantId: restaurant._id, role: ROLES.OWNER },
      { upsert: true, new: true }
    );
    res.status(201).json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const query = req.activeRole === ROLES.OWNER
      ? { ownerId: req.user._id }
      : { _id: req.tenantScope.restaurantId };
    const restaurants = await Restaurant.find(query).lean();
    const rest = restaurants[0];
    let completion = null;
    if (rest) {
      const [branchCount, menuCount, floorCount] = await Promise.all([
        Branch.countDocuments({ restaurantId: rest._id, isArchived: false }),
        MenuItem.countDocuments({ restaurantId: rest._id }),
        Floor.countDocuments({ restaurantId: rest._id, deletedAt: null }),
      ]);
      const steps = {
        basicInfo: Boolean(rest.name && rest.description),
        contactAddress: Boolean(rest.contact?.phone && rest.address?.city),
        branchCreated: branchCount > 0,
        floorDesigned: floorCount > 0,
        menuSetup: menuCount > 0,
        taxPayment: Boolean(rest.taxConfig?.gstNumber || rest.paymentConfig?.upiId),
      };
      const done = Object.values(steps).filter(Boolean).length;
      completion = { steps, percent: Math.round((done / Object.keys(steps).length) * 100) };
    }
    res.json({ restaurants, completion });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_MANAGE), async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user._id },
      req.body,
      { new: true }
    );
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
    res.json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_MANAGE), async (req, res, next) => {
  try {
    const rest = await Restaurant.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!rest) return res.status(404).json({ error: 'Not found' });
    if (!['Approved', 'Published', 'Pending Review'].includes(rest.status)) {
      return res.status(400).json({ error: 'Cannot toggle publish from current status' });
    }
    rest.status = rest.status === 'Published' ? 'Approved' : 'Published';
    await rest.save();
    res.json({ restaurant: rest });
  } catch (err) {
    next(err);
  }
});

export default router;
