import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface PlayerConfig {
  id: string;
  player_key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  settings: Record<string, any>;
  performance_stats: Record<string, any>;
  supported_formats: string[];
  icon: string;
}

const DEFAULT_CONFIG: PlayerConfig = {
  id: "",
  player_key: "html5_default",
  name: "HTML5 Default Player",
  description: null,
  is_active: true,
  settings: { theme: "dark", autoplay: true, muted_autoplay: true, playback_speeds: true, pip_enabled: true, subtitle_support: true, quality_selector: false, keyboard_shortcuts: true },
  performance_stats: { load_time_ms: 0, error_count: 0, success_rate: 100, buffer_events: 0 },
  supported_formats: ["mp4", "webm"],
  icon: "play",
};

let cachedConfig: PlayerConfig | null = null;

export function usePlayerConfig() {
  const [config, setConfig] = useState<PlayerConfig>(cachedConfig || DEFAULT_CONFIG);
  const [loading, setLoading] = useState(!cachedConfig);

  useEffect(() => {
    if (cachedConfig) return;
    const fetch = async () => {
      const { data } = await supabase
        .from("player_configs")
        .select("*")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      if (data) {
        const c = data as any as PlayerConfig;
        cachedConfig = c;
        setConfig(c);
      }
      setLoading(false);
    };
    fetch();
  }, []);

  return { config, loading };
}
