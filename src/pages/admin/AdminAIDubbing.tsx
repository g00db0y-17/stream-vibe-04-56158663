import { useState, useEffect } from "react";
import { Languages, Save, TestTube, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "bn", name: "Bengali (বাংলা)", flag: "🇧🇩" },
  { code: "hi", name: "Hindi (हिन्दी)", flag: "🇮🇳" },
  { code: "es", name: "Spanish (Español)", flag: "🇪🇸" },
  { code: "fr", name: "French (Français)", flag: "🇫🇷" },
  { code: "ar", name: "Arabic (العربية)", flag: "🇸🇦" },
  { code: "zh", name: "Chinese (中文)", flag: "🇨🇳" },
  { code: "ja", name: "Japanese (日本語)", flag: "🇯🇵" },
  { code: "ko", name: "Korean (한국어)", flag: "🇰🇷" },
  { code: "de", name: "German (Deutsch)", flag: "🇩🇪" },
  { code: "pt", name: "Portuguese (Português)", flag: "🇧🇷" },
  { code: "ru", name: "Russian (Русский)", flag: "🇷🇺" },
];

const AdminAIDubbing = () => {
  const [enabled, setEnabled] = useState(false);
  const [enabledLangs, setEnabledLangs] = useState<string[]>(SUPPORTED_LANGUAGES.map(l => l.code));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [testLang, setTestLang] = useState("bn");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("platform_settings")
      .select("key, value")
      .in("key", ["ai_dubbing_enabled", "ai_dubbing_languages"]);

    if (data) {
      for (const row of data) {
        if (row.key === "ai_dubbing_enabled") setEnabled(row.value === "true");
        if (row.key === "ai_dubbing_languages") {
          try { setEnabledLangs(JSON.parse(row.value)); } catch {}
        }
      }
    }
    setLoading(false);
  };

  const saveSettings = async () => {
    setSaving(true);
    const upserts = [
      { key: "ai_dubbing_enabled", value: String(enabled) },
      { key: "ai_dubbing_languages", value: JSON.stringify(enabledLangs) },
    ];
    for (const u of upserts) {
      await supabase.from("platform_settings").upsert(u, { onConflict: "key" });
    }
    toast.success("AI Dubbing settings saved!");
    setSaving(false);
  };

  const toggleLang = (code: string) => {
    setEnabledLangs(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const testDubbing = async () => {
    setTesting(true);
    setTestResult("");
    try {
      const { data, error } = await supabase.functions.invoke("ai-dubbing", {
        body: { text: "Welcome to our video platform! Enjoy unlimited streaming.", targetLang: testLang },
      });
      if (error) throw error;
      setTestResult(data.translatedText || "No result");
      toast.success("Test successful!");
    } catch (e: any) {
      toast.error(e.message || "Test failed");
      setTestResult("Error: " + (e.message || "Unknown"));
    }
    setTesting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Languages className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Dubbing Management</h1>
            <p className="text-sm text-muted-foreground">Configure AI-powered video translation and dubbing</p>
          </div>
        </div>
        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
      </div>

      {/* Enable/Disable */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Enable AI Dubbing</h2>
            <p className="text-xs text-muted-foreground mt-1">When enabled, users can translate video titles and descriptions into other languages</p>
          </div>
          <button
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${enabled ? "bg-primary" : "bg-muted"}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </div>
      </div>

      {/* Supported Languages */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground mb-3">Supported Languages</h2>
        <p className="text-xs text-muted-foreground mb-4">Select which languages are available for AI dubbing</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {SUPPORTED_LANGUAGES.map(lang => (
            <button
              key={lang.code}
              onClick={() => toggleLang(lang.code)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                enabledLangs.includes(lang.code)
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              <span className="text-lg">{lang.flag}</span>
              <span className="font-medium text-xs">{lang.name}</span>
              {enabledLangs.includes(lang.code) && <CheckCircle className="h-3.5 w-3.5 text-primary ml-auto" />}
            </button>
          ))}
        </div>
      </div>

      {/* Test Dubbing */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground mb-3">Test AI Dubbing</h2>
        <p className="text-xs text-muted-foreground mb-4">Send a test translation to verify the AI dubbing service is working</p>
        <div className="flex items-center gap-3 mb-3">
          <select
            value={testLang}
            onChange={(e) => setTestLang(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
          >
            {SUPPORTED_LANGUAGES.filter(l => l.code !== "en").map(l => (
              <option key={l.code} value={l.code}>{l.flag} {l.name}</option>
            ))}
          </select>
          <button
            onClick={testDubbing}
            disabled={testing}
            className="flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
            Test Now
          </button>
        </div>
        <p className="text-xs text-muted-foreground mb-1">Input: "Welcome to our video platform! Enjoy unlimited streaming."</p>
        {testResult && (
          <div className="mt-2 rounded-lg bg-muted/50 p-3 text-sm text-foreground">
            <span className="font-semibold text-xs text-primary">Result:</span>
            <p className="mt-1">{testResult}</p>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="rounded-xl border border-border bg-muted/30 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-2">How AI Dubbing Works</h3>
        <ul className="space-y-1.5 text-xs text-muted-foreground">
          <li>• Uses AI to translate video titles and descriptions in real-time</li>
          <li>• Translations are cached per session to reduce API usage</li>
          <li>• Users select their preferred language from the video player</li>
          <li>• Supports 12 languages including Bengali, Hindi, Arabic, Chinese, and more</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminAIDubbing;
