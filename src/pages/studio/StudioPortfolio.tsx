import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { User, Eye, Link2, Award, Globe, Save, ExternalLink } from "lucide-react";

const StudioPortfolio = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [portfolio, setPortfolio] = useState({
    bio: "", tagline: "", is_public: true,
    social_links: { twitter: "", instagram: "", youtube: "", website: "" } as Record<string, string>,
    visitor_views: 0,
  });
  const [exists, setExists] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("creator_portfolios")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setPortfolio({
          bio: (data as any).bio || "",
          tagline: (data as any).tagline || "",
          is_public: (data as any).is_public,
          social_links: (data as any).social_links || { twitter: "", instagram: "", youtube: "", website: "" },
          visitor_views: (data as any).visitor_views || 0,
        });
        setExists(true);
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      bio: portfolio.bio,
      tagline: portfolio.tagline,
      is_public: portfolio.is_public,
      social_links: portfolio.social_links,
    };
    if (exists) {
      await supabase.from("creator_portfolios").update(payload).eq("user_id", user.id);
    } else {
      await supabase.from("creator_portfolios").insert(payload as any);
      setExists(true);
    }
    toast.success("Portfolio saved!");
    setSaving(false);
  };

  if (loading) return <p className="text-center text-muted-foreground py-12">Loading...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Creator Portfolio</h1>
          <p className="text-muted-foreground">Build your professional showcase page</p>
        </div>
        <Button onClick={save} disabled={saving}><Save className="h-4 w-4 mr-2" /> {saving ? "Saving..." : "Save Portfolio"}</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Eye className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{portfolio.visitor_views}</p><p className="text-sm text-muted-foreground">Portfolio Views</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Globe className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{portfolio.is_public ? "Public" : "Private"}</p><p className="text-sm text-muted-foreground">Visibility</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Award className="h-8 w-8 text-yellow-500" /><div><p className="text-2xl font-bold">0</p><p className="text-sm text-muted-foreground">Achievements</p></div></div></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Profile Info</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Tagline</Label><Input value={portfolio.tagline} onChange={e => setPortfolio(p => ({ ...p, tagline: e.target.value }))} placeholder="A short catchy description" /></div>
            <div><Label>Bio</Label><Textarea value={portfolio.bio} onChange={e => setPortfolio(p => ({ ...p, bio: e.target.value }))} placeholder="Tell viewers about yourself..." rows={5} /></div>
            <div className="flex items-center gap-3">
              <Switch checked={portfolio.is_public} onCheckedChange={v => setPortfolio(p => ({ ...p, is_public: v }))} />
              <Label>Make portfolio public</Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Link2 className="h-5 w-5" /> Social Links</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(portfolio.social_links).map(([key, val]) => (
              <div key={key}>
                <Label className="capitalize">{key}</Label>
                <Input
                  value={val}
                  onChange={e => setPortfolio(p => ({ ...p, social_links: { ...p.social_links, [key]: e.target.value } }))}
                  placeholder={`Your ${key} URL`}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {exists && portfolio.is_public && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Your Public Portfolio</p>
                <p className="text-sm text-muted-foreground">Share this link with your audience</p>
              </div>
              <Button variant="outline" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/channel/${user?.id}`); toast.success("Link copied!"); }}>
                <ExternalLink className="h-4 w-4 mr-2" /> Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StudioPortfolio;
