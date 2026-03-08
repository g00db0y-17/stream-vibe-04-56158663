import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Globe, MapPin, Users, TrendingUp } from "lucide-react";

interface LocationData {
  country_code: string;
  country_name: string;
  total_viewers: number;
}

const StudioAudienceMap = () => {
  const { user } = useAuth();
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalViewers, setTotalViewers] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      // Get viewer locations for this creator's videos
      const { data: videos } = await supabase.from("videos").select("id").eq("user_id", user.id);
      if (!videos || videos.length === 0) { setLoading(false); return; }
      
      const videoIds = videos.map(v => v.id);
      const { data } = await supabase
        .from("viewer_locations")
        .select("country_code, country_name, viewer_count")
        .in("video_id", videoIds);

      if (data) {
        const grouped: Record<string, LocationData> = {};
        (data as any[]).forEach(d => {
          if (!grouped[d.country_code]) {
            grouped[d.country_code] = { country_code: d.country_code, country_name: d.country_name, total_viewers: 0 };
          }
          grouped[d.country_code].total_viewers += d.viewer_count;
        });
        const sorted = Object.values(grouped).sort((a, b) => b.total_viewers - a.total_viewers);
        setLocations(sorted);
        setTotalViewers(sorted.reduce((s, l) => s + l.total_viewers, 0));
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  // Mock data for demo
  const mockLocations: LocationData[] = [
    { country_code: "BD", country_name: "Bangladesh", total_viewers: 12450 },
    { country_code: "US", country_name: "United States", total_viewers: 8320 },
    { country_code: "IN", country_name: "India", total_viewers: 6780 },
    { country_code: "GB", country_name: "United Kingdom", total_viewers: 3450 },
    { country_code: "CA", country_name: "Canada", total_viewers: 2100 },
    { country_code: "DE", country_name: "Germany", total_viewers: 1560 },
    { country_code: "AU", country_name: "Australia", total_viewers: 980 },
    { country_code: "JP", country_name: "Japan", total_viewers: 750 },
  ];

  const displayLocations = locations.length > 0 ? locations : mockLocations;
  const displayTotal = totalViewers > 0 ? totalViewers : mockLocations.reduce((s, l) => s + l.total_viewers, 0);
  const maxViewers = Math.max(...displayLocations.map(l => l.total_viewers));

  const flagEmoji = (code: string) => {
    return code.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Global Audience Map</h1>
        <p className="text-muted-foreground">See where your viewers are watching from around the world</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Globe className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{displayLocations.length}</p><p className="text-sm text-muted-foreground">Countries</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Users className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{displayTotal.toLocaleString()}</p><p className="text-sm text-muted-foreground">Total Viewers</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><MapPin className="h-8 w-8 text-destructive" /><div><p className="text-2xl font-bold">{displayLocations[0]?.country_name || "—"}</p><p className="text-sm text-muted-foreground">Top Country</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><TrendingUp className="h-8 w-8 text-orange-500" /><div><p className="text-2xl font-bold">{displayLocations[0] ? ((displayLocations[0].total_viewers / displayTotal) * 100).toFixed(1) : 0}%</p><p className="text-sm text-muted-foreground">Top Country Share</p></div></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Audience by Country</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : (
            <div className="space-y-4">
              {displayLocations.map((loc, i) => {
                const pct = (loc.total_viewers / maxViewers) * 100;
                return (
                  <div key={loc.country_code} className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground w-6">#{i + 1}</span>
                    <span className="text-xl">{flagEmoji(loc.country_code)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground">{loc.country_name}</span>
                        <span className="text-sm text-muted-foreground">{loc.total_viewers.toLocaleString()} viewers</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                    <Badge variant="outline" className="text-xs">{((loc.total_viewers / displayTotal) * 100).toFixed(1)}%</Badge>
                  </div>
                );
              })}
            </div>
          )}

          {locations.length === 0 && !loading && (
            <p className="text-xs text-muted-foreground text-center mt-4">Showing demo data. Real data will appear as viewers watch your content.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudioAudienceMap;
