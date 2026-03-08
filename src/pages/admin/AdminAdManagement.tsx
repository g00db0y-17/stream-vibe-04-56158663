import { useState, useEffect } from "react";
import { Tv, DollarSign, BarChart3, Settings2, Loader2, Save, Users, TrendingUp, Shield, Percent } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AdminAdManagement = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    ai_ads_enabled: true,
    commission_rate: 30,
    max_ads_per_video: 5,
    min_video_length_for_midroll: 480,
    default_preroll: true,
    default_postroll: true,
    fraud_detection: true,
  });
  const [stats, setStats] = useState({ totalRevenue: 0, totalImpressions: 0, totalClicks: 0, creators: 0 });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [{ data: settings }, { data: perf }, { data: adSettings }] = await Promise.all([
        supabase.from("platform_settings").select("key, value").like("key", "ads_%"),
        supabase.from("ad_performance").select("impressions, clicks, revenue"),
        supabase.from("creator_ad_settings").select("id", { count: "exact", head: true }),
      ]);
      (settings || []).forEach((s: any) => {
        const k = s.key.replace("ads_", "");
        if (k in config) {
          const val = s.value;
          if (val === "true" || val === "false") (config as any)[k] = val === "true";
          else (config as any)[k] = parseFloat(val) || 0;
        }
      });
      setConfig({ ...config });

      const t = (perf || []).reduce((acc: any, p: any) => ({
        totalRevenue: acc.totalRevenue + Number(p.revenue),
        totalImpressions: acc.totalImpressions + p.impressions,
        totalClicks: acc.totalClicks + p.clicks,
      }), { totalRevenue: 0, totalImpressions: 0, totalClicks: 0 });
      setStats({ ...t, creators: adSettings?.length || 0 });
      setLoading(false);
    };
    load();
  }, []);

  const saveConfig = async () => {
    setSaving(true);
    for (const [key, val] of Object.entries(config)) {
      const dbKey = `ads_${key}`;
      const { data: existing } = await supabase.from("platform_settings").select("id").eq("key", dbKey).maybeSingle();
      if (existing) {
        await supabase.from("platform_settings").update({ value: String(val) }).eq("key", dbKey);
      } else {
        await supabase.from("platform_settings").insert({ key: dbKey, value: String(val) });
      }
    }
    toast.success("Ad system configuration saved");
    setSaving(false);
  };

  const platformRevenue = stats.totalRevenue * (config.commission_rate / 100);
  const creatorRevenue = stats.totalRevenue - platformRevenue;

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Tv className="h-6 w-6 text-primary" /> AI Ad Management System
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Configure smart ad placement, revenue splits, and fraud protection</p>
        </div>
        <button onClick={saveConfig} disabled={saving} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </div>

      {/* Revenue stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Ad Revenue", value: `$${stats.totalRevenue.toFixed(2)}`, icon: DollarSign, color: "text-green-500" },
          { label: "Platform Share", value: `$${platformRevenue.toFixed(2)}`, icon: Percent, color: "text-primary" },
          { label: "Creator Payouts", value: `$${creatorRevenue.toFixed(2)}`, icon: TrendingUp, color: "text-blue-500" },
          { label: "Active Creators", value: stats.creators, icon: Users, color: "text-orange-500" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-4">
            <m.icon className={`h-5 w-5 ${m.color} mb-2`} />
            <p className="text-2xl font-bold text-foreground">{m.value}</p>
            <p className="text-xs text-muted-foreground">{m.label}</p>
          </div>
        ))}
      </div>

      {/* System toggle */}
      <div className="rounded-xl border border-border bg-card p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Tv className="h-5 w-5 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">AI Smart Ad Placement</p>
            <p className="text-xs text-muted-foreground">Automatically place ads at optimal positions using AI</p>
          </div>
        </div>
        <button onClick={() => setConfig({ ...config, ai_ads_enabled: !config.ai_ads_enabled })} className={`relative h-6 w-11 rounded-full transition-colors ${config.ai_ads_enabled ? "bg-primary" : "bg-muted"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${config.ai_ads_enabled ? "translate-x-5" : "translate-x-0.5"}`} />
        </button>
      </div>

      {/* Configuration */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Settings2 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Platform Configuration</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-sm font-medium text-foreground">Commission Rate (%)</label>
            <input type="number" min="0" max="100" value={config.commission_rate}
              onChange={(e) => setConfig({ ...config, commission_rate: parseInt(e.target.value) || 0 })}
              className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <p className="text-xs text-muted-foreground mt-1">Platform takes {config.commission_rate}%, creators get {100 - config.commission_rate}%</p>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Max Ads Per Video</label>
            <input type="number" min="1" max="15" value={config.max_ads_per_video}
              onChange={(e) => setConfig({ ...config, max_ads_per_video: parseInt(e.target.value) || 1 })}
              className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Min Video Length for Mid-rolls (sec)</label>
            <input type="number" min="60" max="3600" step="60" value={config.min_video_length_for_midroll}
              onChange={(e) => setConfig({ ...config, min_video_length_for_midroll: parseInt(e.target.value) || 480 })}
              className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          </div>
        </div>

        {/* Toggles */}
        <div className="grid gap-3 sm:grid-cols-3 mt-4">
          {[
            { key: "default_preroll" as const, label: "Default Pre-roll", desc: "Enable pre-roll ads by default" },
            { key: "default_postroll" as const, label: "Default Post-roll", desc: "Enable post-roll ads by default" },
            { key: "fraud_detection" as const, label: "Fraud Detection", desc: "Block suspicious ad interactions" },
          ].map((t) => (
            <div key={t.key} className={`rounded-lg border p-3 flex items-center justify-between ${config[t.key] ? "border-primary/30 bg-primary/5" : "border-border"}`}>
              <div>
                <p className="text-sm font-medium text-foreground">{t.label}</p>
                <p className="text-xs text-muted-foreground">{t.desc}</p>
              </div>
              <button onClick={() => setConfig({ ...config, [t.key]: !config[t.key] })} className={`relative h-5 w-9 rounded-full transition-colors ${config[t.key] ? "bg-primary" : "bg-muted"}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${config[t.key] ? "translate-x-4" : "translate-x-0.5"}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Performance metrics */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Performance Metrics</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.totalImpressions.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Total Impressions</p>
          </div>
          <div className="rounded-lg border border-border p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.totalClicks.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Total Clicks</p>
          </div>
          <div className="rounded-lg border border-border p-3 text-center">
            <p className="text-2xl font-bold text-foreground">
              {stats.totalImpressions > 0 ? ((stats.totalClicks / stats.totalImpressions) * 100).toFixed(2) : "0.00"}%
            </p>
            <p className="text-xs text-muted-foreground">Average CTR</p>
          </div>
        </div>
      </div>

      {/* Fraud protection */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Anti-Fraud Protection</h3>
        </div>
        <div className="space-y-2">
          {[
            "Bot click detection and filtering",
            "Duplicate impression prevention",
            "Suspicious engagement pattern detection",
            "IP-based fraud blocking",
            "Only verified impressions count toward revenue",
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminAdManagement;
