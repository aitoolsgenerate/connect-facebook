import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CreditCard,
  GitBranch,
  LogOut,
  PenSquare,
  RefreshCw,
} from 'lucide-react';
import { AuthLanding } from './components/AuthLanding';
import { BillingModal } from './components/BillingModal';
import { BusinessProfilePanel } from './components/BusinessProfilePanel';
import { GitHubDeployModal } from './components/GitHubDeployModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PostStudioPanel } from './components/PostStudioPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScheduleCommentsPanel } from './components/ScheduleCommentsPanel';
import { api, setAuthToken } from './lib/api';
import type { BusinessProfile, PlanTier, PostItem, UserWorkspace } from './types';

type ActiveTab = 'studio' | 'schedule' | 'business';

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<UserWorkspace | null>(null);
  const [facebookOAuthConfigured, setFacebookOAuthConfigured] = useState(false);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showBilling, setShowBilling] = useState(false);
  const [showDeployGuide, setShowDeployGuide] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    const session = await api.getSession();
    setFacebookOAuthConfigured(session.facebookOAuthConfigured);
    if (session.authenticated && session.user) {
      if (session.token) setAuthToken(session.token);
      setUser(session.user);
      const { posts: postList } = await api.getPosts();
      setPosts(postList);
      return session.user;
    } else {
      setUser(null);
      setPosts([]);
      return null;
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const loggedUser = await loadWorkspaceData();

        // Check if returning from Stripe Checkout
        const params = new URLSearchParams(window.location.search);
        const checkout = params.get('checkout');
        const sessionId = params.get('session_id');
        const plan = (params.get('plan') as PlanTier | null) ?? 'pro';
        if (loggedUser && checkout === 'success' && sessionId) {
          try {
            const verified = await api.verifyStripeSession(sessionId, plan);
            setUser(verified.user);
          } catch {
            // Ignore failed verification param
          } finally {
            window.history.replaceState({}, '', '/');
          }
        }
      } catch {
        // Ignore initial load error
      } finally {
        setInitializing(false);
      }
    };
    void init();
  }, [loadWorkspaceData]);

  // Listen for Facebook OAuth popup completion
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost') &&
        origin !== window.location.origin
      ) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        if (typeof event.data.token === 'string') {
          setAuthToken(event.data.token);
        }
        void loadWorkspaceData();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [loadWorkspaceData]);

  const handleFacebookOAuth = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.getFacebookAuthUrl();
      if (!res.configured || !res.url) {
        // Fallback smoothly to Demo Login when Meta App ID is not configured yet
        const demo = await api.demoLogin();
        setAuthToken(demo.token);
        setUser(demo.user);
        const { posts: list } = await api.getPosts();
        setPosts(list);
        return;
      }

      const popup = window.open(res.url, 'fb_oauth_popup', 'width=600,height=720');
      if (!popup) {
        setAuthError('Popup was blocked by your browser. Please allow popups and try again.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to start Facebook login.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const demo = await api.demoLogin();
      setAuthToken(demo.token);
      setUser(demo.user);
      const { posts: list } = await api.getPosts();
      setPosts(list);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to open demo workspace.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setAuthToken(null);
    setUser(null);
    setPosts([]);
  };

  const handleSaveBusinessProfile = async (updated: BusinessProfile) => {
    const res = await api.saveBusinessProfile(updated);
    setUser(res.user);
  };

  const refreshPosts = async () => {
    const { posts: list } = await api.getPosts();
    setPosts(list);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <RefreshCw className="w-4 h-4 animate-spin text-[#1877F2]" />
          <span>Loading Connect Facebook Tasks...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthLanding
          facebookOAuthConfigured={facebookOAuthConfigured}
          onFacebookOAuth={handleFacebookOAuth}
          onDemoLogin={handleDemoLogin}
          loading={authLoading}
          error={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const activePage =
    user.pages.find((p) => p.id === user.businessProfile.selectedPageId) ?? user.pages[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Connect Facebook Tasks
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {(
            [
              { id: 'studio', label: 'Post & Image Studio', icon: PenSquare },
              { id: 'schedule', label: 'Schedule & Comments', icon: CalendarClock },
              { id: 'business', label: 'Business Details', icon: Briefcase },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-[#1877F2]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200 space-y-1">
            <button
              type="button"
              onClick={() => setShowBilling(true)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4 shrink-0 text-[#1877F2]" />
              <span>Billing &amp; Card Access</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeployGuide(true)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors whitespace-nowrap"
            >
              <GitBranch className="w-4 h-4 shrink-0 text-slate-500" />
              <span>GitHub Deploy</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500 space-y-0.5">
            <p className="font-semibold text-slate-800 truncate">
              {activePage?.name || user.name}
            </p>
            <p className="font-mono tabular-nums">
              {user.plan.toUpperCase()} · {user.publishedCount}/
              {user.plan === 'trial' ? user.trialPostsLimit : '∞'} posts
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-sm font-bold text-slate-900 truncate">
              Connect Facebook Tasks
            </span>
            <span className="hidden lg:inline text-xs text-slate-500 truncate">
              {user.isDemo ? 'Sandbox Mode' : 'Facebook Connected'} ·{' '}
              {user.businessProfile.dailyAutoPostEnabled
                ? `Daily Auto-Post ${user.businessProfile.dailyPostTime}`
                : 'Manual & Scheduled Mode'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setShowBilling(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {user.plan === 'trial' ? 'Upgrade Plan' : `${user.plan.toUpperCase()} Active`}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 pb-24 lg:pb-12">
          {activeTab === 'studio' && (
            <PostStudioPanel
              user={user}
              onPostSaved={(updatedUser) => {
                setUser(updatedUser);
                void refreshPosts();
              }}
              onOpenBilling={() => setShowBilling(true)}
              onGoToSchedule={() => {
                void refreshPosts();
                setActiveTab('schedule');
              }}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleCommentsPanel
              posts={posts}
              onRefresh={refreshPosts}
              onPostUpdated={(updatedPost) =>
                setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)))
              }
              onPostDeleted={(id) =>
                setPosts((prev) => prev.filter((p) => p.id !== id))
              }
              onUserUpdated={setUser}
              onOpenBilling={() => setShowBilling(true)}
              onGoToStudio={() => setActiveTab('studio')}
            />
          )}

          {activeTab === 'business' && (
            <BusinessProfilePanel
              profile={user.businessProfile}
              pages={user.pages}
              onSave={handleSaveBusinessProfile}
              onGoToStudio={() => setActiveTab('studio')}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'studio' ? 'text-[#1877F2]' : 'text-slate-500'
            }`}
          >
            <PenSquare className="w-5 h-5" />
            <span>Studio</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void refreshPosts();
              setActiveTab('schedule');
            }}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'schedule' ? 'text-[#1877F2]' : 'text-slate-500'
            }`}
          >
            <CalendarClock className="w-5 h-5" />
            <span>Schedule</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('business')}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'business' ? 'text-[#1877F2]' : 'text-slate-500'
            }`}
          >
            <Briefcase className="w-5 h-5" />
            <span>Business</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBilling(true)}
            className="h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-600"
          >
            <CreditCard className="w-5 h-5" />
            <span>Card Plan</span>
          </button>
        </div>
      </nav>

      {showBilling && (
        <BillingModal
          user={user}
          onClose={() => setShowBilling(false)}
          onUpgraded={(updatedUser) => setUser(updatedUser)}
        />
      )}

      {showDeployGuide && (
        <GitHubDeployModal onClose={() => setShowDeployGuide(false)} />
      )}

      <OfflineIndicator />
    </div>
  );
}
