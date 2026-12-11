const express = require("express");
const mongoose = require("mongoose");
const WellnessEntry = require("../models/WellnessEntry");
const requireAuth = require("../middleware/requireAuth");
const { generateRecommendations } = require("../data/moodRecommendations");

const router = express.Router();
const allowedMoods = ["Happy", "Calm", "Relaxed", "Energetic", "Neutral", "Sad", "Anxious", "Stressed", "Irritated", "Angry", "Overwhelmed", "Low mood"];
const allowedSymptoms = new Set([
  "Headache", "Abdominal cramps", "Bloating", "Breast tenderness", "Back pain", "Fatigue", "Acne", "Nausea", "Body pain", "Sleep problems",
  "Anxiety", "Irritability", "Stress", "Sadness", "Mood swings", "Low motivation", "Difficulty concentrating",
  "Food cravings", "Increased appetite", "Reduced appetite", "Sugar cravings", "Difficulty sleeping",
]);
const legacyMoods = ["Radiant", "Good", "Okay", "Low", "Tender"];

// Validates a date value before using it in check-in queries.
function parseDate(value) {
  if (typeof value !== "string") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const day = value.length >= 19 ? value : `${value}T00:00:00.000Z`;
  const date = new Date(day);
  return Number.isNaN(date.getTime()) ? null : new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

// Converts a mood record into a clean response for the frontend.
function serialize(entry) {
  const primaryMood = entry.primaryMood || entry.mood || "Neutral";
  const oldSymptoms = Array.isArray(entry.symptoms) ? entry.symptoms : [];
  const symptoms = oldSymptoms.map((symptom) => typeof symptom === "string"
    ? { name: symptom, severity: entry.severity || 5, description: "", startedAt: null }
    : symptom);
  return {
    _id: entry._id,
    date: entry.date,
    primaryMood,
    mood: primaryMood,
    additionalMoods: entry.additionalMoods || [],
    moodIntensity: entry.moodIntensity || entry.severity || 5,
    symptoms,
    description: entry.description || entry.notes || "",
    recommendations: entry.recommendations || [],
    supportiveMessage: entry.supportiveMessage || "",
    deletedAt: entry.deletedAt || null,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

// Validates mood and symptom fields and prepares the database record.
function normalizeInput(body) {
  const primaryMood = body?.primaryMood || body?.mood;
  if (!allowedMoods.includes(primaryMood) && !legacyMoods.includes(primaryMood)) {
    return { error: "Choose a mood from the list." };
  }
  const additionalMoods = body?.additionalMoods ?? [];
  if (!Array.isArray(additionalMoods) || additionalMoods.length > 11 || additionalMoods.some((item) => !allowedMoods.includes(item) || item === primaryMood)) {
    return { error: "Review the additional mood selections." };
  }
  const moodIntensity = Number(body?.moodIntensity ?? body?.severity ?? 5);
  if (!Number.isInteger(moodIntensity) || moodIntensity < 1 || moodIntensity > 10) {
    return { error: "Mood intensity must be between 1 and 10." };
  }
  const description = body?.description ?? body?.notes ?? "";
  if (typeof description !== "string" || description.length > 2000) return { error: "Your description can be up to 2,000 characters." };
  if (!Array.isArray(body?.symptoms ?? []) || (body?.symptoms || []).length > 21) return { error: "Review the symptom selections." };
  const rawSymptoms = body?.symptoms || [];
  const symptoms = [];
  for (const item of rawSymptoms) {
    const symptom = typeof item === "string" ? { name: item, severity: moodIntensity } : item;
    if (!symptom || typeof symptom.name !== "string" || !allowedSymptoms.has(symptom.name)) return { error: "Choose symptoms from the list." };
    if (symptoms.some((existing) => existing.name === symptom.name)) return { error: "A symptom can only be selected once." };
    const severity = Number(symptom.severity ?? moodIntensity);
    if (!Number.isInteger(severity) || severity < 1 || severity > 10) return { error: "Symptom severity must be between 1 and 10." };
    if (typeof (symptom.description ?? "") !== "string" || (symptom.description || "").length > 500) return { error: "Each symptom description can be up to 500 characters." };
    const startedAt = symptom.startedAt ? parseDate(symptom.startedAt) : null;
    if (symptom.startedAt && !startedAt) return { error: "Choose a valid symptom start date." };
    symptoms.push({ name: symptom.name, severity, description: (symptom.description || "").trim(), startedAt });
  }
  const date = parseDate(body?.date || new Date().toISOString());
  if (!date) return { error: "Choose a valid entry date." };
  if (symptoms.some((item) => item.startedAt && item.startedAt > date)) return { error: "A symptom start date cannot be after the check-in date." };
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (date > today) return { error: "Choose today or an earlier date for a check-in." };
  const recommendations = generateRecommendations({ primaryMood, additionalMoods, moodIntensity, symptoms, description: description.trim() });
  return {
    value: {
      primaryMood, mood: primaryMood, additionalMoods, moodIntensity,
      symptoms, severity: moodIntensity, description: description.trim(), notes: description.trim(), date,
      recommendations: recommendations.recommendations,
      supportiveMessage: recommendations.supportiveMessage,
    },
    urgent: recommendations.urgent,
  };
}

// Keeps active records separate from items in the recycle bin.
const activeQuery = (userId) => ({ userId, $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }] });
const recycledQuery = (userId) => ({ userId, deletedAt: { $ne: null, $exists: true } });

router.use(requireAuth);

// Lists only the signed-in user's recycled mood entries.
router.get("/recycle-bin", async (req, res, next) => {
  try {
    const entries = await WellnessEntry.find(recycledQuery(req.user._id)).sort({ date: -1 }).lean();
    return res.json(entries.map(serialize));
  } catch (error) { return next(error); }
});

// Permanently clears the signed-in user's recycle bin.
router.delete("/recycle-bin/empty", async (req, res, next) => {
  try {
    const result = await WellnessEntry.deleteMany(recycledQuery(req.user._id));
    return res.json({ deletedCount: result.deletedCount });
  } catch (error) { return next(error); }
});

// Filters check-ins and summarizes mood and symptom patterns.
router.get("/insights", async (req, res, next) => {
  try {
    const filter = activeQuery(req.user._id);
    if (req.query.from || req.query.to) {
      const from = req.query.from ? parseDate(req.query.from) : null;
      const to = req.query.to ? parseDate(req.query.to) : null;
      if ((req.query.from && !from) || (req.query.to && !to)) return res.status(400).json({ message: "Choose a valid date range." });
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) { to.setUTCDate(to.getUTCDate() + 1); filter.date.$lt = to; }
    }
    if (req.query.mood) filter.$and = [{ $or: filter.$or }, { $or: [{ primaryMood: req.query.mood }, { primaryMood: { $exists: false }, mood: req.query.mood }] }], delete filter.$or;
    if (req.query.symptom) filter["symptoms.name"] = req.query.symptom;
    const entries = (await WellnessEntry.find(filter).sort({ date: 1 }).lean()).map(serialize);
    const moodCounts = new Map();
    const symptomCounts = new Map();
    let ratingTotal = 0;
    let ratingCount = 0;
    entries.forEach((entry) => {
      moodCounts.set(entry.primaryMood, (moodCounts.get(entry.primaryMood) || 0) + 1);
      entry.symptoms.forEach((item) => symptomCounts.set(item.name, (symptomCounts.get(item.name) || 0) + 1));
      if (Number.isFinite(entry.moodIntensity)) { ratingTotal += entry.moodIntensity; ratingCount += 1; }
    });
    const mostFrequent = (counts) => [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return res.json({
      totalEntries: entries.length,
      averageMoodRating: ratingCount ? Math.round((ratingTotal / ratingCount) * 10) / 10 : null,
      mostFrequentMood: mostFrequent(moodCounts),
      mostFrequentSymptom: mostFrequent(symptomCounts),
      moodCounts: Object.fromEntries(moodCounts),
      symptomCounts: Object.fromEntries(symptomCounts),
      entries,
    });
  } catch (error) { return next(error); }
});

// Lists the user's active check-ins, with optional filters and recent limit.
router.get("/", async (req, res, next) => {
  try {
    const filter = activeQuery(req.user._id);
    if (req.query.mood) filter.$and = [{ $or: filter.$or }, { $or: [{ primaryMood: req.query.mood }, { primaryMood: { $exists: false }, mood: req.query.mood }] }], delete filter.$or;
    if (req.query.symptom) filter["symptoms.name"] = req.query.symptom;
    if (req.query.from || req.query.to) {
      const from = req.query.from ? parseDate(req.query.from) : null;
      const to = req.query.to ? parseDate(req.query.to) : null;
      if ((req.query.from && !from) || (req.query.to && !to)) return res.status(400).json({ message: "Choose a valid date range." });
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) { to.setUTCDate(to.getUTCDate() + 1); filter.date.$lt = to; }
    }
    const entries = await WellnessEntry.find(filter).sort({ date: -1 }).limit(req.query.recent ? 7 : 0).lean();
    return res.json(entries.map(serialize));
  } catch (error) { return next(error); }
});

// Validates and saves a mood check-in.
router.post("/", async (req, res, next) => {
  try {
    const parsed = normalizeInput(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const entry = await WellnessEntry.create({ userId: req.user._id, ...parsed.value });
    return res.status(201).json({ entry: serialize(entry), urgent: parsed.urgent });
  } catch (error) { return next(error); }
});

// Returns one active check-in only when it belongs to the signed-in user.
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Mood entry not found." });
    const entry = await WellnessEntry.findOne({ ...activeQuery(req.user._id), _id: req.params.id }).lean();
    return entry ? res.json(serialize(entry)) : res.status(404).json({ message: "Mood entry not found." });
  } catch (error) { return next(error); }
});

// Validates and updates one of the user's existing check-ins.
router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Mood entry not found." });
    const parsed = normalizeInput(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const entry = await WellnessEntry.findOneAndUpdate(
      { ...activeQuery(req.user._id), _id: req.params.id },
      { $set: parsed.value }, { new: true, runValidators: true },
    );
    return entry ? res.json({ entry: serialize(entry), urgent: parsed.urgent }) : res.status(404).json({ message: "Mood entry not found." });
  } catch (error) { return next(error); }
});

// Moves a check-in to the recycle bin instead of deleting it immediately.
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Mood entry not found." });
    const entry = await WellnessEntry.findOneAndUpdate(
      { ...activeQuery(req.user._id), _id: req.params.id }, { $set: { deletedAt: new Date() } }, { new: true },
    );
    return entry ? res.json({ message: "Entry moved to the Recycle Bin." }) : res.status(404).json({ message: "Mood entry not found." });
  } catch (error) { return next(error); }
});

// Restores one of the user's recycled check-ins.
router.patch("/:id/restore", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Mood entry not found." });
    const entry = await WellnessEntry.findOneAndUpdate(
      { ...recycledQuery(req.user._id), _id: req.params.id }, { $set: { deletedAt: null } }, { new: true },
    );
    return entry ? res.json(serialize(entry)) : res.status(404).json({ message: "Recycled entry not found." });
  } catch (error) { return next(error); }
});

// Permanently deletes one entry that is already in the recycle bin.
router.delete("/:id/permanent", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Recycled entry not found." });
    const entry = await WellnessEntry.findOneAndDelete({ ...recycledQuery(req.user._id), _id: req.params.id });
    return entry ? res.json({ message: "Recycled entry permanently deleted." }) : res.status(404).json({ message: "Recycled entry not found." });
  } catch (error) { return next(error); }
});

module.exports = router;
