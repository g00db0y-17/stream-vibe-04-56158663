import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Play, Radio, Monitor, ExternalLink, Wifi, CheckCircle, Settings, BarChart3, Zap, Clock, AlertTriangle, Activity } from "lucide-react";

interface PlayerConfig {
  id: string;
  player_key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  settings: Record<string, any>;
  performance_stats: Record<string, any>;
  supported_formats: string[];
  icon: string;
  created_at: string;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  play: <Play className="h-6 w-6" />,
  radio: <Radio className="h-6 w-6" />,
  monitor: <Monitor className="h-6 w-6" />,
  "external-link": <ExternalLink className="h-6 w-6" />,
  wifi: <Wifi className="h-6 w-6" />,
};

const SETTING_LABELS: Record<string, string> = {
  theme: "Theme",
  autoplay: "Autoplay",
  muted_autoplay: "Muted Autoplay",
  playback_speeds: "Playback Speed Control",
  pip_enabled: "Picture-in-Picture",
  subtitle_support: "Subtitle Support",
  quality_selector: "Quality Selector",
  keyboard_shortcuts: "Keyboard Shortcuts",
  theater_mode: "Theater Mode",
  mini_player: "Mini Player",
  gesture_controls: "Gesture Controls",
  adaptive_bitrate: "Adaptive Bitrate",
  bandwidth_estimation: "Bandwidth Estimation",
  buffer_optimization: "Buffer Optimization",
  iframe_mode: "iFrame Mode",
};

const AdminPlayerManager = () => {
  const [players, setPlayers] = useState<PlayerConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerConfig | null>(null);

  const fetchPlayers = async () => {
    setLoading(true);
    const { data } = await supabase.from("player_configs").select("*").order("created_at");
    setPlayers((data as any[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchPlayers(); }, []);

  const activatePlayer = async (id: string) => {
    // First deactivate all players, then activate the selected one
    const { error: deactivateError } = await supabase
      .from("player_configs")
      .update({ is_active: false } as any)
      .neq("id", id);

    if (deactivateError) {
      toast.error("Failed to deactivate other players: " + deactivateError.message);
      return;
    }

    const { error } = await supabase
      .from("player_configs")
      .update({ is_active: true } as any)
      .eq("id", id);

    if (error) {
      toast.error("Failed to activate player: " + error.message);
      return;
    }

    toast.success("Player activated! All videos will now use this player.");
    // Clear cached player config so VideoPlayer picks up the change
    if (typeof window !== "undefined") {
      (window as any).__playerConfigCache = null;
    }
    fetchPlayers();
  };

  const updateSetting = async (playerId: string, key: string, value: any) => {
    const player = players.find(p => p.id === playerId);
    if (!player) return;
    const newSettings = { ...player.settings, [key]: value };
    await supabase.from("player_configs").update({ settings: newSettings }).eq("id", playerId);
    setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, settings: newSettings } : p));
    if (selectedPlayer?.id === playerId) {
      setSelectedPlayer(prev => prev ? { ...prev, settings: newSettings } : null);
    }
  };

  const activePlayer = players.find(p => p.is_active);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Video Player Manager</h1>
        <p className="text-muted-foreground">Switch between different video player engines. Only one player can be active at a time.</p>
      </div>

      {/* Active Player Status */}
      {activePlayer && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                {ICON_MAP[activePlayer.icon] || <Play className="h-6 w-6" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-lg text-foreground">{activePlayer.name}</h3>
                  <Badge className="bg-primary text-primary-foreground">Active</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{activePlayer.description}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Formats: {activePlayer.supported_formats?.join(", ")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="players">
        <TabsList>
          <TabsTrigger value="players">All Players</TabsTrigger>
          <TabsTrigger value="settings">Player Settings</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        {/* Players Grid */}
        <TabsContent value="players">
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading players...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              {players.map(player => (
                <Card key={player.id} className={player.is_active ? "border-primary ring-1 ring-primary/20" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${player.is_active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                          {ICON_MAP[player.icon] || <Play className="h-5 w-5" />}
                        </div>
                        <div>
                          <CardTitle className="text-base">{player.name}</CardTitle>
                          <Badge variant={player.is_active ? "default" : "outline"} className="mt-1 text-xs">
                            {player.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">{player.description}</p>
                    <div className="flex flex-wrap gap-1 mb-4">
                      {player.supported_formats?.map(f => (
                        <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      {!player.is_active ? (
                        <Button size="sm" onClick={() => activatePlayer(player.id)} className="flex-1">
                          <CheckCircle className="h-3 w-3 mr-1" /> Activate
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" disabled className="flex-1">
                          <CheckCircle className="h-3 w-3 mr-1" /> Currently Active
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => setSelectedPlayer(player)}>
                        <Settings className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings">
          <div className="mt-4">
            {!selectedPlayer ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">Select a player from the Players tab to configure its settings</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                        {ICON_MAP[selectedPlayer.icon] || <Play className="h-5 w-5" />}
                      </div>
                      <div>
                        <CardTitle>{selectedPlayer.name} Settings</CardTitle>
                        <p className="text-sm text-muted-foreground">Configure player behavior and features</p>
                      </div>
                    </div>
                    <Badge variant={selectedPlayer.is_active ? "default" : "outline"}>
                      {selectedPlayer.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(selectedPlayer.settings).map(([key, value]) => {
                      if (key === "theme") return null; // handled separately
                      if (typeof value !== "boolean") return null;
                      return (
                        <div key={key} className="flex items-center justify-between rounded-lg border border-border p-3">
                          <Label className="text-sm">{SETTING_LABELS[key] || key}</Label>
                          <Switch
                            checked={value}
                            onCheckedChange={(v) => updateSetting(selectedPlayer.id, key, v)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Zap className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-2xl font-bold">{activePlayer?.performance_stats?.load_time_ms || 0}ms</p>
                    <p className="text-sm text-muted-foreground">Avg Load Time</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                  <div>
                    <p className="text-2xl font-bold">{activePlayer?.performance_stats?.error_count || 0}</p>
                    <p className="text-sm text-muted-foreground">Playback Errors</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Activity className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold">{activePlayer?.performance_stats?.success_rate || 100}%</p>
                    <p className="text-sm text-muted-foreground">Success Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-8 w-8 text-orange-500" />
                  <div>
                    <p className="text-2xl font-bold">{activePlayer?.performance_stats?.buffer_events || 0}</p>
                    <p className="text-sm text-muted-foreground">Buffer Events</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader><CardTitle>Player Performance Comparison</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                {players.map(player => (
                  <div key={player.id} className="flex items-center gap-4 p-3 rounded-lg border border-border">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${player.is_active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {ICON_MAP[player.icon] || <Play className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground">{player.name}</p>
                    </div>
                    <div className="flex gap-6 text-xs text-muted-foreground">
                      <span>Load: {player.performance_stats?.load_time_ms || 0}ms</span>
                      <span>Errors: {player.performance_stats?.error_count || 0}</span>
                      <span>Success: {player.performance_stats?.success_rate || 100}%</span>
                      <span>Buffers: {player.performance_stats?.buffer_events || 0}</span>
                    </div>
                    {player.is_active && <Badge className="text-xs">Active</Badge>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPlayerManager;
