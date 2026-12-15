import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '@restaurant-ms/shared';
import { Restaurant } from '../models/restaurant.model.js';
import { Membership } from '../models/auth.model.js';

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
    const { name, slug, cuisines = ['Indian'] } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Restaurant name is required' });
    const restaurant = await Restaurant.create({
      name: name.trim(),
      slug: (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      cuisines,
      ownerId: req.user._id,
      status: 'Pending Review',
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
    const restaurants = await Restaurant.find({ ownerId: req.user._id }).lean();
    res.json({ restaurants });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_MANAGE), async (req, res, next) => {
  try {
    const rest = await Restaurant.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!rest) return res.status(404).json({ error: 'Not found' });
    if (!['Approved', 'Published'].includes(rest.status)) return res.status(400).json({ error: 'Must be approved first' });
    rest.status = rest.status === 'Published' ? 'Approved' : 'Published';
    await rest.save();
    res.json({ restaurant: rest });
  } catch (err) {
    next(err);
  }
});

export default router;
