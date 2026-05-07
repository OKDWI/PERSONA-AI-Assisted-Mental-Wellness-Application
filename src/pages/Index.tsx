import { useMemo, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  MessageCircle, Music, BookOpen, Flower2,
  Flame, Clock, PenLine, LogOut, TrendingUp,
  Sparkles, Wind, Smile, Meh, Frown, Zap, Moon, Heart,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

const moodToScore: Record<string, number> = {
  "😊": 5, "🥰": 5, "😌": 4, "🤔": 3, "😐": 3,
  "😴": 2, "😔": 2, "😤": 1,
  happy: 5, loved: 5, calm: 4, thoughtful: 3,
  neutral: 3, tired: 2, sad: 2, angry: 1,
};

const moodLabel: Record<string, string> = {
  "😊": "Happy", "🥰": "Loved", "😌": "Calm", "🤔": "Thoughtful",
  "😐": "Neutral", "😴": "Tired", "😔": "Sad", "😤": "Frustrated",
  happy: "Happy", loved: "Loved", calm: "Calm", thoughtful: "Thoughtful",
  neutral: "Neutral", tired: "Tired", sad: "Sad", angry: "Frustrated",
};

interface DashboardData {
  streak: number;
  moodHistory: { date: string; mood: string; title: string }[];
  meditationMinutes: number;
  meditationSessions: number;
  totalEntries: number;
}

// Quick mood check-in options
const checkInMoods = [
  { key: "happy",  icon: Smile,  label: "Good"     },
  { key: "calm",   icon: Heart,  label: "Calm"     },
  { key: "tired",  icon: Moon,   label: "Tired"    },
  { key: "sad",    icon: Frown,  label: "Low"      },
  { key: "angry",  icon: Zap,    label: "Stressed" },
  { key: "neutral",icon: Meh,    label: "Okay"     },
];

const features = [
  { key: "chat",       label: "Companion",  sub: "Talk it out",     icon: MessageCircle, path: "/chat",       color: "bg-wellness-glow/30" },
  { key: "meditation", label: "Meditation", sub: "Move & breathe",  icon: Flower2,       path: "/meditation", color: "bg-wellness-mint/60" },
  { key: "music",      label: "Music",      sub: "Calm sounds",     icon: Music,         path: "/music",      color: "bg-wellness-warm/60" },
  { key: "journal",    label: "Journal",    sub: "Write & reflect", icon: BookOpen,      path: "/journal",    color: "bg-wellness-rose/60" },
  { key: "gratitude",  label: "Gratitude",  sub: "Your wall",       icon: Sparkles,      path: "/gratitude",  color: "bg-amber-100/60"     },
];

const quotes = [
  "You are worthy of the peace you seek.",
  "Every breath is a chance to begin again.",
  "Be gentle with yourself — you're doing the best you can.",
  "Small steps still move you forward.",
  "Feeling is healing.",
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function hasDoneCheckInToday(ts: string | null) {
  if (!ts) return false;
  return new Date(ts).toDateString() === new Date().toDateString();
}

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: { payload: { date: string; mood: string; title: string }; value: number }[] }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="glass-card rounded-xl px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-foreground">{d.date}</p>
      <p className="text-muted-foreground">{moodLabel[d.mood] ?? d.mood}</p>
      {d.title && <p className="text-muted-foreground/70 truncate max-w-[120px]">{d.title}</p>}
    </div>
  );
};

const Index = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkInDone, setCheckInDone] = useState(false);
  const [checkInMood, setCheckInMood] = useState<string | null>(null);

  const quote = useMemo(() => quotes[Math.floor(Math.random() * quotes.length)], []);

  const initials = useMemo(() => {
    const name = user?.name ?? "";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return "?";
  }, [user?.name]);

  const displayName = user?.name?.split(" ")[0] || "friend";

  useEffect(() => {
    if (!token) return;
    api.get<DashboardData>("/dashboard/summary", token)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));

    // Restore today's check-in from localStorage
    const stored = localStorage.getItem("checkin_ts");
    const storedMood = localStorage.getItem("checkin_mood");
    if (hasDoneCheckInToday(stored)) {
      setCheckInDone(true);
      setCheckInMood(storedMood);
    }
  }, [token]);

  function handleCheckIn(mood: string) {
    setCheckInMood(mood);
    setCheckInDone(true);
    localStorage.setItem("checkin_ts", new Date().toISOString());
    localStorage.setItem("checkin_mood", mood);
    // Silently save as a journal micro-entry so it feeds the mood chart
    if (token) {
      api.post("/journal", {
        title: "Daily check-in",
        content: `Mood check-in: ${mood}`,
        mood,
        tags: ["check-in"],
      }, token).catch(() => {});
    }
  }

  const chartData = (data?.moodHistory ?? []).map((m) => ({
    ...m,
    score: moodToScore[m.mood] ?? 3,
  }));

  const hasActivity = data && (data.totalEntries > 0 || data.meditationSessions > 0);

  return (
    <div className="min-h-screen wellness-gradient flex flex-col lg:flex-row">

      {/* ── Left panel ── */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="lg:w-80 flex flex-col p-8 gap-5 shrink-0"
      >
        {/* User card */}
        <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <span className="text-base font-bold text-primary">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">{getGreeting()}, {displayName}</p>
            <p className="text-xs text-muted-foreground mt-0.5">How are you today?</p>
          </div>
          <button onClick={logout} className="p-2 rounded-xl hover:bg-secondary transition-colors shrink-0" title="Logout">
            <LogOut className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Mood check-in */}
        <div className="glass-card rounded-2xl p-5">
          <AnimatePresence mode="wait">
            {!checkInDone ? (
              <motion.div key="checkin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <p className="text-sm font-semibold text-foreground mb-3">How are you feeling?</p>
                <div className="grid grid-cols-3 gap-2">
                  {checkInMoods.map(({ key, icon: Icon, label }) => (
                    <motion.button
                      key={key}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleCheckIn(key)}
                      className="flex flex-col items-center gap-1.5 py-2.5 rounded-xl bg-secondary/60 hover:bg-secondary transition-colors"
                    >
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">{label}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                  <Smile className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Checked in</p>
                  <p className="text-xs text-muted-foreground capitalize">Feeling {checkInMood} today</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="glass-card rounded-2xl p-4 flex flex-col gap-1">
            <Flame className="w-5 h-5 text-orange-400" />
            <p className="text-2xl font-bold text-foreground mt-1">{loading ? "—" : data?.streak ?? 0}</p>
            <p className="text-xs text-muted-foreground">Day streak</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="glass-card rounded-2xl p-4 flex flex-col gap-1">
            <Clock className="w-5 h-5 text-primary" />
            <p className="text-2xl font-bold text-foreground mt-1">{loading ? "—" : data?.meditationMinutes ?? 0}</p>
            <p className="text-xs text-muted-foreground">Min this week</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="glass-card rounded-2xl p-4 flex flex-col gap-1 col-span-2">
            <PenLine className="w-5 h-5 text-wellness-deep" />
            <div className="flex items-end gap-2 mt-1">
              <p className="text-2xl font-bold text-foreground">{loading ? "—" : data?.totalEntries ?? 0}</p>
              <p className="text-xs text-muted-foreground mb-1">journal entries total</p>
            </div>
          </motion.div>
        </div>

        {/* Mood chart */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="glass-card rounded-2xl p-5 flex-1 flex flex-col gap-3 min-h-[160px]">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">Mood trend</p>
          </div>
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-xs text-muted-foreground">Loading...</p>
            </div>
          ) : !hasActivity || chartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center">
              <p className="text-xs text-muted-foreground">No data yet.</p>
              <p className="text-xs text-muted-foreground/60">Check in or journal to start tracking.</p>
            </div>
          ) : (
            <div className="flex-1 min-h-[100px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(260 60% 65%)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="hsl(260 60% 65%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(260 25% 88% / 0.5)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(260 10% 50%)" }} tickLine={false} axisLine={false} />
                  <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tick={{ fontSize: 10, fill: "hsl(260 10% 50%)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="score" stroke="hsl(260 60% 65%)" strokeWidth={2}
                    fill="url(#moodGrad)" dot={{ r: 3, fill: "hsl(260 60% 65%)", strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.div>
      </motion.div>

      {/* ── Right panel: feature grid ── */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="flex-1 flex flex-col justify-center p-8 gap-6"
      >
        <div>
          <h1 className="text-5xl font-bold text-foreground">PERSONA</h1>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="mt-4 italic text-muted-foreground/70 leading-relaxed border-l-2 border-primary/30 pl-3"
          >
            "{quote}"
          </motion.p>
        </div>

        {/* 5-tile grid — 2 cols, gratitude spans full width on last row */}
        <div className="grid grid-cols-2 gap-5">
          {features.slice(0, 4).map((f, i) => (
            <motion.div
              key={f.key}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.08, duration: 0.45 }}
              onClick={() => navigate(f.path)}
              className={`feature-tile flex flex-col gap-3 p-6 ${f.color}`}
            >
              <f.icon className="w-7 h-7 text-foreground/70" />
              <div>
                <p className="font-semibold text-foreground">{f.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{f.sub}</p>
              </div>
            </motion.div>
          ))}

          {/* Gratitude — full width */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.52, duration: 0.45 }}
            onClick={() => navigate("/gratitude")}
            className="feature-tile col-span-2 flex items-center gap-5 p-6 bg-amber-100/60"
          >
            <Sparkles className="w-7 h-7 text-foreground/70 shrink-0" />
            <div>
              <p className="font-semibold text-foreground">Gratitude Wall</p>
              <p className="text-xs text-muted-foreground mt-0.5">One small thing, every day</p>
            </div>
          </motion.div>
        </div>

        {/* Grounding — also accessible from feature area, different framing */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.65 }}
          onClick={() => navigate("/grounding")}
          className="feature-tile flex items-center gap-5 p-5 border-dashed cursor-pointer"
        >
          <Wind className="w-6 h-6 text-muted-foreground/50 shrink-0" />
          <div>
            <p className="text-sm font-medium text-muted-foreground">Feeling overwhelmed?</p>
            <p className="text-xs text-muted-foreground/60 mt-0.5">A quiet grounding exercise — just for right now</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Index;
