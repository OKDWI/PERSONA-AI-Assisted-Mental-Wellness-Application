import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

type Phase = "intro" | "exercise" | "close";

interface Sense {
  count: number;
  sense: string;
  prompt: string;
  sub: string;
}

const senses: Sense[] = [
  {
    count: 5,
    sense: "See",
    prompt: "Find 5 things you can see.",
    sub: "Look around slowly. A colour, a shape, a shadow. Anything at all.",
  },
  {
    count: 4,
    sense: "Touch",
    prompt: "Notice 4 things you can feel.",
    sub: "The weight of your body. The texture beneath your hands. The temperature of the air.",
  },
  {
    count: 3,
    sense: "Hear",
    prompt: "Listen for 3 sounds.",
    sub: "Near or far. Your own breathing counts.",
  },
  {
    count: 2,
    sense: "Smell",
    prompt: "Find 2 things you can smell.",
    sub: "Take a slow breath in. Even a neutral smell is enough.",
  },
  {
    count: 1,
    sense: "Taste",
    prompt: "Notice 1 thing you can taste.",
    sub: "Whatever is already there. Nothing needs to change.",
  },
];

const closingWords = [
  "You just brought yourself back to this moment.",
  "That took courage. Well done.",
  "You are here. That is enough.",
  "The storm passed. You're still standing.",
];

// Slow floating particles — purely decorative, very subtle
function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 12 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-primary/20"
          style={{
            left: `${10 + (i * 7.3) % 80}%`,
            top: `${5 + (i * 13.7) % 90}%`,
          }}
          animate={{
            y: [0, -18, 0],
            opacity: [0.15, 0.35, 0.15],
          }}
          transition={{
            duration: 4 + (i % 4),
            repeat: Infinity,
            delay: i * 0.4,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

export default function Grounding() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("intro");
  const [senseIndex, setSenseIndex] = useState(0);
  const [closing] = useState(
    () => closingWords[Math.floor(Math.random() * closingWords.length)]
  );

  const current = senses[senseIndex];
  const isLastSense = senseIndex === senses.length - 1;

  function next() {
    if (isLastSense) {
      setPhase("close");
    } else {
      setSenseIndex((i) => i + 1);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "hsl(260 30% 10%)" }}
    >
      <Particles />

      <AnimatePresence mode="wait">

        {/* Intro */}
        {phase === "intro" && (
          <motion.div
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="flex flex-col items-center gap-10 p-10 max-w-sm text-center z-10"
          >
            <motion.div
              animate={{ opacity: [0.4, 0.7, 0.4] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              {/* Soft concentric circles — calm, not alarming */}
              <div className="relative w-24 h-24 flex items-center justify-center">
                <div className="absolute w-24 h-24 rounded-full border border-primary/10" />
                <div className="absolute w-16 h-16 rounded-full border border-primary/15" />
                <div className="absolute w-8  h-8  rounded-full bg-primary/20" />
              </div>
            </motion.div>

            <div className="flex flex-col gap-3">
              <h1 className="text-2xl font-semibold text-white/80">
                Take a moment
              </h1>
              <p className="text-sm text-white/40 leading-relaxed">
                This is a gentle grounding exercise. It will guide you back
                to the present, one sense at a time. There is no rush.
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setPhase("exercise")}
                className="w-full py-4 rounded-2xl text-sm font-medium transition-opacity"
                style={{ background: "hsl(260 50% 55% / 0.25)", color: "hsl(260 80% 85%)" }}
              >
                I'm ready
              </motion.button>
              <button
                onClick={() => navigate("/")}
                className="text-xs text-white/20 hover:text-white/40 transition-colors py-2"
              >
                Go back
              </button>
            </div>
          </motion.div>
        )}

        {/* Exercise */}
        {phase === "exercise" && (
          <motion.div
            key={`sense-${senseIndex}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center gap-12 p-10 max-w-sm text-center z-10"
          >
            {/* Large ghost number */}
            <motion.span
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="text-[10rem] font-bold tabular-nums leading-none select-none"
              style={{ color: "hsl(260 50% 65% / 0.12)" }}
            >
              {current.count}
            </motion.span>

            <div className="flex flex-col gap-4 -mt-8">
              {/* Sense label */}
              <p className="text-xs font-medium tracking-widest uppercase"
                style={{ color: "hsl(260 60% 70% / 0.5)" }}>
                {current.sense}
              </p>

              {/* Main prompt */}
              <h2 className="text-2xl font-semibold leading-snug"
                style={{ color: "hsl(260 20% 90%)" }}>
                {current.prompt}
              </h2>

              {/* Subtext */}
              <p className="text-sm leading-relaxed"
                style={{ color: "hsl(260 10% 60%)" }}>
                {current.sub}
              </p>
            </div>

            {/* Progress dots */}
            <div className="flex gap-2">
              {senses.map((_, i) => (
                <div
                  key={i}
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{
                    width: i === senseIndex ? 24 : 8,
                    background: i <= senseIndex
                      ? "hsl(260 50% 65% / 0.6)"
                      : "hsl(260 20% 30%)",
                  }}
                />
              ))}
            </div>

            {/* Ready button — user controls the pace */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={next}
              className="px-10 py-4 rounded-2xl text-sm font-medium transition-opacity"
              style={{ background: "hsl(260 50% 55% / 0.25)", color: "hsl(260 80% 85%)" }}
            >
              {isLastSense ? "I'm done" : "I'm ready for the next one"}
            </motion.button>
          </motion.div>
        )}

        {/* Close */}
        {phase === "close" && (
          <motion.div
            key="close"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="flex flex-col items-center gap-10 p-10 max-w-sm text-center z-10"
          >
            {/* Gentle glow */}
            <motion.div
              animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="w-20 h-20 rounded-full"
              style={{ background: "hsl(260 50% 60% / 0.2)", boxShadow: "0 0 60px hsl(260 50% 60% / 0.15)" }}
            />

            <div className="flex flex-col gap-3">
              <p className="text-2xl font-semibold" style={{ color: "hsl(260 20% 90%)" }}>
                {closing}
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "hsl(260 10% 55%)" }}>
                Take a breath. When you feel ready, return to the app.
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("/")}
                className="w-full py-4 rounded-2xl text-sm font-medium"
                style={{ background: "hsl(260 50% 55% / 0.25)", color: "hsl(260 80% 85%)" }}
              >
                Return home
              </motion.button>
              <button
                onClick={() => { setSenseIndex(0); setPhase("intro"); }}
                className="text-xs py-2 transition-colors"
                style={{ color: "hsl(260 10% 40%)" }}
              >
                Go through it again
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
