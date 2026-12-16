import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  category: { type: String, default: 'Mains' },
  subcategory: { type: String, default: '' },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  images: [{ type: String }],
  pricePaise: { type: Number, required: true },
  discountPricePaise: { type: Number, default: null },
  taxRateBps: { type: Number, default: 500 },
  station: { type: String, default: 'Main Kitchen' },
  foodType: { type: String, enum: ['Veg', 'Non-Veg', 'Egg', 'Vegan'], default: 'Veg' },
  dietaryLabels: [{ type: String }],
  tags: [{ type: String }],
  prepTimeMinutes: { type: Number, default: 15 },
  ingredientsInfo: { type: String, default: '' },
  recipe: [{
    ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
    name: String,
    qty: { type: Number, default: 0 },
    unit: { type: String, default: 'g' },
  }],
  variants: [{ name: String, pricePaise: Number }],
  addons: [{ name: String, pricePaise: Number, required: { type: Boolean, default: false }, maxQty: { type: Number, default: 1 } }],
  schedule: { days: [String], startTime: String, endTime: String },
  branchOverrides: [{ branchId: String, pricePaise: Number, isAvailable: Boolean }],
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
