import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Play, Clock, Eye } from "lucide-react";
import type { Video } from "@/data/mockVideos";

interface VideoCardProps {
  video: Video;
  index?: number;
}

const VideoCard = ({ video, index = 0 }: VideoCardProps) => {
  const [duration, setDuration] = useState(video.duration);

  // If duration is missing/0:00 and we have a real video URL, load metadata to get duration
  useEffect(() => {
    if (
      (!video.duration || video.duration === "0:00") &&
      video.videoUrl &&
      video.videoUrl.startsWith("http")
    ) {
      const vid = document.createElement("video");
      vid.preload = "metadata";
      vid.crossOrigin = "anonymous";
      vid.onloadedmetadata = () => {
        const secs = vid.duration;
        if (secs && isFinite(secs)) {
          const h = Math.floor(secs / 3600);
          const m = Math.floor((secs % 3600) / 60);
          const s = Math.floor(secs % 60);
          const formatted = h > 0
            ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
            : `${m}:${s.toString().padStart(2, "0")}`;
          setDuration(formatted);
        }
        URL.revokeObjectURL(vid.src);
      };
      vid.src = video.videoUrl;
    }
  }, [video.videoUrl, video.duration]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: "easeOut" }}
    >
      <Link to={`/watch/${video.id}`} className="group block">
        {/* Thumbnail Container */}
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-secondary/50 ring-1 ring-border/50 transition-all duration-300 group-hover:ring-primary/30 group-hover:shadow-xl group-hover:shadow-primary/10">
          {/* Thumbnail Image */}
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          />
          
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          
          {/* Play Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/90 shadow-lg shadow-primary/30 backdrop-blur-sm transition-transform duration-300 scale-75 group-hover:scale-100">
              <Play className="h-6 w-6 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          </div>
          
          {/* Duration Badge */}
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-background/90 px-2 py-1 text-xs font-semibold text-foreground backdrop-blur-sm transition-transform duration-300 group-hover:translate-y-[-4px]">
            <Clock className="h-3 w-3 text-muted-foreground" />
            {duration || "0:00"}
          </div>
          
          {/* Live/Now Playing indicator for future use */}
          {video.category && (
            <div className="absolute top-2 left-2 rounded-lg bg-primary/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground backdrop-blur-sm opacity-0 transition-all duration-300 group-hover:opacity-100">
              {video.category}
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="mt-3 flex gap-3">
          {/* Channel Avatar */}
          <div className="relative shrink-0">
            <img
              src={video.channelAvatar}
              alt={video.channel}
              className="h-10 w-10 rounded-full bg-secondary object-cover ring-2 ring-border/50 transition-all duration-300 group-hover:ring-primary/50"
            />
            {video.isVerified && (
              <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-primary flex items-center justify-center">
                <svg className="h-2.5 w-2.5 text-primary-foreground" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                </svg>
              </div>
            )}
          </div>
          
          {/* Text Content */}
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
              {video.title}
            </h3>
            <p className="mt-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 group-hover:text-foreground/80">
              {video.channel}
            </p>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {video.views}
              </span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>{video.uploadedAt}</span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default VideoCard;
