import { useState } from "react";
import { Search, TrendingUp, Target, Zap, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const MOCK_GAPS = [
  { topic: "AI Video Editing Tutorial", demand: 8500, supply: 12, gapScore: 95, trending: true, category: "Technology" },
  { topic: "Budget Home Studio Setup", demand: 6200, supply: 28, gapScore: 88, trending: true, category: "Education" },
  { topic: "Mobile Photography Tips", demand: 5800, supply: 45, gapScore: 76, trending: false, category: "Photography" },
  { topic: "Healthy Meal Prep Under $20", demand: 7100, supply: 52, gapScore: 72, trending: true, category: "Cooking" },
  { topic: "Beginner 3D Modeling", demand: 4300, supply: 15, gapScore: 85, trending: false, category: "Design" },
  { topic: "Remote Work Productivity", demand: 5500, supply: 68, gapScore: 64, trending: false, category: "Lifestyle" },
];

const MOCK_ALERTS = [
  { topic: "GPT-5 Reviews", surge: "+340%", timeAgo: "2 hours ago" },
  { topic: "Solar Eclipse Photography", surge: "+520%", timeAgo: "5 hours ago" },
  { topic: "New Gaming Console Unboxing", surge: "+180%", timeAgo: "1 day ago" },
];

const StudioContentGap = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Target className="h-6 w-6 text-primary" /> AI Content Gap Finder
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Discover high-demand topics with low content supply</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-foreground">{MOCK_GAPS.length}</p>
          <p className="text-xs text-muted-foreground">Opportunities Found</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-primary">{MOCK_GAPS.filter(g => g.trending).length}</p>
          <p className="text-xs text-muted-foreground">Trending Topics</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-foreground">85</p>
          <p className="text-xs text-muted-foreground">Avg Gap Score</p>
        </CardContent></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" /> Content Opportunities</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {MOCK_GAPS.map((gap, i) => (
                <div key={i} className="p-3 rounded-lg border border-border">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground">{gap.topic}</p>
                        {gap.trending && <Badge className="text-[10px]">🔥 Trending</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{gap.category} • {gap.demand.toLocaleString()} searches • {gap.supply} existing videos</p>
                    </div>
                    <Badge variant="outline" className="text-xs font-bold">{gap.gapScore}%</Badge>
                  </div>
                  <Progress value={gap.gapScore} className="h-1.5" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Zap className="h-4 w-4 text-yellow-500" /> Trending Alerts</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {MOCK_ALERTS.map((alert, i) => (
              <div key={i} className="p-3 rounded-lg border border-border">
                <p className="font-medium text-sm text-foreground">{alert.topic}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">{alert.timeAgo}</span>
                  <Badge variant="destructive" className="text-xs">{alert.surge}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default StudioContentGap;
