import express from 'express';
import { Restaurant } from '../models/restaurant.model.js';
import { Branch } from '../models/branch.model.js';
import { MenuItem } from '../models/menu.model.js';
import { ContactInquiry, PlatformFeedback } from '../models/admin.model.js';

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

router.post('/contact', async (req, res, next) => {
  try {
    const { name, email, phone, restaurant, restaurantName, topic, subject, message } = req.body;
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }
    const inquiry = await ContactInquiry.create({
      name: name.trim(),
      email: email.trim(),
      phone: phone || '',
      restaurantName: restaurantName || restaurant || '',
      subject: subject || topic || 'General Inquiry',
      message: message.trim(),
      status: 'New',
    });
    res.status(201).json({ ok: true, id: inquiry._id });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', async (req, res, next) => {
  try {
    const { name, userName, email, restaurantName, rating, category, message, comment } = req.body;
    const text = (comment || message || '').trim();
    if (!text) return res.status(400).json({ error: 'Feedback message is required' });
    const scoreMap = { poor: 1, fair: 2, okay: 3, good: 4, great: 5 };
    const numericRating = typeof rating === 'number' ? rating : (scoreMap[String(rating || 'good').toLowerCase()] || 5);
    const fb = await PlatformFeedback.create({
      userName: (userName || name || 'Visitor').trim(),
      email: email || '',
      restaurantName: restaurantName || 'Website Visitor',
      category: category || (numericRating <= 2 ? 'Negative' : numericRating >= 4 ? 'Positive' : 'Improvement'),
      rating: numericRating,
      comment: text,
      status: 'New',
    });
    res.status(201).json({ ok: true, id: fb._id });
  } catch (err) {
    next(err);
  }
});

export default router;
