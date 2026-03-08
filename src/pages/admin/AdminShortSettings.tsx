import { useState } from "react";
import { Save, Zap } from "lucide-react";
import { toast } from "sonner";

const AdminShortSettings = () => {
  const [config, setConfig] = useState({
    maxDuration: "60",
    minDuration: "5",
    maxFileSize: "500",
    autoLoop: true,
    showLikes: true,
    showComments: true,
    showShare: true,
    allowDownload: false,
    feedAlgorithm: "chronological",
    shortsPerPage: "10",
  });

  const Toggle = ({ label, description, checked, onChange }: any) => (
    <div className="flex items-center justify-between border-b border-border py-4">
      <div><p className="text-sm font-bold text-foreground">{label}</p><p className="text-xs text-muted-foreground">{description}</p></div>
      <button onClick={onChange} className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-primary" : "bg-destructive"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Shorts Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Configure max duration, upload limits and shorts feed</p>
      <div className="mt-6 space-y-6">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4"><Zap className="h-5 w-5 text-primary" /><h2 className="font-heading text-lg font-semibold text-foreground">Upload Limits</h2></div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[{ label: "Max Duration (sec)", key: "maxDuration" }, { label: "Min Duration (sec)", key: "minDuration" }, { label: "Max File Size (MB)", key: "maxFileSize" }].map((f) => (
              <div key={f.key}><label className="text-sm font-medium text-foreground">{f.label}</label>
                <input type="number" value={(config as any)[f.key]} onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })} className="mt-1 w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground focus:outline-none" /></div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Display Settings</h2>
          <Toggle label="Auto Loop" description="Auto-loop shorts playback" checked={config.autoLoop} onChange={() => setConfig({ ...config, autoLoop: !config.autoLoop })} />
          <Toggle label="Show Likes" description="Display like count" checked={config.showLikes} onChange={() => setConfig({ ...config, showLikes: !config.showLikes })} />
          <Toggle label="Show Comments" description="Enable comments on shorts" checked={config.showComments} onChange={() => setConfig({ ...config, showComments: !config.showComments })} />
          <Toggle label="Show Share" description="Show share button" checked={config.showShare} onChange={() => setConfig({ ...config, showShare: !config.showShare })} />
          <Toggle label="Allow Download" description="Let users download shorts" checked={config.allowDownload} onChange={() => setConfig({ ...config, allowDownload: !config.allowDownload })} />
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Feed Algorithm</h2>
          <select value={config.feedAlgorithm} onChange={(e) => setConfig({ ...config, feedAlgorithm: e.target.value })} className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground focus:outline-none">
            <option value="chronological">Chronological (Newest First)</option>
            <option value="popular">Popular (Most Views)</option>
            <option value="trending">Trending</option>
            <option value="random">Random</option>
          </select>
        </div>
        <button onClick={() => toast.success("Shorts settings saved!")} className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
          <Save className="h-4 w-4" /> Save Changes
        </button>
      </div>
    </div>
  );
};
export default AdminShortSettings;
