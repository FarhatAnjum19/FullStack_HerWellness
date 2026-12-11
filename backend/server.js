
// // Creates the Express API, registers its routes, and starts after MongoDB connects.
// const express = require("express");
// const cors = require("cors");
// require("dotenv").config();

// const connectDB = require("./config/db");

// const app = express();

// // Middleware
// // Allows the Vite frontend on its usual ports and the configured production URL.
// const allowedOrigins = new Set([
//   "http://localhost:5173",
//   "http://localhost:5174",
//   "http://127.0.0.1:5173",
//   "http://127.0.0.1:5174",
//   ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.replace(/\/$/, "")] : []),
// ]);
// app.use(cors({
//   origin(origin, callback) {
//     if (!origin || allowedOrigins.has(origin)) return callback(null, true);
//     return callback(new Error("This frontend origin is not allowed."));
//   },
//   credentials: true,
// }));
// app.use(express.json({ limit: "3mb" }));
// // Maps each API section to its route handlers.
// app.use("/api/auth", require("./routes/auth"));
// app.use("/api/dashboard", require("./routes/dashboard"));
// app.use("/api/profile", require("./routes/profile"));
// app.use("/api/periods", require("./routes/periods"));
// app.use("/api/wellness", require("./routes/wellness"));
// app.use("/api/moods", require("./routes/wellness"));
// app.use("/api/articles", require("./routes/articles"));
// app.use("/api/meals", require("./routes/meals"));

// // Test route
// // Confirms that the backend process is responding.
// app.get("/", (req, res) => {
//   res.send("HerWellness Backend is Running!");
// });

// // Returns a clear response when no registered route matches the request.
// app.use((req, res) => {
//   res.status(404).json({ message: "Route not found." });
// });

// // Converts unexpected errors into a safe API response.
// app.use((error, req, res, next) => {
//   console.error("Request failed:", error.message);
//   if (res.headersSent) return next(error);
//   if (error.type === "entity.parse.failed") {
//     return res.status(400).json({ message: "Request body must contain valid JSON." });
//   }
//   return res.status(500).json({ message: "Something went wrong. Please try again." });
// });

// // Start server after MongoDB connects
// // Checks required settings, connects to MongoDB, then listens for requests.
// const startServer = async () => {
//   try {
//     if (!process.env.MONGO_URI) {
//       throw new Error("MONGO_URI is missing from backend/.env");
//     }
//     if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
//       throw new Error("JWT_SECRET must be set to a secret with at least 32 characters");
//     }
//     await connectDB();

//     const PORT = process.env.PORT || 5000;

//     app.listen(PORT, () => {
//       console.log(`HerWellness Server running on port ${PORT}`);
//     });
//   } catch (error) {
//     console.error("Server startup failed:", error.message);
//     process.exit(1);
//   }
// };

// startServer();




// Creates the Express API, registers its routes, and starts after MongoDB connects.
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

// Allowed frontend origins
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "https://herwellness-frontend.onrender.com",

  // Support either environment variable name.
  ...(process.env.FRONTEND_URL
    ? [process.env.FRONTEND_URL]
    : []),
  ...(process.env.CLIENT_URL
    ? [process.env.CLIENT_URL]
    : []),
].map(origin => origin.trim().replace(/\/+$/, "")));

// CORS middleware - must come before API routes.
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ""))) {
      return callback(null, true);
    }

    console.error("Blocked CORS origin:", origin);
    return callback(new Error("This frontend origin is not allowed."));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json({ limit: "3mb" }));

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/periods", require("./routes/periods"));
app.use("/api/wellness", require("./routes/wellness"));
app.use("/api/moods", require("./routes/wellness"));
app.use("/api/articles", require("./routes/articles"));
app.use("/api/meals", require("./routes/meals"));

// Backend test route
app.get("/", (req, res) => {
  res.send("HerWellness Backend is Running!");
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

// Error handler
app.use((error, req, res, next) => {
  console.error("Request failed:", error.message);

  if (res.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Request body must contain valid JSON."
    });
  }

  if (error.message === "This frontend origin is not allowed.") {
    return res.status(403).json({
      message: "Frontend origin is not allowed by CORS."
    });
  }

  return res.status(500).json({
    message: "Something went wrong. Please try again."
  });
});

// Start server after MongoDB connects
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("JWT_SECRET must contain at least 32 characters.");
    }

    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`HerWellness Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
