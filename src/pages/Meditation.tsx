import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Leaf, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type MeditationView = "selection" | "yoga" | "breathing";

// Images go in public/poses/ — filenames listed below.
// Fallback SVG figure shown if image fails to load.
const yogaPoses = [
  {
    name: "Mountain Pose",
    sanskrit: "Tadasana",
    duration: 30,
    description: "Stand tall, arms at sides, feet together. Feel the ground beneath you.",
    image: "/poses/mountain.jpg",
  },
  {
    name: "Tree Pose",
    sanskrit: "Vrksasana",
    duration: 30,
    description: "Balance on one foot, other foot on inner thigh. Arms raised overhead.",
    image: "/poses/tree.jpg",
  },
  {
    name: "Warrior I",
    sanskrit: "Virabhadrasana I",
    duration: 30,
    description: "Lunge forward, arms raised overhead. Feel your strength.",
    image: "/poses/warrior.jpg",
  },
  {
    name: "Child's Pose",
    sanskrit: "Balasana",
    duration: 45,
    description: "Kneel and fold forward, arms extended. Surrender and rest.",
    image: "/poses/child.jpg",
  },
  {
    name: "Downward Dog",
    sanskrit: "Adho Mukha Svanasana",
    duration: 30,
    description: "Hands and feet on floor, hips lifted high. Lengthen your spine.",
    image: "/poses/downdog.jpg",
  },
  {
    name: "Corpse Pose",
    sanskrit: "Savasana",
    duration: 60,
    description: "Lie flat, relax completely. Let everything go. You have earned this.",
    image: "/poses/corpse.jpg",
  },
];

// Fallback stick figure shown when image is missing/fails
function PoseFallback() {
  return (
    <svg viewBox="0 0 120 200" className="w-28 h-44 mx-auto opacity-40" fill="none">
      <circle cx="60" cy="22" r="14" fill="hsl(260 60% 65% / 0.6)" stroke="hsl(260 60% 65%)" strokeWidth="2" />
      <line x1="60" y1="36" x2="60" y2="110" stroke="hsl(260 60% 65%)" strokeWidth="4" strokeLinecap="round" />
      <line x1="60" y1="55" x2="30" y2="88" stroke="hsl(260 60% 65%)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="60" y1="55" x2="90" y2="88" stroke="hsl(260 60% 65%)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="60" y1="110" x2="42" y2="175" stroke="hsl(260 60% 65%)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="60" y1="110" x2="78" y2="175" stroke="hsl(260 60% 65%)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function PoseImage({ src, alt }: { src: string; alt: string }) {
  const [errored, setErrored] = useState(false);
  if (errored) return <PoseFallback />;
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setErrored(true)}
      className="w-full object-cover object-top rounded-2xl"
    />
  );
}

// 4-7-8 breathing
const BREATH_IN = 4;
const BREATH_HOLD = 7;
const BREATH_OUT = 8;
type BreathPhase = "in" | "hold" | "out";

const Meditation = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [view, setView] = useState<MeditationView>("selection");
  const [currentPose, setCurrentPose] = useState(0);
  const [poseTimer, setPoseTimer] = useState(0);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>("in");
  const [breathCount, setBreathCount] = useState(1);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [sessionStart, setSessionStart] = useState<number>(0);

  // Yoga timer
  useEffect(() => {
    if (view !== "yoga") return;
    setPoseTimer(yogaPoses[currentPose].duration);
    const interval = setInterval(() => {
      setPoseTimer((t) => {
        if (t <= 1) {
          const next = currentPose + 1;
          if (next >= yogaPoses.length) {
            clearInterval(interval);
            setSessionComplete(true);
            return 0;
          }
          setCurrentPose(next);
          return yogaPoses[next].duration;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [view, currentPose]);

  // Breathing: 4-7-8
  useEffect(() => {
    if (view !== "breathing") return;
    setBreathPhase("in");
    setBreathCount(1);

    let phase: BreathPhase = "in";
    let count = 1;

    const interval = setInterval(() => {
      count += 1;
      const limit = phase === "in" ? BREATH_IN : phase === "hold" ? BREATH_HOLD : BREATH_OUT;
      if (count > limit) {
        count = 1;
        if (phase === "in") phase = "hold";
        else if (phase === "hold") phase = "out";
        else phase = "in";
        setBreathPhase(phase);
      }
      setBreathCount(count);
    }, 1000);

    return () => clearInterval(interval);
  }, [view]);

  const breathLabel =
    breathPhase === "in" ? "Breathe In..." : breathPhase === "hold" ? "Hold..." : "Breathe Out...";

  async function goBack() {
    if (view === "selection") { navigate("/"); return; }

    if (token && sessionStart > 0) {
      const elapsed = Math.round((Date.now() - sessionStart) / 1000);
      if (elapsed > 5) {
        try {
          await api.post("/meditation/session", {
            type: view === "yoga" ? "yoga" : "breathing",
            durationSeconds: elapsed,
          }, token);
        } catch { /* non-critical */ }
      }
    }
    setSessionComplete(false);
    setCurrentPose(0);
    setSessionStart(0);
    setView("selection");
  }

  function startYoga() {
    setCurrentPose(0);
    setSessionComplete(false);
    setSessionStart(Date.now());
    setView("yoga");
  }

  function startBreathing() {
    setSessionStart(Date.now());
    setView("breathing");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="glass-card rounded-none p-4 flex items-center gap-3">
        <button onClick={goBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <Leaf className="w-6 h-6 text-primary" />
        <p className="font-semibold text-foreground">
          {view === "selection" ? "Meditation" : view === "yoga" ? "Yoga Flow" : "Breathing · 4-7-8"}
        </p>
      </div>

      <AnimatePresence mode="wait">

        {/* Selection */}
        {view === "selection" && (
          <motion.div
            key="selection"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center gap-8 p-8"
          >
            <h2 className="text-2xl font-bold text-foreground">Choose your practice</h2>
            <div className="flex gap-6 flex-wrap justify-center">
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={startYoga}
                className="feature-tile w-48 h-52 flex flex-col items-center justify-center gap-3 bg-wellness-mint/40"
              >
                <Leaf className="w-10 h-10 text-primary/70" />
                <span className="font-semibold text-foreground">Yoga</span>
                <span className="text-xs text-muted-foreground text-center">6 guided poses</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={startBreathing}
                className="feature-tile w-48 h-52 flex flex-col items-center justify-center gap-3 bg-wellness-soft/60"
              >
                <div className="w-14 h-14 rounded-full border-4 border-primary/40 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-primary/30" />
                </div>
                <span className="font-semibold text-foreground">Breathing</span>
                <span className="text-xs text-muted-foreground text-center">4-7-8 technique</span>
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Yoga */}
        {view === "yoga" && !sessionComplete && (
          <motion.div
            key={`yoga-${currentPose}`}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex-1 relative flex flex-col items-center p-6 gap-5 overflow-y-auto"
          >
            {/* Ghost timer behind everything */}
            <motion.span
              key={poseTimer}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="absolute text-[20rem] font-bold tabular-nums leading-none select-none pointer-events-none z-0"
              style={{ color: "hsl(var(--primary) / 0.07)" }}
            >
              {poseTimer}
            </motion.span>

            {/* Pose image */}
            <div className="w-full max-w-sm rounded-2xl overflow-hidden z-10">
              <PoseImage src={yogaPoses[currentPose].image} alt={yogaPoses[currentPose].name} />
            </div>

            <div className="text-center z-10">
              <h2 className="text-2xl font-bold text-foreground mb-0.5">{yogaPoses[currentPose].name}</h2>
              <p className="text-sm text-primary italic mb-2">{yogaPoses[currentPose].sanskrit}</p>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">{yogaPoses[currentPose].description}</p>
            </div>

            {/* Pose dots */}
            <div className="flex gap-2 z-10">
              {yogaPoses.map((_, i) => (
                <button key={i} onClick={() => setCurrentPose(i)}
                  className={`h-2 rounded-full transition-all ${i === currentPose ? "bg-primary w-6" : i < currentPose ? "bg-primary/40 w-2" : "bg-secondary w-2"}`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground z-10">Pose {currentPose + 1} of {yogaPoses.length}</p>
          </motion.div>
        )}

        {/* Yoga complete */}
        {view === "yoga" && sessionComplete && (
          <motion.div
            key="yoga-complete"
            initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center p-8 gap-6 text-center"
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}>
              <CheckCircle2 className="w-20 h-20 text-primary mx-auto" />
            </motion.div>
            <h2 className="text-3xl font-bold text-foreground">Session Complete</h2>
            <p className="text-muted-foreground max-w-xs">
              Wonderful practice. Take a moment to notice how your body feels right now.
            </p>
            <button onClick={goBack}
              className="px-8 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity">
              Back to Meditation
            </button>
          </motion.div>
        )}

        {/* Breathing — 4-7-8 immersive */}
        {view === "breathing" && (
          <motion.div
            key="breathing"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex-1 relative flex flex-col items-center justify-center overflow-hidden"
          >
            {/* Giant ghost timer in the background */}
            <motion.span
              key={breathCount}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="absolute text-[22rem] font-bold tabular-nums leading-none select-none pointer-events-none"
              style={{ color: "hsl(var(--primary) / 0.07)" }}
            >
              {breathCount}
            </motion.span>

            {/* Phase label */}
            <motion.p
              key={breathPhase}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-lg font-semibold text-foreground/70 tracking-wide mb-16 z-10"
            >
              {breathLabel}
            </motion.p>

            {/* Leaf — floats UP on inhale/hold, DOWN on exhale */}
            <motion.div
              animate={{
                y: breathPhase === "in" ? -48 : breathPhase === "hold" ? -48 : 32,
                rotate: breathPhase === "in" ? 12 : breathPhase === "hold" ? 8 : -8,
                scale: breathPhase === "in" ? 1.25 : breathPhase === "hold" ? 1.2 : 0.85,
              }}
              transition={{
                duration: breathPhase === "in" ? BREATH_IN : breathPhase === "hold" ? 0.5 : BREATH_OUT,
                ease: "easeInOut",
              }}
              className="z-10"
            >
              <Leaf className="w-24 h-24 text-primary/70 drop-shadow-lg" />
            </motion.div>

            {/* Subtle hint text at the bottom */}
            <p className="absolute bottom-10 text-xs text-muted-foreground/50 text-center px-8">
              4 · 7 · 8 &nbsp;·&nbsp; Let the leaf guide your breath
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Meditation;
