const mongoose = require("mongoose");

// Defines one user or assistant message inside a conversation.
const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
  timestamp: { type: Date, default: Date.now },
}, { _id: true });

// Stores a private conversation and its ordered message history.
const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  title: { type: String, trim: true, maxlength: 120, default: "Conversation" },
  messages: { type: [messageSchema], default: [] },
}, { timestamps: true });

conversationSchema.index({ userId: 1, updatedAt: -1 });

// Chat can be stored in the requested `herwell` database while the rest of the
// existing application continues to use its configured MongoDB database.
const conversationDb = process.env.CONVERSATION_DB_NAME
  ? mongoose.connection.useDb(process.env.CONVERSATION_DB_NAME, { useCache: true })
  : mongoose.connection;

module.exports = conversationDb.model("Conversation", conversationSchema, "conversations");
