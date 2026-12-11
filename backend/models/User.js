const mongoose = require("mongoose");

// Stores account details, password hashes, profile photos, and reset-code state.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    age: {
      type: Number,
      required: true,
      min: 13,
      max: 110,
    },
    condition: {
      type: String,
      required: true,
      enum: ["PCOS", "PCOD", "Exploring", "Prefer not to say"],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatarData: {
      type: String,
      default: "",
      select: false,
    },
    passwordResetCodeHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    passwordResetAttempts: { type: Number, default: 0, select: false },
    passwordResetLastSentAt: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
