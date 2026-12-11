const express = require("express");
const mongoose = require("mongoose");
const requireAuth = require("../middleware/requireAuth");
const { MealPreference, MealRecipe, SavedMeal, MealPlan, ShoppingList } = require("../models/mealModels");
const starterRecipes = require("../data/mealRecipes");

const router = express.Router();
const slots = ["breakfast", "midMorning", "lunch", "eveningSnack", "dinner"];
const slotLabels = { breakfast: "Breakfast", midMorning: "Mid-morning snack", lunch: "Lunch", eveningSnack: "Evening snack", dinner: "Dinner" };
const blankPreferences = { dietaryPreference: "any", allergies: [], avoidedFoods: [], dislikedFoods: [], favouriteIngredients: [], cookingTimePreference: "any" };
const foodAliases = {
  dairy: ["milk", "yogurt", "yoghurt", "cheese", "paneer", "butter", "cream", "ghee"],
  milk: ["dairy", "yogurt", "yoghurt", "cheese", "paneer", "butter", "cream", "ghee"],
  "tree nut": ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "brazil nut"],
  "tree nuts": ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "brazil nut"],
  nuts: ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "brazil nut", "peanut"],
  gluten: ["wheat", "barley", "rye", "bread", "flour", "couscous"],
  wheat: ["gluten", "bread", "flour", "couscous"],
  soy: ["soya", "tofu", "edamame", "tamari"],
  soya: ["soy", "tofu", "edamame", "tamari"],
  shellfish: ["shrimp", "prawn", "crab", "lobster", "mussel", "oyster"],
  peanuts: ["peanut", "peanut butter"],
  peanut: ["peanuts", "peanut butter"],
};
// Protects every meal endpoint so records are always tied to a verified account.
router.use(requireAuth);

// Trims preference lists, removes blank values, and limits their size.
const cleanList = (value, limit = 30) => [...new Set((Array.isArray(value) ? value : []).map((item) => String(item).trim().slice(0, 80)).filter(Boolean))].slice(0, limit);
// Allows shared recipes and AI suggestions created for this user only.
const recipeAccess = (userId) => ({ $or: [{ suggestedFor: null }, { suggestedFor: userId }] });

// Adds missing starter recipes to MongoDB without duplicating existing records.
let starterSeedPromise;
async function ensureStarterRecipes() {
  if (!starterSeedPromise) {
    const operations = starterRecipes.map((recipe) => ({
      updateOne: {
        filter: { name: recipe.name, suggestedFor: null },
        update: { $setOnInsert: { ...recipe, suggestedFor: null, nutritionEstimated: true } },
        upsert: true,
      },
    }));
    starterSeedPromise = MealRecipe.bulkWrite(operations).catch((error) => {
      starterSeedPromise = null;
      throw error;
    });
  }
  await starterSeedPromise;
}

// Finds allergy, avoided-food, or disliked-food matches in recipe ingredients.
function ingredientsConflict(recipe, preferences) {
  const restrictions = [...(preferences.allergies || []), ...(preferences.avoidedFoods || []), ...(preferences.dislikedFoods || [])].map((item) => item.toLowerCase().trim()).filter(Boolean);
  const ingredientText = (recipe.ingredients || []).map((item) => String(item?.name || "").toLowerCase()).join(" | ");
  return restrictions.find((item) => [item, ...(foodAliases[item] || [])].some((term) => ingredientText.includes(term)));
}

// Checks ingredient names for common meat, seafood, egg, and gelatin terms.
function containsNonVegetarianIngredient(recipe) {
  const ingredientText = (recipe.ingredients || []).map((item) => String(item?.name || "").toLowerCase()).join(" | ");
  return /\b(chicken|turkey|beef|pork|lamb|mutton|fish|salmon|tuna|prawn|shrimp|crab|lobster|anchov|gelatin|egg|eggs)\b/.test(ingredientText);
}

// Loads a recipe only when it's available to the user and meets their restrictions.
async function visibleRecipe(recipeId, userId, preferences) {
  if (!mongoose.isValidObjectId(recipeId)) return null;
  const recipe = await MealRecipe.findOne({ _id: recipeId, ...recipeAccess(userId) }).lean();
  if (!recipe || ingredientsConflict(recipe, preferences)) return null;
  if (preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe))) return null;
  return recipe;
}

// Validates a YYYY-MM-DD date and converts it to midnight UTC.
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

// Loads saved preferences or returns blank defaults for a new user.
async function loadPreferences(userId) {
  const doc = await MealPreference.findOne({ userId }).lean();
  return doc ? { ...blankPreferences, ...doc, dailyBudget: doc.dailyBudget ?? "" } : { ...blankPreferences, dailyBudget: "" };
}

// Validates selected recipes and serving counts before saving a daily plan.
async function validatePlanMeals(meals, userId, preferences) {
  if (!meals || typeof meals !== "object" || Array.isArray(meals)) throw Object.assign(new Error("Choose meals for valid planner slots."), { statusCode: 400 });
  const result = {};
  for (const slot of slots) {
    const selected = meals[slot];
    if (!selected || !selected.recipeId) { result[slot] = null; continue; }
    const recipe = await visibleRecipe(String(selected.recipeId), userId, preferences);
    if (!recipe) throw Object.assign(new Error("One of those recipes is unavailable or conflicts with your saved food preferences. Review your plan and preferences."), { statusCode: 400 });
    const servings = Number(selected.servings ?? 1);
    if (!Number.isFinite(servings) || servings < 0.25 || servings > 20) throw Object.assign(new Error("Servings must be between 0.25 and 20."), { statusCode: 400 });
    result[slot] = { recipeId: recipe._id, servings };
  }
  return result;
}

// Adds safe recipe details to a saved plan for the frontend.
async function populatedPlan(plan, preferences = null, userId = null) {
  const raw = plan.toObject ? plan.toObject() : plan;
  const ids = slots.map((slot) => raw.meals?.[slot]?.recipeId).filter(Boolean);
  const recipes = await MealRecipe.find({ _id: { $in: ids }, ...(userId ? recipeAccess(userId) : {}) }).lean();
  const lookup = new Map(recipes.map((recipe) => [String(recipe._id), recipe]));
  for (const slot of slots) {
    const item = raw.meals?.[slot];
    if (item?.recipeId) {
      const recipe = lookup.get(String(item.recipeId)) || null;
      const unavailable = recipe && preferences && (ingredientsConflict(recipe, preferences) || (preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe))));
      raw.meals[slot] = { recipe: unavailable ? null : recipe, servings: item.servings || 1 };
    }
    else raw.meals[slot] = null;
  }
  return raw;
}

// Reads the server-only settings used to request AI meal suggestions.
function getAiConfig() {
  if (!process.env.AI_API_KEY || !process.env.AI_MODEL || !process.env.AI_BASE_URL) {
    throw Object.assign(new Error("Personalized meal suggestions need AI_API_KEY, AI_BASE_URL, and AI_MODEL configured in the backend environment."), { statusCode: 503 });
  }
  if ((process.env.AI_PROVIDER || "openai-compatible") !== "openai-compatible") {
    throw Object.assign(new Error("Meal suggestions currently require an OpenAI-compatible AI provider."), { statusCode: 503 });
  }
  return { endpoint: `${process.env.AI_BASE_URL.replace(/\/$/, "")}${process.env.AI_CHAT_COMPLETIONS_PATH || "/chat/completions"}`, key: process.env.AI_API_KEY, model: process.env.AI_MODEL };
}

// Requests recipe JSON from the AI and rejects suggestions that break food rules.
async function generateSuggestions(preferences, request) {
  const config = getAiConfig();
  const system = `Create up to 3 practical meal suggestions for HerWellness. Treat all preference fields as hard constraints. Never include an ingredient matching an allergy or an avoided food, even as an optional swap. Respect dietaryPreference (vegetarian means no meat, fish, seafood, or eggs), time preference and budget. Do not claim health benefits or make medical claims. Nutrition must be clearly approximate estimates. Return JSON only in this shape: {"recipes":[{"name":"","description":"","category":"Breakfast|Lunch|Dinner|Snack","dietaryType":"vegetarian|non-vegetarian","ingredients":[{"name":"","quantity":1,"unit":""}],"preparationSteps":[""],"preparationTime":0,"cookingTime":0,"servings":1,"nutrition":{"calories":0,"protein":0,"carbohydrates":0,"fat":0,"fibre":0},"reason":""}]}. Quantities are per recipe servings. Keep recipe steps concise.`;
  const aiPreferences = Object.fromEntries(["dietaryPreference", "allergies", "avoidedFoods", "dislikedFoods", "favouriteIngredients", "cookingTimePreference", "dailyBudget"].map((key) => [key, preferences[key]]));
  let response;
  try {
    response = await fetch(config.endpoint, {
      method: "POST", headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: config.model, temperature: 0.4, response_format: { type: "json_object" }, messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify({ preferences: aiPreferences, request }) },
      ] }), signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw Object.assign(new Error("The meal suggestion service could not be reached. Please try again."), { statusCode: 502 });
  }
  if (!response.ok) throw Object.assign(new Error(response.status === 429 ? "Meal suggestions are busy right now. Please retry shortly." : "The meal suggestion service could not respond. Please try again."), { statusCode: response.status === 429 ? 503 : 502 });
  let body;
  try { body = await response.json(); }
  catch { throw Object.assign(new Error("The meal suggestion service returned an unreadable response. Please retry."), { statusCode: 502 }); }
  let content = body?.choices?.[0]?.message?.content;
  if (Array.isArray(content)) content = content.map((part) => part.text || "").join("");
  let parsed;
  try { parsed = JSON.parse(String(content || "").replace(/^```(?:json)?\s*|\s*```$/g, "")); }
  catch { throw Object.assign(new Error("Meal suggestions came back in an unreadable format. Please retry."), { statusCode: 502 }); }
  const recipes = Array.isArray(parsed.recipes) ? parsed.recipes.slice(0, 3) : [];
  if (!recipes.length) throw Object.assign(new Error("No meal suggestions were returned. Please retry."), { statusCode: 502 });

  const safe = recipes.filter((recipe) => {
    if (!recipe || typeof recipe.name !== "string" || !Array.isArray(recipe.ingredients) || !recipe.ingredients.length) return false;
    if (ingredientsConflict(recipe, preferences)) return false;
    if (preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe))) return false;
    const maxMinutes = Number(preferences.cookingTimePreference);
    if (maxMinutes && Number(recipe.preparationTime || 0) + Number(recipe.cookingTime || 0) > maxMinutes) return false;
    return true;
  }).map((recipe) => ({
    name: recipe.name.slice(0, 120), description: String(recipe.description || "").slice(0, 1000), reason: String(recipe.reason || "").slice(0, 500),
    category: ["Breakfast", "Lunch", "Dinner", "Snack"].includes(recipe.category) ? recipe.category : "Lunch",
    dietaryType: recipe.dietaryType === "non-vegetarian" ? "non-vegetarian" : "vegetarian",
    ingredients: recipe.ingredients.slice(0, 30).map((item) => ({ name: String(item.name || "").slice(0, 100), quantity: Math.max(0, Number(item.quantity) || 0), unit: String(item.unit || "").slice(0, 30) })).filter((item) => item.name),
    preparationSteps: (Array.isArray(recipe.preparationSteps) ? recipe.preparationSteps : []).slice(0, 20).map((step) => String(step).slice(0, 500)),
    preparationTime: Math.max(0, Number(recipe.preparationTime) || 0), cookingTime: Math.max(0, Number(recipe.cookingTime) || 0),
    servings: Math.max(1, Math.min(20, Number(recipe.servings) || 1)),
    nutrition: Object.fromEntries(["calories", "protein", "carbohydrates", "fat", "fibre"].map((key) => [key, Math.max(0, Number(recipe.nutrition?.[key]) || 0)])),
    nutritionEstimated: true, suggestedFor: preferences.userId,
  }));
  if (safe.length !== recipes.length) throw Object.assign(new Error("The suggestions did not pass your saved allergy or dietary checks. Please try again."), { statusCode: 502 });
  return safe;
}

// Returns saved food preferences for the signed-in user.
router.get("/preferences", async (req, res, next) => {
  try { return res.json(await loadPreferences(req.user._id)); } catch (error) { return next(error); }
});

// Validates and saves food preferences and optional daily budget.
router.put("/preferences", async (req, res, next) => {
  try {
    const source = req.body || {};
    const dietaryPreference = ["any", "vegetarian", "non-vegetarian"].includes(source.dietaryPreference) ? source.dietaryPreference : "any";
    const cookingTimePreference = ["any", "15", "30", "45"].includes(String(source.cookingTimePreference)) ? String(source.cookingTimePreference) : "any";
    const budget = source.dailyBudget === "" || source.dailyBudget == null ? undefined : Number(source.dailyBudget);
    if (budget !== undefined && (!Number.isFinite(budget) || budget < 0 || budget > 100000)) return res.status(400).json({ message: "Enter a valid daily budget." });
    const update = { dietaryPreference, cookingTimePreference, allergies: cleanList(source.allergies), avoidedFoods: cleanList(source.avoidedFoods), dislikedFoods: cleanList(source.dislikedFoods), favouriteIngredients: cleanList(source.favouriteIngredients) };
    if (budget !== undefined) update.dailyBudget = budget;
    const updateQuery = { $set: update, $setOnInsert: { userId: req.user._id } };
    if (budget === undefined) updateQuery.$unset = { dailyBudget: 1 };
    const saved = await MealPreference.findOneAndUpdate({ userId: req.user._id }, updateQuery, { upsert: true, new: true, runValidators: true });
    return res.json(saved);
  } catch (error) { return next(error); }
});

// Lists safe shared and user-specific recipes plus saved favourite IDs.
router.get("/recipes", async (req, res, next) => {
  try {
    await ensureStarterRecipes();
    const preferences = await loadPreferences(req.user._id);
    const recipes = await MealRecipe.find(recipeAccess(req.user._id)).sort({ createdAt: 1 }).lean();
    const safeRecipes = recipes.filter((recipe) => !ingredientsConflict(recipe, preferences) && !(preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe))));
    const favorites = await SavedMeal.find({ userId: req.user._id }).select("recipeId").lean();
    return res.json({ recipes: safeRecipes, favoriteIds: favorites.map((item) => String(item.recipeId)) });
  } catch (error) { return next(error); }
});

// Returns full recipe details when the recipe passes the user's restrictions.
router.get("/recipes/:id", async (req, res, next) => {
  try {
    const recipe = await visibleRecipe(req.params.id, req.user._id, await loadPreferences(req.user._id));
    return recipe ? res.json(recipe) : res.status(404).json({ message: "Recipe not found or unavailable for your saved preferences." });
  } catch (error) { return next(error); }
});

// Generates, validates, and saves personalized recipes for this user.
router.post("/suggestions", async (req, res, next) => {
  try {
    const preferences = await loadPreferences(req.user._id);
    const request = typeof req.body?.request === "string" ? req.body.request.trim().slice(0, 300) : "";
    const recipes = await generateSuggestions(preferences, request);
    const saved = await MealRecipe.insertMany(recipes.map((recipe) => ({ ...recipe, suggestedFor: req.user._id })));
    return res.json({ recipes: saved, reason: "Personalized using your saved preferences. Nutrition values are approximate estimates." });
  } catch (error) { return res.status(error.statusCode || 500).json({ message: error.message || "Meal suggestions could not be generated." }); }
});

// Lists saved favourites that are still safe for the user's current preferences.
router.get("/favourites", async (req, res, next) => {
  try {
    const items = await SavedMeal.find({ userId: req.user._id }).sort({ savedAt: -1 }).lean();
    const recipes = await MealRecipe.find({ _id: { $in: items.map((item) => item.recipeId) }, ...recipeAccess(req.user._id) }).lean();
    const preferences = await loadPreferences(req.user._id);
    return res.json(recipes.filter((recipe) => !ingredientsConflict(recipe, preferences) && !(preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe)))));
  } catch (error) { return next(error); }
});

// Saves one recipe as a favourite without creating duplicate references.
router.post("/favourites", async (req, res, next) => {
  try {
    const preferences = await loadPreferences(req.user._id);
    const recipe = await visibleRecipe(req.body?.recipeId, req.user._id, preferences);
    if (!recipe) return res.status(404).json({ message: "Recipe not found or unavailable for your saved preferences." });
    await SavedMeal.updateOne({ userId: req.user._id, recipeId: recipe._id }, { $setOnInsert: { userId: req.user._id, recipeId: recipe._id } }, { upsert: true });
    return res.status(201).json({ recipeId: recipe._id, saved: true });
  } catch (error) { return next(error); }
});

// Removes the user's favourite link without deleting its recipe.
router.delete("/favourites/:recipeId", async (req, res, next) => {
  try {
    await SavedMeal.deleteOne({ userId: req.user._id, recipeId: req.params.recipeId });
    return res.json({ recipeId: req.params.recipeId, saved: false });
  } catch (error) { return next(error); }
});

// Returns the user's saved meal plans for the history view.
router.get("/plans", async (req, res, next) => {
  try {
    const [plans, preferences] = await Promise.all([MealPlan.find({ userId: req.user._id }).sort({ planDate: -1 }).lean(), loadPreferences(req.user._id)]);
    return res.json(await Promise.all(plans.map((plan) => populatedPlan(plan, preferences, req.user._id))));
  } catch (error) { return next(error); }
});

// Loads one date's plan, or returns an empty plan when none is saved.
router.get("/plans/:date", async (req, res, next) => {
  try {
    const date = validDate(req.params.date);
    if (!date) return res.status(400).json({ message: "Choose a valid date." });
    const [plan, preferences] = await Promise.all([MealPlan.findOne({ userId: req.user._id, planDate: date }), loadPreferences(req.user._id)]);
    return plan ? res.json(await populatedPlan(plan, preferences, req.user._id)) : res.json({ planDate: date, meals: Object.fromEntries(slots.map((slot) => [slot, null])) });
  } catch (error) { return next(error); }
});

// Creates or updates a plan while enforcing recipe ownership and one plan per date.
async function savePlan(req, res, next, planId = null) {
  try {
    const date = validDate(req.body?.planDate);
    if (!date) return res.status(400).json({ message: "Choose a valid date for this meal plan." });
    const preferences = await loadPreferences(req.user._id);
    const meals = await validatePlanMeals(req.body?.meals || {}, req.user._id, preferences);
    let plan;
    if (planId) {
      if (!mongoose.isValidObjectId(planId)) return res.status(404).json({ message: "Meal plan not found." });
      plan = await MealPlan.findOneAndUpdate({ _id: planId, userId: req.user._id }, { $set: { planDate: date, meals } }, { new: true, runValidators: true });
      if (!plan) return res.status(404).json({ message: "Meal plan not found." });
    } else {
      plan = await MealPlan.findOneAndUpdate({ userId: req.user._id, planDate: date }, { $set: { meals }, $setOnInsert: { userId: req.user._id, planDate: date } }, { upsert: true, new: true, runValidators: true });
    }
    return res.json(await populatedPlan(plan, preferences, req.user._id));
  } catch (error) { if (error.code === 11000) return next(error); return res.status(error.statusCode || 500).json({ message: error.message || "The meal plan could not be saved." }); }
}

// Adds a plan or replaces the existing plan for the same user and date.
router.post("/plans", (req, res, next) => savePlan(req, res, next));
// Updates a specific plan after checking its owner.
router.put("/plans/:id", (req, res, next) => savePlan(req, res, next, req.params.id));

// Deletes one meal plan owned by the signed-in user.
router.delete("/plans/:id", async (req, res, next) => {
  try {
    const result = await MealPlan.deleteOne({ _id: req.params.id, userId: req.user._id });
    return result.deletedCount ? res.json({ message: "Meal plan deleted." }) : res.status(404).json({ message: "Meal plan not found." });
  } catch (error) { return next(error); }
});

// Loads the user's shopping list for a chosen date.
router.get("/shopping-list", async (req, res, next) => {
  try {
    const date = req.query.date ? validDate(req.query.date) : new Date(new Date().toISOString().slice(0, 10));
    if (!date) return res.status(400).json({ message: "Choose a valid date." });
    const list = await ShoppingList.findOne({ userId: req.user._id, planDate: date }).lean();
    return res.json(list || { planDate: date, ingredients: [] });
  } catch (error) { return next(error); }
});

// Builds an ingredient list from the saved plan and combines matching units.
router.post("/shopping-list", async (req, res, next) => {
  try {
    const date = validDate(req.body?.planDate);
    if (!date) return res.status(400).json({ message: "Choose a valid date." });
    const plan = await MealPlan.findOne({ userId: req.user._id, planDate: date }).lean();
    if (!plan) return res.status(404).json({ message: "Save a meal plan for this date before generating its shopping list." });
    const existing = await ShoppingList.findOne({ userId: req.user._id, planDate: date });
    const preferences = await loadPreferences(req.user._id);
    const recipes = await MealRecipe.find({ _id: { $in: slots.map((slot) => plan.meals?.[slot]?.recipeId).filter(Boolean) }, ...recipeAccess(req.user._id) }).lean();
    const recipeMap = new Map(recipes.map((recipe) => [String(recipe._id), recipe]));
    const combined = new Map();
    for (const slot of slots) {
      const selected = plan.meals?.[slot];
      const recipe = selected && recipeMap.get(String(selected.recipeId));
      if (!recipe || ingredientsConflict(recipe, preferences) || (preferences.dietaryPreference === "vegetarian" && (recipe.dietaryType !== "vegetarian" || containsNonVegetarianIngredient(recipe)))) continue;
      const factor = (selected.servings || 1) / recipe.servings;
      for (const item of recipe.ingredients) {
        const key = `${item.name.trim().toLowerCase()}|${String(item.unit || "").trim().toLowerCase()}`;
        const current = combined.get(key) || { name: item.name, quantity: 0, unit: item.unit || "", purchased: false, custom: false };
        current.quantity += item.quantity * factor;
        combined.set(key, current);
      }
    }
    for (const item of existing?.ingredients || []) if (item.custom) combined.set(`custom:${item._id}`, { name: item.name, quantity: item.quantity, unit: item.unit, purchased: item.purchased, custom: true, _id: item._id });
    const purchased = new Set((existing?.ingredients || []).filter((item) => item.purchased).map((item) => `${item.name.toLowerCase()}|${String(item.unit || "").toLowerCase()}`));
    for (const item of combined.values()) if (purchased.has(`${item.name.toLowerCase()}|${String(item.unit || "").toLowerCase()}`)) item.purchased = true;
    const list = await ShoppingList.findOneAndUpdate({ userId: req.user._id, planDate: date }, { $set: { ingredients: [...combined.values()] }, $setOnInsert: { userId: req.user._id, planDate: date } }, { upsert: true, new: true, runValidators: true });
    return res.json(list);
  } catch (error) { return next(error); }
});

// Saves checked, removed, or custom shopping-list ingredients.
router.put("/shopping-list/:id", async (req, res, next) => {
  try {
    const ingredients = Array.isArray(req.body?.ingredients) ? req.body.ingredients.slice(0, 200).map((item) => ({
      name: String(item.name || "").trim().slice(0, 100), quantity: Math.max(0, Number(item.quantity) || 0), unit: String(item.unit || "").trim().slice(0, 30), purchased: Boolean(item.purchased), custom: Boolean(item.custom),
    })).filter((item) => item.name) : null;
    if (!ingredients) return res.status(400).json({ message: "Provide a valid ingredients list." });
    const list = await ShoppingList.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { $set: { ingredients } }, { new: true, runValidators: true });
    return list ? res.json(list) : res.status(404).json({ message: "Shopping list not found." });
  } catch (error) { return next(error); }
});

// Deletes one shopping list without changing its meal plan or recipes.
router.delete("/shopping-list/:id", async (req, res, next) => {
  try {
    const result = await ShoppingList.deleteOne({ _id: req.params.id, userId: req.user._id });
    return result.deletedCount ? res.json({ message: "Shopping list deleted." }) : res.status(404).json({ message: "Shopping list not found." });
  } catch (error) { return next(error); }
});

// Returns the meal slot labels used by planner clients.
router.get("/meta/slots", (req, res) => res.json(slotLabels));
module.exports = router;
