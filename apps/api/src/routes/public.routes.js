import express from 'express';
import { Restaurant } from '../models/restaurant.model.js';
import { Branch } from '../models/branch.model.js';
import { MenuItem } from '../models/menu.model.js';

const router = express.Router();

router.get('/search', async (req, res, next) => {
  try {
    const { q, city, cuisine } = req.query;
    const restFilter = {
      status: 'Published',
      ...(cuisine ? { cuisines: cuisine } : {}),
      ...(q ? { name: { $regex: String(q), $options: 'i' } } : {}),
    };
    const restaurants = await Restaurant.find(restFilter).select('name slug cuisines').lean();
    const restMap = Object.fromEntries(restaurants.map((r) => [String(r._id), r]));

    const branchFilter = {
      restaurantId: { $in: restaurants.map((r) => r._id) },
      isArchived: false,
      ...(city && city !== 'All' ? { city: { $regex: String(city), $options: 'i' } } : {}),
    };
    const branches = await Branch.find(branchFilter).limit(50).lean();
    res.json({ branches: branches.map((b) => ({ ...b, restaurant: restMap[String(b.restaurantId)] })) });
  } catch (err) {
    next(err);
  }
});

router.get('/restaurants/:slug', async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ slug: req.params.slug, status: 'Published' }).select('name slug cuisines').lean();
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
    const [branches, items] = await Promise.all([
      Branch.find({ restaurantId: restaurant._id, isArchived: false }).lean(),
      MenuItem.find({ restaurantId: restaurant._id }).lean(),
    ]);
    res.json({ restaurant, branches, items });
  } catch (err) {
    next(err);
  }
});

export default router;
