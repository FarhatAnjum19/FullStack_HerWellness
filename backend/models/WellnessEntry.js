const mongoose = require("mongoose");

// Defines one selected symptom and its severity for a check-in.
const symptomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  severity: { type: Number, min: 1, max: 10, default: 5 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  startedAt: { type: Date, default: null },
}, { _id: false });

const recommendationSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 500 },
  category: { type: String, default: "self-care", maxlength: 40 },
}, { _id: false });

// Stores each mood check-in and its recycle-bin status.
const wellnessEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  // `mood`, `severity`, and `notes` keep existing dashboard and old records compatible.
  mood: { type: String, enum: ["Radiant", "Good", "Okay", "Low", "Tender", "Happy", "Calm", "Relaxed", "Energetic", "Neutral", "Sad", "Anxious", "Stressed", "Irritated", "Angry", "Overwhelmed", "Low mood"] },
  primaryMood: { type: String, required: true, maxlength: 40 },
  additionalMoods: { type: [String], default: [] },
  moodIntensity: { type: Number, min: 1, max: 10, default: 5 },
  symptoms: { type: [symptomSchema], default: [] },
  severity: { type: Number, min: 1, max: 10, default: 5 },
  description: { type: String, maxlength: 2000, default: "" },
  notes: { type: String, maxlength: 2000, default: "" },
  recommendations: { type: [recommendationSchema], default: [] },
  supportiveMessage: { type: String, maxlength: 500, default: "" },
  date: { type: Date, required: true, default: Date.now },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

wellnessEntrySchema.index({ userId: 1, date: -1 });
wellnessEntrySchema.index({ userId: 1, deletedAt: 1, date: -1 });

module.exports = mongoose.model("WellnessEntry", wellnessEntrySchema);
