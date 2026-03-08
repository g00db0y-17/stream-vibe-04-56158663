import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Image, BarChart3, MousePointer, Eye, Trash2, Pencil, DollarSign } from "lucide-react";

const PLACEMENTS = [
  { value: "homepage_top", label: "Homepage Top Banner" },
  { value: "homepage_sidebar", label: "Homepage Sidebar" },
  { value: "video_above", label: "Video Page (Above Player)" },
  { value: "video_below", label: "Video Page (Below Player)" },
  { value: "shorts_feed", label: "Shorts Feed" },
  { value: "community_feed", label: "Community Feed" },
  { value: "search_results", label: "Search Results" },
  { value: "mobile_bottom", label: "Mobile Bottom" },
];

const SIZES = ["728x90", "300x250", "160x600", "970x250", "320x50", "468x60"];

interface BannerAd {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  click_url: string;
  placement: string;
  banner_size: string;
  priority: number;
  is_active: boolean;
  impressions: number;
  clicks: number;
  campaign_name: string | null;
  advertiser_name: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
  created_at: string;
}

const AdminBannerAds = () => {
  const [banners, setBanners] = useState<BannerAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editBanner, setEditBanner] = useState<BannerAd | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", image_url: "", click_url: "", placement: "homepage_top",
    banner_size: "728x90", priority: 1, campaign_name: "", advertiser_name: "",
    advertiser_email: "", start_date: "", end_date: "", budget: 0, impression_limit: 0,
  });

  const fetchBanners = async () => {
    setLoading(true);
    const { data } = await supabase.from("banner_ads").select("*").order("created_at", { ascending: false });
    setBanners((data as any[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchBanners(); }, []);

  const resetForm = () => {
    setForm({ title: "", description: "", image_url: "", click_url: "", placement: "homepage_top",
      banner_size: "728x90", priority: 1, campaign_name: "", advertiser_name: "",
      advertiser_email: "", start_date: "", end_date: "", budget: 0, impression_limit: 0 });
    setEditBanner(null);
  };

  const handleSave = async () => {
    if (!form.title) { toast.error("Title is required"); return; }
    const payload = {
      ...form,
      priority: Number(form.priority),
      budget: Number(form.budget),
      impression_limit: Number(form.impression_limit),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    };

    if (editBanner) {
      await supabase.from("banner_ads").update(payload).eq("id", editBanner.id);
      toast.success("Banner updated");
    } else {
      await supabase.from("banner_ads").insert(payload);
      toast.success("Banner created");
    }
    resetForm();
    setShowCreate(false);
    fetchBanners();
  };

  const toggleBanner = async (id: string, active: boolean) => {
    await supabase.from("banner_ads").update({ is_active: active }).eq("id", id);
    fetchBanners();
  };

  const deleteBanner = async (id: string) => {
    await supabase.from("banner_ads").delete().eq("id", id);
    toast.success("Banner deleted");
    fetchBanners();
  };

  const totalImpressions = banners.reduce((s, b) => s + b.impressions, 0);
  const totalClicks = banners.reduce((s, b) => s + b.clicks, 0);
  const avgCTR = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : "0";

  const openEdit = (b: BannerAd) => {
    setEditBanner(b);
    setForm({
      title: b.title, description: b.description || "", image_url: b.image_url || "",
      click_url: b.click_url, placement: b.placement, banner_size: b.banner_size,
      priority: b.priority, campaign_name: b.campaign_name || "",
      advertiser_name: b.advertiser_name || "", advertiser_email: "",
      start_date: b.start_date?.split("T")[0] || "", end_date: b.end_date?.split("T")[0] || "",
      budget: b.budget || 0, impression_limit: 0,
    });
    setShowCreate(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Banner Advertising Management</h1>
          <p className="text-muted-foreground">Create, manage, and monitor banner advertisements</p>
        </div>
        <Dialog open={showCreate} onOpenChange={(o) => { setShowCreate(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Create Banner Ad</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editBanner ? "Edit Banner Ad" : "Create New Banner Ad"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
                <div><Label>Campaign Name</Label><Input value={form.campaign_name} onChange={e => setForm({ ...form, campaign_name: e.target.value })} /></div>
              </div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Advertiser Name</Label><Input value={form.advertiser_name} onChange={e => setForm({ ...form, advertiser_name: e.target.value })} /></div>
                <div><Label>Advertiser Email</Label><Input type="email" value={form.advertiser_email} onChange={e => setForm({ ...form, advertiser_email: e.target.value })} /></div>
              </div>
              <div><Label>Banner Image URL</Label><Input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." /></div>
              <div><Label>Click Destination URL</Label><Input value={form.click_url} onChange={e => setForm({ ...form, click_url: e.target.value })} placeholder="https://..." /></div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Placement</Label>
                  <Select value={form.placement} onValueChange={v => setForm({ ...form, placement: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PLACEMENTS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Banner Size</Label>
                  <Select value={form.banner_size} onValueChange={v => setForm({ ...form, banner_size: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{SIZES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Priority (1-10)</Label><Input type="number" min={1} max={10} value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><Label>End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
                <div><Label>Budget ($)</Label><Input type="number" min={0} value={form.budget} onChange={e => setForm({ ...form, budget: Number(e.target.value) })} /></div>
              </div>
              <Button onClick={handleSave} className="w-full">{editBanner ? "Update Banner" : "Create Banner"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Image className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{banners.length}</p><p className="text-sm text-muted-foreground">Total Banners</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Eye className="h-8 w-8 text-blue-500" /><div><p className="text-2xl font-bold">{totalImpressions.toLocaleString()}</p><p className="text-sm text-muted-foreground">Total Impressions</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><MousePointer className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{totalClicks.toLocaleString()}</p><p className="text-sm text-muted-foreground">Total Clicks</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><BarChart3 className="h-8 w-8 text-orange-500" /><div><p className="text-2xl font-bold">{avgCTR}%</p><p className="text-sm text-muted-foreground">Avg CTR</p></div></div></CardContent></Card>
      </div>

      {/* Banners Table */}
      <Card>
        <CardHeader><CardTitle>All Banner Ads</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground text-center py-8">Loading...</p>
          ) : banners.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No banner ads yet. Create your first one!</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Banner</TableHead>
                  <TableHead>Placement</TableHead>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Impressions</TableHead>
                  <TableHead>Clicks</TableHead>
                  <TableHead>CTR</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banners.map(b => {
                  const ctr = b.impressions > 0 ? ((b.clicks / b.impressions) * 100).toFixed(2) : "0";
                  const pl = PLACEMENTS.find(p => p.value === b.placement);
                  return (
                    <TableRow key={b.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {b.image_url ? <img src={b.image_url} alt="" className="h-10 w-16 rounded object-cover" /> : <div className="h-10 w-16 rounded bg-muted flex items-center justify-center"><Image className="h-4 w-4 text-muted-foreground" /></div>}
                          <div><p className="font-medium text-sm">{b.title}</p><p className="text-xs text-muted-foreground">{b.banner_size}</p></div>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline">{pl?.label || b.placement}</Badge></TableCell>
                      <TableCell><span className="text-sm">{b.campaign_name || "—"}</span></TableCell>
                      <TableCell>{b.impressions.toLocaleString()}</TableCell>
                      <TableCell>{b.clicks.toLocaleString()}</TableCell>
                      <TableCell>{ctr}%</TableCell>
                      <TableCell>
                        <Switch checked={b.is_active} onCheckedChange={v => toggleBanner(b.id, v)} />
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteBanner(b.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminBannerAds;
