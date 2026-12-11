const express = require("express");
const Period = require("../models/Period");
const WellnessEntry = require("../models/WellnessEntry");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// Combines the signed-in user's recent cycle and mood activity.
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user._id;
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [latestPeriod, moodCount, symptomCount, recentPeriods, recentWellness] = await Promise.all([
      Period.findOne({ userId }).sort({ startDate: -1 }).lean(),
      WellnessEntry.countDocuments({ userId, deletedAt: null, date: { $gte: monthStart } }),
      WellnessEntry.countDocuments({ userId, deletedAt: null, "symptoms.0": { $exists: true }, date: { $gte: monthStart } }),
      Period.find({ userId }).sort({ createdAt: -1 }).limit(4).lean(),
      WellnessEntry.find({ userId, deletedAt: null }).sort({ createdAt: -1 }).limit(4).lean(),
    ]);

    let cycleDay = null;
    if (latestPeriod?.startDate) {
      const today = new Date();
      const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      const start = new Date(latestPeriod.startDate);
      const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
      cycleDay = Math.floor((todayUtc - startUtc) / 86400000) + 1;
    }

    const recentActivity = [
      ...recentPeriods.map((entry) => ({ type: "period", title: "Period dates recorded", date: entry.createdAt })),
      ...recentWellness.map((entry) => ({ type: "wellness", title: `${entry.mood} mood check-in`, date: entry.createdAt })),
      { type: "account", title: "Your account was created", date: req.user.createdAt },
    ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 3);

    return res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        age: req.user.age,
        condition: req.user.condition,
      },
      cycleDay,
      moodCount,
      symptomCount,
      recentActivity,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
