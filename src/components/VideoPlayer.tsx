import { useState, useRef, useEffect, useCallback, useMemo, memo } from "react";
import Hls from "hls.js";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Settings, PictureInPicture2, SkipBack, SkipForward, Monitor, Wifi,
  Moon, Mic, Timer, Captions, CaptionsOff, Gauge, ChevronRight, ChevronLeft,
  X, Minimize2, AudioLines, RotateCcw, Languages,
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
  description?: string;
  subtitleVtt?: string | null;
  videoId?: string;
  onVoiceCommand?: (command: string, value?: string) => void;
  voiceEnabled?: boolean;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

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

interface HlsQualityLevel {
  height: number;
  width: number;
  bitrate: number;
  name?: string;
}

interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

type SettingsPanel = "main" | "speed" | "quality" | "subtitles" | "sleep" | "audio" | "audiotracks";

// Parse VTT content into cues
function parseVTT(vttContent: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  const blocks = vttContent.replace(/\r\n/g, "\n").split("\n\n");
  for (const block of blocks) {
    const lines = block.trim().split("\n");
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(
        /(\d{2}):(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[.,](\d{3})/
      );
      if (!match) {
        // Also try mm:ss.mmm format
        const match2 = lines[i].match(
          /(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(\d{2}):(\d{2})[.,](\d{3})/
        );
        if (match2) {
          const start = parseInt(match2[1]) * 60 + parseInt(match2[2]) + parseInt(match2[3]) / 1000;
          const end = parseInt(match2[4]) * 60 + parseInt(match2[5]) + parseInt(match2[6]) / 1000;
          const text = lines.slice(i + 1).join("\n").trim();
          if (text) cues.push({ start, end, text });
        }
        continue;
      }
      const start =
        parseInt(match[1]) * 3600 + parseInt(match[2]) * 60 + parseInt(match[3]) + parseInt(match[4]) / 1000;
      const end =
        parseInt(match[5]) * 3600 + parseInt(match[6]) * 60 + parseInt(match[7]) + parseInt(match[8]) / 1000;
      const text = lines.slice(i + 1).join("\n").trim();
      if (text) cues.push({ start, end, text });
    }
  }
  return cues;
}

// Parse SRT content into cues
function parseSRT(srtContent: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  const blocks = srtContent.replace(/\r\n/g, "\n").split("\n\n");
  for (const block of blocks) {
    const lines = block.trim().split("\n");
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(
        /(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})/
      );
      if (!match) continue;
      const start =
        parseInt(match[1]) * 3600 + parseInt(match[2]) * 60 + parseInt(match[3]) + parseInt(match[4]) / 1000;
      const end =
        parseInt(match[5]) * 3600 + parseInt(match[6]) * 60 + parseInt(match[7]) + parseInt(match[8]) / 1000;
      const text = lines.slice(i + 1).join("\n").trim();
      if (text) cues.push({ start, end, text });
    }
  }
  return cues;
}

function qualityLabel(height: number): string {
  if (height >= 2160) return "4K";
  if (height >= 1080) return "1080p";
  if (height >= 720) return "720p";
  if (height >= 480) return "480p";
  return "360p";
}

const VideoPlayer = ({ src, poster, title, description, subtitleVtt, videoId, onTimeUpdate }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const ambientFrameRef = useRef<number>();
  const hlsRef = useRef<Hls | null>(null);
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
  const [isBuffering, setIsBuffering] = useState(false);

  // Advanced features state
  const [ambientMode, setAmbientMode] = useState(false);
  const [stableVolume, setStableVolume] = useState(false);
  const [voiceBoost, setVoiceBoost] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState("off");
  const [sleepMins, setSleepMins] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);

  // HLS quality state
  const [hlsQualities, setHlsQualities] = useState<HlsQualityLevel[]>([]);
  const [currentQualityIndex, setCurrentQualityIndex] = useState(-1); // -1 = Auto
  const [isHlsStream, setIsHlsStream] = useState(false);
  const [currentAutoLabel, setCurrentAutoLabel] = useState("");

  // Audio tracks
  const [audioTracks, setAudioTracks] = useState<{ id: number; name: string; lang: string }[]>([]);
  const [currentAudioTrack, setCurrentAudioTrack] = useState(0);

  // Subtitles
  const [subtitleCues, setSubtitleCues] = useState<SubtitleCue[]>([]);
  const [currentCueText, setCurrentCueText] = useState("");

  // AI Dubbing
  const [dubbedText, setDubbedText] = useState("");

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

  // Derived quality labels for display
  const qualityOptions = useMemo(() => {
    const opts: { label: string; index: number }[] = [{ label: "Auto", index: -1 }];
    hlsQualities.forEach((q, i) => {
      opts.push({ label: qualityLabel(q.height), index: i });
    });
    return opts;
  }, [hlsQualities]);

  const currentQualityLabel = useMemo(() => {
    if (currentQualityIndex === -1) {
      return currentAutoLabel ? `Auto (${currentAutoLabel})` : "Auto";
    }
    const q = hlsQualities[currentQualityIndex];
    return q ? qualityLabel(q.height) : "Auto";
  }, [currentQualityIndex, hlsQualities, currentAutoLabel]);

  // Non-HLS: detect native resolution and filter available qualities
  const [nativeHeight, setNativeHeight] = useState(0);
  const [fallbackQuality, setFallbackQuality] = useState("Auto");

  const ALL_QUALITY_LEVELS = [
    { label: "4K", height: 2160 },
    { label: "1440p", height: 1440 },
    { label: "1080p", height: 1080 },
    { label: "720p", height: 720 },
    { label: "480p", height: 480 },
    { label: "360p", height: 360 },
    { label: "240p", height: 240 },
    { label: "144p", height: 144 },
  ];

  const availableFallbackQualities = useMemo(() => {
    if (nativeHeight <= 0) return [{ label: "Auto", height: 0 }];
    const nativeLabel = ALL_QUALITY_LEVELS.find(q => nativeHeight >= q.height)?.label || `${nativeHeight}p`;
    const filtered = ALL_QUALITY_LEVELS.filter(q => q.height <= nativeHeight);
    // Add "Auto" at top and mark source quality
    return [
      { label: "Auto", height: 0 },
      ...filtered.map(q => ({
        ...q,
        label: q.height === (ALL_QUALITY_LEVELS.find(ql => nativeHeight >= ql.height)?.height || 0)
          ? `${q.label} (Source)` : q.label,
      })),
    ];
  }, [nativeHeight]);

  const formatTime = (t: number) => {
    if (!isFinite(t)) return "0:00";
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = Math.floor(t % 60);
    return h > 0
      ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      : `${m}:${s.toString().padStart(2, "0")}`;
  };

  // ========== HLS.js INTEGRATION ==========
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src) return;

    const isHls = src.includes(".m3u8") || src.includes("m3u8");

    if (isHls && Hls.isSupported()) {
      setIsHlsStream(true);
      const hls = new Hls({
        startLevel: -1,
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 600,
      });
      hlsRef.current = hls;

      hls.loadSource(src);
      hls.attachMedia(v);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const levels = data.levels.map((l) => ({
          height: l.height,
          width: l.width,
          bitrate: l.bitrate,
        }));
        levels.sort((a, b) => b.height - a.height);
        setHlsQualities(levels);

        const aTracks = hls.audioTracks.map((t, i) => ({
          id: i,
          name: t.name || `Track ${i + 1}`,
          lang: t.lang || "unknown",
        }));
        if (aTracks.length > 0) setAudioTracks(aTracks);

        if (settings.autoplay !== false) v.play().catch(() => {});
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const level = hls.levels[data.level];
        if (level && currentQualityIndex === -1) {
          setCurrentAutoLabel(qualityLabel(level.height));
        }
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
        const aTracks = hls.audioTracks.map((t, i) => ({
          id: i,
          name: t.name || `Track ${i + 1}`,
          lang: t.lang || "unknown",
        }));
        if (aTracks.length > 0) setAudioTracks(aTracks);
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (isHls && v.canPlayType("application/vnd.apple.mpegurl")) {
      setIsHlsStream(true);
      v.src = src;
      if (settings.autoplay !== false) v.play().catch(() => {});
    } else {
      // Regular MP4/WebM - fast load
      setIsHlsStream(false);
      v.src = src;
      v.load();

      const onCanPlay = () => {
        if (settings.autoplay !== false) v.play().catch(() => {});
      };
      v.addEventListener("canplay", onCanPlay, { once: true });

      // Check for native audio tracks + detect resolution
      const checkAudioTracks = () => {
        const vAny = v as any;
        if (vAny.audioTracks && vAny.audioTracks.length > 1) {
          const tracks: { id: number; name: string; lang: string }[] = [];
          for (let i = 0; i < vAny.audioTracks.length; i++) {
            const t = vAny.audioTracks[i];
            tracks.push({ id: i, name: t.label || `Track ${i + 1}`, lang: t.language || "unknown" });
          }
          setAudioTracks(tracks);
        }
        if (v.videoHeight > 0) {
          setNativeHeight(v.videoHeight);
        }
      };
      v.addEventListener("loadedmetadata", checkAudioTracks);
      return () => {
        v.removeEventListener("loadedmetadata", checkAudioTracks);
        v.removeEventListener("canplay", onCanPlay);
      };
    }
  }, [src]);

  // Quality switching
  const changeQuality = useCallback((index: number) => {
    if (!hlsRef.current) {
      // Non-HLS: store selected quality label
      const selected = availableFallbackQualities.find((_, i) => i === index) || availableFallbackQualities[0];
      setFallbackQuality(selected?.label || "Auto");
      setSettingsPanel(null);
      return;
    }
    const hls = hlsRef.current;
    const v = videoRef.current;
    if (!v) return;

    const currentTimeSnap = v.currentTime;
    const wasPlaying = !v.paused;

    if (index === -1) {
      hls.currentLevel = -1; // auto
      setCurrentQualityIndex(-1);
    } else {
      // Map our sorted index to actual HLS level
      const targetHeight = hlsQualities[index]?.height;
      const actualIndex = hls.levels.findIndex((l) => l.height === targetHeight);
      if (actualIndex !== -1) {
        hls.currentLevel = actualIndex;
      }
      setCurrentQualityIndex(index);
    }

    // Restore position seamlessly
    const onLevelSwitch = () => {
      v.currentTime = currentTimeSnap;
      if (wasPlaying) v.play().catch(() => {});
      hls.off(Hls.Events.LEVEL_SWITCHED, onLevelSwitch);
    };
    hls.on(Hls.Events.LEVEL_SWITCHED, onLevelSwitch);

    setSettingsPanel(null);
  }, [hlsQualities, availableFallbackQualities]);

  // Audio track switching
  const changeAudioTrack = useCallback((trackId: number) => {
    const v = videoRef.current;
    if (!v) return;

    if (hlsRef.current && hlsRef.current.audioTracks.length > 0) {
      hlsRef.current.audioTrack = trackId;
      setCurrentAudioTrack(trackId);
    } else {
      const vAny = v as any;
      if (vAny.audioTracks && vAny.audioTracks.length > 0) {
        for (let i = 0; i < vAny.audioTracks.length; i++) {
          vAny.audioTracks[i].enabled = i === trackId;
        }
        setCurrentAudioTrack(trackId);
      }
    }
    setSettingsPanel(null);
  }, []);

  // ========== SUBTITLE PARSING & DISPLAY ==========
  useEffect(() => {
    if (!subtitleVtt || subtitleLang === "off") {
      setSubtitleCues([]);
      setCurrentCueText("");
      return;
    }
    // Detect format
    const content = subtitleVtt.trim();
    if (content.startsWith("WEBVTT")) {
      setSubtitleCues(parseVTT(content));
    } else if (/^\d+\s*\n\d{2}:\d{2}:\d{2},\d{3}/.test(content)) {
      setSubtitleCues(parseSRT(content));
    } else {
      // Try VTT parsing anyway
      setSubtitleCues(parseVTT(content));
    }
  }, [subtitleVtt, subtitleLang]);

  // Update current subtitle cue based on playback time
  useEffect(() => {
    if (subtitleCues.length === 0 || subtitleLang === "off") {
      setCurrentCueText("");
      return;
    }
    const activeCue = subtitleCues.find((c) => currentTime >= c.start && currentTime <= c.end);
    setCurrentCueText(activeCue?.text || "");
  }, [currentTime, subtitleCues, subtitleLang]);

  // ========== PLAYBACK CONTROLS ==========
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) {
      v.currentTime = 0;
      setEnded(false);
    }
    if (v.paused) {
      v.play().then(() => {
        setPlaying(true);
      }).catch((err) => {
        console.warn("Play failed:", err.message);
        // Retry with muted for autoplay policy
        v.muted = true;
        setMuted(true);
        v.play().then(() => setPlaying(true)).catch(() => {});
      });
    } else {
      v.pause();
      setPlaying(false);
    }
  }, []);

  const handleReplay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    setEnded(false);
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.then(() => setPlaying(true)).catch(() => {});
    }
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

  const seek = (e: React.MouseEvent | MouseEvent) => {
    const v = videoRef.current;
    const bar = progressRef.current;
    if (!v || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    v.currentTime = pct * v.duration;
  };

  const handleProgressMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    seek(e);
    const onMove = (ev: MouseEvent) => { ev.preventDefault(); seek(ev); };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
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

  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    hideTimeoutRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, 3000);
  }, []);

  // ========== AUDIO PROCESSING ==========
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

  useEffect(() => {
    if (!voiceFilterRef.current) return;
    const ctx = audioCtxRef.current!;
    voiceFilterRef.current.gain.setValueAtTime(voiceBoost ? 10 : 0, ctx.currentTime);
  }, [voiceBoost]);

  // ========== AMBIENT MODE (throttled) ==========
  useEffect(() => {
    if (!ambientMode) {
      if (ambientFrameRef.current) cancelAnimationFrame(ambientFrameRef.current);
      const el = containerRef.current;
      if (el) el.style.boxShadow = "";
      return;
    }
    const v = videoRef.current;
    const canvas = canvasRef.current;
    if (!v || !canvas) return;
    const ctx2d = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx2d) return;
    canvas.width = 8;
    canvas.height = 5;

    let lastSample = 0;
    const sampleColors = (timestamp: number) => {
      if (v.paused || v.ended || timestamp - lastSample < 200) {
        ambientFrameRef.current = requestAnimationFrame(sampleColors);
        return;
      }
      lastSample = timestamp;
      try {
        ctx2d.drawImage(v, 0, 0, 8, 5);
        const data = ctx2d.getImageData(0, 0, 8, 5).data;
        let r = 0, g = 0, b = 0;
        const pixels = 8 * 5;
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

  // ========== SLEEP TIMER ==========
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

  // ========== VIDEO EVENT LISTENERS (throttled timeupdate) ==========
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let lastUpdate = 0;
    const handleTimeUpdate = () => {
      const now = performance.now();
      if (now - lastUpdate < 250) return;
      lastUpdate = now;
      setCurrent(v.currentTime);
      onTimeUpdate?.(v.currentTime, v.duration || 0);
    };
    const onDurationChange = () => setDuration(v.duration);
    const onProgress = () => {
      if (v.buffered.length > 0) setBuffered(v.buffered.end(v.buffered.length - 1));
    };
    const onEnded = () => { setPlaying(false); setEnded(true); };
    const onPlay = () => { setPlaying(true); setIsBuffering(false); };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onPlaying = () => setIsBuffering(false);
    const onSeeked = () => setIsBuffering(false);

    v.addEventListener("timeupdate", handleTimeUpdate);
    v.addEventListener("durationchange", onDurationChange);
    v.addEventListener("progress", onProgress);
    v.addEventListener("ended", onEnded);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("canplay", onCanPlay);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("seeked", onSeeked);

    return () => {
      v.removeEventListener("timeupdate", handleTimeUpdate);
      v.removeEventListener("durationchange", onDurationChange);
      v.removeEventListener("progress", onProgress);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("canplay", onCanPlay);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("seeked", onSeeked);
    };
  }, []);

  // ========== KEYBOARD SHORTCUTS ==========
  useEffect(() => {
    if (!showKeyboardShortcuts) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case " ": case "k": e.preventDefault(); togglePlay(); break;
        case "ArrowLeft": e.preventDefault(); skip(-10); break;
        case "ArrowRight": e.preventDefault(); skip(10); break;
        case "ArrowUp": e.preventDefault(); changeVolume(Math.min(1, volume + 0.1)); break;
        case "ArrowDown": e.preventDefault(); changeVolume(Math.max(0, volume - 0.1)); break;
        case "m": e.preventDefault(); toggleMute(); break;
        case "f": e.preventDefault(); toggleFullscreen(); break;
        case "t": if (showTheaterMode) { e.preventDefault(); setTheaterMode(p => !p); } break;
        case "i": e.preventDefault(); setMiniPlayer(p => !p); break;
        case "c": e.preventDefault(); setSubtitleLang(l => l === "off" ? "en" : "off"); break;
        case ">": e.preventDefault(); { const idx = SPEEDS.indexOf(speed); if (idx < SPEEDS.length - 1) changeSpeed(SPEEDS[idx + 1]); } break;
        case "<": e.preventDefault(); { const idx = SPEEDS.indexOf(speed); if (idx > 0) changeSpeed(SPEEDS[idx - 1]); } break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [togglePlay, showKeyboardShortcuts, showTheaterMode, speed, volume]);

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? (buffered / duration) * 100 : 0;

  const playerBadge = config.player_key !== "html5_default" ? (
    <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-medium bg-background/70 text-muted-foreground backdrop-blur-sm flex items-center gap-1">
      {config.player_key === "hls_streaming" && <Wifi className="h-3 w-3" />}
      {config.player_key === "advanced_custom" && <Monitor className="h-3 w-3" />}
      {config.name}
    </div>
  ) : null;

  // ========== SETTINGS PANEL ==========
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
          <div className="w-56">
            <BackButton label="Quality" />
            {isHlsStream ? (
              qualityOptions.map((q) => (
                <button key={q.index} onClick={() => changeQuality(q.index)}
                  className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm",
                    q.index === currentQualityIndex ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary"
                  )}>
                  <span className="flex items-center gap-2">
                    {q.label}
                    {q.index === -1 && currentAutoLabel && <span className="text-[10px] text-muted-foreground">({currentAutoLabel})</span>}
                    {q.index !== -1 && hlsQualities[q.index] && (
                      <span className="text-[10px] text-muted-foreground">
                        {(hlsQualities[q.index].bitrate / 1000000).toFixed(1)} Mbps
                      </span>
                    )}
                  </span>
                  {q.index === currentQualityIndex && <span className="text-primary">✓</span>}
                </button>
              ))
            ) : (
              availableFallbackQualities.map((q, i) => (
                <button key={q.label} onClick={() => { setFallbackQuality(q.label); setSettingsPanel(null); }}
                  className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm",
                    q.label === fallbackQuality ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary"
                  )}>
                  <span>{q.label}</span>
                  {q.label === fallbackQuality && <span className="text-primary">✓</span>}
                </button>
              ))
            )}
          </div>
        );

      case "subtitles":
        return (
          <div className="w-52">
            <BackButton label="Subtitles / CC" />
            {SUBTITLE_LANGS.map((l) => (
              <button key={l.code} onClick={() => { setSubtitleLang(l.code); setSettingsPanel(null); }}
                className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm", l.code === subtitleLang ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary")}>
                <span>{l.label}</span>
                {l.code === subtitleLang && <span className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        );

      case "audiotracks":
        return (
          <div className="w-56">
            <BackButton label="Audio Track" />
            {audioTracks.length > 0 ? (
              audioTracks.map((t) => (
                <button key={t.id} onClick={() => changeAudioTrack(t.id)}
                  className={cn("flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm",
                    t.id === currentAudioTrack ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary"
                  )}>
                  <span className="flex items-center gap-2">
                    <Languages className="h-3.5 w-3.5" />
                    {t.name}
                    {t.lang !== "unknown" && <span className="text-[10px] text-muted-foreground uppercase">({t.lang})</span>}
                  </span>
                  {t.id === currentAudioTrack && <span className="text-primary">✓</span>}
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-xs text-muted-foreground">Only default audio track available</p>
            )}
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
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                {isHlsStream ? currentQualityLabel : fallbackQuality} <ChevronRight className="h-3 w-3" />
              </span>
            </button>

            {/* Subtitles */}
            {showSubtitles && (
              <button onClick={() => setSettingsPanel("subtitles")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                <span className="flex items-center gap-2"><Captions className="h-3.5 w-3.5" /> Subtitles / CC</span>
                <span className="flex items-center gap-1 text-muted-foreground text-xs">
                  {subtitleLang === "off" ? "Off" : SUBTITLE_LANGS.find(l => l.code === subtitleLang)?.label} <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            )}

            {/* Audio Tracks */}
            <button onClick={() => setSettingsPanel("audiotracks")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
              <span className="flex items-center gap-2"><Languages className="h-3.5 w-3.5" /> Audio Track</span>
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                {audioTracks.length > 0 ? audioTracks[currentAudioTrack]?.name || "Default" : "Default"} <ChevronRight className="h-3 w-3" />
              </span>
            </button>

            {/* Audio enhancements */}
            <button onClick={() => setSettingsPanel("audio")} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
              <span className="flex items-center gap-2"><Volume2 className="h-3.5 w-3.5" /> Audio Enhance</span>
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
              <p className="px-2 py-1 text-[10px] text-muted-foreground">
                Player: {config.name} {isHlsStream && "• HLS"}
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      ref={containerRef}
      data-video-container
      className={cn(
        "relative overflow-hidden rounded-xl bg-background group cursor-pointer will-change-[box-shadow]",
        theaterMode ? "aspect-[21/9]" : "aspect-video",
        miniPlayer && "fixed bottom-4 right-4 z-50 w-80 shadow-2xl rounded-xl border border-border"
      )}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => { if (playing) setShowControls(false); }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Hidden canvas for ambient mode */}
      <canvas ref={canvasRef} className="hidden" />

      <video
        ref={videoRef}
        poster={poster}
        autoPlay={settings.autoplay !== false}
        muted={settings.muted_autoplay !== false}
        playsInline
        preload="metadata"
        className="h-full w-full object-contain pointer-events-none"
        controlsList="nodownload noremoteplayback"
        onContextMenu={(e) => e.preventDefault()}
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

      {/* Buffering spinner */}
      {isBuffering && playing && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="h-12 w-12 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
        </div>
      )}

      {playerBadge}
      <DynamicWatermark enabled={features.anti_piracy} />

      {/* Sleep timer indicator */}
      {sleepRemaining !== null && sleepRemaining > 0 && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/70 backdrop-blur-sm text-xs text-primary font-mono">
          <Timer className="h-3 w-3" />
          {formatTime(sleepRemaining)}
        </div>
      )}

      {/* Mini player close */}
      {miniPlayer && (
        <button
          data-controls
          onClick={(e) => { e.stopPropagation(); setMiniPlayer(false); }}
          className="absolute top-1 right-1 z-20 rounded-full bg-background/80 p-1 text-foreground hover:bg-background"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      {/* Subtitle overlay */}
      {subtitleLang !== "off" && currentCueText && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-lg bg-background/85 text-sm md:text-base text-foreground backdrop-blur-sm max-w-[85%] text-center pointer-events-none leading-relaxed shadow-lg">
          <span dangerouslySetInnerHTML={{ __html: currentCueText.replace(/\n/g, "<br/>") }} />
        </div>
      )}

      {/* AI Dubbed text overlay */}
      {dubbedText && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded-lg bg-primary/90 text-xs md:text-sm text-primary-foreground backdrop-blur-sm max-w-[90%] text-center pointer-events-none shadow-lg">
          <div className="flex items-center gap-1.5 justify-center mb-1">
            <Languages className="h-3 w-3" />
            <span className="text-[10px] font-semibold uppercase opacity-80">AI Dubbed</span>
          </div>
          <p className="leading-relaxed">{dubbedText.length > 200 ? dubbedText.slice(0, 200) + "..." : dubbedText}</p>
        </div>
      )}

      {/* Invisible click zone - always active for play/pause toggle */}
      {playing && !showControls && (
        <div
          className="absolute inset-0 z-[2] cursor-pointer"
          onClick={() => { togglePlay(); showControlsTemporarily(); }}
        />
      )}

      {/* Controls overlay */}
      <div
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("[data-controls]")) return;
          if ((e.target as HTMLElement).closest("button")) return;
          if ((e.target as HTMLElement).closest("input")) return;
          togglePlay();
          showControlsTemporarily();
        }}
        className={cn(
          "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-background/80 via-transparent to-background/30 transition-opacity duration-300",
          showControls || !playing || ended ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {!miniPlayer && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {ended ? (
              <button
                onClick={(e) => { e.stopPropagation(); handleReplay(); }}
                className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm hover:bg-primary transition-all duration-200 hover:scale-110 active:scale-95"
              >
                <RotateCcw className="h-7 w-7" />
              </button>
            ) : !playing && !isBuffering ? (
              <button
                onClick={(e) => { e.stopPropagation(); togglePlay(); }}
                className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm hover:bg-primary transition-all duration-200 hover:scale-110 active:scale-95 animate-in fade-in zoom-in-75 duration-200"
              >
                <Play className="h-7 w-7 ml-1" />
              </button>
            ) : null}
          </div>
        )}

        <div className={cn("px-3 pb-3 pt-8", miniPlayer && "px-2 pb-2 pt-4")}>
          {/* Progress bar */}
          <div
            ref={progressRef}
            onMouseDown={handleProgressMouseDown}
            className="group/progress relative h-1 cursor-pointer rounded-full bg-muted-foreground/30 hover:h-1.5 transition-[height] mb-3"
          >
            <div className="absolute left-0 top-0 h-full rounded-full bg-muted-foreground/20 will-change-transform" style={{ width: `${bufferedPct}%` }} />
            <div className="absolute left-0 top-0 h-full rounded-full bg-primary will-change-transform" style={{ transform: `scaleX(${progressPct / 100})`, transformOrigin: 'left', width: '100%' }} />
            <div
              className="absolute top-1/2 h-3 w-3 rounded-full bg-primary shadow-sm opacity-0 group-hover/progress:opacity-100 transition-opacity will-change-transform"
              style={{ left: `${progressPct}%`, transform: `translateX(-50%) translateY(-50%)` }}
            />
          </div>

          {miniPlayer ? (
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
                  <LanguageDubbing
                    enabled={features.ai_dubbing}
                    videoTitle={title}
                    videoDescription={description}
                    onDubbedText={(text) => setDubbedText(text)}
                  />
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
                    className="absolute bottom-10 right-0 rounded-xl bg-card/95 backdrop-blur-md p-2 shadow-2xl z-50 max-h-[360px] overflow-y-auto scrollbar-hide">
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

export default memo(VideoPlayer);
