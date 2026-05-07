import axios from "axios";
import { z } from "zod";
import { config } from "./config.js";
import { authMiddleware } from "./auth.js";
import { ChatMessage, GratitudeEntry, JournalEntry, MeditationSession, MusicPreference } from "./models.js";

const journalSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  mood: z.string().default("neutral"),
  tags: z.array(z.string()).optional().default([]),
});

export function registerAppRoutes(app) {
  app.get("/health", (_req, res) => res.json({ ok: true }));

  // ── Dashboard summary ──────────────────────────────────────────────
  app.get("/dashboard/summary", authMiddleware, async (req, res) => {
    try {
      const userId = req.user.id;
      const now = new Date();

      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      weekStart.setHours(0, 0, 0, 0);

      const recentEntries = await JournalEntry.find({ userId })
        .sort({ updatedAt: -1 })
        .limit(14)
        .select("mood updatedAt title");

      const entryDays = new Set(recentEntries.map((e) => new Date(e.updatedAt).toDateString()));
      let streak = 0;
      const cursor = new Date(now);
      while (streak < 30) {
        if (entryDays.has(cursor.toDateString())) {
          streak++;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }

      const moodHistory = recentEntries
        .slice(0, 7)
        .reverse()
        .map((e) => ({
          date: new Date(e.updatedAt).toLocaleDateString("en-GB", { weekday: "short" }),
          mood: e.mood,
          title: e.title,
        }));

      const weekSessions = await MeditationSession.find({
        userId,
        createdAt: { $gte: weekStart },
      }).select("durationSeconds type");

      const meditationMinutes = Math.round(
        weekSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
      );

      const totalEntries = await JournalEntry.countDocuments({ userId });

      res.json({
        streak,
        moodHistory,
        meditationMinutes,
        meditationSessions: weekSessions.length,
        totalEntries,
      });
    } catch (error) {
      res.status(500).json({ error: "Could not load dashboard data" });
    }
  });

  // ── Journal ────────────────────────────────────────────────────────
  app.get("/journal", authMiddleware, async (req, res) => {
    try {
      const items = await JournalEntry.find({ userId: req.user.id }).sort({ updatedAt: -1 });
      res.json({ entries: items });
    } catch {
      res.status(500).json({ error: "Could not load journal entries" });
    }
  });

  app.post("/journal", authMiddleware, async (req, res) => {
    try {
      const parsed = journalSchema.parse(req.body);
      const entry = await JournalEntry.create({ ...parsed, userId: req.user.id });
      res.status(201).json({ entry });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  app.put("/journal/:id", authMiddleware, async (req, res) => {
    try {
      const parsed = journalSchema.parse(req.body);
      const entry = await JournalEntry.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.id },
        parsed,
        { new: true }
      );
      if (!entry) return res.status(404).json({ error: "Entry not found" });
      res.json({ entry });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  app.delete("/journal/:id", authMiddleware, async (req, res) => {
    try {
      const deleted = await JournalEntry.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.id,
      });
      if (!deleted) return res.status(404).json({ error: "Entry not found" });
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Could not delete entry" });
    }
  });

  // ── Chat ───────────────────────────────────────────────────────────
  app.get("/chat/history", authMiddleware, async (req, res) => {
    try {
      const messages = await ChatMessage.find({ userId: req.user.id })
        .sort({ createdAt: 1 })
        .limit(50)
        .select("role content createdAt");
      res.json({ messages });
    } catch {
      res.status(500).json({ error: "Could not load chat history" });
    }
  });

  app.post("/chat/message", authMiddleware, async (req, res) => {
    const schema = z.object({
      message: z.string().min(1),
      sessionId: z.string().optional().default("default"),
    });

    let parsed;
    try {
      parsed = schema.parse(req.body);
    } catch (error) {
      return res.status(400).json({ error: error.message || "Invalid request" });
    }

    try {
      await ChatMessage.create({
        userId: req.user.id,
        sessionId: parsed.sessionId,
        role: "user",
        content: parsed.message,
      });

      const history = await ChatMessage.find({ userId: req.user.id })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("role content");
      const historyForAI = history.reverse().map((m) => ({ role: m.role, content: m.content }));

      const aiResponse = await axios.post(`${config.pythonServiceUrl}/ai/chat`, {
        message: parsed.message,
        userId: req.user.id,
        history: historyForAI,
      });

      const reply = aiResponse.data.reply || "I am here with you.";
      const source = aiResponse.data.source || "fallback";

      await ChatMessage.create({
        userId: req.user.id,
        sessionId: parsed.sessionId,
        role: "assistant",
        content: reply,
      });

      res.json({ reply, source });
    } catch (error) {
      if (error.code === "ECONNREFUSED" || error.response) {
        return res.status(502).json({ error: "AI service unavailable" });
      }
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  // ── Music ──────────────────────────────────────────────────────────
  app.get("/music/preferences", authMiddleware, async (req, res) => {
    try {
      const pref = await MusicPreference.findOne({ userId: req.user.id });
      res.json({ preferences: pref || { selectedMood: "All", favorites: [], recentlyPlayed: [] } });
    } catch {
      res.status(500).json({ error: "Could not load preferences" });
    }
  });

  app.put("/music/preferences", authMiddleware, async (req, res) => {
    try {
      const schema = z.object({
        selectedMood: z.string().optional(),
        favorites: z.array(z.number()).optional(),
        recentlyPlayed: z.array(z.number()).optional(),
      });
      const parsed = schema.parse(req.body);
      const pref = await MusicPreference.findOneAndUpdate(
        { userId: req.user.id },
        { $set: parsed, $setOnInsert: { userId: req.user.id } },
        { new: true, upsert: true }
      );
      res.json({ preferences: pref });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  // ── Meditation ─────────────────────────────────────────────────────
  app.get("/meditation/sessions", authMiddleware, async (req, res) => {
    try {
      const sessions = await MeditationSession.find({ userId: req.user.id })
        .sort({ createdAt: -1 })
        .limit(30)
        .select("type durationSeconds createdAt");
      res.json({ sessions });
    } catch {
      res.status(500).json({ error: "Could not load sessions" });
    }
  });

  app.post("/meditation/session", authMiddleware, async (req, res) => {
    try {
      const schema = z.object({
        type: z.enum(["yoga", "breathing"]),
        durationSeconds: z.number().int().positive(),
      });
      const parsed = schema.parse(req.body);
      const session = await MeditationSession.create({ ...parsed, userId: req.user.id });
      res.status(201).json({ session });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  // ── Profile / Onboarding ───────────────────────────────────────────
  app.post("/profile/onboarding", authMiddleware, async (req, res) => {
    res.json({ ok: true });
  });

  // ── Gratitude Wall ─────────────────────────────────────────────────
  app.get("/gratitude", authMiddleware, async (req, res) => {
    try {
      const entries = await GratitudeEntry.find({ userId: req.user.id })
        .sort({ createdAt: -1 })
        .limit(100);
      res.json({ entries });
    } catch {
      res.status(500).json({ error: "Could not load gratitude entries" });
    }
  });

  app.post("/gratitude", authMiddleware, async (req, res) => {
    try {
      const schema = z.object({ text: z.string().min(1).max(280) });
      const { text } = schema.parse(req.body);
      const entry = await GratitudeEntry.create({ userId: req.user.id, text });
      res.status(201).json({ entry });
    } catch (error) {
      res.status(400).json({ error: error.message || "Invalid request" });
    }
  });

  app.delete("/gratitude/:id", authMiddleware, async (req, res) => {
    try {
      const deleted = await GratitudeEntry.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.id,
      });
      if (!deleted) return res.status(404).json({ error: "Entry not found" });
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Could not delete entry" });
    }
  });
}
