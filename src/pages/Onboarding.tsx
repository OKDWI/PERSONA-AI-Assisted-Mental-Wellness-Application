import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import {
  Smile, Waves, CloudRain, Zap, Moon, HelpCircle, Meh,
  MessageCircle, BookOpen, Flower2, Music,
  Brain, BedDouble, Wind, Heart, Compass, Sparkles,
} from "lucide-react";

interface Option {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface Step {
  id: string;
  question: string;
  subtitle?: string;
  type: "single" | "multi" | "name";
  options?: Option[];
}

const steps: Step[] = [
  {
    id: "name",
    question: "First, what should I call you?",
    subtitle: "This is how I'll greet you each day.",
    type: "name",
  },
  {
    id: "mood",
    question: "How are you feeling right now?",
    subtitle: "Be honest — this is a safe space.",
    type: "single",
    options: [
      { label: "Pretty good",  value: "happy",    icon: Smile      },
      { label: "Calm & still", value: "calm",     icon: Waves      },
      { label: "A little low", value: "sad",      icon: CloudRain  },
      { label: "Stressed out", value: "stressed", icon: Zap        },
      { label: "Exhausted",    value: "tired",    icon: Moon       },
      { label: "Not sure",     value: "unsure",   icon: Meh        },
    ],
  },
  {
    id: "reason",
    question: "What brings you here today?",
    subtitle: "Choose everything that feels true.",
    type: "multi",
    options: [
      { label: "Manage stress",      value: "stress",       icon: Zap        },
      { label: "Sleep better",       value: "sleep",        icon: BedDouble  },
      { label: "Build mindfulness",  value: "mindfulness",  icon: Brain      },
      { label: "Process emotions",   value: "emotions",     icon: Heart      },
      { label: "Find calm",          value: "calm",         icon: Wind       },
      { label: "Just exploring",     value: "explore",      icon: Compass    },
    ],
  },
  {
    id: "feature",
    question: "What are you most drawn to?",
    subtitle: "We'll start there together.",
    type: "single",
    options: [
      { label: "Talk it out",    value: "chat",       icon: MessageCircle },
      { label: "Write & reflect",value: "journal",    icon: BookOpen      },
      { label: "Move & breathe", value: "meditation", icon: Flower2       },
      { label: "Calm sounds",    value: "music",      icon: Music         },
    ],
  },
];

const featureRoutes: Record<string, string> = {
  chat: "/chat",
  journal: "/journal",
  meditation: "/meditation",
  music: "/music",
};

export default function Onboarding() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [step, setStep] = useState(0);
  const [nameValue, setNameValue] = useState("");
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [direction, setDirection] = useState(1);
  const [isFinishing, setIsFinishing] = useState(false);

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const progress = ((step + 1) / steps.length) * 100;

  function selectSingle(stepId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [stepId]: value }));
  }

  function toggleMulti(stepId: string, value: string) {
    setAnswers((prev) => {
      const existing = (prev[stepId] as string[]) ?? [];
      const next = existing.includes(value)
        ? existing.filter((v) => v !== value)
        : [...existing, value];
      return { ...prev, [stepId]: next };
    });
  }

  function canAdvance(): boolean {
    if (current.type === "name") return nameValue.trim().length >= 1;
    if (current.type === "single") return !!answers[current.id];
    if (current.type === "multi") return ((answers[current.id] as string[]) ?? []).length >= 1;
    return false;
  }

  async function advance() {
    if (!canAdvance()) return;
    if (current.type === "name") {
      setAnswers((prev) => ({ ...prev, name: nameValue.trim() }));
    }
    if (isLast) {
      await finish();
    } else {
      setDirection(1);
      setStep((s) => s + 1);
    }
  }

  function back() {
    if (step === 0) return;
    setDirection(-1);
    setStep((s) => s - 1);
  }

  async function finish() {
    setIsFinishing(true);
    const profile = {
      name: (answers.name as string) ?? nameValue.trim(),
      mood: answers.mood,
      reasons: answers.reason,
      preferredFeature: answers.feature,
    };
    try {
      if (token) await api.post("/profile/onboarding", profile, token);
    } catch { /* non-critical */ }
    const preferred = answers.feature as string;
    navigate(featureRoutes[preferred] ?? "/", { replace: true });
  }

  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d * 40 }),
    center: { opacity: 1, x: 0 },
    exit:  (d: number) => ({ opacity: 0, x: d * -40 }),
  };

  return (
    <div className="min-h-screen wellness-gradient flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient blobs */}
      <div className="absolute top-0 left-0 w-96 h-96 rounded-full bg-primary/10 blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-wellness-mint/30 blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

      <div className="w-full max-w-sm relative z-10 flex flex-col gap-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-primary shrink-0" />
          <p className="text-sm font-medium text-muted-foreground">Mental Wellness Companion</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-3">
          {step > 0 && (
            <button onClick={back} className="text-muted-foreground text-sm hover:text-foreground transition-colors shrink-0">
              Back
            </button>
          )}
          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
          <span className="text-xs text-muted-foreground shrink-0">{step + 1} / {steps.length}</span>
        </div>

        {/* Card */}
        <div className="glass-card rounded-3xl p-8 overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex flex-col gap-6"
            >
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-1">{current.question}</h2>
                {current.subtitle && <p className="text-sm text-muted-foreground">{current.subtitle}</p>}
              </div>

              {/* Name */}
              {current.type === "name" && (
                <input
                  autoFocus
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && advance()}
                  placeholder="Your name..."
                  className="bg-secondary/60 rounded-2xl px-5 py-4 text-lg font-medium text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                />
              )}

              {/* Single select */}
              {current.type === "single" && current.options && (
                <div className="grid grid-cols-2 gap-3">
                  {current.options.map((opt) => {
                    const Icon = opt.icon;
                    const selected = answers[current.id] === opt.value;
                    return (
                      <motion.button
                        key={opt.value}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => selectSingle(current.id, opt.value)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all text-center ${
                          selected
                            ? "border-primary bg-primary/10"
                            : "border-border bg-secondary/40 hover:border-primary/40"
                        }`}
                      >
                        <Icon className={`w-6 h-6 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                        <span className="text-xs font-medium text-foreground leading-snug">{opt.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* Multi select */}
              {current.type === "multi" && current.options && (
                <div className="grid grid-cols-2 gap-3">
                  {current.options.map((opt) => {
                    const Icon = opt.icon;
                    const selected = ((answers[current.id] as string[]) ?? []).includes(opt.value);
                    return (
                      <motion.button
                        key={opt.value}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleMulti(current.id, opt.value)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all text-center relative ${
                          selected
                            ? "border-primary bg-primary/10"
                            : "border-border bg-secondary/40 hover:border-primary/40"
                        }`}
                      >
                        {selected && (
                          <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 10 10">
                              <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </div>
                        )}
                        <Icon className={`w-6 h-6 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                        <span className="text-xs font-medium text-foreground leading-snug">{opt.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={advance}
          disabled={!canAdvance() || isFinishing}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isFinishing ? "Setting things up..." : isLast ? "Let's begin" : "Continue"}
        </motion.button>

        <button
          onClick={() => navigate("/", { replace: true })}
          className="text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors text-center"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
