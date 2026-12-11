const express = require("express");
const User = require("../models/User");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxAvatarBytes = 1.5 * 1024 * 1024;

// Shapes profile fields for the frontend without returning password data.
function profileResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    age: user.age,
    condition: user.condition,
    avatarData: user.avatarData || "",
  };
}

// Returns the authenticated user's saved profile.
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+avatarData");
    return res.json(profileResponse(user));
  } catch (error) {
    return next(error);
  }
});

// Validates and updates the authenticated user's profile fields.
router.patch("/", requireAuth, async (req, res, next) => {
  try {
    const updates = {};
    const { name, email, avatarData } = req.body || {};

    if (Object.hasOwn(req.body || {}, "name")) {
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
        return res.status(400).json({ message: "Name must be between 2 and 80 characters." });
      }
      updates.name = name.trim();
    }

    if (Object.hasOwn(req.body || {}, "email")) {
      const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!emailPattern.test(cleanEmail) || cleanEmail.length > 254) {
        return res.status(400).json({ message: "Please enter a valid email address." });
      }
      updates.email = cleanEmail;
    }

    if (Object.hasOwn(req.body || {}, "avatarData")) {
      if (avatarData === null || avatarData === "") {
        updates.avatarData = "";
      } else if (typeof avatarData === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarData)) {
        const base64 = avatarData.slice(avatarData.indexOf(",") + 1);
        const imageBytes = Buffer.from(base64, "base64").byteLength;
        if (imageBytes > maxAvatarBytes) {
          return res.status(413).json({ message: "Profile images must be 1.5 MB or smaller." });
        }
        updates.avatarData = avatarData;
      } else {
        return res.status(400).json({ message: "Choose a PNG, JPEG, or WebP image." });
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "There are no profile changes to save." });
    }

    await User.findByIdAndUpdate(req.user._id, updates, { runValidators: true });
    const updatedUser = await User.findById(req.user._id).select("+avatarData");
    return res.json(profileResponse(updatedUser));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That email is already linked to another account." });
    }
    return next(error);
  }
});

module.exports = router;
