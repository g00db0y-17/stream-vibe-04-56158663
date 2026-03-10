import { useState, useEffect } from "react";
import { Save, Lock, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const StudioSettings = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState({ display_name: "", bio: "", avatar_url: "", banner_url: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setProfile({
          display_name: data.display_name || "",
          bio: data.bio || "",
          avatar_url: data.avatar_url || "",
          banner_url: (data as any).banner_url || "",
        });
      }
    });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: profile.display_name,
        bio: profile.bio,
        avatar_url: profile.avatar_url,
        banner_url: profile.banner_url,
      } as any)
      .eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error("Failed to save");
    else toast.success("Profile updated!");
  };

  const uploadFile = async (file: File, bucket: string) => {
    if (!user) return "";
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) { toast.error("Upload failed"); return ""; }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadFile(file, "thumbnails");
    if (url) setProfile({ ...profile, avatar_url: url });
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadFile(file, "thumbnails");
    if (url) setProfile({ ...profile, banner_url: url });
  };

  return (
    <div className="max-w-2xl">
      <h1 className="font-heading text-2xl font-bold text-foreground">Channel Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Customize your channel profile</p>

      <div className="mt-6 space-y-6">
        {/* Avatar */}
        <div>
          <label className="text-sm font-medium text-foreground">Profile Picture</label>
          <div className="mt-2 flex items-center gap-4">
            <div className="h-20 w-20 overflow-hidden rounded-full bg-secondary">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-primary text-xl font-bold text-primary-foreground">
                  {(profile.display_name || "U")[0].toUpperCase()}
                </div>
              )}
            </div>
            <label className="cursor-pointer rounded-full bg-secondary px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
              Change
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Banner */}
        <div>
          <label className="text-sm font-medium text-foreground">Banner Image</label>
          <div className="mt-2">
            <div className="h-32 w-full overflow-hidden rounded-xl bg-secondary">
              {profile.banner_url && <img src={profile.banner_url} alt="Banner" className="h-full w-full object-cover" />}
            </div>
            <label className="mt-2 inline-block cursor-pointer rounded-full bg-secondary px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
              Upload Banner
              <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="text-sm font-medium text-foreground">Display Name</label>
          <input
            value={profile.display_name}
            onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="text-sm font-medium text-foreground">Bio</label>
          <textarea
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            rows={4}
            className="mt-1 w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
};

export default StudioSettings;
