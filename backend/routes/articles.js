const express = require("express");
const articles = require("../data/articles");

const router = express.Router();
const categories = ["Everything", ...new Set(articles.map((article) => article.category))];

// Filters the article library by search text and category.
router.get("/", (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  const category = typeof req.query.category === "string" ? req.query.category : "Everything";
  const filtered = articles.filter((article) => {
    const matchesCategory = category === "Everything" || article.category === category;
    const searchableText = `${article.title} ${article.category} ${article.text}`.toLowerCase();
    return matchesCategory && (!search || searchableText.includes(search));
  });

  return res.json({
    articles: filtered,
    categories,
    featured: articles.find((article) => article.featured) || null,
  });
});

// Returns one article using its URL-friendly slug.
router.get("/:slug", (req, res) => {
  const article = articles.find((item) => item.slug === req.params.slug);
  if (!article) return res.status(404).json({ message: "Article not found." });
  return res.json(article);
});

module.exports = router;
