const mongoose = require("mongoose");

// Keeps meal collections in the configured HerWellness database.
const mealDbName = process.env.MEALS_DB_NAME || process.env.CONVERSATION_DB_NAME || process.env.MONGO_DB_NAME || "herwell";
const db = mongoose.connection.useDb(mealDbName, { useCache: true });
const { Schema } = mongoose;

// Stores one set of food preferences for each account.
const preferenceSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, unique: true, index: true },
  dietaryPreference: { type: String, enum: ["any", "vegetarian", "non-vegetarian"], default: "any" },
  allergies: [{ type: String, trim: true, maxlength: 80 }],
  avoidedFoods: [{ type: String, trim: true, maxlength: 80 }],
  dislikedFoods: [{ type: String, trim: true, maxlength: 80 }],
  favouriteIngredients: [{ type: String, trim: true, maxlength: 80 }],
  cookingTimePreference: { type: String, enum: ["any", "15", "30", "45"], default: "any" },
  dailyBudget: { type: Number, min: 0, max: 100000 },
}, { timestamps: true, collection: "mealPreferences" });

// Stores shared starter recipes and recipes suggested for one specific user.
const recipeSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 1000 },
  reason: { type: String, default: "", maxlength: 500 },
  category: { type: String, enum: ["Breakfast", "Lunch", "Dinner", "Snack"], required: true },
  dietaryType: { type: String, enum: ["vegetarian", "non-vegetarian"], required: true },
  ingredients: [{ name: { type: String, required: true }, quantity: { type: Number, required: true, min: 0 }, unit: { type: String, default: "" } }],
  preparationSteps: [{ type: String, required: true }],
  preparationTime: { type: Number, min: 0, default: 0 },
  cookingTime: { type: Number, min: 0, default: 0 },
  servings: { type: Number, min: 1, default: 1 },
  nutrition: { calories: Number, protein: Number, carbohydrates: Number, fat: Number, fibre: Number },
  nutritionEstimated: { type: Boolean, default: true },
  image: { type: String, default: "" },
  suggestedFor: { type: Schema.Types.ObjectId, default: null, index: true },
}, { timestamps: true, collection: "recipes" });

// Links a user's favourite recipe without copying or deleting the recipe.
const savedMealSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  recipeId: { type: Schema.Types.ObjectId, required: true, ref: "MealRecipe" },
  savedAt: { type: Date, default: Date.now },
}, { collection: "savedMeals" });
savedMealSchema.index({ userId: 1, recipeId: 1 }, { unique: true });

// Stores selected recipes and serving counts for one user's calendar day.
const mealPlanSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  planDate: { type: Date, required: true },
  meals: {
    breakfast: { recipeId: Schema.Types.ObjectId, servings: { type: Number, min: 0.25, max: 20, default: 1 } },
    midMorning: { recipeId: Schema.Types.ObjectId, servings: { type: Number, min: 0.25, max: 20, default: 1 } },
    lunch: { recipeId: Schema.Types.ObjectId, servings: { type: Number, min: 0.25, max: 20, default: 1 } },
    eveningSnack: { recipeId: Schema.Types.ObjectId, servings: { type: Number, min: 0.25, max: 20, default: 1 } },
    dinner: { recipeId: Schema.Types.ObjectId, servings: { type: Number, min: 0.25, max: 20, default: 1 } },
  },
}, { timestamps: true, collection: "mealPlans" });
mealPlanSchema.index({ userId: 1, planDate: 1 }, { unique: true });

// Saves ingredients and their purchased status for a user's shopping list.
const shoppingListSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  planDate: { type: Date, required: true },
  ingredients: [{ name: { type: String, required: true }, quantity: { type: Number, min: 0, default: 0 }, unit: { type: String, default: "" }, purchased: { type: Boolean, default: false }, custom: { type: Boolean, default: false } }],
}, { timestamps: true, collection: "shoppingLists" });
shoppingListSchema.index({ userId: 1, planDate: 1 }, { unique: true });

module.exports = {
  MealPreference: db.models.MealPreference || db.model("MealPreference", preferenceSchema),
  MealRecipe: db.models.MealRecipe || db.model("MealRecipe", recipeSchema),
  SavedMeal: db.models.SavedMeal || db.model("SavedMeal", savedMealSchema),
  MealPlan: db.models.MealPlan || db.model("MealPlan", mealPlanSchema),
  ShoppingList: db.models.ShoppingList || db.model("ShoppingList", shoppingListSchema),
};
