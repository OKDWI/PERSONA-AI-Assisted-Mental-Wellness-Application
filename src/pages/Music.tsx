import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Play, Pause, SkipForward, SkipBack,
  Volume2, Heart, Square,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { startSound, type SoundType } from "@/lib/audioEngine";

interface Track {
  id: number;
  title: string;
  artist: string;
  mood: string;
  description: string;
  soundType: SoundType;
}

const tracks: Track[] = [
  { id: 1, title: "Gentle Rain",       artist: "Nature Sounds",    mood: "Calm",       description: "Soft rainfall with occasional drops",     soundType: "rain"   },
  { id: 2, title: "Ocean Waves",       artist: "Serenity",         mood: "Calm",       description: "Rolling swells with a slow tide rhythm",   soundType: "ocean"  },
  { id: 3, title: "Forest Morning",    artist: "Nature Sounds",    mood: "Peaceful",   description: "Birdsong and rustling leaves",             soundType: "forest" },
  { id: 4, title: "Soft Piano",        artist: "Mindful Melodies", mood: "Reflective", description: "Gentle pentatonic notes, unhurried",       soundType: "piano"  },
  { id: 5, title: "Tibetan Bowls",     artist: "Meditation Music", mood: "Focus",      description: "Resonant singing bowls with slow strikes", soundType: "bowls"  },
  { id: 6, title: "Lo-fi Warmth",      artist: "Lo-fi Wellness",   mood: "Happy",      description: "Warm chord pad with soft vinyl crackle",   soundType: "lofi"   },
  { id: 7, title: "Crackling Fire",    artist: "Cozy Sounds",      mood: "Warm",       description: "A fireside with pops and low rumble",      soundType: "fire"   },
  { id: 8, title: "Wind Through Trees",artist: "Nature Sounds",    mood: "Peaceful",   description: "Slow gusts through a quiet forest",        soundType: "wind"   },
];

const moods = ["All", "Calm", "Peaceful", "Reflective", "Focus", "Happy", "Warm"];

const Music = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [selectedMood, setSelectedMood] = useState("All");
  const [playing, setPlaying] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<number[]>([]);

  // The active procedural sound engine
  const engineRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (!token) return;
    api.get<{ preferences: { selectedMood?: string; favorites?: number[]; recentlyPlayed?: number[] } }>(
      "/music/preferences", token
    ).then((data) => {
      if (data.preferences?.selectedMood) setSelectedMood(data.preferences.selectedMood);
      if (data.preferences?.favorites)    setFavorites(data.preferences.favorites);
      if (data.preferences?.recentlyPlayed) setRecentlyPlayed(data.preferences.recentlyPlayed);
    }).catch(() => {});
  }, [token]);

  // Stop engine when component unmounts
  useEffect(() => () => { engineRef.current?.stop(); }, []);

  async function persistPreferences(mood: string, favs: number[], recent: number[]) {
    if (!token) return;
    try { await api.put("/music/preferences", { selectedMood: mood, favorites: favs, recentlyPlayed: recent }, token); }
    catch { /* non-critical */ }
  }

  const filtered = selectedMood === "All" ? tracks : tracks.filter((t) => t.mood === selectedMood);
  const currentTrack = tracks.find((t) => t.id === playing) ?? null;
  const currentIndex  = currentTrack ? tracks.findIndex((t) => t.id === currentTrack.id) : -1;

  function playTrack(id: number) {
    // Stop whatever is currently playing
    engineRef.current?.stop();
    engineRef.current = null;

    const track = tracks.find((t) => t.id === id);
    if (!track) return;

    // Start the procedural engine for this sound type
    engineRef.current = startSound(track.soundType);
    setPlaying(id);

    const nextRecent = [id, ...recentlyPlayed.filter((r) => r !== id)].slice(0, 20);
    setRecentlyPlayed(nextRecent);
    persistPreferences(selectedMood, favorites, nextRecent);
  }

  function stopPlayback() {
    engineRef.current?.stop();
    engineRef.current = null;
    setPlaying(null);
  }

  function skipForward() {
    if (currentIndex === -1) return;
    playTrack(tracks[(currentIndex + 1) % tracks.length].id);
  }

  function skipBack() {
    if (currentIndex === -1) return;
    playTrack(tracks[(currentIndex - 1 + tracks.length) % tracks.length].id);
  }

  function toggleFavorite(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(next);
    persistPreferences(selectedMood, next, recentlyPlayed);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="glass-card rounded-none p-4 flex items-center gap-3 shrink-0">
        <button onClick={() => { stopPlayback(); navigate("/"); }}
          className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <Volume2 className="w-6 h-6 text-primary" />
        <p className="font-semibold text-foreground">Soothing Sounds</p>
      </div>

      {/* Mood filter */}
      <div className="px-6 pt-5 flex gap-2 overflow-x-auto pb-2 shrink-0">
        {moods.map((mood) => (
          <button key={mood}
            onClick={() => { setSelectedMood(mood); persistPreferences(mood, favorites, recentlyPlayed); }}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedMood === mood
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent"
            }`}
          >
            {mood}
          </button>
        ))}
      </div>

      {/* Track list */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3 pb-40">
        <AnimatePresence mode="popLayout">
          {filtered.map((track, i) => {
            const isPlaying = playing === track.id;
            return (
              <motion.div key={track.id} layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: i * 0.04 }}
                className={`feature-tile flex items-center gap-4 p-4 ${isPlaying ? "ring-2 ring-primary/50" : ""}`}
              >
                {/* Play / stop button */}
                <button
                  onClick={() => isPlaying ? stopPlayback() : playTrack(track.id)}
                  className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 hover:bg-primary/30 transition-colors"
                >
                  {isPlaying
                    ? <Square className="w-3.5 h-3.5 text-primary fill-primary" />
                    : <Play   className="w-4 h-4   text-primary ml-0.5" />}
                </button>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{track.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{track.description}</p>
                </div>

                {/* Favourite — separate from play */}
                <button onClick={(e) => toggleFavorite(e, track.id)}
                  className="p-1.5 rounded-lg hover:bg-secondary transition-colors shrink-0"
                  aria-label={favorites.includes(track.id) ? "Remove from favourites" : "Add to favourites"}
                >
                  <Heart className={`w-4 h-4 transition-colors ${
                    favorites.includes(track.id) ? "fill-primary text-primary" : "text-muted-foreground"
                  }`} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Player bar */}
      <AnimatePresence>
        {playing && currentTrack && (
          <motion.div
            initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
            className="glass-card rounded-none p-4 fixed bottom-0 left-0 right-0 border-t border-border/50"
          >
            <p className="text-sm font-semibold text-foreground text-center mb-0.5">{currentTrack.title}</p>
            <p className="text-xs text-muted-foreground text-center mb-4">{currentTrack.description}</p>

            {/* Ambient pulse — visual stand-in for a progress bar (sound is infinite) */}
            <div className="flex items-center justify-center gap-1 mb-4">
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.div key={i}
                  className="w-1 rounded-full bg-primary/40"
                  animate={{ height: [4, 8 + Math.random() * 16, 4] }}
                  transition={{ duration: 0.6 + Math.random() * 0.8, repeat: Infinity, delay: i * 0.05, ease: "easeInOut" }}
                />
              ))}
            </div>

            <div className="flex items-center justify-center gap-6">
              <button onClick={skipBack} className="p-2 text-foreground/60 hover:text-foreground transition-colors">
                <SkipBack className="w-5 h-5" />
              </button>
              <button onClick={stopPlayback}
                className="p-3 rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity">
                <Square className="w-5 h-5 fill-primary-foreground" />
              </button>
              <button onClick={skipForward} className="p-2 text-foreground/60 hover:text-foreground transition-colors">
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Music;
