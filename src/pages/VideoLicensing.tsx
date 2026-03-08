import { useState, useEffect } from "react";
import { FileKey, DollarSign, Shield, Loader2, ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Layout from "@/components/Layout";

const VideoLicensing = () => {
  const { user } = useAuth();
  const [licenses, setLicenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("video_licenses").select("*, videos(title, thumbnail_url, views)").eq("is_active", true).order("created_at", { ascending: false });
      setLicenses(data || []);
      setLoading(false);
    };
    load();
  }, []);

  const purchase = async (license: any) => {
    if (!user) return toast.error("Please login to purchase");
    const { error } = await supabase.from("license_purchases").insert({
      license_id: license.id, buyer_id: user.id, amount: license.price,
    });
    if (error) return toast.error("Purchase failed");
    await supabase.from("video_licenses").update({ purchases_count: (license.purchases_count || 0) + 1 }).eq("id", license.id);
    toast.success("License purchased successfully!");
  };

  const LICENSE_TYPES: Record<string, { label: string; color: string }> = {
    standard: { label: "Standard", color: "text-blue-400" },
    commercial: { label: "Commercial", color: "text-emerald-400" },
    exclusive: { label: "Exclusive", color: "text-amber-400" },
    editorial: { label: "Editorial", color: "text-purple-400" },
  };

  if (loading) return <Layout><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></Layout>;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><FileKey className="h-6 w-6 text-primary" /> Video Licensing Marketplace</h1>
          <p className="text-sm text-muted-foreground mt-1">License high-quality videos for your projects</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {licenses.map((l) => {
            const typeInfo = LICENSE_TYPES[l.license_type] || LICENSE_TYPES.standard;
            return (
              <div key={l.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="h-36 bg-muted">
                  {l.videos?.thumbnail_url && <img src={l.videos.thumbnail_url} alt={l.videos?.title} className="h-full w-full object-cover" />}
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-semibold text-foreground line-clamp-1">{l.videos?.title || "Video"}</h3>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${typeInfo.color}`}>{typeInfo.label} License</span>
                    <span className="text-xs text-muted-foreground">• {l.purchases_count || 0} sold</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{l.description || l.usage_terms || "Standard usage terms apply"}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-lg font-bold text-primary">${l.price}</span>
                    <button onClick={() => purchase(l)} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                      <ShoppingCart className="h-3.5 w-3.5" /> Purchase
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {licenses.length === 0 && (
            <div className="col-span-full rounded-xl border border-border bg-card p-12 text-center">
              <FileKey className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">No licenses available yet</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default VideoLicensing;
