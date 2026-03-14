import { useState, useEffect } from "react";
import { Settings, Globe, Shield, Key, Save, Upload, Play, Mail, Users, Radio, Clock, ChevronRight, Info, Server } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const settingsSections = [
  { id: "general", label: "General Configuration", icon: Settings },
  { id: "website", label: "Website Information", icon: Info },
  { id: "upload", label: "Import & Upload Configuration", icon: Upload },
  { id: "player", label: "Video & Player Settings", icon: Play },
  { id: "email", label: "E-mail Setup", icon: Mail },
  { id: "social", label: "Social Login Settings", icon: Users },
  { id: "live", label: "Setup Live Streaming", icon: Radio },
  { id: "cron", label: "CronJob Settings", icon: Clock },
  { id: "secret", label: "Secret Code & Security", icon: Key },
  { id: "moderation", label: "Moderation & Copyright", icon: Shield },
  { id: "server", label: "Server & Performance", icon: Server },
];

const AdminSettings = () => {
  const [activeSection, setActiveSection] = useState("general");
  const [secretCode, setSecretCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // All settings state
  const [config, setConfig] = useState({
    platformName: "StreamVault",
    platformDescription: "A modern video streaming platform",
    platformUrl: "https://streamvault.com",
    contactEmail: "admin@streamvault.com",
    maxUploadSize: "10000",
    allowedFormats: "mp4,webm,mov",
    maxThumbnailSize: "5",
    autoPublish: true,
    requireThumbnail: false,
    defaultPlayerAutoplay: true,
    defaultPlayerQuality: "720p",
    playerTheme: "dark",
    showRelatedVideos: true,
    smtpHost: "",
    smtpPort: "587",
    smtpUser: "",
    smtpFrom: "noreply@streamvault.com",
    googleLoginEnabled: false,
    facebookLoginEnabled: false,
    githubLoginEnabled: false,
    liveStreamingEnabled: false,
    maxStreamDuration: "180",
    cronEnabled: false,
    cronInterval: "60",
    copyrightStrikesBeforeBan: "3",
    autoDetectCopyright: false,
    contentModerationAI: false,
    commentModeration: false,
    adsEnabled: true,
    maintenanceMode: false,
    cacheEnabled: true,
    cacheDuration: "3600",
    rateLimitRequests: "100",
    rateLimitWindow: "60",
    // General Configuration
    switchAccount: true,
    switchAccountCount: "3",
    developerMode: false,
    developersApi: true,
    seoLinks: false,
    historySystem: true,
    popularChannels: true,
    articleSystem: true,
    showArticlesHome: true,
    agePopup: false,
    ageBlockTime: "1",
    languageModal: false,
    defaultLanguage: "English",
    reportCopyright: true,
    playlistSubscription: true,
    createPostSystem: true,
    favouriteCategory: "",
    videoPaginationLimit: "20",
    censoredWords: "spam,abuse",
    dateFormat: "dd mmmm yyyy",
    // Login & Registration
    userRegistration: true,
    accountValidation: false,
    autoUsername: false,
    twoFactorAuth: true,
    passwordComplexity: false,
    rememberDevice: true,
    recaptcha: false,
    recaptchaKey: "",
    preventBadLogin: false,
    loginLimit: "4",
    lockoutTime: "10",
    // User Configuration
    deleteUserAccount: true,
    userVerificationBadge: true,
    userBlockSystem: true,
    paidSubscribers: true,
    paidSubscribersCommission: "2",
    donationSystem: true,
    userInviteSystem: false,
    inviteLinksLimit: "10",
    inviteLinksWithin: "1 Month",
    // Website Information
    siteTitle: "StreamVault - The Ultimate Video Sharing Platform",
    siteName: "StreamVault",
    siteKeywords: "streamvault,sharevideo,share,upload,videos",
    siteDescription: "StreamVault is a modern video sharing platform, the best way to share and watch videos!",
    // Features API Keys & Information
    googleAnalyticsCode: "",
    googleVignetteCode: "",
    extremeIpLookupKey: "",
    // Point System Settings
    pointSystem: true,
    pointWithdrawal: false,
    dollarToPoint: "100",
    pointsCommenting: "10",
    pointsLiking: "5",
    pointsDisliking: "2",
    pointsWatching: "2",
    pointsUploading: "20",
    freeUsersDailyLimit: "1000",
    proMembersDailyLimit: "2000",
    pointsAdMob: "10",
    // Logo Overlay
    logoOverlayEnabled: false,
    logoOverlayUrl: "",
    logoOverlayPosition: "bottom-right",
    logoOverlaySize: "48",
    logoOverlayOpacity: "60",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("platform_settings").select("*");
      if (data) {
        const map: Record<string, string> = {};
        data.forEach((s) => { map[s.key] = s.value; });
        if (map.monetization_secret_code) setSecretCode(map.monetization_secret_code);
        // Load saved settings
        if (map.platform_name) setConfig((prev) => ({ ...prev, platformName: map.platform_name }));
        if (map.platform_description) setConfig((prev) => ({ ...prev, platformDescription: map.platform_description }));
        if (map.max_upload_size) setConfig((prev) => ({ ...prev, maxUploadSize: map.max_upload_size }));
        if (map.copyright_strikes_before_ban) setConfig((prev) => ({ ...prev, copyrightStrikesBeforeBan: map.copyright_strikes_before_ban }));
        if (map.auto_detect_copyright) setConfig((prev) => ({ ...prev, autoDetectCopyright: map.auto_detect_copyright === "true" }));
        if (map.content_moderation_ai) setConfig((prev) => ({ ...prev, contentModerationAI: map.content_moderation_ai === "true" }));
        if (map.comment_moderation) setConfig((prev) => ({ ...prev, commentModeration: map.comment_moderation === "true" }));
        // Logo overlay
        if (map.logo_overlay_enabled) setConfig((prev) => ({ ...prev, logoOverlayEnabled: map.logo_overlay_enabled === "true" }));
        if (map.logo_overlay_url) setConfig((prev) => ({ ...prev, logoOverlayUrl: map.logo_overlay_url }));
        if (map.logo_overlay_position) setConfig((prev) => ({ ...prev, logoOverlayPosition: map.logo_overlay_position }));
        if (map.logo_overlay_size) setConfig((prev) => ({ ...prev, logoOverlaySize: map.logo_overlay_size }));
        if (map.logo_overlay_opacity) setConfig((prev) => ({ ...prev, logoOverlayOpacity: map.logo_overlay_opacity }));
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const saveSetting = async (key: string, value: string) => {
    setSaving(true);
    await supabase.from("platform_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() } as any, { onConflict: "key" });
    setSaving(false);
    toast.success("Setting saved!");
  };

  const saveSecretCode = async () => {
    await saveSetting("monetization_secret_code", secretCode);
  };

  const saveModerationSettings = async () => {
    const strikes = Number(config.copyrightStrikesBeforeBan);
    if (!Number.isFinite(strikes) || strikes < 1 || strikes > 10) {
      toast.error("Strikes count 1 থেকে 10 এর মধ্যে দিন");
      return;
    }

    setSaving(true);
    const { error } = await supabase.from("platform_settings").upsert([
      { key: "copyright_strikes_before_ban", value: String(strikes), updated_at: new Date().toISOString() },
      { key: "auto_detect_copyright", value: String(config.autoDetectCopyright), updated_at: new Date().toISOString() },
      { key: "content_moderation_ai", value: String(config.contentModerationAI), updated_at: new Date().toISOString() },
      { key: "comment_moderation", value: String(config.commentModeration), updated_at: new Date().toISOString() },
    ] as any, { onConflict: "key" });
    setSaving(false);

    if (error) {
      toast.error("Save failed");
      return;
    }

    toast.success("Moderation settings saved!");
  };

  const savePlayerSettings = async () => {
    setSaving(true);
    await supabase.from("platform_settings").upsert([
      { key: "logo_overlay_enabled", value: String(config.logoOverlayEnabled), updated_at: new Date().toISOString() },
      { key: "logo_overlay_url", value: config.logoOverlayUrl, updated_at: new Date().toISOString() },
      { key: "logo_overlay_position", value: config.logoOverlayPosition, updated_at: new Date().toISOString() },
      { key: "logo_overlay_size", value: config.logoOverlaySize, updated_at: new Date().toISOString() },
      { key: "logo_overlay_opacity", value: config.logoOverlayOpacity, updated_at: new Date().toISOString() },
    ] as any, { onConflict: "key" });
    setSaving(false);
    toast.success("Player & Logo overlay settings saved!");
  };

  const InputField = ({ label, value, onChange, type = "text", placeholder = "", description = "" }: any) => (
    <div>
      <label className="text-sm font-medium text-foreground">{label}</label>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </div>
  );

  const ToggleField = ({ label, description, checked, onChange }: any) => (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-0">
      <div>
        <p className="text-sm font-semibold text-foreground inline-block rounded bg-secondary px-2 py-0.5">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </div>
      <button
        onClick={onChange}
        className={`relative flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-destructive"}`}
      >
        <span className={`absolute flex h-6 w-6 items-center justify-center rounded-full bg-background text-xs font-bold transition-all ${checked ? "left-[30px]" : "left-1"}`}>
          {checked ? "✓" : "✕"}
        </span>
      </button>
    </div>
  );

  const renderSection = () => {
    switch (activeSection) {
      case "general":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - General Configuration */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-heading text-lg font-bold text-foreground mb-4">General Configuration</h3>
              <ToggleField label="Switch Account" description="Allow users to switch account."
                checked={config.switchAccount}
                onChange={() => setConfig({ ...config, switchAccount: !config.switchAccount })} />
              <div className="py-4 border-b border-border">
                <label className="text-sm font-semibold text-foreground inline-block rounded bg-secondary px-2 py-0.5">Switch Account Counts</label>
                <input type="number" value={config.switchAccountCount}
                  onChange={(e) => setConfig({ ...config, switchAccountCount: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                <p className="text-xs text-muted-foreground mt-1">Switch Account Counts</p>
              </div>
              <ToggleField label="Developer Mode" description="Turn on error reporting so developer can see errors."
                checked={config.developerMode}
                onChange={() => setConfig({ ...config, developerMode: !config.developerMode })} />
              <ToggleField label="History System" description="Users will be able to view their watched videos."
                checked={config.historySystem}
                onChange={() => setConfig({ ...config, historySystem: !config.historySystem })} />
              <ToggleField label="Popular Channels" description="Show popular channels ranked by most subscribers."
                checked={config.popularChannels}
                onChange={() => setConfig({ ...config, popularChannels: !config.popularChannels })} />
              <ToggleField label="Article System" description="Create articles in blog section."
                checked={config.articleSystem}
                onChange={() => setConfig({ ...config, articleSystem: !config.articleSystem })} />
              <ToggleField label="Show Articles In Home Page" description="Articles will be seen in home page."
                checked={config.showArticlesHome}
                onChange={() => setConfig({ ...config, showArticlesHome: !config.showArticlesHome })} />
              <ToggleField label="+18 Pop-up" description="Show +18 Pop-up when user access the site."
                checked={config.agePopup}
                onChange={() => setConfig({ ...config, agePopup: !config.agePopup })} />
              {config.agePopup && (
                <div className="py-4 border-b border-border">
                  <label className="text-sm font-semibold text-foreground">+18 Block Time</label>
                  <input type="number" value={config.ageBlockTime}
                    onChange={(e) => setConfig({ ...config, ageBlockTime: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  <p className="text-xs text-muted-foreground mt-1">Set the amount of hours to block a user which isn't above 18 years old.</p>
                </div>
              )}
              <ToggleField label="Language Modal" description="Show language modal when user access the site."
                checked={config.languageModal}
                onChange={() => setConfig({ ...config, languageModal: !config.languageModal })} />
              {config.languageModal && (
                <div className="py-4 border-b border-border">
                  <label className="text-sm font-semibold text-foreground">Default Language</label>
                  <p className="text-xs text-muted-foreground">Choose the site default language.</p>
                  <select value={config.defaultLanguage}
                    onChange={(e) => setConfig({ ...config, defaultLanguage: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                    <option value="English">English</option>
                    <option value="Bangla">বাংলা</option>
                    <option value="Hindi">हिन्दी</option>
                    <option value="Arabic">العربية</option>
                    <option value="Spanish">Español</option>
                  </select>
                </div>
              )}
              <ToggleField label="Report Copyright" description="Allow users to create copyright takedown requests."
                checked={config.reportCopyright}
                onChange={() => setConfig({ ...config, reportCopyright: !config.reportCopyright })} />
              <ToggleField label="Playlist Subscription" description="Allow users to subscribe to playlists."
                checked={config.playlistSubscription}
                onChange={() => setConfig({ ...config, playlistSubscription: !config.playlistSubscription })} />
              <ToggleField label="Create Post System" description="Allow users to create post under channel page."
                checked={config.createPostSystem}
                onChange={() => setConfig({ ...config, createPostSystem: !config.createPostSystem })} />
              <div className="py-4 border-b border-border">
                <label className="text-sm font-semibold text-foreground">Favourite category</label>
                <select value={config.favouriteCategory}
                  onChange={(e) => setConfig({ ...config, favouriteCategory: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                  <option value="">Select</option>
                  <option value="gaming">Gaming</option>
                  <option value="music">Music</option>
                  <option value="education">Education</option>
                  <option value="entertainment">Entertainment</option>
                  <option value="news">News</option>
                  <option value="sports">Sports</option>
                  <option value="tech">Technology</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">Choose which categories you would like to see on your home page.</p>
              </div>
              <div className="py-4 border-b border-border">
                <label className="text-sm font-semibold text-foreground">Video Pagination Limit</label>
                <input type="number" value={config.videoPaginationLimit}
                  onChange={(e) => setConfig({ ...config, videoPaginationLimit: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                <p className="text-xs text-muted-foreground mt-1">Choose the limit of how many videos will show on each page.</p>
              </div>
              <div className="py-4 border-b border-border">
                <label className="text-sm font-semibold text-foreground">Censored Words</label>
                <input type="text" value={config.censoredWords}
                  onChange={(e) => setConfig({ ...config, censoredWords: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                <p className="text-xs text-muted-foreground mt-1">Set censored words, separated by a comma (,)</p>
              </div>
              <div className="py-4">
                <label className="text-sm font-semibold text-foreground inline-block rounded bg-secondary px-2 py-0.5">Date Format</label>
                <p className="text-xs text-muted-foreground mt-1">Set your site default date format.</p>
                <select value={config.dateFormat}
                  onChange={(e) => setConfig({ ...config, dateFormat: e.target.value })}
                  className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                  <option value="dd mmmm yyyy">dd mmmm yyyy</option>
                  <option value="mmmm dd yyyy">mmmm dd yyyy</option>
                  <option value="yyyy-mm-dd">yyyy-mm-dd</option>
                  <option value="dd/mm/yyyy">dd/mm/yyyy</option>
                  <option value="mm/dd/yyyy">mm/dd/yyyy</option>
                </select>
              </div>
            </div>

            {/* Right Column - Login & Registration */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-heading text-lg font-bold text-foreground mb-4">Login & Registration</h3>
              <ToggleField label="User Registration" description="Allow users to create accounts in your site."
                checked={config.userRegistration}
                onChange={() => setConfig({ ...config, userRegistration: !config.userRegistration })} />
              <ToggleField label="Account Validation" description="Send an activation link after registration."
                checked={config.accountValidation}
                onChange={() => setConfig({ ...config, accountValidation: !config.accountValidation })} />
              <ToggleField label="Auto Username On Register" description="Generate an auto username on sign up. Registration form will ask for user's first name and last name."
                checked={config.autoUsername}
                onChange={() => setConfig({ ...config, autoUsername: !config.autoUsername })} />
              <ToggleField label="Two-Factor Settings" description="Send confirmation code to email or SMS when user login."
                checked={config.twoFactorAuth}
                onChange={() => setConfig({ ...config, twoFactorAuth: !config.twoFactorAuth })} />
              <ToggleField label="Password Complexity System" description="The system will require a powerful password on sign up, including letters, numbers and special characters."
                checked={config.passwordComplexity}
                onChange={() => setConfig({ ...config, passwordComplexity: !config.passwordComplexity })} />
              <ToggleField label="Remember This Device" description="Remember this device in welcome page."
                checked={config.rememberDevice}
                onChange={() => setConfig({ ...config, rememberDevice: !config.rememberDevice })} />
              <ToggleField label="Recaptcha" description="Enable reCaptcha to prevent spam."
                checked={config.recaptcha}
                onChange={() => setConfig({ ...config, recaptcha: !config.recaptcha })} />
              {config.recaptcha && (
                <div className="py-4 border-b border-border">
                  <label className="text-sm font-semibold text-foreground">Recaptcha Key</label>
                  <input type="text" value={config.recaptchaKey}
                    onChange={(e) => setConfig({ ...config, recaptchaKey: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
              )}
              <ToggleField label="Prevent Bad Login Attempts" description="Enable this feature to track and stop brute-force attacks."
                checked={config.preventBadLogin}
                onChange={() => setConfig({ ...config, preventBadLogin: !config.preventBadLogin })} />
              {config.preventBadLogin && (
                <div className="py-4 border-b border-border space-y-3">
                  <div>
                    <label className="text-sm font-semibold text-foreground">Login Limit</label>
                    <input type="number" value={config.loginLimit}
                      onChange={(e) => setConfig({ ...config, loginLimit: e.target.value })}
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                    <p className="text-xs text-muted-foreground mt-1">How many times a user can try to login before a lockout?</p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Lockout Time (In Minutes)</label>
                    <input type="number" value={config.lockoutTime}
                      onChange={(e) => setConfig({ ...config, lockoutTime: e.target.value })}
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                    <p className="text-xs text-muted-foreground mt-1">For how long should the user stay locked out?</p>
                  </div>
                </div>
              )}

              {/* User Configuration sub-section */}
              <h3 className="font-heading text-lg font-bold text-foreground mt-6 mb-4 pt-4 border-t border-border">User Configuration</h3>
              <ToggleField label="Delete User Account" description="Allow users to delete their accounts."
                checked={config.deleteUserAccount}
                onChange={() => setConfig({ ...config, deleteUserAccount: !config.deleteUserAccount })} />
              <ToggleField label="User Verification Badge" description="Adding verification badge to users."
                checked={config.userVerificationBadge}
                onChange={() => setConfig({ ...config, userVerificationBadge: !config.userVerificationBadge })} />
              <ToggleField label="User Block System" description="Allow users to block each other."
                checked={config.userBlockSystem}
                onChange={() => setConfig({ ...config, userBlockSystem: !config.userBlockSystem })} />
              <ToggleField label="Paid Subscribers" description="Users should pay to subscribe to a channel."
                checked={config.paidSubscribers}
                onChange={() => setConfig({ ...config, paidSubscribers: !config.paidSubscribers })} />
              {config.paidSubscribers && (
                <div className="py-4 border-b border-border">
                  <label className="text-sm font-semibold text-foreground">Commission</label>
                  <input type="number" value={config.paidSubscribersCommission}
                    onChange={(e) => setConfig({ ...config, paidSubscribersCommission: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  <p className="text-xs text-muted-foreground mt-1">Your percentage cut from paid subscribers (Leave it 0 if you don't want to get any commissions.)</p>
                </div>
              )}
              <ToggleField label="Donation System" description="Allow users to donate to channels."
                checked={config.donationSystem}
                onChange={() => setConfig({ ...config, donationSystem: !config.donationSystem })} />
              <ToggleField label="User Invite System" description="Allow users to invite other users to your site."
                checked={config.userInviteSystem}
                onChange={() => setConfig({ ...config, userInviteSystem: !config.userInviteSystem })} />
              {config.userInviteSystem && (
                <div className="py-4 border-b border-border space-y-3">
                  <div>
                    <label className="text-sm font-semibold text-foreground">How many links can a user generate?</label>
                    <input type="number" value={config.inviteLinksLimit}
                      onChange={(e) => setConfig({ ...config, inviteLinksLimit: e.target.value })}
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">User can generate X links within?</label>
                    <select value={config.inviteLinksWithin}
                      onChange={(e) => setConfig({ ...config, inviteLinksWithin: e.target.value })}
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                      <option value="1 Week">1 Week</option>
                      <option value="1 Month">1 Month</option>
                      <option value="3 Months">3 Months</option>
                      <option value="6 Months">6 Months</option>
                      <option value="1 Year">1 Year</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <button onClick={() => saveSetting("platform_name", config.platformName)}
                className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                <Save className="h-4 w-4" /> Save Changes
              </button>
            </div>
          </div>
        );

      case "website":
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Website Information */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-heading text-lg font-bold text-foreground mb-4">Website Information</h3>
              <div className="space-y-5">
                <div>
                  <label className="text-sm font-semibold text-foreground">Site Title</label>
                  <input type="text" value={config.siteTitle}
                    onChange={(e) => setConfig({ ...config, siteTitle: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  <p className="text-xs text-muted-foreground mt-1">Your website general title, it will appear on Google and on your browser tab.</p>
                </div>
                <div className="border-t border-border pt-4">
                  <label className="text-sm font-semibold text-foreground">Site Name</label>
                  <input type="text" value={config.siteName}
                    onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  <p className="text-xs text-muted-foreground mt-1">Your website name, it will appear on website's footer and E-mails.</p>
                </div>
                <div className="border-t border-border pt-4">
                  <label className="text-sm font-semibold text-foreground">Site Keywords</label>
                  <input type="text" value={config.siteKeywords}
                    onChange={(e) => setConfig({ ...config, siteKeywords: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                  <p className="text-xs text-muted-foreground mt-1">Your website's keyword, used mostly for SEO and search engines.</p>
                </div>
                <div className="border-t border-border pt-4">
                  <label className="text-sm font-semibold text-foreground">Site Description</label>
                  <textarea rows={4} value={config.siteDescription}
                    onChange={(e) => setConfig({ ...config, siteDescription: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" />
                  <p className="text-xs text-muted-foreground mt-1">Your website's description, used mostly for SEO and search engines, Max of 100 characters is recommended.</p>
                </div>
                <div className="border-t border-border pt-4">
                  <label className="text-sm font-semibold text-foreground">Website URL</label>
                  <input type="text" value={config.platformUrl}
                    onChange={(e) => setConfig({ ...config, platformUrl: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
              </div>
            </div>

            {/* Right: Features API Keys & Point System */}
            <div className="space-y-6">
              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Features API Keys & Information</h3>
                <div className="space-y-5">
                  <div>
                    <label className="text-sm font-semibold text-foreground">Google Analytics Code / Custom HTML Code</label>
                    <textarea rows={4} value={config.googleAnalyticsCode}
                      onChange={(e) => setConfig({ ...config, googleAnalyticsCode: e.target.value })}
                      placeholder="Paste your Google Analytics or custom HTML code here..."
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Google vignette code</label>
                    <textarea rows={3} value={config.googleVignetteCode}
                      onChange={(e) => setConfig({ ...config, googleVignetteCode: e.target.value })}
                      placeholder="Paste your Google vignette ad code here..."
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-y" />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-foreground">Extreme IP Lookup Key</label>
                    <input type="text" value={config.extremeIpLookupKey}
                      onChange={(e) => setConfig({ ...config, extremeIpLookupKey: e.target.value })}
                      className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                    <p className="text-xs text-primary mt-1">Extreme IP Lookup Key to get user continent for geo blocking.</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Point System Settings</h3>
                <ToggleField label="Point System" description="Gives the ability for users to earn points from liking, sharing, commenting and posting."
                  checked={config.pointSystem}
                  onChange={() => setConfig({ ...config, pointSystem: !config.pointSystem })} />
                {config.pointSystem && (
                  <div className="space-y-4 mt-4">
                    <ToggleField label="Allow user to withdrawal earned points as currency?" description="Allow users to transfer earned points into money and withdrawal."
                      checked={config.pointWithdrawal}
                      onChange={() => setConfig({ ...config, pointWithdrawal: !config.pointWithdrawal })} />
                    <div>
                      <label className="text-sm font-bold text-foreground">$1.00 = ? Point</label>
                      <input type="number" value={config.dollarToPoint}
                        onChange={(e) => setConfig({ ...config, dollarToPoint: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How much does 1 dollar equal in points?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Commenting on Videos</label>
                      <input type="number" value={config.pointsCommenting}
                        onChange={(e) => setConfig({ ...config, pointsCommenting: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by creating comments?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Liking Videos</label>
                      <input type="number" value={config.pointsLiking}
                        onChange={(e) => setConfig({ ...config, pointsLiking: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by liking videos?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Disliking Videos</label>
                      <input type="number" value={config.pointsDisliking}
                        onChange={(e) => setConfig({ ...config, pointsDisliking: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by disliking videos?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Watching Videos</label>
                      <input type="number" value={config.pointsWatching}
                        onChange={(e) => setConfig({ ...config, pointsWatching: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by watching videos?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Uploading Videos</label>
                      <input type="number" value={config.pointsUploading}
                        onChange={(e) => setConfig({ ...config, pointsUploading: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by uploading videos?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Free Users Daily Limit</label>
                      <input type="number" value={config.freeUsersDailyLimit}
                        onChange={(e) => setConfig({ ...config, freeUsersDailyLimit: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">Maximum points a free user can earn per day.</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">Pro Members Daily Limit</label>
                      <input type="number" value={config.proMembersDailyLimit}
                        onChange={(e) => setConfig({ ...config, proMembersDailyLimit: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points can a pro user earn in a day?</p>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-foreground">AdMob</label>
                      <input type="number" value={config.pointsAdMob}
                        onChange={(e) => setConfig({ ...config, pointsAdMob: e.target.value })}
                        className="mt-2 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                      <p className="text-xs text-muted-foreground mt-1">How many points does a user earn by AdMob?</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              <button onClick={() => saveSetting("site_title", config.siteTitle)}
                className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                <Save className="h-4 w-4" /> Save Changes
              </button>
            </div>
          </div>
        );

      case "upload":
        return (
          <div className="space-y-5">
            <InputField label="Max Upload Size (MB)" value={config.maxUploadSize} type="number"
              onChange={(e: any) => setConfig({ ...config, maxUploadSize: e.target.value })}
              description="Maximum video file size in megabytes" />
            <InputField label="Allowed Formats" value={config.allowedFormats}
              onChange={(e: any) => setConfig({ ...config, allowedFormats: e.target.value })}
              description="Comma-separated list of allowed video formats" />
            <InputField label="Max Thumbnail Size (MB)" value={config.maxThumbnailSize} type="number"
              onChange={(e: any) => setConfig({ ...config, maxThumbnailSize: e.target.value })} />
            <ToggleField label="Auto-Publish Videos" description="Automatically publish after upload without review"
              checked={config.autoPublish}
              onChange={() => setConfig({ ...config, autoPublish: !config.autoPublish })} />
            <ToggleField label="Require Thumbnail" description="Force users to upload a thumbnail"
              checked={config.requireThumbnail}
              onChange={() => setConfig({ ...config, requireThumbnail: !config.requireThumbnail })} />
            <button onClick={() => saveSetting("max_upload_size", config.maxUploadSize)}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "player":
        return (
          <div className="space-y-5">
            <ToggleField label="Autoplay Videos" description="Automatically play videos when page loads"
              checked={config.defaultPlayerAutoplay}
              onChange={() => setConfig({ ...config, defaultPlayerAutoplay: !config.defaultPlayerAutoplay })} />
            <div>
              <label className="text-sm font-medium text-foreground">Default Quality</label>
              <select value={config.defaultPlayerQuality}
                onChange={(e) => setConfig({ ...config, defaultPlayerQuality: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                <option value="360p">360p</option>
                <option value="480p">480p</option>
                <option value="720p">720p (HD)</option>
                <option value="1080p">1080p (Full HD)</option>
                <option value="auto">Auto</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Player Theme</label>
              <select value={config.playerTheme}
                onChange={(e) => setConfig({ ...config, playerTheme: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="auto">Auto (System)</option>
              </select>
            </div>
            <ToggleField label="Show Related Videos" description="Display related videos sidebar"
              checked={config.showRelatedVideos}
              onChange={() => setConfig({ ...config, showRelatedVideos: !config.showRelatedVideos })} />

            {/* Logo Overlay Section */}
            <div className="rounded-xl border border-border bg-secondary/30 p-5 mt-6">
              <h4 className="font-heading text-base font-bold text-foreground mb-3">🎬 Video Logo Overlay</h4>
              <p className="text-xs text-muted-foreground mb-4">Display your site logo as a subtle overlay on the video player during playback.</p>

              <ToggleField label="Logo Overlay Enabled" description="Show the site logo on the video player"
                checked={config.logoOverlayEnabled}
                onChange={() => setConfig({ ...config, logoOverlayEnabled: !config.logoOverlayEnabled })} />

              {config.logoOverlayEnabled && (
                <div className="space-y-4 mt-2">
                  <div>
                    <label className="text-sm font-medium text-foreground">Logo URL</label>
                    <p className="text-xs text-muted-foreground">Enter the URL of your site logo image (PNG recommended for transparency)</p>
                    <input type="text" value={config.logoOverlayUrl}
                      onChange={(e) => setConfig({ ...config, logoOverlayUrl: e.target.value })}
                      placeholder="https://example.com/logo.png"
                      className="mt-1.5 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                    {config.logoOverlayUrl && (
                      <div className="mt-2 flex items-center gap-3 rounded-lg bg-secondary p-3">
                        <img src={config.logoOverlayUrl} alt="Logo preview" className="h-10 w-auto max-w-[120px] object-contain" 
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        <span className="text-xs text-muted-foreground">Logo Preview</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground">Logo Position</label>
                    <select value={config.logoOverlayPosition}
                      onChange={(e) => setConfig({ ...config, logoOverlayPosition: e.target.value })}
                      className="mt-1.5 w-full rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground">Logo Size ({config.logoOverlaySize}px)</label>
                    <input type="range" min={24} max={120} step={4} value={config.logoOverlaySize}
                      onChange={(e) => setConfig({ ...config, logoOverlaySize: e.target.value })}
                      className="mt-1.5 w-full accent-primary" />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>24px</span><span>120px</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground">Logo Opacity ({config.logoOverlayOpacity}%)</label>
                    <input type="range" min={10} max={100} step={5} value={config.logoOverlayOpacity}
                      onChange={(e) => setConfig({ ...config, logoOverlayOpacity: e.target.value })}
                      className="mt-1.5 w-full accent-primary" />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>10%</span><span>100%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button onClick={savePlayerSettings}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "email":
        return (
          <div className="space-y-5">
            <InputField label="SMTP Host" value={config.smtpHost} placeholder="smtp.gmail.com"
              onChange={(e: any) => setConfig({ ...config, smtpHost: e.target.value })} />
            <InputField label="SMTP Port" value={config.smtpPort}
              onChange={(e: any) => setConfig({ ...config, smtpPort: e.target.value })} />
            <InputField label="SMTP Username" value={config.smtpUser} placeholder="your-email@gmail.com"
              onChange={(e: any) => setConfig({ ...config, smtpUser: e.target.value })} />
            <InputField label="SMTP Password" value="" type="password" placeholder="••••••••"
              onChange={() => {}} description="Enter to update, leave blank to keep current" />
            <InputField label="From Email" value={config.smtpFrom}
              onChange={(e: any) => setConfig({ ...config, smtpFrom: e.target.value })} />
            <button className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "social":
        return (
          <div className="space-y-5">
            <ToggleField label="Google Login" description="Allow users to sign in with Google"
              checked={config.googleLoginEnabled}
              onChange={() => setConfig({ ...config, googleLoginEnabled: !config.googleLoginEnabled })} />
            {config.googleLoginEnabled && (
              <div className="ml-4 space-y-3 border-l-2 border-primary/30 pl-4">
                <InputField label="Google Client ID" value="" placeholder="Enter Google Client ID" onChange={() => {}} />
                <InputField label="Google Client Secret" value="" type="password" placeholder="Enter Google Client Secret" onChange={() => {}} />
              </div>
            )}
            <ToggleField label="Facebook Login" description="Allow users to sign in with Facebook"
              checked={config.facebookLoginEnabled}
              onChange={() => setConfig({ ...config, facebookLoginEnabled: !config.facebookLoginEnabled })} />
            <ToggleField label="GitHub Login" description="Allow users to sign in with GitHub"
              checked={config.githubLoginEnabled}
              onChange={() => setConfig({ ...config, githubLoginEnabled: !config.githubLoginEnabled })} />
            <button className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "live":
        return (
          <div className="space-y-5">
            <ToggleField label="Enable Live Streaming" description="Allow users to go live on the platform"
              checked={config.liveStreamingEnabled}
              onChange={() => setConfig({ ...config, liveStreamingEnabled: !config.liveStreamingEnabled })} />
            <InputField label="Max Stream Duration (minutes)" value={config.maxStreamDuration} type="number"
              onChange={(e: any) => setConfig({ ...config, maxStreamDuration: e.target.value })} />
            <div className="rounded-lg border border-border bg-secondary/50 p-4">
              <p className="text-sm font-medium text-foreground">RTMP Server URL</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">rtmp://stream.streamvault.com/live</p>
            </div>
            <button className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "cron":
        return (
          <div className="space-y-5">
            <ToggleField label="Enable CronJobs" description="Run scheduled tasks automatically"
              checked={config.cronEnabled}
              onChange={() => setConfig({ ...config, cronEnabled: !config.cronEnabled })} />
            <InputField label="Cron Interval (minutes)" value={config.cronInterval} type="number"
              onChange={(e: any) => setConfig({ ...config, cronInterval: e.target.value })}
              description="How often cron jobs run" />
            <div className="rounded-lg border border-border bg-secondary/50 p-4">
              <p className="text-sm font-medium text-foreground">Cron Tasks</p>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                <li>• Clean expired sessions</li>
                <li>• Update video view counts</li>
                <li>• Process pending payments</li>
                <li>• Generate analytics reports</li>
                <li>• Check copyright violations</li>
              </ul>
            </div>
            <button className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      case "secret":
        return (
          <div className="space-y-5">
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex items-center gap-3">
                <Key className="h-5 w-5 text-primary" />
                <h3 className="font-heading text-base font-bold text-foreground">Monetization Secret Code</h3>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                এই কোডটি creators দের দিতে হবে monetization activate করার জন্য।
              </p>
              <div className="mt-3 flex gap-2">
                <input value={secretCode} onChange={(e) => setSecretCode(e.target.value)}
                  placeholder="Enter secret code"
                  className="flex-1 rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                <button onClick={saveSecretCode} disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                  <Save className="h-4 w-4" /> {saving ? "..." : "Save"}
                </button>
              </div>
              {!loading && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Current: <span className="font-mono text-foreground">{secretCode}</span>
                </p>
              )}
            </div>
            <InputField label="JWT Secret" value="" type="password" placeholder="••••••••" onChange={() => {}}
              description="JSON Web Token secret for API authentication" />
            <InputField label="API Rate Limit (req/min)" value={config.rateLimitRequests} type="number"
              onChange={(e: any) => setConfig({ ...config, rateLimitRequests: e.target.value })} />
            <InputField label="Rate Limit Window (seconds)" value={config.rateLimitWindow} type="number"
              onChange={(e: any) => setConfig({ ...config, rateLimitWindow: e.target.value })} />
          </div>
        );

      case "moderation":
        return (
          <div className="space-y-5">
            <InputField label="Copyright Strikes Before Ban" value={config.copyrightStrikesBeforeBan} type="number"
              onChange={(e: any) => setConfig({ ...config, copyrightStrikesBeforeBan: e.target.value })}
              description="Number of confirmed strikes before automatic channel ban" />
            <ToggleField label="Auto-detect Copyright" description="Automatically scan uploaded videos for copyrighted content"
              checked={config.autoDetectCopyright} onChange={() => setConfig({ ...config, autoDetectCopyright: !config.autoDetectCopyright })} />
            <ToggleField label="Content Moderation AI" description="Use AI to detect inappropriate content"
              checked={config.contentModerationAI} onChange={() => setConfig({ ...config, contentModerationAI: !config.contentModerationAI })} />
            <ToggleField label="Comment Moderation" description="Hold comments for review before publishing"
              checked={config.commentModeration} onChange={() => setConfig({ ...config, commentModeration: !config.commentModeration })} />
            <button
              onClick={saveModerationSettings}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        );

      case "server":
        return (
          <div className="space-y-5">
            <ToggleField label="Enable Cache" description="Cache responses for better performance"
              checked={config.cacheEnabled}
              onChange={() => setConfig({ ...config, cacheEnabled: !config.cacheEnabled })} />
            <InputField label="Cache Duration (seconds)" value={config.cacheDuration} type="number"
              onChange={(e: any) => setConfig({ ...config, cacheDuration: e.target.value })} />
            <div className="rounded-lg border border-border bg-secondary/50 p-4">
              <p className="text-sm font-medium text-foreground">Server Info</p>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <p>Runtime: Edge Functions (Deno)</p>
                <p>Database: PostgreSQL 15</p>
                <p>Storage: Lovable Cloud Storage</p>
                <p>CDN: Global Edge Network</p>
              </div>
            </div>
            <button className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
              <Save className="h-4 w-4" /> Save Changes
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  const currentSection = settingsSections.find((s) => s.id === activeSection);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Platform Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Configure all platform-wide settings</p>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <div className="w-full shrink-0 lg:w-64">
          <nav className="space-y-1 rounded-xl border border-border bg-card p-2">
            {settingsSections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeSection === section.id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <section.icon className="h-4 w-4" />
                  {section.label}
                </span>
                <ChevronRight className={`h-3.5 w-3.5 transition-transform ${activeSection === section.id ? "rotate-90" : ""}`} />
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-xl border border-border bg-card p-6"
          >
            <div className="mb-5 flex items-center gap-3 border-b border-border pb-4">
              {currentSection && <currentSection.icon className="h-5 w-5 text-primary" />}
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">{currentSection?.label}</h2>
              </div>
            </div>
            {renderSection()}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
