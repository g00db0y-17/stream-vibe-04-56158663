import { useState, useCallback } from "react";
import { Languages, Volume2, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface LanguageDubbingProps {
  enabled: boolean;
  videoTitle?: string;
  videoDescription?: string;
  onDubbedText?: (text: string, lang: string) => void;
}

const LANGUAGES = [
  { code: "original", label: "Original", flag: "🎬" },
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "bn", label: "বাংলা", flag: "🇧🇩" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "zh", label: "中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "pt", label: "Português", flag: "🇧🇷" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
];

const LanguageDubbing = ({ enabled, videoTitle, videoDescription, onDubbedText }: LanguageDubbingProps) => {
  const [showPanel, setShowPanel] = useState(false);
  const [selected, setSelected] = useState("original");
  const [loading, setLoading] = useState(false);
  const [translatedCache, setTranslatedCache] = useState<Record<string, string>>({});

  if (!enabled) return null;

  const handleSelect = useCallback(async (code: string) => {
    if (code === "original") {
      setSelected("original");
      onDubbedText?.("", "original");
      setShowPanel(false);
      return;
    }

    // Check cache
    if (translatedCache[code]) {
      setSelected(code);
      onDubbedText?.(translatedCache[code], code);
      setShowPanel(false);
      return;
    }

    const textToTranslate = videoDescription || videoTitle || "";
    if (!textToTranslate.trim()) {
      toast.error("No content available to dub");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-dubbing", {
        body: { text: textToTranslate, targetLang: code },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        setLoading(false);
        return;
      }

      const translated = data?.translatedText || "";
      setTranslatedCache((prev) => ({ ...prev, [code]: translated }));
      setSelected(code);
      onDubbedText?.(translated, code);
      toast.success(`${LANGUAGES.find((l) => l.code === code)?.label} ডাবিং প্রস্তুত!`);
    } catch (err: any) {
      console.error("Dubbing error:", err);
      toast.error("ডাবিং করতে সমস্যা হয়েছে");
    }
    setLoading(false);
    setShowPanel(false);
  }, [videoTitle, videoDescription, translatedCache, onDubbedText]);

  const current = LANGUAGES.find((l) => l.code === selected);

  return (
    <div className="relative">
      <button
        onClick={() => setShowPanel(!showPanel)}
        className={cn(
          "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
          selected !== "original"
            ? "bg-primary/10 text-primary"
            : "bg-secondary text-foreground hover:bg-muted"
        )}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Languages className="h-3.5 w-3.5" />
        )}
        <span>
          {current?.flag} {current?.label || "Dubbing"}
        </span>
      </button>

      {showPanel && (
        <div className="absolute bottom-full mb-2 right-0 w-56 max-h-64 overflow-y-auto scrollbar-hide rounded-xl bg-card/95 backdrop-blur-md p-2 shadow-2xl z-50">
          <p className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase">
            AI ডাবিং ভাষা
          </p>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              disabled={loading}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                selected === lang.code
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-foreground hover:bg-secondary",
                loading && "opacity-50 cursor-not-allowed"
              )}
            >
              <span>{lang.flag}</span>
              <span className="text-xs">{lang.label}</span>
              {selected === lang.code && (
                <CheckCircle2 className="h-3.5 w-3.5 ml-auto text-primary" />
              )}
              {translatedCache[lang.code] && selected !== lang.code && (
                <span className="ml-auto text-[10px] text-muted-foreground">cached</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageDubbing;
