import { useState } from "react";
import { Sparkles, TrendingUp, Clock, Image, Users, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const StudioAIOptimization = () => {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState("");

  const handleAnalyze = async () => {
    if (!selectedVideo.trim()) {
      toast.error("Please enter a video title first");
      return;
    }
    setLoading(true);
    setSuggestions(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-content", {
        body: {
          type: "optimization",
          prompt: `Analyze and give optimization suggestions for a video titled "${selectedVideo}". The creator wants to maximize views, engagement, and discoverability.`,
        },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }
      setSuggestions(data?.result || "No suggestions available. Try again.");
    } catch (e: any) {
      toast.error(e.message || "AI analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const tips = [
    { icon: TrendingUp, title: "SEO Optimization", desc: "Improve titles, tags, and descriptions for better discovery", color: "text-primary" },
    { icon: Clock, title: "Best Upload Times", desc: "AI recommends optimal publishing schedule for your audience", color: "text-amber-500" },
    { icon: Image, title: "Thumbnail Analysis", desc: "Get AI suggestions to improve your video thumbnails", color: "text-emerald-500" },
    { icon: Users, title: "Audience Insights", desc: "Understand what your viewers want to see next", color: "text-violet-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Sparkles className="h-6 w-6 text-primary" /> AI Video Optimization
        </h1>
        <p className="text-sm text-muted-foreground mt-1">AI-powered suggestions to boost your video performance</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tips.map((tip) => (
          <div key={tip.title} className="rounded-xl border border-border bg-card p-4">
            <tip.icon className={`h-6 w-6 ${tip.color}`} />
            <h3 className="mt-2 font-semibold text-foreground text-sm">{tip.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{tip.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-foreground">Analyze a Video</h2>
        <input value={selectedVideo} onChange={(e) => setSelectedVideo(e.target.value)}
          placeholder="Enter video title to analyze..."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
        <Button onClick={handleAnalyze} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Zap className="h-4 w-4 mr-1" />}
          {loading ? "Analyzing..." : "Get AI Suggestions"}
        </Button>

        {suggestions && (
          <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
            <h3 className="font-semibold text-foreground text-sm mb-2 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" /> AI Recommendations
            </h3>
            <div className="text-sm text-muted-foreground whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none">{suggestions}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioAIOptimization;
