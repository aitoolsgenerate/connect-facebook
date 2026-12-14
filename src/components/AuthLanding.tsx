import React, { useState } from 'react';
import {
  CalendarClock,
  Check,
  CreditCard,
  Facebook,
  Image as ImageIcon,
  MessageCircle,
  MessageSquareText,
  Smartphone,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthLandingProps {
  facebookOAuthConfigured: boolean;
  onFacebookOAuth: () => Promise<void>;
  onDemoLogin: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  facebookOAuthConfigured,
  onFacebookOAuth,
  onDemoLogin,
  loading,
  error,
}) => {
  const [showOAuthNote, setShowOAuthNote] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Connect Facebook Tasks
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#mobile" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Mobile App
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void onFacebookOAuth()}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#1877F2] rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Facebook className="w-4 h-4 shrink-0" />
              <span>Login with Facebook</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Facebook Page Automation · Static Images &amp; Copy · WhatsApp CTAs
              </p>
              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-2xl text-balance">
                Daily Facebook posts, custom images, and WhatsApp buttons on autopilot.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Connect your Facebook account, share your business details once, and let Connect
                Facebook Tasks write posts, render clean promotional graphics, reply to comments,
                and publish daily on schedule.
              </p>

              {error && (
                <div className="mt-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void onFacebookOAuth()}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 rounded-xl bg-[#1877F2] text-white text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Facebook className="w-4 h-4 shrink-0" />
                  <span>
                    {facebookOAuthConfigured
                      ? 'Continue with Facebook'
                      : 'Connect Facebook Account'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void onDemoLogin()}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <span>{loading ? 'Opening Workspace...' : 'Launch Demo Workspace'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowOAuthNote((v) => !v)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 underline underline-offset-4 px-2 py-2"
                >
                  {facebookOAuthConfigured ? 'OAuth connected' : 'Setup Meta App ID'}
                </button>
              </div>

              {showOAuthNote && (
                <div className="mt-4 p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 space-y-1.5 max-w-xl">
                  <p className="font-semibold text-slate-900">
                    Free Sandbox Mode is ready now — add Meta App credentials anytime for live Page publishing:
                  </p>
                  <p>
                    1. Create a free app at Meta for Developers and add Facebook Login for Business.
                  </p>
                  <p className="font-mono text-slate-800 break-all">
                    Callback URL: {typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback'}
                  </p>
                  <p>
                    2. Add <span className="font-mono">FACEBOOK_APP_ID</span> and{' '}
                    <span className="font-mono">FACEBOOK_APP_SECRET</span> to your environment variables.
                  </p>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>No video generation bloat</span>
                <span aria-hidden="true">·</span>
                <span>No paid ad manager</span>
                <span aria-hidden="true">·</span>
                <span>Installable mobile PWA</span>
                <span aria-hidden="true">·</span>
                <span>Free-tier GitHub deploy</span>
              </div>
            </div>

            {/* Editorial Preview Visual */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="flex-1 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/src/assets/images/business_page_avatar_1796815921828.jpg"
                      alt="BrightLeaf Artisan Roasters Page Avatar"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        BrightLeaf Artisan Roasters
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Scheduled · Daily 09:00 AM
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                    Page Ready
                  </span>
                </div>

                <div className="p-4 text-sm text-slate-700 leading-relaxed">
                  Fresh morning pour-over and warm stone-baked sourdough available today. Tap
                  below to reserve your office box on WhatsApp before 11 AM!
                </div>

                <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                  <img
                    src="/src/assets/images/promo_cafe_lifestyle_1796815921745.jpg"
                    alt="Sample promotional Facebook post graphic"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex flex-col justify-end p-6">
                    <p className="text-xs font-semibold text-blue-300">Daily Fresh Batch</p>
                    <p className="mt-1 text-xl font-bold text-white leading-tight">
                      Fresh Morning Pour-Over &amp; Warm Sourdough
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Call-to-Action Attached</p>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      WhatsApp Direct Order
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold whitespace-nowrap shrink-0">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow & Features */}
        <section id="workflow" className="border-t border-slate-200 bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Built around five practical daily Facebook tasks
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                No complex ad managers or heavy video timelines. Focus purely on consistent daily
                Page content and direct customer conversations.
              </p>
            </div>

            <div id="features" className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <Facebook className="w-5 h-5 text-[#1877F2]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  01. Facebook Login &amp; Comment Replies
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Connect your Facebook account, switch between managed Pages, and reply to customer
                  comments from one inbox.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <MessageSquareText className="w-5 h-5 text-[#1877F2]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  02. Business Profile Intelligence
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Enter your business category, products, audience, and tone once. Every generated
                  post reads your saved business details automatically.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <ImageIcon className="w-5 h-5 text-[#1877F2]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  03. AI Captions &amp; Static Post Graphics
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Generate tailored Facebook captions and crisp 1080×1080 promotional PNG graphics
                  with studio backdrops or your own uploaded photos.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <CalendarClock className="w-5 h-5 text-[#1877F2]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  04. Daily Auto-Post Scheduler
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Queue posts for exact times or enable Daily Auto-Pilot to publish automatically to
                  your Facebook Page, plus 1-tap Profile sharing.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <MessageCircle className="w-5 h-5 text-[#16A34A]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  05. WhatsApp, Phone &amp; Link CTAs
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Every post asks whether to attach a WhatsApp chat button, direct phone number, or
                  website link right inside the published post.
                </p>
              </div>

              <div id="mobile" className="p-6 rounded-xl border border-slate-200 bg-slate-50/50">
                <Smartphone className="w-5 h-5 text-[#1877F2]" />
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  06. Installable Mobile App (PWA)
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Install Connect Facebook Tasks directly onto Android and iPhone home screens with
                  thumb-friendly bottom navigation and offline shell.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section for Selling Online */}
        <section id="pricing" className="border-t border-slate-200 bg-slate-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Simple plans ready for Debit &amp; Credit Card checkout
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Start free with up to 5 published posts, or upgrade inside the app using Debit or
                Credit Card (supports live Stripe Checkout or instant Sandbox card testing).
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">For evaluating the workflow</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">Starter Free Trial</h3>
                  <p className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-900">$0</p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>1 Facebook Page connection</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Up to 5 scheduled or published posts</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>WhatsApp &amp; link CTA builder</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => void onDemoLogin()}
                  className="mt-6 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                >
                  Start Free Trial
                </button>
              </div>

              <div className="p-6 rounded-xl bg-white border-2 border-[#1877F2] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#1877F2]">For daily business pages</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">Pro Monthly</h3>
                  <p className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-900">
                    $19<span className="text-sm font-normal text-slate-500">/mo</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Unlimited AI posts &amp; 1080×1080 PNGs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Daily auto-pilot publishing</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Comment inbox &amp; instant Page replies</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => void onDemoLogin()}
                  className="mt-6 w-full min-h-[44px] rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Upgrade with Card Inside App</span>
                </button>
              </div>

              <div className="p-6 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">For multi-page operators</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">Growth Studio</h3>
                  <p className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-900">
                    $39<span className="text-sm font-normal text-slate-500">/mo</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>All connected Facebook Pages</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Custom photo backdrops &amp; branding</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>GitHub Actions daily cron webhook</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => void onDemoLogin()}
                  className="mt-6 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                >
                  Open Workspace
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Connect Facebook Tasks · Automated Facebook Page &amp; WhatsApp CTA Studio</span>
          <div className="flex items-center gap-4">
            <PWAInstallButton compact />
          </div>
        </div>
      </footer>
    </div>
  );
};
