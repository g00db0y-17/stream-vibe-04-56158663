import { useState } from "react";
import { Lightbulb, Sparkles, Loader2, Copy, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Idea {
  title: string;
  description: string;
  tags: string[];
}

const CATEGORIES = ["Gaming", "Tech", "Education", "Vlogs", "Cooking", "Music", "Fitness", "Travel", "Comedy", "Science"];

const StudioIdeas = () => {
  const [selectedCategory, setSelectedCategory] = useState("Tech");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");

  const generateIdeas = async () => {
    setLoading(true);
    try {
      const prompt = customPrompt.trim()
        ? `Generate 5 unique video content ideas for "${selectedCategory}" category. Focus: ${customPrompt}.`
        : `Generate 5 unique trending video ideas for "${selectedCategory}" category with creative angles and viral potential.`;

      const { data, error } = await supabase.functions.invoke("ai-content", {
        body: { type: "ideas", prompt },
      });

      if (error) throw error;

      if (data?.result) {
        try {
          const jsonMatch = data.result.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setIdeas(parsed.map((item: any) => ({
                title: item.title || "Untitled",
                description: item.description || "",
                tags: Array.isArray(item.tags) ? item.tags : [],
              })));
              return;
            }
          }
        } catch { /* fall through */ }
      }
      
      if (data?.error) {
        toast.error(data.error);
      } else {
        toast.error("Could not parse AI response. Try again.");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to generate ideas");
    } finally {
      setLoading(false);
    }
  };

  const copyIdea = (idea: Idea) => {
    navigator.clipboard.writeText(`${idea.title}\n\n${idea.description}\n\nTags: ${idea.tags.join(", ")}`);
    toast.success("Idea copied to clipboard!");
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2">
        <Lightbulb className="h-7 w-7 text-primary" /> AI Content Idea Generator
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Get AI-powered video ideas based on your niche and trending topics</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button key={cat} onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === cat ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}>{cat}</button>
        ))}
      </div>

      <div className="mt-4">
        <input value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="Optional: Add specific focus (e.g., 'beginner-friendly', 'viral potential', 'tutorial style')"
          className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
      </div>

      <button onClick={generateIdeas} disabled={loading}
        className="mt-4 flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : ideas.length > 0 ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        {loading ? "Generating..." : ideas.length > 0 ? "Regenerate Ideas" : "Generate Ideas"}
      </button>

      {ideas.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-sm font-bold text-primary">{i + 1}</span>
                <button onClick={() => copyIdea(idea)} className="rounded-full p-1.5 opacity-0 group-hover:opacity-100 hover:bg-secondary transition-all">
                  <Copy className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
              <h3 className="mt-3 font-bold text-foreground text-sm leading-tight">{idea.title}</h3>
              <p className="mt-2 text-xs text-muted-foreground line-clamp-3">{idea.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {idea.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">#{tag}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {ideas.length === 0 && !loading && (
        <div className="mt-12 text-center">
          <Lightbulb className="mx-auto h-16 w-16 text-muted-foreground/20" />
          <p className="mt-4 text-muted-foreground">Select a category and click "Generate Ideas" to get AI-powered content suggestions</p>
        </div>
      )}
    </div>
  );
};

export default StudioIdeas;
