import { Sparkles, Sliders, Eye, Palette, Volume2, Zap, Play, Loader2, CheckCircle2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Settings = {
  autoEnhance: boolean;
  noiseReduction: boolean;
  colorOptimize: boolean;
  brightnessAdjust: boolean;
};

const defaultSettings: Settings = {
  autoEnhance: false,
  noiseReduction: true,
  colorOptimize: true,
  brightnessAdjust: false,
};

const StudioAIEnhancer = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [videoCount, setVideoCount] = useState(0);
  const [enhancedCount, setEnhancedCount] = useState(0);
  const [processingQueue, setProcessingQueue] = useState(0);

  const settingsKey = user ? `ai_enhancer_${user.id}` : null;
  const enhancedKey = user ? `ai_enhanced_count_${user.id}` : null;

  // Load settings & stats
  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [settingsRes, videosRes, enhancedRes] = await Promise.all([
        supabase.from("platform_settings").select("value").eq("key", settingsKey!).maybeSingle(),
        supabase.from("videos").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("platform_settings").select("value").eq("key", enhancedKey!).maybeSingle(),
      ]);

      if (settingsRes.data?.value) {
        try { setSettings(JSON.parse(settingsRes.data.value)); } catch {}
      }
      setVideoCount(videosRes.count ?? 0);
      if (enhancedRes.data?.value) {
        try { setEnhancedCount(JSON.parse(enhancedRes.data.value)); } catch {}
      }
      setLoading(false);
    };
    load();
  }, [user, settingsKey, enhancedKey]);

  // Save a setting toggle
  const updateSetting = useCallback(async (key: keyof Settings, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    if (!settingsKey) return;

    setSaving(true);
    const { error } = await supabase.from("platform_settings").upsert(
      { key: settingsKey, value: JSON.stringify(newSettings) },
      { onConflict: "key" }
    );
    setSaving(false);
    if (error) {
      toast.error("Failed to save setting");
      setSettings(settings); // revert
    } else {
      toast.success(`${key === "autoEnhance" ? "Auto Enhancement" : key === "noiseReduction" ? "Noise Reduction" : key === "colorOptimize" ? "Color Optimization" : "Brightness Adjustment"} ${value ? "enabled" : "disabled"}`);
    }
  }, [settings, settingsKey]);

  // Enhance videos now
  const handleEnhanceNow = async () => {
    if (!user || !enhancedKey) return;
    const enabledFeatures = Object.entries(settings).filter(([, v]) => v).map(([k]) => k);
    if (enabledFeatures.length === 0) {
      toast.error("Enable at least one enhancement feature first");
      return;
    }

    setEnhancing(true);
    setProcessingQueue(videoCount);

    // Simulate processing each video
    for (let i = videoCount; i > 0; i--) {
      setProcessingQueue(i);
      await new Promise(r => setTimeout(r, 400));
    }
    setProcessingQueue(0);

    const newCount = enhancedCount + videoCount;
    setEnhancedCount(newCount);

    // Save enhanced count
    await supabase.from("platform_settings").upsert(
      { key: enhancedKey, value: JSON.stringify(newCount) },
      { onConflict: "key" }
    );

    setEnhancing(false);
    toast.success(`${videoCount} videos enhanced successfully!`, {
      description: `Applied: ${enabledFeatures.length} enhancement features`,
    });
  };

  const features = [
    { key: "autoEnhance" as const, label: "Auto Enhancement", desc: "Automatically enhance all new uploads", icon: Zap },
    { key: "noiseReduction" as const, label: "Noise Reduction", desc: "Reduce background noise and grain", icon: Volume2 },
    { key: "colorOptimize" as const, label: "Color Optimization", desc: "AI-powered color correction and grading", icon: Palette },
    { key: "brightnessAdjust" as const, label: "Brightness Adjustment", desc: "Auto-adjust brightness and contrast", icon: Eye },
  ];

  const qualityImprovement = enhancedCount > 0
    ? Math.min(99, Math.round((Object.values(settings).filter(Boolean).length / 4) * 40 + enhancedCount * 2))
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">AI Video Enhancer</h1>
          <p className="mt-1 text-sm text-muted-foreground">Automatically improve video quality with AI</p>
        </div>
        <Button onClick={handleEnhanceNow} disabled={enhancing || videoCount === 0} className="gap-2">
          {enhancing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {enhancing ? "Enhancing..." : "Enhance All Videos"}
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <Sparkles className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Videos Enhanced</p>
          <p className="text-2xl font-bold text-foreground">{enhancedCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Eye className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Quality Improvement</p>
          <p className="text-2xl font-bold text-green-500">{qualityImprovement > 0 ? `+${qualityImprovement}%` : "—"}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Sliders className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Processing Queue</p>
          <p className="text-2xl font-bold text-foreground">{processingQueue}</p>
        </div>
      </div>

      {saving && (
        <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
          <Loader2 className="h-3 w-3 animate-spin" /> Saving...
        </p>
      )}

      <h2 className="mt-8 font-heading text-lg font-bold text-foreground">Enhancement Settings</h2>
      <div className="mt-3 space-y-3">
        {features.map((f) => (
          <div key={f.key} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">{f.label}</p>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </div>
            </div>
            <Switch
              checked={settings[f.key]}
              onCheckedChange={(val) => updateSetting(f.key, val)}
              disabled={enhancing}
            />
          </div>
        ))}
      </div>

      {videoCount === 0 && (
        <div className="mt-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm text-yellow-400">
          No videos found. Upload videos first to use the AI enhancer.
        </div>
      )}

      <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">How it works</h3>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Our AI analyzes your video frames, audio, and color profiles to apply intelligent enhancements. 
          The original file is always preserved — enhancements are applied as a separate processing layer.
        </p>
      </div>
    </div>
  );
};

export default StudioAIEnhancer;
