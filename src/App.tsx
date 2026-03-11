import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Index from "./pages/Index";
import Watch from "./pages/Watch";
import Install from "./pages/Install";
import Onboarding from "./pages/Onboarding";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Upload from "./pages/Upload";
import Channel from "./pages/Channel";
import WatchLater from "./pages/WatchLater";
import Playlists from "./pages/Playlists";
import PlaylistView from "./pages/PlaylistView";
import Shorts from "./pages/Shorts";
import StudioLayout from "./pages/Studio";
import StudioDashboard from "./pages/studio/StudioDashboard";
import StudioContent from "./pages/studio/StudioContent";
import StudioAnalytics from "./pages/studio/StudioAnalytics";
import StudioMonetization from "./pages/studio/StudioMonetization";
import StudioCopyright from "./pages/studio/StudioCopyright";
import StudioSupport from "./pages/studio/StudioSupport";
import StudioSettings from "./pages/studio/StudioSettings";
import StudioCommunity from "./pages/studio/StudioCommunity";
import StudioSubtitles from "./pages/studio/StudioSubtitles";
import StudioDetection from "./pages/studio/StudioDetection";
import StudioCustomization from "./pages/studio/StudioCustomization";
import StudioAudio from "./pages/studio/StudioAudio";
import StudioVerification from "./pages/studio/StudioVerification";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserEdit from "./pages/admin/AdminUserEdit";
import AdminVideos from "./pages/admin/AdminVideos";
import AdminMonetization from "./pages/admin/AdminMonetization";
import AdminCopyright from "./pages/admin/AdminCopyright";
import AdminSupport from "./pages/admin/AdminSupport";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminPlaceholder from "./pages/admin/AdminPlaceholder";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Placeholder wrappers
import AdminPaymentConfig from "./pages/admin/AdminPaymentConfig";
import AdminAds from "./pages/admin/AdminAdvertisements";
import AdminBankReceipts from "./pages/admin/AdminBankReceipts";
import AdminVideoAds from "./pages/admin/AdminVideoAds";
import AdminWebsiteAds from "./pages/admin/AdminWebsiteAds";
import AdminUserAds from "./pages/admin/AdminUserAds";
import AdminPaymentRequests from "./pages/admin/AdminPaymentRequests";
import AdminCurrencies from "./pages/admin/AdminCurrencies";
import AdminLanguages from "./pages/admin/AdminLanguages";
import AdminBannedUsers from "./pages/admin/AdminBannedUsersPage";
import AdminAffiliates from "./pages/admin/AdminAffiliates";
import AdminProfileFields from "./pages/admin/AdminProfileFields";
import AdminVerificationReqs from "./pages/admin/AdminVerificationRequests";
import AdminMonetizationReqs from "./pages/admin/AdminMonetizationRequests";
import AdminRolesPage from "./pages/admin/AdminRoles";
import AdminUserActivity from "./pages/admin/AdminUserActivity";
import AdminUserReports from "./pages/admin/AdminUserReports";
import AdminVideoComments from "./pages/admin/AdminVideoComments";
import AdminImportVideos from "./pages/admin/AdminImportVideos";
import AdminMovies from "./pages/admin/AdminMovies";
import AdminMovieCategories from "./pages/admin/AdminMovieCategories";
import AdminShortsManage from "./pages/admin/AdminShortsManage";
import AdminShortComments from "./pages/admin/AdminShortComments";
import AdminShortSettings from "./pages/admin/AdminShortSettings";
import AdminArticles from "./pages/admin/AdminArticles";
import AdminCreateArticle from "./pages/admin/AdminCreateArticle";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminSubCategories from "./pages/admin/AdminSubCategories";
import AdminProPlans from "./pages/admin/AdminProPlans";
import AdminProSubscriptions from "./pages/admin/AdminProSubscriptions";
import AdminThemes from "./pages/admin/AdminThemes";
import AdminDesignUpdate from "./pages/admin/AdminDesignUpdate";
import AdminDesignCustom from "./pages/admin/AdminDesignCustom";
import AdminAnnouncementsPage from "./pages/admin/tools/AdminAnnouncements";
import AdminBanUsers from "./pages/admin/AdminBanUsers";
import AdminActivitiesPage from "./pages/admin/tools/AdminActivities";
import AdminMassNotificationsPage from "./pages/admin/tools/AdminMassNotifications";
import AdminInvitationKeysPage from "./pages/admin/tools/AdminInvitationKeys";
import AdminUsersInvitationPage from "./pages/admin/tools/AdminUsersInvitation";
import AdminAutoSubscribePage from "./pages/admin/tools/AdminAutoSubscribe";
import AdminAutoDeletePage from "./pages/admin/tools/AdminAutoDelete";
import AdminCleanDeadPage from "./pages/admin/tools/AdminCleanDead";
import AdminNewsletterPage from "./pages/admin/tools/AdminNewsletter";
import AdminMaintenancePage from "./pages/admin/tools/AdminMaintenance";
import AdminReports from "./pages/admin/AdminReports";
import AdminPages from "./pages/admin/AdminPages";
import AdminSitemap from "./pages/admin/AdminSitemap";
import AdminAPIKeys from "./pages/admin/AdminAPIKeys";
import AdminPushNotifications from "./pages/admin/AdminPushNotifications";
import AdminBackup from "./pages/admin/AdminBackup";
import AdminPlatformConfig from "./pages/admin/AdminPlatformConfig";
import AdminAISettings from "./pages/admin/AdminAISettings";
import AdminAdvancedFeatures from "./pages/admin/AdminAdvancedFeatures";
import AdminAIDubbing from "./pages/admin/AdminAIDubbing";
import AdminSecuritySettings from "./pages/admin/AdminSecuritySettings";
import AdminActivityDashboard from "./pages/admin/AdminActivityDashboard";
import AdminDeviceManagement from "./pages/admin/AdminDeviceManagement";
import AdminAudioLibrary from "./pages/admin/AdminAudioLibrary";
import WatchParty from "./pages/WatchParty";
import CreateWatchParty from "./pages/CreateWatchParty";
import AdminNextGenFeatures from "./pages/admin/AdminNextGenFeatures";
import AdminCreatorFeatures from "./pages/admin/AdminCreatorFeatures";
import MoodFeed from "./pages/MoodFeed";
import Marketplace from "./pages/Marketplace";
import InteractiveLearning from "./pages/InteractiveLearning";
import CourseDetail from "./pages/CourseDetail";
import CoursePlayer from "./pages/CoursePlayer";
import CourseQuiz from "./pages/CourseQuiz";
import VerifyCertificate from "./pages/VerifyCertificate";
import MyLearning from "./pages/MyLearning";
import AdminCourseManagement from "./pages/admin/AdminCourseManagement";
import CollaborationStudio from "./pages/CollaborationStudio";
import FanMembership from "./pages/FanMembership";
import StudioIdeas from "./pages/studio/StudioIdeas";
import StudioABTesting from "./pages/studio/StudioABTesting";
import StudioBrandCollab from "./pages/studio/StudioBrandCollab";
import StudioCopyrightProtection from "./pages/studio/StudioCopyrightProtection";
import StudioCreatorCollab from "./pages/studio/StudioCreatorCollab";
import StudioAIOptimization from "./pages/studio/StudioAIOptimization";
import StudioMultiLangSubs from "./pages/studio/StudioMultiLangSubs";
import StudioChapterEditor from "./pages/studio/StudioChapterEditor";
import StudioAutoShorts from "./pages/studio/StudioAutoShorts";
import StudioLiveDonations from "./pages/studio/StudioLiveDonations";
import StudioLeaderboard from "./pages/studio/StudioLeaderboard";
import StudioFanInbox from "./pages/studio/StudioFanInbox";
import AdminStudioManagement from "./pages/admin/AdminStudioManagement";
import AdminBoostCampaigns from "./pages/admin/AdminBoostCampaigns";
import StudioBoostDashboard from "./pages/studio/StudioBoostDashboard";
import StudioSponsorMarketplace from "./pages/studio/StudioSponsorMarketplace";
import StudioVideoEditor from "./pages/studio/StudioVideoEditor";
import StudioFanClub from "./pages/studio/StudioFanClub";
import StudioNotifications from "./pages/studio/StudioNotifications";
import StudioTalentRanking from "./pages/studio/StudioTalentRanking";
import StudioVRVideo from "./pages/studio/StudioVRVideo";
import StudioJobBoard from "./pages/studio/StudioJobBoard";
import StudioSentimentAI from "./pages/studio/StudioSentimentAI";
import AdminEcosystemFeatures from "./pages/admin/AdminEcosystemFeatures";
import StudioBilling from "./pages/studio/StudioBilling";
import AdminPlatformManagement from "./pages/admin/AdminPlatformManagement";
import AdminMobileAPI from "./pages/admin/AdminMobileAPI";
import AdminCategoryTags from "./pages/admin/AdminCategoryTags";
import AdminReportModeration from "./pages/admin/AdminReportModeration";
import AdminHealthDashboard from "./pages/admin/AdminHealthDashboard";
import AdvancedSearch from "./pages/AdvancedSearch";
import StudioCreatorAcademy from "./pages/studio/StudioCreatorAcademy";
import StudioContentScheduler from "./pages/studio/StudioContentScheduler";
import StudioCommunityPosts from "./pages/studio/StudioCommunityPosts";
import StudioPremiere from "./pages/studio/StudioPremiere";
import StudioAIEnhancer from "./pages/studio/StudioAIEnhancer";
import StudioClipGenerator from "./pages/studio/StudioClipGenerator";
import StudioViewerLoyalty from "./pages/studio/StudioViewerLoyalty";
import AdminGrowthFeatures from "./pages/admin/AdminGrowthFeatures";
import StudioWallet from "./pages/studio/StudioWallet";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminEngagementSystems from "./pages/admin/AdminEngagementSystems";
import PointsStore from "./pages/PointsStore";
import StudioSubscriptions from "./pages/studio/StudioSubscriptions";
import StudioLiveShop from "./pages/studio/StudioLiveShop";
import Crowdfunding from "./pages/Crowdfunding";
import VideoLicensing from "./pages/VideoLicensing";
import CreatorChallenges from "./pages/CreatorChallenges";
import AdminModerationQueue from "./pages/admin/AdminModerationQueue";
import AdminAdvancedSystems from "./pages/admin/AdminAdvancedSystems";
import Trending from "./pages/Trending";
import AdminTrendingSettings from "./pages/admin/AdminTrendingSettings";
import StudioRevenueForecast from "./pages/studio/StudioRevenueForecast";
import StudioHeatmap from "./pages/studio/StudioHeatmap";
import StudioPolls from "./pages/studio/StudioPolls";
import StudioMilestones from "./pages/studio/StudioMilestones";
import AdminAdvancedEngagement from "./pages/admin/AdminAdvancedEngagement";
import StudioAdManager from "./pages/studio/StudioAdManager";
import AdminAdManagement from "./pages/admin/AdminAdManagement";
import StudioInterestMap from "./pages/studio/StudioInterestMap";
import StudioContentGap from "./pages/studio/StudioContentGap";
import StudioInteractiveStory from "./pages/studio/StudioInteractiveStory";
import TimeCapsule from "./pages/TimeCapsule";
import AdminIntelligenceSystems from "./pages/admin/AdminIntelligenceSystems";
import AdminBannerAds from "./pages/admin/AdminBannerAds";
import StudioLiveStream from "./pages/studio/StudioLiveStream";
import StudioPortfolio from "./pages/studio/StudioPortfolio";
import StudioAIChapters from "./pages/studio/StudioAIChapters";
import StudioAudienceMap from "./pages/studio/StudioAudienceMap";
import StudioCollabMarketplace from "./pages/studio/StudioCollabMarketplace";
import AdminCreatorEcosystem from "./pages/admin/AdminCreatorEcosystem";
import AdminPlayerManager from "./pages/admin/AdminPlayerManager";
import AdminCoursePayments from "./pages/admin/AdminCoursePayments";
import { CurrencyProvider } from "./contexts/CurrencyContext";
const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <CurrencyProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/watch/:id" element={<Watch />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/install" element={<Install />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/channel/:userId" element={<Channel />} />
            <Route path="/shorts" element={<Shorts />} />
            <Route path="/watch-later" element={<WatchLater />} />
            <Route path="/watch-party/:roomId" element={<WatchParty />} />
            <Route path="/create-watch-party" element={<CreateWatchParty />} />
            <Route path="/playlists" element={<Playlists />} />
            <Route path="/playlist/:id" element={<PlaylistView />} />
            <Route path="/mood-feed" element={<MoodFeed />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/learning" element={<InteractiveLearning />} />
            <Route path="/learning/course/:id" element={<CourseDetail />} />
            <Route path="/learning/course/:id/learn" element={<CoursePlayer />} />
            <Route path="/learning/course/:id/quiz/:quizId" element={<CourseQuiz />} />
            <Route path="/verify-certificate" element={<VerifyCertificate />} />
            <Route path="/my-learning" element={<MyLearning />} />
            <Route path="/collaboration" element={<CollaborationStudio />} />
            <Route path="/membership" element={<FanMembership />} />
            <Route path="/search" element={<AdvancedSearch />} />
            <Route path="/points-store" element={<PointsStore />} />
            <Route path="/crowdfunding" element={<Crowdfunding />} />
            <Route path="/licensing" element={<VideoLicensing />} />
            <Route path="/challenges" element={<CreatorChallenges />} />
            <Route path="/trending" element={<Trending />} />
            <Route path="/time-capsule" element={<TimeCapsule />} />

            {/* Studio */}
            <Route path="/studio" element={<StudioLayout />}>
              <Route index element={<StudioDashboard />} />
              <Route path="content" element={<StudioContent />} />
              <Route path="analytics" element={<StudioAnalytics />} />
              <Route path="community" element={<StudioCommunity />} />
              <Route path="subtitles" element={<StudioSubtitles />} />
              <Route path="detection" element={<StudioDetection />} />
              <Route path="monetization" element={<StudioMonetization />} />
              <Route path="billing" element={<StudioBilling />} />
              <Route path="customization" element={<StudioCustomization />} />
              <Route path="audio" element={<StudioAudio />} />
              <Route path="copyright" element={<StudioCopyright />} />
              <Route path="support" element={<StudioSupport />} />
              <Route path="settings" element={<StudioSettings />} />
              <Route path="verification" element={<StudioVerification />} />
              <Route path="ideas" element={<StudioIdeas />} />
              <Route path="ab-testing" element={<StudioABTesting />} />
              <Route path="brand-collab" element={<StudioBrandCollab />} />
              <Route path="copyright-protection" element={<StudioCopyrightProtection />} />
              <Route path="creator-collab" element={<StudioCreatorCollab />} />
              <Route path="ai-optimization" element={<StudioAIOptimization />} />
              <Route path="multi-lang-subs" element={<StudioMultiLangSubs />} />
              <Route path="chapter-editor" element={<StudioChapterEditor />} />
              <Route path="auto-shorts" element={<StudioAutoShorts />} />
              <Route path="live-donations" element={<StudioLiveDonations />} />
              <Route path="leaderboard" element={<StudioLeaderboard />} />
              <Route path="fan-inbox" element={<StudioFanInbox />} />
              <Route path="boost" element={<StudioBoostDashboard />} />
              <Route path="sponsor-marketplace" element={<StudioSponsorMarketplace />} />
              <Route path="video-editor" element={<StudioVideoEditor />} />
              <Route path="fan-club" element={<StudioFanClub />} />
              <Route path="notifications" element={<StudioNotifications />} />
              <Route path="talent-ranking" element={<StudioTalentRanking />} />
              <Route path="vr-video" element={<StudioVRVideo />} />
              <Route path="job-board" element={<StudioJobBoard />} />
              <Route path="creator-academy" element={<StudioCreatorAcademy />} />
              <Route path="content-scheduler" element={<StudioContentScheduler />} />
              <Route path="community-posts" element={<StudioCommunityPosts />} />
              <Route path="premiere" element={<StudioPremiere />} />
              <Route path="ai-enhancer" element={<StudioAIEnhancer />} />
              <Route path="clip-generator" element={<StudioClipGenerator />} />
              <Route path="viewer-loyalty" element={<StudioViewerLoyalty />} />
              <Route path="wallet" element={<StudioWallet />} />
              <Route path="subscriptions" element={<StudioSubscriptions />} />
              <Route path="live-shop" element={<StudioLiveShop />} />
              <Route path="revenue-forecast" element={<StudioRevenueForecast />} />
              <Route path="heatmap" element={<StudioHeatmap />} />
              <Route path="polls" element={<StudioPolls />} />
              <Route path="milestones" element={<StudioMilestones />} />
              <Route path="ad-manager" element={<StudioAdManager />} />
              <Route path="interest-map" element={<StudioInterestMap />} />
              <Route path="content-gap" element={<StudioContentGap />} />
              <Route path="interactive-story" element={<StudioInteractiveStory />} />
              <Route path="live-stream" element={<StudioLiveStream />} />
              <Route path="portfolio" element={<StudioPortfolio />} />
              <Route path="ai-chapters" element={<StudioAIChapters />} />
              <Route path="audience-map" element={<StudioAudienceMap />} />
              <Route path="collab-marketplace" element={<StudioCollabMarketplace />} />
            </Route>

            {/* Admin */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="users/edit/:userId" element={<AdminUserEdit />} />
              <Route path="users/affiliates" element={<AdminAffiliates />} />
              <Route path="users/profile-fields" element={<AdminProfileFields />} />
              <Route path="users/verification" element={<AdminVerificationReqs />} />
              <Route path="users/monetization-requests" element={<AdminMonetizationReqs />} />
              <Route path="users/banned" element={<AdminBannedUsers />} />
              <Route path="users/roles" element={<AdminRolesPage />} />
              <Route path="users/activity" element={<AdminUserActivity />} />
              <Route path="users/reports" element={<AdminUserReports />} />
              <Route path="videos" element={<AdminVideos />} />
              <Route path="videos/comments" element={<AdminVideoComments />} />
              <Route path="videos/import" element={<AdminImportVideos />} />
              <Route path="monetization" element={<AdminMonetization />} />
              <Route path="payments/config" element={<AdminPaymentConfig />} />
              <Route path="payments/receipts" element={<AdminBankReceipts />} />
              <Route path="payments/requests" element={<AdminPaymentRequests />} />
              <Route path="payments/withdrawals" element={<AdminWithdrawals />} />
              <Route path="payments/currencies" element={<AdminCurrencies />} />
              <Route path="ads" element={<AdminAds />} />
              <Route path="ads/video" element={<AdminVideoAds />} />
              <Route path="ads/website" element={<AdminWebsiteAds />} />
              <Route path="ads/users" element={<AdminUserAds />} />
              <Route path="copyright" element={<AdminCopyright />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="settings/platform" element={<AdminPlatformConfig />} />
              <Route path="languages" element={<AdminLanguages />} />
              <Route path="movies" element={<AdminMovies />} />
              <Route path="movies/categories" element={<AdminMovieCategories />} />
              <Route path="shorts" element={<AdminShortsManage />} />
              <Route path="shorts/comments" element={<AdminShortComments />} />
              <Route path="shorts/settings" element={<AdminShortSettings />} />
              <Route path="articles" element={<AdminArticles />} />
              <Route path="articles/create" element={<AdminCreateArticle />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="categories/sub" element={<AdminSubCategories />} />
              <Route path="pro" element={<AdminProPlans />} />
              <Route path="pro/subscriptions" element={<AdminProSubscriptions />} />
              <Route path="design/themes" element={<AdminThemes />} />
              <Route path="design/update" element={<AdminDesignUpdate />} />
              <Route path="design/custom" element={<AdminDesignCustom />} />
              <Route path="tools/announcements" element={<AdminAnnouncementsPage />} />
              <Route path="tools/ban-users" element={<AdminBanUsers />} />
              <Route path="tools/activities" element={<AdminActivitiesPage />} />
              <Route path="tools/notifications" element={<AdminMassNotificationsPage />} />
              <Route path="tools/invitation-keys" element={<AdminInvitationKeysPage />} />
              <Route path="tools/users-invitation" element={<AdminUsersInvitationPage />} />
              <Route path="tools/auto-subscribe" element={<AdminAutoSubscribePage />} />
              <Route path="tools/auto-delete" element={<AdminAutoDeletePage />} />
              <Route path="tools/clean-dead" element={<AdminCleanDeadPage />} />
              <Route path="tools/newsletter" element={<AdminNewsletterPage />} />
              <Route path="tools/maintenance" element={<AdminMaintenancePage />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="pages" element={<AdminPages />} />
              <Route path="sitemap" element={<AdminSitemap />} />
              <Route path="api" element={<AdminAPIKeys />} />
              <Route path="api/push-notifications" element={<AdminPushNotifications />} />
              <Route path="backup" element={<AdminBackup />} />
              <Route path="ai-settings" element={<AdminAISettings />} />
              <Route path="advanced-features" element={<AdminAdvancedFeatures />} />
              <Route path="ai-dubbing" element={<AdminAIDubbing />} />
              <Route path="security" element={<AdminSecuritySettings />} />
              <Route path="security/activity-logs" element={<AdminActivityDashboard />} />
              <Route path="security/devices" element={<AdminDeviceManagement />} />
              <Route path="audio-library" element={<AdminAudioLibrary />} />
              <Route path="nextgen-features" element={<AdminNextGenFeatures />} />
              <Route path="creator-features" element={<AdminCreatorFeatures />} />
              <Route path="studio-management" element={<AdminStudioManagement />} />
              <Route path="boost-campaigns" element={<AdminBoostCampaigns />} />
              <Route path="ecosystem-features" element={<AdminEcosystemFeatures />} />
              <Route path="platform-management" element={<AdminPlatformManagement />} />
              <Route path="mobile-api" element={<AdminMobileAPI />} />
              <Route path="category-tags" element={<AdminCategoryTags />} />
              <Route path="report-moderation" element={<AdminReportModeration />} />
              <Route path="health-dashboard" element={<AdminHealthDashboard />} />
              <Route path="growth-features" element={<AdminGrowthFeatures />} />
              <Route path="engagement-systems" element={<AdminEngagementSystems />} />
              <Route path="moderation-queue" element={<AdminModerationQueue />} />
              <Route path="advanced-systems" element={<AdminAdvancedSystems />} />
              <Route path="trending-settings" element={<AdminTrendingSettings />} />
              <Route path="advanced-engagement" element={<AdminAdvancedEngagement />} />
              <Route path="ad-management" element={<AdminAdManagement />} />
              <Route path="intelligence-systems" element={<AdminIntelligenceSystems />} />
              <Route path="banner-ads" element={<AdminBannerAds />} />
              <Route path="creator-ecosystem" element={<AdminCreatorEcosystem />} />
              <Route path="player-manager" element={<AdminPlayerManager />} />
              <Route path="course-management" element={<AdminCourseManagement />} />
              <Route path="course-payments" element={<AdminCoursePayments />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
    </CurrencyProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
