const express = require("express");
const mongoose = require("mongoose");
const Period = require("../models/Period");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const configuredDefault = Number(process.env.DEFAULT_CYCLE_LENGTH_DAYS);
const DEFAULT_CYCLE_LENGTH = Number.isInteger(configuredDefault) && configuredDefault > 0 && configuredDefault <= 365
  ? configuredDefault
  : 28;

// Checks an incoming date and converts it into a valid Date object.
function parseDate(value) {
  if (typeof value !== "string" || !datePattern.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

// Formats a date as YYYY-MM-DD for calendar responses.
function dayString(date) {
  return date ? new Date(date).toISOString().slice(0, 10) : null;
}

// Converts a cycle document into the fields used by the frontend.
function serializePeriod(entry) {
  return {
    _id: entry._id,
    startDate: dayString(entry.startDate),
    endDate: dayString(entry.endDate),
    notes: (entry.notes || []).map((note) => ({ _id: note._id, date: dayString(note.date), text: note.text })),
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

// Calculates recorded cycle lengths and an average from the user's history.
function calculateStats(entries) {
  const starts = entries
    .map((entry) => entry.startDate)
    .filter((date) => date instanceof Date && !Number.isNaN(date.getTime()))
    .sort((a, b) => a - b);
  const lengths = [];
  for (let index = 1; index < starts.length; index += 1) {
    const days = Math.round((starts[index] - starts[index - 1]) / 86400000);
    if (days > 0 && days <= 365) lengths.push(days);
  }

  const averageCycleLength = lengths.length
    ? Math.round(lengths.reduce((sum, length) => sum + length, 0) / lengths.length)
    : null;
  const usedDefault = averageCycleLength === null;
  const estimateDays = averageCycleLength ?? DEFAULT_CYCLE_LENGTH;
  const estimatedNextPeriod = starts.length
    ? new Date(starts[starts.length - 1].getTime() + estimateDays * 86400000)
    : null;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return {
    averageCycleLength,
    cycleLengths: lengths,
    estimatedNextPeriod: dayString(estimatedNextPeriod),
    estimatedDaysRemaining: estimatedNextPeriod
      ? Math.ceil((estimatedNextPeriod - today) / 86400000)
      : null,
    estimateType: usedDefault ? "general" : "based-on-history",
    estimateMessage: usedDefault
      ? "General 28-day estimate only; a personal pattern is not available yet. Cycle timing varies and this is not medically certain."
      : "Estimate based on your recorded history. Cycle timing varies, so this is not medically certain.",
  };
}

// Validates period start and end dates before saving them.
function validatePeriodDates(body, currentStart = null) {
  const startDate = parseDate(body?.startDate);
  const endDate = body?.endDate ? parseDate(body.endDate) : null;
  if (!startDate) return { error: "Choose a valid period start date." };
  if (body?.endDate && !endDate) return { error: "Choose a valid period end date." };
  if (endDate && endDate < startDate) return { error: "The end date cannot be before the start date." };

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (startDate > today || (endDate && endDate > today)) {
    return { error: "Only record period dates that have already happened." };
  }
  return { startDate, endDate, currentStart };
}

// Detects MongoDB's duplicate-key response for cycle dates.
function isDuplicateKey(error) {
  return error?.code === 11000;
}

router.use(requireAuth);

// Returns the user's cycle entries and calculated history summary.
router.get("/", async (req, res, next) => {
  try {
    const entries = await Period.find({ userId: req.user._id }).sort({ startDate: -1 }).lean();
    return res.json({ entries: entries.map(serializePeriod), stats: calculateStats(entries) });
  } catch (error) {
    return next(error);
  }
});

// Saves a new period entry after validating its dates.
router.post("/", async (req, res, next) => {
  try {
    const values = validatePeriodDates(req.body);
    if (values.error) return res.status(400).json({ message: values.error });
    const duplicate = await Period.exists({ userId: req.user._id, startDate: values.startDate });
    if (duplicate) return res.status(409).json({ message: "A period entry already starts on that date." });
    const entry = await Period.create({ userId: req.user._id, startDate: values.startDate, endDate: values.endDate });
    return res.status(201).json(serializePeriod(entry));
  } catch (error) {
    if (isDuplicateKey(error)) return res.status(409).json({ message: "A period entry already starts on that date." });
    return next(error);
  }
});

// Updates the dates for a cycle owned by the signed-in user.
router.patch("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Period entry not found." });
    const values = validatePeriodDates(req.body);
    if (values.error) return res.status(400).json({ message: values.error });
    const entry = await Period.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { startDate: values.startDate, endDate: values.endDate } },
      { new: true, runValidators: true },
    );
    if (!entry) return res.status(404).json({ message: "Period entry not found." });
    return res.json(serializePeriod(entry));
  } catch (error) {
    if (isDuplicateKey(error)) return res.status(409).json({ message: "A period entry already starts on that date." });
    return next(error);
  }
});

// Removes one cycle entry after checking that the user owns it.
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Period entry not found." });
    const entry = await Period.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: "Period entry not found." });
    return res.json({ message: "Period entry deleted." });
  } catch (error) {
    return next(error);
  }
});

// Adds a private note to one of the user's cycle entries.
router.post("/:id/notes", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Cycle entry not found." });
    const date = parseDate(req.body?.date);
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!date) return res.status(400).json({ message: "Choose a valid date for your note." });
    if (!text || text.length > 1000) return res.status(400).json({ message: "Write a note up to 1,000 characters." });
    const entry = await Period.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: "Cycle entry not found." });
    entry.notes.push({ date, text });
    await entry.save();
    return res.status(201).json(serializePeriod(entry));
  } catch (error) {
    return next(error);
  }
});

// Updates a private note while checking ownership of its cycle and note IDs.
router.patch("/:id/notes/:noteId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.noteId)) {
      return res.status(404).json({ message: "Cycle note not found." });
    }
    const date = parseDate(req.body?.date);
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!date) return res.status(400).json({ message: "Choose a valid date for your note." });
    if (!text || text.length > 1000) return res.status(400).json({ message: "Write a note up to 1,000 characters." });
    const entry = await Period.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: "Cycle entry not found." });
    const note = entry.notes.id(req.params.noteId);
    if (!note) return res.status(404).json({ message: "Cycle note not found." });
    note.date = date;
    note.text = text;
    await entry.save();
    return res.json(serializePeriod(entry));
  } catch (error) {
    return next(error);
  }
});

// Deletes a private note without deleting the related cycle entry.
router.delete("/:id/notes/:noteId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.noteId)) {
      return res.status(404).json({ message: "Cycle note not found." });
    }
    const entry = await Period.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: "Cycle entry not found." });
    const note = entry.notes.id(req.params.noteId);
    if (!note) return res.status(404).json({ message: "Cycle note not found." });
    note.deleteOne();
    await entry.save();
    return res.json(serializePeriod(entry));
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
