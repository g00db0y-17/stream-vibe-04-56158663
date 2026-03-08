import { useState, useEffect } from "react";
import { Heart, DollarSign, MessageSquare, TrendingUp, Zap, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";

interface Donation {
  id: string;
  amount: number;
  message: string | null;
  donor_name: string | null;
  donor_id: string | null;
  method: string;
  status: string;
  created_at: string;
}

const StudioLiveDonations = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchDonations = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("creator_donations")
        .select("*")
        .eq("creator_id", user.id)
        .order("created_at", { ascending: false });
      setDonations(data || []);
      setLoading(false);
    };
    fetchDonations();

    // Realtime subscription
    const channel = supabase
      .channel("live-donations")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "creator_donations", filter: `creator_id=eq.${user.id}` },
        (payload) => {
          setDonations((prev) => [payload.new as Donation, ...prev]);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const totalDonations = donations.reduce((sum, d) => sum + Number(d.amount), 0);
  const superChats = donations.filter((d) => Number(d.amount) >= 50).length;
  const regularDonations = donations.filter((d) => Number(d.amount) < 50).length;
  const topDonation = donations.length > 0 ? Math.max(...donations.map((d) => Number(d.amount))) : 0;

  const isSuperChat = (amount: number) => amount >= 50;

  const getDonorInitial = (d: Donation) => {
    if (d.donor_name) return d.donor_name[0].toUpperCase();
    return "A";
  };

  const getDonorName = (d: Donation) => {
    return d.donor_name || "Anonymous";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Heart className="h-6 w-6 text-primary" /> Live Donations & Super Chat
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Track donations and highlighted messages from your live streams</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Donations", value: `$${totalDonations.toFixed(0)}`, icon: DollarSign, color: "text-emerald-500" },
          { label: "Super Chats", value: String(superChats), icon: Zap, color: "text-amber-500" },
          { label: "Regular Donations", value: String(regularDonations), icon: Heart, color: "text-pink-500" },
          { label: "Top Donation", value: `$${topDonation.toFixed(0)}`, icon: TrendingUp, color: "text-primary" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <stat.icon className={`mx-auto h-5 w-5 ${stat.color}`} />
            <p className="mt-1 text-xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Recent Donations</h2>
        {donations.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <Heart className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No donations yet</p>
            <p className="text-xs text-muted-foreground mt-1">Share your channel to start receiving donations!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {donations.map((d) => {
              const amount = Number(d.amount);
              const superChat = isSuperChat(amount);
              return (
                <div
                  key={d.id}
                  className={`rounded-xl border p-4 transition-all ${
                    superChat ? "border-amber-500/30 bg-amber-500/5" : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                        {getDonorInitial(d)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{getDonorName(d)}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(d.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {superChat && <Zap className="h-4 w-4 text-amber-500" />}
                      <span className="text-lg font-bold text-emerald-500">${amount}</span>
                    </div>
                  </div>
                  {d.message && (
                    <p className="mt-2 text-sm text-muted-foreground flex items-start gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0" /> {d.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioLiveDonations;
