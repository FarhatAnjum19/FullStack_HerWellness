const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedConditions = ["PCOS", "PCOD", "Exploring", "Prefer not to say"];
const RESET_TTL_MS = 10 * 60 * 1000;
const RESET_RESEND_MS = 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;

// Hashes a reset code before it is stored in the user document.
function hashCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// Sends a password reset code through the configured Resend account.
async function sendResetEmail(email, code) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your HerWellness password reset code",
      text: `Your HerWellness password reset code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;color:#49364f;max-width:520px;margin:auto;padding:28px"><h1 style="color:#cd6d8d">HerWellness</h1><p>Use this code to reset your password:</p><p style="font-size:32px;letter-spacing:8px;font-weight:bold">${code}</p><p>This code expires in 10 minutes. If you did not request a reset, you can ignore this email.</p></div>`,
    }),
  });
  if (!response.ok) throw new Error("Email delivery failed");
  return true;
}

// Returns account fields that are safe to send to the browser.
function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    age: user.age,
    condition: user.condition,
  };
}

// Creates the signed session token used by protected API routes.
function createToken(user) {
  return jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// Validates a new account, stores a password hash, and returns a login token.
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, age, password, condition } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const numericAge = Number(age);

    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ message: "Please enter a name between 2 and 80 characters." });
    }
    if (!emailPattern.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 110) {
      return res.status(400).json({ message: "Please enter an age between 13 and 110." });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Password must be between 8 and 128 characters." });
    }
    if (!allowedConditions.includes(condition)) {
      return res.status(400).json({ message: "Please choose a health focus from the list." });
    }

    const existingUser = await User.findOne({ email: cleanEmail }).select("_id");
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      age: numericAge,
      condition,
      passwordHash,
    });

    return res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    }
    return next(error);
  }
});

// Checks the email and password and returns a session for a valid account.
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!emailPattern.test(cleanEmail) || typeof password !== "string" || !password.length) {
      return res.status(400).json({ message: "Enter your email address and password." });
    }

    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    return res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

// Creates a short-lived reset code and emails it without revealing unknown accounts.
router.post("/forgot-password", async (req, res, next) => {
  try {
    const cleanEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!emailPattern.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
      return res.status(503).json({ message: "Password reset email is not configured yet. Add RESEND_API_KEY and MAIL_FROM to backend/.env." });
    }

    const user = await User.findOne({ email: cleanEmail }).select("+passwordResetLastSentAt");
    if (!user) return res.json({ message: "If an account exists for that email, a reset code has been sent." });
    if (user.passwordResetLastSentAt && Date.now() - user.passwordResetLastSentAt.getTime() < RESET_RESEND_MS) {
      return res.status(429).json({ message: "Please wait a minute before requesting another code." });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    user.passwordResetCodeHash = hashCode(code);
    user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
    user.passwordResetAttempts = 0;
    user.passwordResetLastSentAt = new Date();
    await user.save();
    try {
      await sendResetEmail(user.email, code);
    } catch (deliveryError) {
      user.passwordResetCodeHash = undefined;
      user.passwordResetExpiresAt = undefined;
      user.passwordResetLastSentAt = undefined;
      await user.save();
      return res.status(502).json({ message: "We couldn't send the email just now. Please try again shortly." });
    }
    return res.json({ message: "If an account exists for that email, a reset code has been sent." });
  } catch (error) {
    return next(error);
  }
});

// Verifies a reset code, changes the password hash, and invalidates the code.
router.post("/reset-password", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const password = req.body?.password;
    if (!emailPattern.test(email) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Enter the email address and the 6-digit code." });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Your new password must be between 8 and 128 characters." });
    }
    const user = await User.findOne({ email }).select("+passwordHash +passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");
    if (!user || !user.passwordResetCodeHash || !user.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ message: "That code has expired or is not valid. Request a new one and try again." });
    }
    if (user.passwordResetAttempts >= RESET_MAX_ATTEMPTS) {
      return res.status(429).json({ message: "Too many incorrect attempts. Request a new reset code." });
    }
    const submittedHash = Buffer.from(hashCode(code), "hex");
    const storedHash = Buffer.from(user.passwordResetCodeHash, "hex");
    if (submittedHash.length !== storedHash.length || !crypto.timingSafeEqual(submittedHash, storedHash)) {
      user.passwordResetAttempts += 1;
      await user.save();
      return res.status(400).json({ message: "That code is incorrect. Please check your email and try again." });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.passwordChangedAt = new Date();
    user.passwordResetCodeHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetAttempts = 0;
    await user.save();
    return res.json({ message: "Your password has been changed. You can now sign in." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
