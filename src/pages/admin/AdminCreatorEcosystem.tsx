import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Radio, User, BookOpen, Globe, Handshake, Settings, Eye, Trash2 } from "lucide-react";

const FEATURES = [
  { key: "live_multi_guest", label: "Live Multi-Guest Streaming", icon: Radio, desc: "Allow hosts to invite multiple guests" },
  { key: "creator_portfolio", label: "Creator Portfolio Pages", icon: User, desc: "Professional showcase pages for creators" },
  { key: "ai_chapters", label: "AI Chapter Generator", icon: BookOpen, desc: "Auto-generate video chapters with AI" },
  { key: "audience_map", label: "Global Audience Map", icon: Globe, desc: "Real-time viewer location analytics" },
  { key: "collab_marketplace", label: "Collaboration Marketplace", icon: Handshake, desc: "Creator discovery and collaboration" },
];

const AdminCreatorEcosystem = () => {
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [streams, setStreams] = useState<any[]>([]);
  const [collabs, setCollabs] = useState<any[]>([]);
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      // Load feature settings
      const { data: ps } = await supabase.from("platform_settings").select("*").like("key", "ecosystem_%");
      const s: Record<string, boolean> = {};
      FEATURES.forEach(f => s[f.key] = true);
      (ps || []).forEach((p: any) => { s[p.key.replace("ecosystem_", "")] = p.value === "true"; });
      setSettings(s);

      // Load data
      const [{ data: st }, { data: co }, { data: po }] = await Promise.all([
        supabase.from("live_streams").select("*").order("created_at", { ascending: false }).limit(20),
        supabase.from("collab_requests").select("*").order("created_at", { ascending: false }).limit(20),
        supabase.from("creator_portfolios").select("*").order("created_at", { ascending: false }).limit(20),
      ]);
      setStreams((st as any[]) || []);
      setCollabs((co as any[]) || []);
      setPortfolios((po as any[]) || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const toggleFeature = async (key: string, enabled: boolean) => {
    setSettings(s => ({ ...s, [key]: enabled }));
    const dbKey = `ecosystem_${key}`;
    const { data: existing } = await supabase.from("platform_settings").select("id").eq("key", dbKey).maybeSingle();
    if (existing) {
      await supabase.from("platform_settings").update({ value: String(enabled) }).eq("key", dbKey);
    } else {
      await supabase.from("platform_settings").insert({ key: dbKey, value: String(enabled) } as any);
    }
    toast.success(`${enabled ? "Enabled" : "Disabled"} ${key.replace(/_/g, " ")}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Creator Ecosystem Tools</h1>
        <p className="text-muted-foreground">Manage live streaming, portfolios, AI chapters, audience analytics, and collaboration features</p>
      </div>

      {/* Feature Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map(f => {
          const Icon = f.icon;
          return (
            <Card key={f.key}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <Icon className="h-6 w-6 text-primary mt-0.5" />
                    <div>
                      <p className="font-semibold text-foreground">{f.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{f.desc}</p>
                    </div>
                  </div>
                  <Switch checked={settings[f.key] ?? true} onCheckedChange={v => toggleFeature(f.key, v)} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Radio className="h-8 w-8 text-destructive" /><div><p className="text-2xl font-bold">{streams.filter(s => s.status === "live").length}</p><p className="text-sm text-muted-foreground">Active Streams</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><User className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{portfolios.length}</p><p className="text-sm text-muted-foreground">Portfolios</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Handshake className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{collabs.length}</p><p className="text-sm text-muted-foreground">Collab Requests</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Eye className="h-8 w-8 text-orange-500" /><div><p className="text-2xl font-bold">{streams.reduce((s, st) => s + (st.peak_viewers || 0), 0)}</p><p className="text-sm text-muted-foreground">Total Peak Viewers</p></div></div></CardContent></Card>
      </div>

      {/* Data Tabs */}
      <Tabs defaultValue="streams">
        <TabsList>
          <TabsTrigger value="streams">Live Streams ({streams.length})</TabsTrigger>
          <TabsTrigger value="collabs">Collaborations ({collabs.length})</TabsTrigger>
          <TabsTrigger value="portfolios">Portfolios ({portfolios.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="streams">
          <Card>
            <CardContent className="pt-6">
              {streams.length === 0 ? <p className="text-center text-muted-foreground py-8">No streams yet</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Status</TableHead><TableHead>Viewers</TableHead><TableHead>Peak</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {streams.map(s => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.title}</TableCell>
                        <TableCell><Badge variant={s.status === "live" ? "destructive" : "outline"}>{s.status}</Badge></TableCell>
                        <TableCell>{s.viewer_count}</TableCell>
                        <TableCell>{s.peak_viewers}</TableCell>
                        <TableCell className="text-sm">{new Date(s.created_at).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collabs">
          <Card>
            <CardContent className="pt-6">
              {collabs.length === 0 ? <p className="text-center text-muted-foreground py-8">No collaboration requests yet</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {collabs.map(c => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.title}</TableCell>
                        <TableCell><Badge variant="outline">{c.project_type}</Badge></TableCell>
                        <TableCell><Badge variant={c.status === "accepted" ? "default" : c.status === "rejected" ? "destructive" : "outline"}>{c.status}</Badge></TableCell>
                        <TableCell className="text-sm">{new Date(c.created_at).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="portfolios">
          <Card>
            <CardContent className="pt-6">
              {portfolios.length === 0 ? <p className="text-center text-muted-foreground py-8">No portfolios yet</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>User</TableHead><TableHead>Tagline</TableHead><TableHead>Views</TableHead><TableHead>Public</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {portfolios.map(p => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.user_id?.slice(0, 8)}...</TableCell>
                        <TableCell>{p.tagline || "—"}</TableCell>
                        <TableCell>{p.visitor_views}</TableCell>
                        <TableCell><Badge variant={p.is_public ? "default" : "secondary"}>{p.is_public ? "Public" : "Private"}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCreatorEcosystem;
