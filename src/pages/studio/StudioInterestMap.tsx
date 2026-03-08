import { useState } from "react";
import { Brain, Globe, TrendingUp, BarChart3, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const MOCK_INTERESTS = [
  { category: "Gaming", viewers: 45200, growth: 12.5, share: 28 },
  { category: "Technology", viewers: 38100, growth: 8.3, share: 24 },
  { category: "Music", viewers: 29400, growth: -2.1, share: 18 },
  { category: "Education", viewers: 22800, growth: 15.7, share: 14 },
  { category: "Entertainment", viewers: 18600, growth: 5.4, share: 12 },
  { category: "Cooking", viewers: 6400, growth: 22.1, share: 4 },
];

const MOCK_COUNTRIES = [
  { country: "🇺🇸 United States", viewers: 42000, topCategory: "Gaming" },
  { country: "🇮🇳 India", viewers: 38500, topCategory: "Technology" },
  { country: "🇧🇩 Bangladesh", viewers: 28000, topCategory: "Education" },
  { country: "🇬🇧 United Kingdom", viewers: 15200, topCategory: "Music" },
  { country: "🇧🇷 Brazil", viewers: 12800, topCategory: "Entertainment" },
];

const MOCK_RECOMMENDATIONS = [
  { title: "Create AI Tutorial Series", reason: "High demand, low supply in your niche", confidence: 92 },
  { title: "Start Gaming Live Streams", reason: "Your audience shows 45% gaming interest", confidence: 87 },
  { title: "Educational Shorts Content", reason: "Short-form education trending +15.7%", confidence: 84 },
  { title: "Cooking Tech Fusion", reason: "Cross-niche opportunity with high engagement", confidence: 78 },
];

const StudioInterestMap = () => {
  const [tab, setTab] = useState("overview");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Brain className="h-6 w-6 text-primary" /> AI Interest Map
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Understand your audience behavior and discover content opportunities</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Interest Heatmap</TabsTrigger>
          <TabsTrigger value="countries">Country Analytics</TabsTrigger>
          <TabsTrigger value="recommendations">AI Recommendations</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-foreground">160K+</p>
              <p className="text-xs text-muted-foreground">Total Audience Reach</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-foreground">6</p>
              <p className="text-xs text-muted-foreground">Active Categories</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold text-primary">+10.3%</p>
              <p className="text-xs text-muted-foreground">Avg Growth Rate</p>
            </CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" /> Category Interest Distribution</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {MOCK_INTERESTS.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{item.category}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">{item.viewers.toLocaleString()} viewers</span>
                      <Badge variant={item.growth > 0 ? "default" : "destructive"} className="text-xs">
                        {item.growth > 0 ? "+" : ""}{item.growth}%
                      </Badge>
                    </div>
                  </div>
                  <Progress value={item.share} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="countries" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Globe className="h-4 w-4" /> Audience by Country</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {MOCK_COUNTRIES.map((c, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="font-medium text-foreground">{c.country}</p>
                      <p className="text-xs text-muted-foreground">Top interest: {c.topCategory}</p>
                    </div>
                    <p className="text-sm font-semibold text-foreground">{c.viewers.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Lightbulb className="h-4 w-4 text-yellow-500" /> AI Content Recommendations</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {MOCK_RECOMMENDATIONS.map((r, i) => (
                <div key={i} className="p-4 rounded-xl border border-border bg-card">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-foreground">{r.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{r.reason}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{r.confidence}% confidence</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StudioInterestMap;
