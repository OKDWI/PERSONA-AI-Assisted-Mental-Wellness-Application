import mongoose from "mongoose";

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

const journalEntrySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    mood: { type: String, default: "neutral" },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

const chatMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sessionId: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

const musicPreferenceSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    selectedMood: { type: String, default: "All" },
    favorites: [{ type: Number }],
    recentlyPlayed: [{ type: Number }],
  },
  { timestamps: true }
);

const meditationSessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["yoga", "breathing"], required: true },
    durationSeconds: { type: Number, required: true },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const User = model("User", userSchema);
export const JournalEntry = model("JournalEntry", journalEntrySchema);
export const ChatMessage = model("ChatMessage", chatMessageSchema);
export const MusicPreference = model("MusicPreference", musicPreferenceSchema);
export const MeditationSession = model("MeditationSession", meditationSessionSchema);

const gratitudeEntrySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 280 },
    // Random tilt angle stored so it's stable across renders (-6 to +6 degrees)
    tilt: { type: Number, default: () => (Math.random() - 0.5) * 12 },
  },
  { timestamps: true }
);

export const GratitudeEntry = model("GratitudeEntry", gratitudeEntrySchema);
