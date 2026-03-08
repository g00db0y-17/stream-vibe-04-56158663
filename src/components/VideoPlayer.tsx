import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Settings, PictureInPicture2, SkipBack, SkipForward, Monitor, Wifi,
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

const VideoPlayer = ({ src, poster, title, subtitleVtt, videoId, onTimeUpdate }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const loadStartRef = useRef<number>(Date.now());
  const { features } = useAdvancedFeatures();
  const { config } = usePlayerConfig();

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [buffered, setBuffered] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);
  const [pipSupported] = useState(() => 'pictureInPictureEnabled' in document);

  // Player settings from config
  const settings = config.settings || {};
  const showSpeedControl = settings.playback_speeds !== false;
  const showPiP = settings.pip_enabled !== false && pipSupported;
  const showSubtitles = settings.subtitle_support !== false;
  const showKeyboardShortcuts = settings.keyboard_shortcuts !== false;
  const showTheaterMode = settings.theater_mode === true;
  const playerTheme = settings.theme || "dark";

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
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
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
    setShowSettings(false);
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

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    loadStartRef.current = Date.now();

    const handleTimeUpdate = () => {
      setCurrent(v.currentTime);
      onTimeUpdate?.(v.currentTime, v.duration || 0);
    };
    const onDurationChange = () => setDuration(v.duration);
    const onProgress = () => {
      if (v.buffered.length > 0) setBuffered(v.buffered.end(v.buffered.length - 1));
    };
    const onEnded = () => setPlaying(false);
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
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [togglePlay, showKeyboardShortcuts, showTheaterMode]);

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? (buffered / duration) * 100 : 0;

  // Player badge
  const playerBadge = config.player_key !== "html5_default" ? (
    <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded text-[10px] font-medium bg-background/70 text-muted-foreground backdrop-blur-sm flex items-center gap-1">
      {config.player_key === "hls_streaming" && <Wifi className="h-3 w-3" />}
      {config.player_key === "advanced_custom" && <Monitor className="h-3 w-3" />}
      {config.name}
    </div>
  ) : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative overflow-hidden rounded-xl bg-background group cursor-pointer",
        theaterMode ? "aspect-[21/9]" : "aspect-video"
      )}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => { if (playing) setShowControls(false); }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('[data-controls]')) return;
        togglePlay();
      }}
    >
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
        {showSubtitles && subtitleVtt && (
          <track
            kind="subtitles"
            src={`data:text/vtt;charset=utf-8,${encodeURIComponent(subtitleVtt)}`}
            srcLang="en"
            label="AI Subtitles"
            default
          />
        )}
      </video>

      {playerBadge}

      {/* Anti-piracy watermark */}
      <DynamicWatermark enabled={features.anti_piracy} />

      {/* Controls overlay */}
      <div
        data-controls
        className={cn(
          "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-background/80 via-transparent to-background/30 transition-opacity duration-300",
          showControls || !playing ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-lg backdrop-blur-sm hover:bg-primary transition-colors">
              <Play className="h-7 w-7 ml-1" />
            </button>
          </div>
        )}

        <div className="px-3 pb-3 pt-8">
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
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => { e.stopPropagation(); changeVolume(Number(e.target.value)); }}
                onClick={(e) => e.stopPropagation()}
                className="w-16 h-1 accent-primary cursor-pointer hidden sm:block"
              />
              <span className="ml-2 text-xs font-mono text-foreground/80 select-none">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1 relative">
              {/* Chapters */}
              {videoId && (
                <div onClick={(e) => e.stopPropagation()}>
                  <VideoChapters videoId={videoId} duration={duration} onSeek={seekTo} currentTime={currentTime} enabled={features.ai_chapters} />
                </div>
              )}
              {/* Language dubbing */}
              <div onClick={(e) => e.stopPropagation()}>
                <LanguageDubbing enabled={features.ai_dubbing} />
              </div>

              {showSpeedControl && speed !== 1 && (
                <span className="text-xs font-bold text-primary mr-1">{speed}x</span>
              )}

              {/* Theater mode toggle */}
              {showTheaterMode && (
                <button
                  onClick={(e) => { e.stopPropagation(); setTheaterMode(p => !p); }}
                  className={cn("rounded-full p-1.5 transition-colors", theaterMode ? "text-primary bg-primary/10" : "text-foreground hover:bg-foreground/10")}
                  title="Theater mode (T)"
                >
                  <Monitor className="h-4 w-4" />
                </button>
              )}

              <button
                onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }}
                className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors"
              >
                <Settings className="h-4 w-4" />
              </button>
              {showPiP && (
                <button onClick={(e) => { e.stopPropagation(); togglePiP(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors hidden sm:block">
                  <PictureInPicture2 className="h-4 w-4" />
                </button>
              )}
              <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }} className="rounded-full p-1.5 text-foreground hover:bg-foreground/10 transition-colors">
                {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>

              {showSettings && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-10 right-0 w-48 rounded-xl border border-border bg-card p-2 shadow-lg"
                >
                  {showSpeedControl && (
                    <>
                      <p className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase">Speed</p>
                      {SPEEDS.map((s) => (
                        <button
                          key={s}
                          onClick={() => changeSpeed(s)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors",
                            s === speed ? "bg-primary/20 text-primary font-medium" : "text-foreground hover:bg-secondary"
                          )}
                        >
                          <span>{s === 1 ? "Normal" : `${s}x`}</span>
                          {s === speed && <span className="text-primary">✓</span>}
                        </button>
                      ))}
                    </>
                  )}
                  <div className="border-t border-border mt-1 pt-1">
                    <p className="px-2 py-1 text-[10px] text-muted-foreground">Player: {config.name}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
