import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag, Star, Crown, Shield, Palette, Zap, Gift, Trophy,
  CheckCircle2, Loader2, ArrowLeft, Sparkles, Eye, MessageSquare,
  BadgeCheck, Frame, Volume2, Download
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface StoreItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  category: "badge" | "perk" | "cosmetic" | "boost";
  icon: React.ReactNode;
  rarity: "common" | "rare" | "epic" | "legendary";
  oneTime?: boolean;
}

const STORE_ITEMS: StoreItem[] = [
  // Badges
  { id: "badge_vip", name: "VIP Badge", description: "প্রোফাইলে VIP ব্যাজ দেখাবে", cost: 500, category: "badge", icon: <Crown className="h-6 w-6" />, rarity: "epic", oneTime: true },
  { id: "badge_og", name: "OG Member", description: "প্ল্যাটফর্মের OG মেম্বার ব্যাজ", cost: 1000, category: "badge", icon: <Star className="h-6 w-6" />, rarity: "legendary", oneTime: true },
  { id: "badge_super_fan", name: "Super Fan", description: "সুপার ফ্যান ব্যাজ আনলক করুন", cost: 300, category: "badge", icon: <Trophy className="h-6 w-6" />, rarity: "rare", oneTime: true },
  { id: "badge_explorer", name: "Explorer", description: "এক্সপ্লোরার ব্যাজ - কৌতূহলী দর্শক", cost: 150, category: "badge", icon: <Eye className="h-6 w-6" />, rarity: "common", oneTime: true },

  // Perks
  { id: "perk_ad_free_1d", name: "Ad-Free 1 দিন", description: "১ দিনের জন্য বিজ্ঞাপন মুক্ত দেখুন", cost: 100, category: "perk", icon: <Shield className="h-6 w-6" />, rarity: "common" },
  { id: "perk_ad_free_7d", name: "Ad-Free 7 দিন", description: "৭ দিনের জন্য বিজ্ঞাপন মুক্ত দেখুন", cost: 500, category: "perk", icon: <Shield className="h-6 w-6" />, rarity: "rare" },
  { id: "perk_priority_comment", name: "Priority Comment", description: "আপনার কমেন্ট সবার উপরে দেখাবে", cost: 50, category: "perk", icon: <MessageSquare className="h-6 w-6" />, rarity: "common" },
  { id: "perk_download_hd", name: "HD Download Token", description: "যেকোনো ভিডিও HD তে ডাউনলোড করুন", cost: 200, category: "perk", icon: <Download className="h-6 w-6" />, rarity: "rare" },

  // Cosmetics
  { id: "cosmetic_gold_frame", name: "Gold Profile Frame", description: "প্রোফাইলে সোনালী ফ্রেম যোগ করুন", cost: 750, category: "cosmetic", icon: <Frame className="h-6 w-6" />, rarity: "epic", oneTime: true },
  { id: "cosmetic_rainbow_name", name: "Rainbow Username", description: "আপনার নাম রংধনু রঙে দেখাবে", cost: 400, category: "cosmetic", icon: <Palette className="h-6 w-6" />, rarity: "rare", oneTime: true },
  { id: "cosmetic_sparkle", name: "Sparkle Effect", description: "প্রোফাইলে ঝকমকে ইফেক্ট", cost: 600, category: "cosmetic", icon: <Sparkles className="h-6 w-6" />, rarity: "epic", oneTime: true },

  // Boosts
  { id: "boost_2x_points", name: "2x Points (24h)", description: "২৪ ঘণ্টার জন্য ডাবল পয়েন্ট পাবেন", cost: 200, category: "boost", icon: <Zap className="h-6 w-6" />, rarity: "rare" },
  { id: "boost_video_highlight", name: "Video Highlight", description: "আপনার ভিডিও হাইলাইটে দেখাবে", cost: 350, category: "boost", icon: <Eye className="h-6 w-6" />, rarity: "epic" },
  { id: "boost_channel_promo", name: "Channel Promo", description: "আপনার চ্যানেল প্রোমোট হবে", cost: 800, category: "boost", icon: <Volume2 className="h-6 w-6" />, rarity: "legendary" },
];

const RARITY_COLORS: Record<string, string> = {
  common: "from-zinc-500/20 to-zinc-600/20 border-zinc-500/30",
  rare: "from-blue-500/20 to-cyan-500/20 border-blue-500/30",
  epic: "from-purple-500/20 to-pink-500/20 border-purple-500/30",
  legendary: "from-amber-500/20 to-orange-500/20 border-amber-500/30",
};

const RARITY_TEXT: Record<string, string> = {
  common: "text-zinc-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
};

const CATEGORY_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  badge: { label: "ব্যাজ", icon: <BadgeCheck className="h-4 w-4" /> },
  perk: { label: "সুবিধা", icon: <Shield className="h-4 w-4" /> },
  cosmetic: { label: "কসমেটিক", icon: <Palette className="h-4 w-4" /> },
  boost: { label: "বুস্ট", icon: <Zap className="h-4 w-4" /> },
};

const PointsStore = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [userPoints, setUserPoints] = useState(0);
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState<StoreItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    const [{ data: pts }, { data: badges }] = await Promise.all([
      supabase.from("user_points").select("points").eq("user_id", user.id).single(),
      supabase.from("user_badges").select("badge_key").eq("user_id", user.id),
    ]);

    setUserPoints(pts?.points || 0);
    setOwnedItems(badges?.map((b: any) => b.badge_key) || []);
    setLoading(false);
  };

  const purchaseItem = async (item: StoreItem) => {
    if (!user) return;
    if (userPoints < item.cost) {
      toast.error("পর্যাপ্ত পয়েন্ট নেই!");
      return;
    }

    setPurchasing(item.id);

    // Deduct points
    const { error: ptsErr } = await supabase
      .from("user_points")
      .update({ points: userPoints - item.cost, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);

    if (ptsErr) {
      toast.error("Purchase failed");
      setPurchasing(null);
      return;
    }

    // Record as badge/item
    await supabase.from("user_badges").upsert({
      user_id: user.id,
      badge_key: item.id,
      badge_name: item.name,
      badge_icon: item.category === "badge" ? "🏅" : item.category === "cosmetic" ? "✨" : item.category === "boost" ? "⚡" : "🛡️",
    }, { onConflict: "user_id,badge_key" });

    toast.success(`🎉 "${item.name}" সফলভাবে কেনা হয়েছে!`);
    setUserPoints(prev => prev - item.cost);
    setOwnedItems(prev => [...prev, item.id]);
    setPurchasing(null);
    setShowConfirm(null);
  };

  const filteredItems = selectedCategory === "all"
    ? STORE_ITEMS
    : STORE_ITEMS.filter(i => i.category === selectedCategory);

  if (!user) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <ShoppingBag className="h-16 w-16 text-muted-foreground" />
          <p className="text-lg font-semibold text-foreground">Points Store</p>
          <p className="text-muted-foreground">লগইন করুন পয়েন্ট দিয়ে রিওয়ার্ড কিনতে</p>
          <button onClick={() => navigate("/login")} className="px-6 py-2 rounded-lg bg-primary text-primary-foreground font-semibold">
            Login
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <ShoppingBag className="h-7 w-7 text-primary" />
              Points Store
            </h1>
            <p className="text-sm text-muted-foreground mt-1">পয়েন্ট দিয়ে ব্যাজ, সুবিধা এবং কসমেটিক কিনুন</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-r from-amber-500/20 to-primary/20 border border-amber-500/30 px-5 py-3">
              <p className="text-xs text-muted-foreground">আপনার পয়েন্ট</p>
              <p className="text-2xl font-bold text-foreground flex items-center gap-1">
                <Star className="h-5 w-5 text-amber-500" />
                {loading ? "..." : userPoints.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* How to earn */}
        <div className="rounded-xl bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 p-4 mb-6">
          <p className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
            <Gift className="h-4 w-4 text-primary" /> কিভাবে পয়েন্ট আয় করবেন?
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-card p-2 text-center">
              <p className="font-bold text-foreground">+5</p>
              <p className="text-muted-foreground">ভিডিও দেখুন</p>
            </div>
            <div className="rounded-lg bg-card p-2 text-center">
              <p className="font-bold text-foreground">+2</p>
              <p className="text-muted-foreground">লাইক দিন</p>
            </div>
            <div className="rounded-lg bg-card p-2 text-center">
              <p className="font-bold text-foreground">+3</p>
              <p className="text-muted-foreground">শেয়ার করুন</p>
            </div>
            <div className="rounded-lg bg-card p-2 text-center">
              <p className="font-bold text-foreground">+5-50</p>
              <p className="text-muted-foreground">ডেইলি লগইন</p>
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedCategory === "all" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            সব আইটেম
          </button>
          {Object.entries(CATEGORY_LABELS).map(([key, { label, icon }]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === key ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item, i) => {
            const owned = ownedItems.includes(item.id);
            const canAfford = userPoints >= item.cost;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`rounded-xl border bg-gradient-to-br ${RARITY_COLORS[item.rarity]} p-4 relative overflow-hidden`}
              >
                {/* Rarity label */}
                <span className={`absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider ${RARITY_TEXT[item.rarity]}`}>
                  {item.rarity}
                </span>

                <div className="flex items-start gap-3">
                  <div className={`rounded-xl p-3 bg-card/50 ${RARITY_TEXT[item.rarity]}`}>
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-foreground text-sm">{item.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-amber-500" />
                    <span className="font-bold text-foreground">{item.cost}</span>
                    <span className="text-xs text-muted-foreground">পয়েন্ট</span>
                  </div>

                  {owned && item.oneTime ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-green-500">
                      <CheckCircle2 className="h-4 w-4" /> মালিকানাধীন
                    </span>
                  ) : (
                    <button
                      onClick={() => setShowConfirm(item)}
                      disabled={!canAfford || purchasing === item.id}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        canAfford
                          ? "bg-primary text-primary-foreground hover:opacity-90"
                          : "bg-muted text-muted-foreground cursor-not-allowed"
                      }`}
                    >
                      {purchasing === item.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : canAfford ? (
                        "কিনুন"
                      ) : (
                        "পয়েন্ট কম"
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Confirm Modal */}
        <AnimatePresence>
          {showConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
              onClick={() => setShowConfirm(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card rounded-2xl border border-border p-6 w-full max-w-sm"
              >
                <div className="text-center">
                  <div className={`inline-flex rounded-2xl p-4 bg-gradient-to-br ${RARITY_COLORS[showConfirm.rarity]} mb-4`}>
                    {showConfirm.icon}
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{showConfirm.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{showConfirm.description}</p>
                  <div className="flex items-center justify-center gap-1 mt-3">
                    <Star className="h-5 w-5 text-amber-500" />
                    <span className="text-xl font-bold text-foreground">{showConfirm.cost}</span>
                    <span className="text-sm text-muted-foreground">পয়েন্ট</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    কেনার পর আপনার ব্যালেন্স: {(userPoints - showConfirm.cost).toLocaleString()} পয়েন্ট
                  </p>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setShowConfirm(null)}
                    className="flex-1 py-2.5 rounded-lg bg-secondary text-foreground font-semibold text-sm hover:bg-muted transition-colors"
                  >
                    বাতিল
                  </button>
                  <button
                    onClick={() => purchaseItem(showConfirm)}
                    disabled={purchasing === showConfirm.id}
                    className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    {purchasing === showConfirm.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        কনফার্ম করুন
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
};

export default PointsStore;
