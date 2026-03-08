import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { X } from "lucide-react";

type Placement =
  | "homepage_top"
  | "homepage_sidebar"
  | "video_above"
  | "video_below"
  | "shorts_feed"
  | "community_feed"
  | "search_results"
  | "mobile_bottom";

interface BannerAdProps {
  placement: Placement;
  className?: string;
}

interface BannerData {
  id: string;
  title: string;
  image_url: string | null;
  html_content: string | null;
  click_url: string;
  banner_size: string;
}

const BannerAd = ({ placement, className = "" }: BannerAdProps) => {
  const [banner, setBanner] = useState<BannerData | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const fetchBanner = useCallback(async () => {
    const now = new Date().toISOString();
    const { data } = await supabase
      .from("banner_ads")
      .select("id, title, image_url, html_content, click_url, banner_size")
      .eq("placement", placement)
      .eq("is_active", true)
      .eq("status", "active")
      .or(`start_date.is.null,start_date.lte.${now}`)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order("priority", { ascending: false });

    if (!data || data.length === 0) return;

    // Weighted random selection
    const totalWeight = data.length;
    const idx = Math.floor(Math.random() * totalWeight);
    const selected = data[idx];
    setBanner(selected);

    // Log impression
    supabase.from("banner_impressions").insert({
      banner_id: selected.id,
      page_url: window.location.pathname,
    }).then(() => {});
  }, [placement]);

  useEffect(() => {
    fetchBanner();
  }, [fetchBanner]);

  const handleClick = async () => {
    if (!banner) return;
    await supabase.from("banner_clicks").insert({
      banner_id: banner.id,
      page_url: window.location.pathname,
    });
    if (banner.click_url) {
      window.open(banner.click_url, "_blank", "noopener,noreferrer");
    }
  };

  if (!banner || dismissed) return null;

  return (
    <div className={`relative group ${className}`}>
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-1 right-1 z-10 rounded-full bg-background/80 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label="Close ad"
      >
        <X className="h-3 w-3 text-muted-foreground" />
      </button>
      <div
        onClick={handleClick}
        className="cursor-pointer rounded-lg overflow-hidden border border-border/50 bg-muted/30 hover:border-primary/30 transition-colors"
      >
        {banner.image_url ? (
          <img
            src={banner.image_url}
            alt={banner.title}
            className="w-full h-auto object-cover"
            loading="lazy"
          />
        ) : banner.html_content ? (
          <div dangerouslySetInnerHTML={{ __html: banner.html_content }} />
        ) : (
          <div className="flex items-center justify-center p-4 text-sm text-muted-foreground">
            {banner.title}
          </div>
        )}
        <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] bg-background/70 text-muted-foreground">
          Ad
        </div>
      </div>
    </div>
  );
};

export default BannerAd;
