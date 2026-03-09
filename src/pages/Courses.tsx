import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Search, Star, Users, Clock, BookOpen } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Course {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  price: number;
  is_free: boolean;
  category: string;
  created_at: string;
  enrollment_limit: number | null;
  enrolled_count: number | null;
  creator_name?: string;
  module_count?: number;
  avg_rating?: number;
  review_count?: number;
}

const Courses = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setLoading(true);
    const { data: coursesData } = await supabase
      .from("courses")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (coursesData && coursesData.length > 0) {
      const userIds = [...new Set(coursesData.map((c) => c.user_id))];
      const courseIds = coursesData.map((c) => c.id);

      const [{ data: profiles }, { data: modulesData }, { data: reviews }] = await Promise.all([
        supabase.from("profiles").select("user_id, display_name").in("user_id", userIds),
        supabase.from("course_modules").select("course_id").in("course_id", courseIds),
        supabase.from("course_reviews").select("course_id, rating").in("course_id", courseIds),
      ]);

      const profileMap: Record<string, string> = {};
      profiles?.forEach((p) => { profileMap[p.user_id] = p.display_name || "Instructor"; });

      const moduleCountMap: Record<string, number> = {};
      modulesData?.forEach((m) => { moduleCountMap[m.course_id] = (moduleCountMap[m.course_id] || 0) + 1; });

      const ratingMap: Record<string, { sum: number; count: number }> = {};
      reviews?.forEach((r) => {
        if (!ratingMap[r.course_id]) ratingMap[r.course_id] = { sum: 0, count: 0 };
        ratingMap[r.course_id].sum += r.rating;
        ratingMap[r.course_id].count += 1;
      });

      setCourses(coursesData.map((c) => ({
        ...c,
        creator_name: profileMap[c.user_id] || "Instructor",
        module_count: moduleCountMap[c.id] || 0,
        avg_rating: ratingMap[c.id] ? ratingMap[c.id].sum / ratingMap[c.id].count : 0,
        review_count: ratingMap[c.id]?.count || 0,
      })));
    }
    setLoading(false);
  };

  const categories = ["All", ...new Set(courses.map((c) => c.category))];
  const filtered = courses.filter((c) => {
    const matchSearch = c.title.toLowerCase().includes(search.toLowerCase()) || c.description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = selectedCategory === "All" || c.category === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-foreground">
              <GraduationCap className="h-8 w-8 text-primary" /> Courses
            </h1>
            <p className="text-muted-foreground mt-1">Learn from expert instructors and earn certificates</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/my-learning" className="text-sm text-primary hover:underline font-medium">My Learning →</Link>
            <Link to="/verify-certificate" className="text-sm text-muted-foreground hover:text-foreground">Verify Certificate</Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${selectedCategory === cat ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card animate-pulse">
                <div className="aspect-video bg-muted rounded-t-xl" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-3 text-muted-foreground">No courses found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((course) => (
              <Link key={course.id} to={`/courses/${course.id}`}
                className="group rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5">
                <div className="aspect-video bg-muted relative overflow-hidden">
                  {course.thumbnail_url ? (
                    <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><BookOpen className="h-10 w-10 text-muted-foreground" /></div>
                  )}
                  {course.is_free ? (
                    <Badge className="absolute top-2 right-2 bg-emerald-500 text-white border-0">Free</Badge>
                  ) : (
                    <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground border-0">${course.price}</Badge>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">{course.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{course.creator_name}</p>
                  <div className="flex items-center gap-3 mt-2">
                    {course.avg_rating > 0 && (
                      <span className="flex items-center gap-1 text-xs text-amber-500">
                        <Star className="h-3 w-3 fill-amber-500" /> {course.avg_rating.toFixed(1)} ({course.review_count})
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <BookOpen className="h-3 w-3" /> {course.module_count} lessons
                    </span>
                  </div>
                  {course.enrollment_limit && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" /> {(course.enrolled_count || 0)}/{course.enrollment_limit} enrolled
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Courses;
