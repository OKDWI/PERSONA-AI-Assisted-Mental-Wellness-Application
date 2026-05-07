import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Plus, Trash2, Sparkles, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface GratitudeEntry {
  _id: string;
  text: string;
  tilt: number;
  createdAt: string;
}

// Warm card colours — subtle variety so the wall feels alive
const cardColours = [
  "bg-amber-50   border-amber-200/60",
  "bg-rose-50    border-rose-200/60",
  "bg-violet-50  border-violet-200/60",
  "bg-sky-50     border-sky-200/60",
  "bg-emerald-50 border-emerald-200/60",
  "bg-orange-50  border-orange-200/60",
];

function cardColour(id: string) {
  // Stable colour per entry based on id characters
  const n = id.charCodeAt(id.length - 1) + id.charCodeAt(id.length - 2);
  return cardColours[n % cardColours.length];
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// Check if the user already has an entry for today
function hasEntryToday(entries: GratitudeEntry[]) {
  const today = new Date().toDateString();
  return entries.some((e) => new Date(e.createdAt).toDateString() === today);
}

export default function Gratitude() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [text, setText] = useState("");
  const [composing, setComposing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!token) return;
    api.get<{ entries: GratitudeEntry[] }>("/gratitude", token)
      .then((d) => setEntries(d.entries))
      .catch(() => setLoadError("Couldn't load your wall. Please try refreshing."));
  }, [token]);

  useEffect(() => {
    if (composing) textareaRef.current?.focus();
  }, [composing]);

  const alreadyToday = hasEntryToday(entries);

  async function save() {
    if (!text.trim() || !token) return;
    setIsSaving(true);
    setSaveError("");
    try {
      const data = await api.post<{ entry: GratitudeEntry }>("/gratitude", { text: text.trim() }, token);
      setEntries((prev) => [data.entry, ...prev]);
      setText("");
      setComposing(false);
    } catch {
      setSaveError("Couldn't save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(id: string) {
    if (!token) return;
    try {
      await api.delete(`/gratitude/${id}`, token);
      setEntries((prev) => prev.filter((e) => e._id !== id));
    } catch {
      setLoadError("Couldn't remove that entry.");
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="glass-card rounded-none p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 rounded-xl hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <Sparkles className="w-5 h-5 text-primary" />
          <p className="font-semibold text-foreground">Gratitude Wall</p>
        </div>

        {!alreadyToday && !composing && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setComposing(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Today's moment
          </motion.button>
        )}
      </div>

      {/* Compose card */}
      <AnimatePresence>
        {composing && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="mx-6 mt-5 glass-card rounded-2xl p-5 flex flex-col gap-3"
          >
            <p className="text-sm font-medium text-foreground">
              What's one thing you're grateful for today?
            </p>
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); }
                if (e.key === "Escape") { setComposing(false); setText(""); }
              }}
              maxLength={280}
              rows={3}
              placeholder="Something small is perfectly enough..."
              className="w-full bg-secondary/40 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all resize-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground/60">{text.length} / 280</span>
              <div className="flex gap-2">
                <button
                  onClick={() => { setComposing(false); setText(""); setSaveError(""); }}
                  className="px-4 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={!text.trim() || isSaving}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  {isSaving ? "Saving..." : "Add to wall"}
                </button>
              </div>
            </div>
            {saveError && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />{saveError}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Already written today nudge */}
      {alreadyToday && !composing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mx-6 mt-5 px-4 py-3 bg-primary/8 rounded-xl text-sm text-muted-foreground text-center"
        >
          You've added today's moment. Come back tomorrow.
        </motion.div>
      )}

      {/* Error */}
      {loadError && (
        <div className="mx-6 mt-4 flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />{loadError}
        </div>
      )}

      {/* Wall */}
      <div className="flex-1 overflow-y-auto p-6 pt-4">
        {entries.length === 0 && !loadError && !composing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center mt-24 gap-3 text-center"
          >
            <Sparkles className="w-10 h-10 text-muted-foreground/20" />
            <p className="text-muted-foreground text-sm">Your wall is empty.</p>
            <p className="text-muted-foreground/60 text-xs max-w-xs">
              Add one small thing you're grateful for today. It doesn't have to be big.
            </p>
          </motion.div>
        )}

        {/* Masonry-style sticky note grid */}
        <div className="columns-2 gap-4 space-y-0">
          <AnimatePresence>
            {entries.map((entry, i) => (
              <motion.div
                key={entry._id}
                initial={{ opacity: 0, scale: 0.85, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ delay: i * 0.04, duration: 0.3, ease: "easeOut" }}
                style={{ rotate: `${entry.tilt}deg` }}
                className={`break-inside-avoid mb-4 border rounded-2xl p-4 shadow-sm relative group cursor-default ${cardColour(entry._id)}`}
              >
                {/* Delete button — appears on hover */}
                <button
                  onClick={() => remove(entry._id)}
                  className="absolute top-2 right-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-black/10 transition-all"
                  aria-label="Remove"
                >
                  <Trash2 className="w-3 h-3 text-foreground/40" />
                </button>

                <p className="text-sm text-foreground/80 leading-relaxed pr-4">{entry.text}</p>
                <p className="text-[10px] text-foreground/35 mt-3">{formatDate(entry.createdAt)}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
