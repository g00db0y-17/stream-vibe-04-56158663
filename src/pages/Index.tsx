import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import BannerAd from "@/components/BannerAd";
import { useSearchParams, Link } from "react-router-dom";
import { Flame, Sparkles, Loader2, Play, Info, BookmarkPlus, Eye, Clock, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import Layout from "@/components/Layout";
import VideoCard from "@/components/VideoCard";
import CategoryPills from "@/components/CategoryPills";
import { categories, type Video } from "@/data/mockVideos";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAIRecommendations, useAISearch } from "@/hooks/useAIFeatures";
import { motion, AnimatePresence } from "framer-motion";

const PAGE_SIZE = 16;

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} months ago`;
};

const mapVideo = (v: any, profileMap: Record<string, any>): Video => {
  const p = profileMap[v.user_id];
  return {
    id: v.id,
    title: v.title,
    thumbnail: v.thumbnail_url || "/placeholder.svg",
    duration: v.duration || "0:00",
    views: `${v.views} views`,
    uploadedAt: formatTimeAgo(v.created_at),
    channel: p?.display_name || "Unknown",
    channelAvatar: p?.avatar_url || "/placeholder.svg",
    likes: v.likes,
    description: v.description || "",
    category: v.category || "Uncategorized",
    videoUrl: v.video_url,
    isVerified: p?.is_verified || false,
  };
};

const VideoCardSkeleton = () => (
  <div className="animate-pulse">
    <div className="aspect-video rounded-xl bg-muted" />
    <div className="mt-3 flex gap-3">
      <div className="h-9 w-9 shrink-0 rounded-full bg-muted" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
        <div className="h-3 w-1/3 rounded bg-muted" />
      </div>
    </div>
  </div>
);

const Index = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const categoryParam = searchParams.get("category") || "All";
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [dbVideos, setDbVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [trendingVideos, setTrendingVideos] = useState<Video[]>([]);
  const [recommendedVideos, setRecommendedVideos] = useState<Video[]>([]);
  const [aiSearchResults, setAiSearchResults] = useState<Video[] | null>(null);
  const [aiSearching, setAiSearching] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [profileMap, setProfileMap] = useState<Record<string, any>>({});
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroMuted, setHeroMuted] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const heroIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { user } = useAuth();
  const { recommendedIds, loading: recsLoading, enabled: recsEnabled } = useAIRecommendations(user?.id);
  const { search: aiSearch, enabled: searchEnabled } = useAISearch();

  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  // Hero carousel auto-rotation
  useEffect(() => {
    if (trendingVideos.length > 1 && !searchQuery && selectedCategory === "All") {
      heroIntervalRef.current = setInterval(() => {
        setHeroIndex((prev) => (prev + 1) % Math.min(trendingVideos.length, 3));
      }, 6000);
    }
    return () => {
      if (heroIntervalRef.current) {
        clearInterval(heroIntervalRef.current);
      }
    };
  }, [trendingVideos.length, searchQuery, selectedCategory]);

  // Initial fetch
  useEffect(() => {
    const fetchVideos = async () => {
      setIsLoading(true);
      const [allRes, trendingRes] = await Promise.all([
        supabase.from("videos").select("*").eq("status", "published").order("created_at", { ascending: false }).range(0, PAGE_SIZE - 1),
        supabase.from("videos").select("*").eq("status", "published").order("views", { ascending: false }).limit(8),
      ]);

      const allData = allRes.data || [];
      const trendData = trendingRes.data || [];
      const userIds = [...new Set([...allData, ...trendData].map((v) => v.user_id))];
      const { data: profiles } = userIds.length > 0
        ? await supabase.from("profiles").select("*").in("user_id", userIds)
        : { data: [] };
      const pMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));
      setProfileMap(pMap);

      setDbVideos(allData.map((v) => mapVideo(v, pMap)));
      setTrendingVideos(trendData.map((v) => mapVideo(v, pMap)));
      setHasMore(allData.length === PAGE_SIZE);
      setPage(1);
      setIsLoading(false);
    };
    fetchVideos();
  }, []);

  // Load more for infinite scroll
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || searchQuery) return;
    setLoadingMore(true);
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    
    let query = supabase.from("videos").select("*").eq("status", "published").order("created_at", { ascending: false }).range(from, to);
    if (selectedCategory !== "All") {
      query = query.eq("category", selectedCategory);
    }
    
    const { data } = await query;
    const newVideos = data || [];
    
    if (newVideos.length > 0) {
      // Fetch profiles for new user_ids
      const newUserIds = [...new Set(newVideos.map(v => v.user_id).filter(id => !profileMap[id]))];
      let updatedMap = { ...profileMap };
      if (newUserIds.length > 0) {
        const { data: newProfiles } = await supabase.from("profiles").select("*").in("user_id", newUserIds);
        (newProfiles || []).forEach(p => { updatedMap[p.user_id] = p; });
        setProfileMap(updatedMap);
      }
      
      setDbVideos(prev => [...prev, ...newVideos.map(v => mapVideo(v, updatedMap))]);
    }
    
    setHasMore(newVideos.length === PAGE_SIZE);
    setPage(prev => prev + 1);
    setLoadingMore(false);
  }, [page, hasMore, loadingMore, searchQuery, selectedCategory, profileMap]);

  // Infinite scroll observer
  const lastVideoRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loadingMore) {
        loadMore();
      }
    }, { threshold: 0.1 });
    if (node) observerRef.current.observe(node);
  }, [hasMore, loadingMore, loadMore]);

  // Build recommended videos from AI IDs
  useEffect(() => {
    if (recommendedIds.length > 0 && dbVideos.length > 0) {
      const recVideos = recommendedIds
        .map((id) => dbVideos.find((v) => v.id === id))
        .filter(Boolean) as Video[];
      setRecommendedVideos(recVideos.slice(0, 8));
    }
  }, [recommendedIds, dbVideos]);

  // AI search
  useEffect(() => {
    if (!searchQuery || !searchEnabled) {
      setAiSearchResults(null);
      return;
    }
    const doAISearch = async () => {
      setAiSearching(true);
      const ids = await aiSearch(searchQuery);
      if (ids.length > 0) {
        const results = ids.map((id) => dbVideos.find((v) => v.id === id)).filter(Boolean) as Video[];
        setAiSearchResults(results);
      } else {
        setAiSearchResults(null);
      }
      setAiSearching(false);
    };
    const timer = setTimeout(doAISearch, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, searchEnabled, dbVideos]);

  const filteredVideos = useMemo(() => {
    if (aiSearchResults && searchQuery) return aiSearchResults;
    let videos = dbVideos;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      videos = videos.filter(
        (v) => v.title.toLowerCase().includes(q) || v.channel.toLowerCase().includes(q) || v.category.toLowerCase().includes(q)
      );
    }
    if (selectedCategory !== "All") {
      videos = videos.filter((v) => v.category === selectedCategory);
    }
    return videos;
  }, [searchQuery, selectedCategory, dbVideos, aiSearchResults]);

  const showTrending = !searchQuery && selectedCategory === "All" && trendingVideos.length > 0;
  const showRecommended = !searchQuery && selectedCategory === "All" && recommendedVideos.length > 0 && recsEnabled;
  const showHero = !searchQuery && selectedCategory === "All" && trendingVideos.length > 0;
  
  const heroVideos = trendingVideos.slice(0, 3);

  return (
    <Layout>
      <div className="px-4 py-4 md:px-6">
        {/* Homepage Top Banner Ad */}
        <BannerAd placement="homepage_top" className="mb-4" />

        {/* Hero Section - Featured Videos */}
        {showHero && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative mb-8 rounded-3xl overflow-hidden group"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={heroIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                <div className="aspect-[21/9] md:aspect-[2.4/1] relative overflow-hidden">
                  {/* Background Image */}
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-all duration-1000 group-hover:scale-105"
                    style={{
                      backgroundImage: `url(${heroVideos[heroIndex]?.thumbnail || '/placeholder.svg'})`,
                    }}
                  />
                  
                  {/* Gradient Overlays */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                  
                  {/* Content */}
                  <div className="absolute inset-0 flex items-center">
                    <div className="px-8 md:px-12 lg:px-16 max-w-4xl">
                      <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                      >
                        {/* Category Badge */}
                        <div className="flex items-center gap-3 mb-4">
                          <span className="px-3 py-1 bg-primary/90 backdrop-blur-sm text-primary-foreground text-xs font-bold rounded-full">
                            TRENDING #{heroIndex + 1}
                          </span>
                          <div className="flex items-center gap-2 text-white/80 text-sm">
                            <Eye className="h-4 w-4" />
                            <span>{heroVideos[heroIndex]?.views}</span>
                            <span className="mx-1">•</span>
                            <Clock className="h-4 w-4" />
                            <span>{heroVideos[heroIndex]?.duration}</span>
                          </div>
                        </div>
                        
                        {/* Title */}
                        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">
                          {heroVideos[heroIndex]?.title}
                        </h1>
                        
                        {/* Description */}
                        <p className="text-white/90 text-base md:text-lg mb-6 max-w-2xl line-clamp-3">
                          {heroVideos[heroIndex]?.description || `Experience the trending video that everyone's talking about. Join ${heroVideos[heroIndex]?.views} viewers who have already watched this amazing content.`}
                        </p>
                        
                        {/* Channel Info */}
                        <div className="flex items-center gap-3 mb-6">
                          <img 
                            src={heroVideos[heroIndex]?.channelAvatar || '/placeholder.svg'} 
                            alt={heroVideos[heroIndex]?.channel}
                            className="h-10 w-10 rounded-full ring-2 ring-white/30"
                          />
                          <div>
                            <p className="text-white font-semibold">{heroVideos[heroIndex]?.channel}</p>
                            <p className="text-white/60 text-sm">{heroVideos[heroIndex]?.uploadedAt}</p>
                          </div>
                        </div>
                        
                        {/* Action Buttons */}
                        <div className="flex items-center gap-4">
                          <Link to={`/watch/${heroVideos[heroIndex]?.id}`}>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="group/btn flex items-center gap-3 bg-white text-black px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/90 transition-all shadow-lg"
                            >
                              <Play className="h-6 w-6 fill-current group-hover/btn:scale-110 transition-transform" />
                              Watch Now
                            </motion.button>
                          </Link>
                          
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-3 bg-white/20 backdrop-blur-sm text-white px-6 py-4 rounded-xl font-semibold hover:bg-white/30 transition-all border border-white/30"
                          >
                            <Info className="h-5 w-5" />
                            More Info
                          </motion.button>
                          
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setHeroMuted(!heroMuted)}
                            className="p-4 bg-black/40 backdrop-blur-sm text-white rounded-xl hover:bg-black/60 transition-all border border-white/20"
                          >
                            {heroMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                          </motion.button>
                        </div>
                      </motion.div>
                    </div>
                  </div>
                  
                  {/* Navigation Controls */}
                  {heroVideos.length > 1 && (
                    <div className="absolute inset-y-0 left-4 flex items-center">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setHeroIndex((prev) => prev === 0 ? heroVideos.length - 1 : prev - 1)}
                        className="p-3 bg-black/40 backdrop-blur-sm text-white rounded-full hover:bg-black/60 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </motion.button>
                    </div>
                  )}
                  
                  {heroVideos.length > 1 && (
                    <div className="absolute inset-y-0 right-4 flex items-center">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setHeroIndex((prev) => (prev + 1) % heroVideos.length)}
                        className="p-3 bg-black/40 backdrop-blur-sm text-white rounded-full hover:bg-black/60 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <ChevronRight className="h-6 w-6" />
                      </motion.button>
                    </div>
                  )}
                  
                  {/* Progress Indicators */}
                  {heroVideos.length > 1 && (
                    <div className="absolute bottom-6 left-8 md:left-12 lg:left-16 flex gap-2">
                      {heroVideos.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setHeroIndex(i)}
                          className={`h-2 rounded-full transition-all ${
                            i === heroIndex ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}

        <div className="mb-6">
          <CategoryPills categories={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
        </div>

        {searchQuery && (
          <div className="mb-4 flex items-center gap-2">
            <p className="text-sm text-muted-foreground">
              {aiSearching ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  AI searching for "<span className="text-foreground">{searchQuery}</span>"...
                </span>
              ) : aiSearchResults ? (
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  AI results for "<span className="text-foreground">{searchQuery}</span>" — {aiSearchResults.length} found
                </span>
              ) : (
                <>Search results for "<span className="text-foreground">{searchQuery}</span>"</>
              )}
            </p>
          </div>
        )}

        {/* AI Recommendations Section */}
        {showRecommended && (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 ring-1 ring-primary/20">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">Recommended for You</h2>
                <p className="text-xs text-muted-foreground">Personalized picks based on your interests</p>
              </div>
              {recsLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground ml-auto" />}
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {recommendedVideos.map((video, i) => (
                <VideoCard key={video.id} video={video} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Trending Section */}
        {showTrending && (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/10 ring-1 ring-orange-500/20">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">Trending Now</h2>
                <p className="text-xs text-muted-foreground">What everyone's watching right now</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {trendingVideos.slice(0, 4).map((video, i) => (
                <VideoCard key={video.id} video={video} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* All Videos */}
        {(showTrending || showRecommended) && (
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-secondary to-muted ring-1 ring-border">
              <Play className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">Latest Videos</h2>
              <p className="text-xs text-muted-foreground">Fresh content from creators</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <VideoCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredVideos.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredVideos.map((video, i) => (
              <div key={video.id} ref={i === filteredVideos.length - 1 ? lastVideoRef : undefined}>
                <VideoCard video={video} index={i} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-lg font-medium text-muted-foreground">No videos found</p>
            <p className="mt-1 text-sm text-muted-foreground">Try a different search or category</p>
          </div>
        )}

        {/* Loading indicator for infinite scroll */}
        {loadingMore && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-sm text-muted-foreground">Loading more videos...</span>
          </div>
        )}
        
        {!hasMore && filteredVideos.length > PAGE_SIZE && (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-muted-foreground">You've seen all the videos! 🎬</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Index;
