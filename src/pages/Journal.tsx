import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Plus, Trash2, Edit3, Save, AlertCircle, Smile, Meh, Frown, Zap, Heart, Moon, HelpCircle, Minus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface Entry {
  id: string;
  title: string;
  content: string;
  date: string;
  mood: string;
}

// No emojis — icon + label system
const moods = [
  { key: "happy",       label: "Happy",       icon: Smile,     color: "text-yellow-500" },
  { key: "calm",        label: "Calm",        icon: Heart,     color: "text-pink-400" },
  { key: "sad",         label: "Sad",         icon: Frown,     color: "text-blue-400" },
  { key: "angry",       label: "Frustrated",  icon: Zap,       color: "text-red-400" },
  { key: "tired",       label: "Tired",       icon: Moon,      color: "text-indigo-400" },
  { key: "thoughtful",  label: "Reflective",  icon: HelpCircle,color: "text-purple-400" },
  { key: "neutral",     label: "Neutral",     icon: Meh,       color: "text-gray-400" },
  { key: "loved",       label: "Loved",       icon: Minus,     color: "text-rose-400" },
];

function getMoodMeta(key: string) {
  // Handle legacy emoji values from old frontend
  const emojiToKey: Record<string, string> = {
    "😊": "happy", "🥰": "loved", "😌": "calm", "😤": "angry",
    "😴": "tired", "🤔": "thoughtful", "😐": "neutral", "😔": "sad",
  };
  const resolved = emojiToKey[key] ?? key;
  return moods.find((m) => m.key === resolved) ?? moods.find((m) => m.key === "neutral")!;
}

const Journal = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [view, setView] = useState<"list" | "write">("list");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("neutral");
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.get<{ entries: Array<{ _id: string; title: string; content: string; mood: string; updatedAt: string }> }>(
      "/journal", token
    )
      .then((data) =>
        setEntries(data.entries.map((e) => ({
          id: e._id, title: e.title, content: e.content,
          mood: e.mood, date: e.updatedAt.slice(0, 10),
        })))
      )
      .catch(() => setLoadError("Couldn't load your entries. Please try refreshing."));
  }, [token]);

  function startNew() {
    setEditingEntry(null); setTitle(""); setContent(""); setMood("neutral");
    setSaveError(""); setView("write");
  }

  function startEdit(entry: Entry) {
    setEditingEntry(entry); setTitle(entry.title);
    setContent(entry.content); setMood(getMoodMeta(entry.mood).key);
    setSaveError(""); setView("write");
  }

  async function saveEntry() {
    if (!title.trim() || !content.trim() || !token) return;
    setIsSaving(true); setSaveError("");
    try {
      if (editingEntry) {
        const data = await api.put<{ entry: { _id: string; title: string; content: string; mood: string; updatedAt: string } }>(
          `/journal/${editingEntry.id}`, { title, content, mood, tags: [] }, token
        );
        setEntries((prev) => prev.map((e) =>
          e.id === editingEntry.id
            ? { id: data.entry._id, title: data.entry.title, content: data.entry.content, mood: data.entry.mood, date: data.entry.updatedAt.slice(0, 10) }
            : e
        ));
      } else {
        const data = await api.post<{ entry: { _id: string; title: string; content: string; mood: string; updatedAt: string } }>(
          "/journal", { title, content, mood, tags: [] }, token
        );
        setEntries((prev) => [
          { id: data.entry._id, title: data.entry.title, content: data.entry.content, date: data.entry.updatedAt.slice(0, 10), mood: data.entry.mood },
          ...prev,
        ]);
      }
      setView("list");
    } catch {
      setSaveError("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteEntry(id: string) {
    if (!token) return;
    try {
      await api.delete(`/journal/${id}`, token);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setLoadError("Couldn't delete entry. Please try again.");
    }
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="glass-card rounded-none p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => view === "write" ? setView("list") : navigate("/")}
            className="p-2 rounded-xl hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <p className="font-semibold text-foreground">
            {view === "list" ? "My Journal" : editingEntry ? "Edit Entry" : "New Entry"}
          </p>
        </div>
        {view === "list" && (
          <button onClick={startNew} className="p-2 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity">
            <Plus className="w-5 h-5" />
          </button>
        )}
        {view === "write" && (
          <button onClick={saveEntry} disabled={isSaving || !title.trim() || !content.trim()}
            className="p-2 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40">
            <Save className="w-5 h-5" />
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {/* List */}
        {view === "list" && (
          <motion.div key="list"
            initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="flex-1 overflow-y-auto p-6 space-y-4">
            {loadError && (
              <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" />{loadError}
              </div>
            )}
            {entries.length === 0 && !loadError && (
              <div className="flex flex-col items-center justify-center mt-28 gap-3 text-center">
                <Edit3 className="w-10 h-10 text-muted-foreground/30" />
                <p className="text-muted-foreground text-sm">No entries yet.</p>
                <p className="text-muted-foreground/60 text-xs">Tap + to write your first thought.</p>
              </div>
            )}
            {entries.map((entry, i) => {
              const meta = getMoodMeta(entry.mood);
              const Icon = meta.icon;
              return (
                <motion.div key={entry.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                  className="glass-card rounded-2xl p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${meta.color}`} />
                      <span className="text-xs text-muted-foreground shrink-0">{meta.label}</span>
                      <span className="font-semibold text-foreground truncate ml-1">{entry.title}</span>
                    </div>
                    <div className="flex gap-1 shrink-0 ml-2">
                      <button onClick={() => startEdit(entry)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                        <Edit3 className="w-4 h-4 text-muted-foreground" />
                      </button>
                      <button onClick={() => deleteEntry(entry.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{entry.content}</p>
                  <p className="text-xs text-muted-foreground/60">{entry.date}</p>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Write */}
        {view === "write" && (
          <motion.div key="write"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}
            className="flex-1 min-h-0 flex flex-col p-6 gap-4">

            {/* Mood picker — icon buttons */}
            <div className="flex gap-2 flex-wrap shrink-0">
              {moods.map((m) => {
                const Icon = m.icon;
                const selected = mood === m.key;
                return (
                  <button key={m.key} onClick={() => setMood(m.key)}
                    title={m.label}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      selected ? "bg-primary/15 ring-2 ring-primary/40 text-foreground" : "bg-secondary hover:bg-accent text-muted-foreground"
                    }`}>
                    <Icon className={`w-3.5 h-3.5 ${selected ? m.color : ""}`} />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Title */}
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Entry title..."
              className="bg-transparent text-xl font-semibold text-foreground placeholder:text-muted-foreground outline-none border-b border-border pb-2 shrink-0" />

            {/* Notebook — flex-1 + min-h-0 so it fills remaining space and scrolls internally */}
            <div className="flex-1 min-h-0 glass-card rounded-2xl relative overflow-hidden">
              {/* Red margin line */}
              <div className="absolute left-10 top-0 bottom-0 w-px bg-destructive/20 pointer-events-none z-10" />
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your thoughts..."
                style={{ lineHeight: "2rem" }}
                className="absolute inset-0 w-full h-full bg-transparent text-base text-foreground placeholder:text-muted-foreground outline-none resize-none notebook-line px-6 pl-12 pt-2 pb-4 overflow-y-auto"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-1 shrink-0">
              <span className="text-xs text-muted-foreground/60">{wordCount} word{wordCount !== 1 ? "s" : ""}</span>
              {saveError && (
                <span className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />{saveError}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Journal;
