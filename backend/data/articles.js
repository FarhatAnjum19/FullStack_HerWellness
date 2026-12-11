// Provides the educational articles shown in the learning library.
const articles = [
  {
    slug: "pcos-explained-with-care",
    category: "Understanding PCOS",
    title: "PCOS, explained with care",
    read: "6 min read",
    color: "peach",
    icon: "flower",
    featured: true,
    text: "A gentle introduction to what PCOS can mean, and the many ways it can show up.",
    content: [
      "PCOS experiences are personal, and no two people describe their day-to-day wellbeing in exactly the same way. Learning can help you find language for your questions and observations.",
      "If you have questions about your own health, a qualified healthcare professional can help you explore them and discuss care that fits your situation.",
    ],
  },
  {
    slug: "softer-morning-rituals",
    category: "Everyday wellbeing",
    title: "Small rituals for softer mornings",
    read: "4 min read",
    color: "lilac",
    icon: "sun",
    featured: false,
    text: "A few grounding ideas to make room for yourself before the day begins.",
    content: [
      "A morning ritual does not need to be elaborate. A quiet moment, a glass of water, or a short stretch can be a gentle way to begin noticing what you need.",
      "Try only what feels comfortable. Small routines can change from day to day, and it is okay if a particular idea is not right for you.",
    ],
  },
  {
    slug: "listen-without-judgment",
    category: "Mind & body",
    title: "Listening to your body without judgment",
    read: "7 min read",
    color: "sage",
    icon: "wind",
    featured: false,
    text: "Notice patterns with curiosity, and build a kinder relationship with your body.",
    content: [
      "Noticing how you feel can be a simple act of curiosity. A brief note about your mood, energy, or comfort may help you remember what a day was like.",
      "There is no need to judge what you notice or to find a pattern immediately. If a concern is affecting you, consider bringing your questions to a healthcare professional.",
    ],
  },
];

module.exports = articles;
