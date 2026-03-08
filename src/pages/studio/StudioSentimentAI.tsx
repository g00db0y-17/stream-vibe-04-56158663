import { Brain, TrendingUp, TrendingDown, Minus, MessageCircle, Smile, Frown, Meh, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type VideoSentiment = {
  videoTitle: string;
  videoId: string;
  positive: number;
  neutral: number;
  negative: number;
  totalComments: number;
};

type AIInsight = string;

const StudioSentimentAI = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [videoSentiments, setVideoSentiments] = useState<VideoSentiment[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [totalComments, setTotalComments] = useState(0);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    // Get user's videos with their comments
    const { data: videos } = await supabase
      .from("videos")
      .select("id, title")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!videos || videos.length === 0) {
      setLoading(false);
      return;
    }

    const videoIds = videos.map((v) => v.id);
    const { data: comments } = await supabase
      .from("video_comments")
      .select("id, text, video_id")
      .in("video_id", videoIds);

    // Group comments by video
    const commentsByVideo: Record<string, string[]> = {};
    (comments || []).forEach((c) => {
      if (!commentsByVideo[c.video_id]) commentsByVideo[c.video_id] = [];
      commentsByVideo[c.video_id].push(c.text);
    });

    setTotalComments(comments?.length || 0);

    // Check if we have cached sentiments
    const cacheKey = `sentiment_cache_${user.id}`;
    const { data: cached } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", cacheKey)
      .maybeSingle();

    if (cached?.value) {
      try {
        const parsed = JSON.parse(cached.value);
        setVideoSentiments(parsed.sentiments || []);
        setInsights(parsed.insights || []);
      } catch {}
    }

    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  const runAnalysis = async () => {
    if (!user) return;
    setAnalyzing(true);

    try {
      // Get user's videos with comments
      const { data: videos } = await supabase
        .from("videos")
        .select("id, title")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (!videos || videos.length === 0) {
        toast.error("No videos found to analyze");
        setAnalyzing(false);
        return;
      }

      const videoIds = videos.map((v) => v.id);
      const { data: comments } = await supabase
        .from("video_comments")
        .select("id, text, video_id")
        .in("video_id", videoIds);

      const commentsByVideo: Record<string, string[]> = {};
      (comments || []).forEach((c) => {
        if (!commentsByVideo[c.video_id]) commentsByVideo[c.video_id] = [];
        commentsByVideo[c.video_id].push(c.text);
      });

      setTotalComments(comments?.length || 0);

      // Build prompt for AI analysis
      const videoSummaries = videos.map((v) => {
        const vComments = commentsByVideo[v.id] || [];
        return `Video: "${v.title}" - ${vComments.length} comments: ${vComments.slice(0, 10).join(" | ") || "No comments yet"}`;
      }).join("\n");

      const prompt = `Analyze sentiment for these videos and their comments. For each video provide positive/neutral/negative percentages. Also give 5 actionable insights.

${videoSummaries || "No comments available yet - provide general insights for a new creator."}

Return ONLY valid JSON (no markdown):
{
  "sentiments": [{"videoTitle": "...", "videoId": "...", "positive": 70, "neutral": 20, "negative": 10, "totalComments": 5}],
  "insights": ["insight 1", "insight 2", "insight 3", "insight 4", "insight 5"]
}`;

      const { data: fnData, error: fnError } = await supabase.functions.invoke("ai-content", {
        body: { type: "sentiment", prompt },
      });

      if (fnError) throw fnError;

      const resultText = fnData?.result || "";
      // Try to parse JSON from response
      let parsed;
      try {
        // Remove potential markdown code blocks
        const cleaned = resultText.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
        parsed = JSON.parse(cleaned);
      } catch {
        // If AI returned no comments scenario, generate defaults
        parsed = {
          sentiments: videos.map((v) => ({
            videoTitle: v.title,
            videoId: v.id,
            positive: 0,
            neutral: 0,
            negative: 0,
            totalComments: (commentsByVideo[v.id] || []).length,
          })),
          insights: [
            "Start engaging with your audience to build sentiment data",
            "Reply to comments promptly to boost positive sentiment",
            "Ask questions in your videos to encourage comments",
            "Use polls and community posts to understand your audience",
            "Consistent upload schedule helps build engaged viewership",
          ],
        };
      }

      // Map video IDs from our data
      const sentiments: VideoSentiment[] = videos.map((v, i) => {
        const aiSentiment = parsed.sentiments?.[i] || {};
        return {
          videoTitle: v.title,
          videoId: v.id,
          positive: aiSentiment.positive || 0,
          neutral: aiSentiment.neutral || 0,
          negative: aiSentiment.negative || 0,
          totalComments: (commentsByVideo[v.id] || []).length,
        };
      });

      setVideoSentiments(sentiments);
      setInsights(parsed.insights || []);

      // Cache results
      const cacheKey = `sentiment_cache_${user.id}`;
      await supabase.from("platform_settings").upsert(
        { key: cacheKey, value: JSON.stringify({ sentiments, insights: parsed.insights }) },
        { onConflict: "key" }
      );

      toast.success("Sentiment analysis complete!");
    } catch (err: any) {
      console.error("Sentiment analysis error:", err);
      toast.error(err?.message || "Failed to analyze sentiment");
    }

    setAnalyzing(false);
  };

  // Calculate overall averages
  const avgPositive = videoSentiments.length > 0
    ? Math.round(videoSentiments.reduce((s, v) => s + v.positive, 0) / videoSentiments.length)
    : 0;
  const avgNeutral = videoSentiments.length > 0
    ? Math.round(videoSentiments.reduce((s, v) => s + v.neutral, 0) / videoSentiments.length)
    : 0;
  const avgNegative = videoSentiments.length > 0
    ? Math.round(videoSentiments.reduce((s, v) => s + v.negative, 0) / videoSentiments.length)
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Audience Sentiment AI</h1>
          <p className="mt-1 text-sm text-muted-foreground">AI-powered analysis of viewer reactions and engagement</p>
        </div>
        <Button onClick={runAnalysis} disabled={analyzing} className="gap-2">
          {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {analyzing ? "Analyzing..." : "Run Analysis"}
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Smile className="h-5 w-5 text-green-500" />
            <p className="text-sm text-muted-foreground">Positive</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-green-500">{avgPositive}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Meh className="h-5 w-5 text-yellow-500" />
            <p className="text-sm text-muted-foreground">Neutral</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-yellow-500">{avgNeutral}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Frown className="h-5 w-5 text-red-500" />
            <p className="text-sm text-muted-foreground">Negative</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-red-500">{avgNegative}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <p className="text-sm text-muted-foreground">Analyzed</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{totalComments}</p>
          <p className="text-xs text-muted-foreground">total comments</p>
        </div>
      </div>

      {videoSentiments.length === 0 && !analyzing && (
        <div className="mt-6 rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <Brain className="mx-auto h-10 w-10 mb-3 opacity-50" />
          <p className="font-medium">No sentiment data yet</p>
          <p className="text-sm mt-1">Click "Run Analysis" to analyze your video comments with AI</p>
        </div>
      )}

      {/* Per Video Breakdown */}
      {videoSentiments.length > 0 && (
        <div className="mt-6">
          <h2 className="font-heading text-lg font-bold text-foreground">Per Video Sentiment</h2>
          <div className="mt-4 space-y-3">
            {videoSentiments.map((video) => (
              <div key={video.videoId} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-foreground">{video.videoTitle}</h3>
                  <span className="text-xs text-muted-foreground">{video.totalComments} comments</span>
                </div>
                {video.totalComments > 0 ? (
                  <>
                    <div className="mt-3 flex h-3 overflow-hidden rounded-full">
                      <div className="bg-green-500" style={{ width: `${video.positive}%` }} />
                      <div className="bg-yellow-500" style={{ width: `${video.neutral}%` }} />
                      <div className="bg-red-500" style={{ width: `${video.negative}%` }} />
                    </div>
                    <div className="mt-2 flex gap-4 text-xs">
                      <span className="flex items-center gap-1 text-green-500"><Smile className="h-3 w-3" /> {video.positive}%</span>
                      <span className="flex items-center gap-1 text-yellow-500"><Meh className="h-3 w-3" /> {video.neutral}%</span>
                      <span className="flex items-center gap-1 text-red-500"><Frown className="h-3 w-3" /> {video.negative}%</span>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">No comments to analyze</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Insights */}
      {insights.length > 0 && (
        <div className="mt-6 rounded-xl border border-primary/30 bg-primary/5 p-5">
          <div className="flex items-start gap-3">
            <Brain className="h-5 w-5 shrink-0 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold text-foreground">AI Insights</h3>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {insights.map((insight, i) => (
                  <li key={i}>• {insight}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioSentimentAI;
