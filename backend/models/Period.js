const mongoose = require("mongoose");

// Stores a user's recorded period dates and private notes for each cycle.
const periodSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  notes: [{
    date: { type: Date, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  }],
}, { timestamps: true });

periodSchema.index({ userId: 1, startDate: -1 });
periodSchema.index({ userId: 1, startDate: 1 }, { unique: true });

// Keep the existing `cycles` collection as the single source of cycle records.
module.exports = mongoose.model("Period", periodSchema, "cycles");
