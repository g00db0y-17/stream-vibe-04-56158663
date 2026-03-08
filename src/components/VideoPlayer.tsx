import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Settings, PictureInPicture2, SkipBack, SkipForward, Monitor, Wifi,
  Moon, Mic, Timer, Captions, CaptionsOff, Gauge, ChevronRight, ChevronLeft,
  X, Minimize2, AudioLines, RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import VideoChapters from "@/components/VideoChapters";
import LanguageDubbing from "@/components/LanguageDubbing";
import DynamicWatermark from "@/components/DynamicWatermark";
import { useAdvancedFeatures } from "@/hooks/useAdvancedFeatures";
import { usePlayerConfig } from "@/hooks/usePlayerConfig";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  subtitleVtt?: string | null;
  videoId?: string;
  onVoiceCommand?: (command: string, value?: string) => void;
  voiceEnabled?: boolean;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const QUALITIES = ["Auto", "4K", "1080p", "720p", "480p", "360p"];
const SLEEP_OPTIONS = [
  { label: "Off", mins: 0 },
  { label: "15 min", mins: 15 },
  { label: "30 min", mins: 30 },
  { label: "45 min", mins: 45 },
  { label: "1 hour", mins: 60 },
  { label: "2 hours", mins: 120 },
];

const SUBTITLE_LANGS = [
  { code: "off", label: "Off" },
  { code: "en", label: "English" },
  { code: "bn", label: "বাংলা" },
  { code: "hi", label: "हिन्दी" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
  { code: "ja", label: "日本語" },
];

type SettingsPanel = "main" | "speed" | "quality" | "subtitles" | "sleep" | "audio";

const VideoPlayer = ({ src, poster, title, subtitleVtt, videoId, onTimeUpdate }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const ambientFrameRef = useRef<number>();
  const { features } = useAdvancedFeatures();
  const { config } = usePlayerConfig();

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [settingsPanel, setSettingsPanel] = useState<SettingsPanel | null>(null);
  const [speed, setSpeed] = useState(1);
  const [buffered, setBuffered] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);
  const [miniPlayer, setMiniPlayer] = useState(false);
  const [ended, setEnded] = useState(false);
  const [pipSupported] = useState(() => "pictureInPictureEnabled" in document);

  // Advanced features state
  const [ambientMode, setAmbientMode] = useState(false);
  const [stableVolume, setStableVolume] = useState(false);
  const [voiceBoost, setVoiceBoost] = useState(false);
  const [quality, setQuality] = useState("Auto");
  const [subtitleLang, setSubtitleLang] = useState("off");
  const [sleepMins, setSleepMins] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);

  // Audio processing refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const voiceFilterRef = useRef<BiquadFilterNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const settings = config.settings || {};
  const showSpeedControl = settings.playback_speeds !== false;
  const showPiP = settings.pip_enabled !== false && pipSupported;
  const showSubtitles = settings.subtitle_support !== false;
  const showKeyboardShortcuts = settings.keyboard_shortcuts !== false;
  const showTheaterMode = settings.theater_mode === true;

  const formatTime = (t: number) => {
    if (!isFinite(t)) return "0:00";
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = Math.floor(t % 60);
    return h > 0
      ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      : `${m}:${s.toString().padStart(2, "0")}`;
  };

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) {
      v.currentTime = 0;
      setEnded(false);
    }
    if (v.paused) { v.play().catch(() => {}); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
  }, []);

  const handleReplay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    setEnded(false);
    v.play().catch(() => {});
    setPlaying(true);
  }, []);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const changeVolume = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    v.muted = val === 0;
    setVolume(val);
    setMuted(val === 0);
  };

  const seek = (e: React.MouseEvent) => {
    const v = videoRef.current;
    const bar = progressRef.current;
    if (!v || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * v.duration;
  };

  const seekTo = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = seconds;
  };

  const skip = (secs: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + secs));
  };

  const changeSpeed = (s: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = s;
    setSpeed(s);
    setSettingsPanel(null);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      setFullscreen(false);
    } else {
      await el.requestFullscreen();
      setFullscreen(true);
    }
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {}
  };

  const showControlsTemporarily = () => {
    setShowControls(true);
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    hideTimeoutRef.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  };

  // Setup audio processing for stable volume & voice boost
  const initAudioProcessing = useCallback(() => {
    const v = videoRef.current;
    if (!v || audioCtxRef.current) return;
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaElementSource(v);
      sourceRef.current = source;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-50, ctx.currentTime);
      compressor.knee.setValueAtTime(40, ctx.currentTime);
      compressor.ratio.setValueAtTime(12, ctx.currentTime);
      compressor.attack.setValueAtTime(0, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);
      compressorRef.current = compressor;

      const voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = "peaking";
      voiceFilter.frequency.setValueAtTime(2500, ctx.currentTime);
      voiceFilter.Q.setValueAtTime(1, ctx.currentTime);
      voiceFilter.gain.setValueAtTime(0, ctx.currentTime);
      voiceFilterRef.current = voiceFilter;

      const gain = ctx.createGain();
      gainRef.current = gain;

      source.connect(compressor);
      compressor.connect(voiceFilter);
      voiceFilter.connect(gain);
      gain.connect(ctx.destination);
    } catch {}
  }, []);

  // Toggle stable volume (compressor)
  useEffect(() => {
    if (!compressorRef.current) return;
    const ctx = audioCtxRef.current!;
    if (stableVolume) {
      compressorRef.current.ratio.setValueAtTime(12, ctx.currentTime);
      compressorRef.current.threshold.setValueAtTime(-50, ctx.currentTime);
    } else {
      compressorRef.current.ratio.setValueAtTime(1, ctx.currentTime);
      compressorRef.current.threshold.setValueAtTime(0, ctx.currentTime);
    }
  }, [stableVolume]);

  // Toggle voice boost
  useEffect(() => {
    if (!voiceFilterRef.current) return;
    const ctx = audioCtxRef.current!;
    voiceFilterRef.current.gain.setValueAtTime(voiceBoost ? 10 : 0, ctx.currentTime);
  }, [voiceBoost]);

  // Ambient mode: sample video colors and render glow
  useEffect(() => {
    if (!ambientMode) {
      if (ambientFrameRef.current) cancelAnimationFrame(ambientFrameRef.current);
      return;
    }
    const v = videoRef.current;
    const canvas = canvasRef.current;
    if (!v || !canvas) return;
    const ctx2d = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx2d) return;
    canvas.width = 16;
    canvas.height = 9;

    const sampleColors = () => {
      if (v.paused || v.ended) {
        ambientFrameRef.current = requestAnimationFrame(sampleColors);
        return;
      }
      try {
        ctx2d.drawImage(v, 0, 0, 16, 9);
        const data = ctx2d.getImageData(0, 0, 16, 9).data;
        let r = 0, g = 0, b = 0;
        const pixels = 16 * 9;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i]; g += data[i + 1]; b += data[i + 2];
        }
        r = Math.round(r / pixels);
        g = Math.round(g / pixels);
        b = Math.round(b / pixels);
        const el = containerRef.current;
        if (el) {
          el.style.boxShadow = `0 0 80px 30px rgba(${r},${g},${b},0.4), 0 0 150px 60px rgba(${r},${g},${b},0.2)`;
        }
      } catch {}
      ambientFrameRef.current = requestAnimationFrame(sampleColors);
    };
    ambientFrameRef.current = requestAnimationFrame(sampleColors);
    return () => {
      if (ambientFrameRef.current) cancelAnimationFrame(ambientFrameRef.current);
      const el = containerRef.current;
      if (el) el.style.boxShadow = "";
    };
  }, [ambientMode]);

  // Sleep timer
  useEffect(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (sleepMins <= 0) { setSleepRemaining(null); return; }
    const endTime = Date.now() + sleepMins * 60 * 1000;
    setSleepRemaining(sleepMins * 60);

    const tick = setInterval(() => {
      const rem = Math.max(0, Math.round((endTime - Date.now()) / 1000));
      setSleepRemaining(rem);
      if (rem <= 0) {
        clearInterval(tick);
        const v = videoRef.current;
        if (v) { v.pause(); setPlaying(false); }
        setSleepMins(0);
        setSleepRemaining(null);
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [sleepMins]);

  // Video event listeners
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const handleTimeUpdate = () => {
      setCurrent(v.currentTime);
      onTimeUpdate?.(v.currentTime, v.duration || 0);
    };
    const onDurationChange = () => setDuration(v.duration);
    const onProgress = () => {
      if (v.buffered.length > 0) setBuffered(v.buffered.end(v.buffered.length - 1));
    };
    const onEnded = () => { setPlaying(false); setEnded(true); };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    v.addEventListener("timeupdate", handleTimeUpdate);
    v.addEventListener("durationchange", onDurationChange);
    v.addEventListener("progress", onProgress);
    v.addEventListener("ended", onEnded);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);

    return () => {
      v.removeEventListener("timeupdate", handleTimeUpdate);
      v.removeEventListener("durationchange", onDurationChange);
      v.removeEventListener("progress", onProgress);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!showKeyboardShortcuts) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case " ": case "k": e.preventDefault(); togglePlay(); break;
        case "ArrowLeft": e.preventDefault(); skip(-10); break;
        case "ArrowRight": e.preventDefault(); skip(10); break;
        case "m": e.preventDefault(); toggleMute(); break;
        case "f": e.preventDefault(); toggleFullscreen(); break;
        case "t": if (showTheaterMode) { e.preventDefault(); setTheaterMode(p => !p); } break;
        case "i": e.preventDefault(); setMiniPlayer(p => !p); break;
        case "c": e.preventDefault(); setSubtitleLang(l => l === "off" ? "en" : "off"); break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [togglePlay, showKeyboardShortcuts, showTheaterMode]);

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? (buffered / duration) * 100 : 0;

  const playerBadge = config.player_key !== "html5_default" ? (
    <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-medium bg-background/70 text-muted-foreground backdrop-blur-sm flex items-center gap-1">
      {config.player_key === "hls_streaming" && <Wifi className="h-3 w-3" />}
      {config.player_key === "advanced_custom" && <Monitor className="h-3 w-3" />}
      {config.name}
    </div>
  ) : null;

  // Settings panel renderer
  const renderSettingsContent = () => {
    if (!settingsPanel) return null;

    const BackButton = ({ label }: { label: string }) => (
      <button onClick={() => setSettingsPanel("main")} className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase w-full hover:bg-secondary rounded-lg">
        <ChevronLeft className="h-3 w-3" /> {label}
      </button>
    );

    switch (settingsPanel) {
      case "speed":
        return (
          <div className="w-52">
            <BackButton label="Speed" />
            {SPEEDS.map((s) => (
              <button key={s} onClick={() => changeSpeed(s)}
                className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm", s === speed ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary")}>
                <span>{s === 1 ? "Normal" : `${s}x`}</span>
                {s === speed && <span className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        );

      case "quality":
        return (
          <div className="w-52">
            <BackButton label="Quality" />
            {QUALITIES.map((q) => (
              <button key={q} onClick={() => { setQuality(q); setSettingsPanel(null); }}
                className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm", q === quality ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary")}>
                <span>{q}</span>
                {q === quality && <span className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        );

      case "subtitles":
        return (
          <div className="w-52">
            <BackButton label="Subtitles" />
            {SUBTITLE_LANGS.map((l) => (
              <button key={l.code} onClick={() => { setSubtitleLang(l.code); setSettingsPanel(null); }}
                className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm", l.code === subtitleLang ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary")}>
                <span>{l.label}</span>
                {l.code === subtitleLang && <span className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        );

      case "sleep":
        return (
          <div className="w-52">
            <BackButton label="Sleep Timer" />
            {sleepRemaining !== null && sleepRemaining > 0 && (
              <div className="px-3 py-1.5 text-xs text-primary font-mono">
                ⏱ {formatTime(sleepRemaining)} remaining
              </div>
            )}
            {SLEEP_OPTIONS.map((o) => (
              <button key={o.mins} onClick={() => { setSleepMins(o.mins); setSettingsPanel(null); }}
                className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm", o.mins === sleepMins ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary")}>
                <span>{o.label}</span>
                {o.mins === sleepMins && <span className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        );

      case "audio":
        return (
          <div className="w-56">
            <BackButton label="Audio" />
            <button onClick={() => { initAudioProcessing(); setStableVolume(p => !p); }}
              className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm", stableVolume ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary")}>
              <span className="flex items-center gap-2"><AudioLines className="h-3.5 w-3.5" /> Stable Volume</span>
              <span className={cn("w-8 h-4 rounded-full transition-colors flex items-center px-0.5", stableVolume ? "bg-primary justify-end" : "bg-muted-foreground/30 justify-start")}>
                <span className="w-3 h-3 rounded-full bg-foreground" />
              </span>
            </button>
            <button onClick={() => { initAudioProcessing(); setVoiceBoost(p => !p); }}
              className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm", voiceBoost ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary")}>
              <span className="flex items-center gap-2"><Mic className="h-3.5 w-3.5" /> Voice Boost</span>
              <span className={cn("w-8 h-4 rounded-full transition-colors flex items-center px-0.5", voiceBoost ? "bg-primary justify-end" : "bg-muted-foreground/30 justify-start")}>
                <span className="w-3 h-3 rounded-full bg-foreground" />
              </span>
            </button>
          </div>
        );

      case "main":
      default:
        return (
          <div className="w-56">
            <p className="px-2 py-1 text-[10px] text-muted-foreground uppercase font-semibold">Settings</p>

            {/* Speed */}
            {showSpeedControl && (
              <button onClick={() => setSettingsPanel("speed")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                <span className="flex items-center gap-2"><Gauge className="h-3.5 w-3.5" /> Speed</span>
                <span className="flex items-center gap-1 text-muted-foreground text-xs">{speed === 1 ? "Normal" : `${speed}x`} <ChevronRight className="h-3 w-3" /></span>
              </button>
            )}

            {/* Quality */}
            <button onClick={() => setSettingsPanel("quality")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
              <span className="flex items-center gap-2"><Monitor className="h-3.5 w-3.5" /> Quality</span>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">{quality} <ChevronRight className="h-3 w-3" /></span>
            </button>

            {/* Subtitles */}
            {showSubtitles && (
              <button onClick={() => setSettingsPanel("subtitles")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                <span className="flex items-center gap-2"><Captions className="h-3.5 w-3.5" /> Subtitles</span>
                <span className="flex items-center gap-1 text-muted-foreground text-xs">
                  {subtitleLang === "off" ? "Off" : SUBTITLE_LANGS.find(l => l.code === subtitleLang)?.label} <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            )}

            {/* Audio enhancements */}
            <button onClick={() => setSettingsPanel("audio")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
              <span className="flex items-center gap-2"><Volume2 className="h-3.5 w-3.5" /> Audio</span>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                {stableVolume || voiceBoost ? "On" : "Off"} <ChevronRight className="h-3 w-3" />
              </span>
            </button>

            {/* Sleep timer */}
            <button onClick={() => setSettingsPanel("sleep")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
              <span className="flex items-center gap-2"><Timer className="h-3.5 w-3.5" /> Sleep Timer</span>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                {sleepMins > 0 ? `${sleepMins}m` : "Off"} <ChevronRight className="h-3 w-3" />
              </span>
            </button>

            {/* Ambient mode toggle */}
            <button onClick={() => setAmbientMode(p => !p)}
              className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm", ambientMode ? "bg-primary/20 text-primary" : "text-foreground hover:bg-secondary")}>
              <span className="flex items-center gap-2"><Moon className="h-3.5 w-3.5" /> Ambient Mode</span>
              <span className={cn("w-8 h-4 rounded-full transition-colors flex items-center px-0.5", ambientMode ? "bg-primary justify-end" : "bg-muted-foreground/30 justify-start")}>
                <span className="w-3 h-3 rounded-full bg-foreground" />
              </span>
            </button>

            <div className="border-t border-border mt-1 pt-1">
              <p className="px-2 py-1 text-[10px] text-muted-foreground">Player: {config.name}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative overflow-hidden rounded-xl bg-background group cursor-pointer transition-shadow duration-500",
        theaterMode ? "aspect-[21/9]" : "aspect-video",
        miniPlayer && "fixed bottom-4 right-4 z-50 w-80 shadow-2xl rounded-xl border border-border"
      )}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => { if (playing) setShowControls(false); }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-controls]")) return;
        togglePlay();
      }}
    >
      {/* Hidden canvas for ambient mode color sampling */}
      <canvas ref={canvasRef} className="hidden" />

      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={settings.autoplay !== false}
        muted={settings.muted_autoplay !== false}
        playsInline
        className="h-full w-full object-contain"
        crossOrigin="anonymous"
      >
        {showSubtitles && subtitleVtt && subtitleLang !== "off" && (
          <track
            kind="subtitles"
            src={`data:text/vtt;charset=utf-8,${encodeURIComponent(subtitleVtt)}`}
            srcLang={subtitleLang}
            label="Subtitles"
            default
          />
        )}
      </video>

      {playerBadge}
      <DynamicWatermark enabled={features.anti_piracy} />

      {/* Sleep timer indicator */}
      {sleepRemaining !== null && sleepRemaining > 0 && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/70 backdrop-blur-sm text-xs text-primary font-mono">
          <Timer className="h-3 w-3" />
          {formatTime(sleepRemaining)}
        </div>
      )}

      {/* Mini player close button */}
      {miniPlayer && (
        <button
          data-controls
          onClick={(e) => { e.stopPropagation(); setMiniPlayer(false); }}
          className="absolute top-1 right-1 z-20 rounded-full bg-background/80 p-1 text-foreground hover:bg-background"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      {/* Subtitle display */}
      {subtitleLang !== "off" && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded bg-background/80 text-sm text-foreground backdrop-blur-sm max-w-[80%] text-center pointer-events-none">
          {/* Placeholder subtitle rendering - real implementation uses VTT track */}
        </div>
      )}

      {/* Controls overlay */}
      <div
        data-controls
        className={cn(
          "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-background/80 via-transparent to-background/30 transition-opacity duration-300",
          showControls || !playing ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {!playing && !miniPlayer && (
          <div className="absolute inset-0 flex items-center justify-center">
            {ended ? (
              <button
                onClick={(e) => { e.stopPropagation(); handleReplay(); }}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm hover:bg-primary transition-colors"
              >
                <RotateCcw className="h-7 w-7" />
              </button>
            ) : (
              <button className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm hover:bg-primary transition-colors">
                <Play className="h-7 w-7 ml-1" />
              </button>
            )}
          </div>
        )}

        <div className={cn("px-3 pb-3 pt-8", miniPlayer && "px-2 pb-2 pt-4")}>
          {/* Progress bar */}
          <div
            ref={progressRef}
            onClick={(e) => { e.stopPropagation(); seek(e); }}
            className="group/progress relative h-1 cursor-pointer rounded-full bg-muted-foreground/30 hover:h-1.5 transition-all mb-3"
          >
            <div className="absolute left-0 top-0 h-full rounded-full bg-muted-foreground/20" style={{ width: `${bufferedPct}%` }} />
            <div className="absolute left-0 top-0 h-full rounded-full bg-primary" style={{ width: `${progressPct}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-primary shadow-sm opacity-0 group-hover/progress:opacity-100 transition-opacity"
              style={{ left: `${progressPct}%`, transform: `translateX(-50%) translateY(-50%)` }}
            />
          </div>

          {miniPlayer ? (
            /* Mini player: minimal controls */
            <div className="flex items-center justify-center gap-1">
              <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="rounded-full p-1 text-foreground hover:bg-foreground/10">
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} className="rounded-full p-1 text-foreground hover:bg-foreground/10">
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button onClick={(e) => { e.stopPropagation(); setMiniPlayer(false); }} className="rounded-full p-1 text-foreground hover:bg-foreground/10">
                <Maximize className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                  {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
                <button onClick={(e) => { e.stopPropagation(); skip(-10); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                  <SkipBack className="h-4 w-4" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); skip(10); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                  <SkipForward className="h-4 w-4" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                  {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume}
                  onChange={(e) => { e.stopPropagation(); changeVolume(Number(e.target.value)); }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-16 h-1 accent-primary cursor-pointer hidden sm:block" />
                <span className="ml-2 text-xs font-mono text-foreground/80 select-none">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-1 relative">
                {videoId && (
                  <div onClick={(e) => e.stopPropagation()}>
                    <VideoChapters videoId={videoId} duration={duration} onSeek={seekTo} currentTime={currentTime} enabled={features.ai_chapters} />
                  </div>
                )}
                <div onClick={(e) => e.stopPropagation()}>
                  <LanguageDubbing enabled={features.ai_dubbing} />
                </div>

                {showSpeedControl && speed !== 1 && (
                  <span className="text-xs font-bold text-primary mr-1">{speed}x</span>
                )}

                {/* Subtitle toggle */}
                {showSubtitles && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setSubtitleLang(l => l === "off" ? "en" : "off"); }}
                    className={cn("rounded-full p-1.5 transition-colors", subtitleLang !== "off" ? "text-primary bg-primary/10" : "text-foreground hover:bg-foreground/10")}
                    title="Subtitles (C)"
                  >
                    {subtitleLang !== "off" ? <Captions className="h-4 w-4" /> : <CaptionsOff className="h-4 w-4" />}
                  </button>
                )}

                {/* Theater mode */}
                {showTheaterMode && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setTheaterMode(p => !p); }}
                    className={cn("rounded-full p-1.5 transition-colors hidden sm:block", theaterMode ? "text-primary bg-primary/10" : "text-foreground hover:bg-foreground/10")}
                    title="Theater mode (T)"
                  >
                    <Monitor className="h-4 w-4" />
                  </button>
                )}

                {/* Mini player */}
                <button
                  onClick={(e) => { e.stopPropagation(); setMiniPlayer(p => !p); }}
                  className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors hidden sm:block"
                  title="Mini player (I)"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>

                {/* Settings */}
                <button
                  onClick={(e) => { e.stopPropagation(); setSettingsPanel(p => p ? null : "main"); }}
                  className={cn("rounded-full p-1.5 transition-colors", settingsPanel ? "text-primary bg-primary/10" : "text-foreground hover:bg-foreground/10")}
                >
                  <Settings className="h-4 w-4" />
                </button>

                {/* PiP */}
                {showPiP && (
                  <button onClick={(e) => { e.stopPropagation(); togglePiP(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors hidden sm:block">
                    <PictureInPicture2 className="h-4 w-4" />
                  </button>
                )}

                {/* Fullscreen */}
                <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                  {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                </button>

                {/* Settings panel */}
                {settingsPanel && (
                  <div onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-10 right-0 rounded-xl border border-border bg-card p-2 shadow-lg z-50 max-h-80 overflow-y-auto">
                    {renderSettingsContent()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
