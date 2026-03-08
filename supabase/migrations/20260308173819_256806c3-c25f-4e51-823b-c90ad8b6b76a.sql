
-- Video player configurations
CREATE TABLE public.player_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  settings JSONB NOT NULL DEFAULT '{}',
  performance_stats JSONB NOT NULL DEFAULT '{"load_time_ms": 0, "error_count": 0, "success_rate": 100, "buffer_events": 0}',
  supported_formats TEXT[] DEFAULT '{"mp4","webm"}',
  icon TEXT DEFAULT 'play',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.player_configs ENABLE ROW LEVEL SECURITY;

-- Anyone can read (needed for player selection on frontend)
CREATE POLICY "Anyone can view player configs" ON public.player_configs FOR SELECT USING (true);

-- Only admins can modify
CREATE POLICY "Admins manage player configs" ON public.player_configs FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin')) 
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Ensure only one active player at a time via trigger
CREATE OR REPLACE FUNCTION public.ensure_single_active_player()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_active = true THEN
    UPDATE public.player_configs SET is_active = false WHERE id != NEW.id AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_single_active_player
  BEFORE INSERT OR UPDATE ON public.player_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_single_active_player();

-- Seed default players
INSERT INTO public.player_configs (player_key, name, description, is_active, settings, supported_formats, icon) VALUES
  ('html5_default', 'HTML5 Default Player', 'Standard HTML5 video player with custom controls. Lightweight and compatible with all browsers.', true, 
   '{"theme": "dark", "autoplay": true, "muted_autoplay": true, "playback_speeds": true, "pip_enabled": true, "subtitle_support": true, "quality_selector": false, "keyboard_shortcuts": true}',
   '{"mp4","webm","ogg"}', 'play'),
  ('hls_streaming', 'HLS Streaming Player', 'HTTP Live Streaming player optimized for adaptive bitrate streaming. Best for live content and large videos.', false,
   '{"theme": "dark", "autoplay": true, "muted_autoplay": true, "playback_speeds": true, "pip_enabled": true, "subtitle_support": true, "quality_selector": true, "keyboard_shortcuts": true, "adaptive_bitrate": true}',
   '{"m3u8","ts","mp4"}', 'radio'),
  ('advanced_custom', 'Advanced Custom Player', 'Feature-rich player with theater mode, mini-player, and advanced analytics integration.', false,
   '{"theme": "dark", "autoplay": true, "muted_autoplay": true, "playback_speeds": true, "pip_enabled": true, "subtitle_support": true, "quality_selector": true, "keyboard_shortcuts": true, "theater_mode": true, "mini_player": true, "gesture_controls": true}',
   '{"mp4","webm","m3u8"}', 'monitor'),
  ('embedded_external', 'External Embedded Player', 'Embed external video players like YouTube or Vimeo style iframes. Useful for third-party content.', false,
   '{"theme": "light", "autoplay": false, "muted_autoplay": false, "playback_speeds": false, "pip_enabled": false, "subtitle_support": false, "quality_selector": false, "keyboard_shortcuts": false, "iframe_mode": true}',
   '{"iframe","embed"}', 'external-link'),
  ('adaptive_streaming', 'Adaptive Streaming Player', 'DASH/HLS adaptive streaming with multi-quality auto-switching based on network conditions.', false,
   '{"theme": "dark", "autoplay": true, "muted_autoplay": true, "playback_speeds": true, "pip_enabled": true, "subtitle_support": true, "quality_selector": true, "keyboard_shortcuts": true, "adaptive_bitrate": true, "bandwidth_estimation": true, "buffer_optimization": true}',
   '{"mpd","m3u8","mp4","webm"}', 'wifi');
