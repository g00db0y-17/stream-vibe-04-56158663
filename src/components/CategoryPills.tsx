import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryPillsProps {
  categories: string[];
  selected: string;
  onSelect: (cat: string) => void;
}

const CategoryPills = ({ categories, selected, onSelect }: CategoryPillsProps) => {
  const ref = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    ref.current?.scrollBy({ left: dir === "left" ? -200 : 200, behavior: "smooth" });
  };

  return (
    <div className="relative group/pills">
      {/* Left scroll button */}
      <button
        onClick={() => scroll("left")}
        className="absolute -left-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-xl bg-background/90 p-2 shadow-lg ring-1 ring-border/50 backdrop-blur-sm transition-all duration-200 hover:bg-secondary hover:ring-primary/30 hover:shadow-primary/10 md:flex"
      >
        <ChevronLeft className="h-4 w-4 text-foreground" />
      </button>

      {/* Pills container */}
      <div
        ref={ref}
        className="flex gap-2 overflow-x-auto scrollbar-hide px-1 py-1"
      >
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onSelect(cat)}
            className={cn(
              "shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-300",
              selected === cat
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                : "bg-secondary/70 text-secondary-foreground hover:bg-secondary hover:text-foreground hover:scale-[1.02] hover:shadow-md"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Right scroll button */}
      <button
        onClick={() => scroll("right")}
        className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-xl bg-background/90 p-2 shadow-lg ring-1 ring-border/50 backdrop-blur-sm transition-all duration-200 hover:bg-secondary hover:ring-primary/30 hover:shadow-primary/10 md:flex"
      >
        <ChevronRight className="h-4 w-4 text-foreground" />
      </button>
    </div>
  );
};

export default CategoryPills;
