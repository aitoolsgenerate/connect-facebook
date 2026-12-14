import React from 'react';
import { GitBranch, X } from 'lucide-react';

interface GitHubDeployModalProps {
  onClose: () => void;
}

export const GitHubDeployModal: React.FC<GitHubDeployModalProps> = ({ onClose }) => {
  const callbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-5 h-5 text-[#1877F2]" />
            <h3 className="text-lg font-bold text-slate-900">
              GitHub &amp; Free Deployment Guide
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close deploy guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="font-semibold text-slate-900">1. Push to GitHub (Zero Paid Keys Required)</p>
            <p className="text-xs text-slate-600">
              All source files, <span className="font-mono">.gitignore</span>,{' '}
              <span className="font-mono">.env.example</span>, and the daily cron workflow{' '}
              <span className="font-mono">.github/workflows/auto-post.yml</span> are ready for
              GitHub.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="font-semibold text-slate-900">2. Deploy Free on Render, Railway, or Fly.io</p>
            <p className="text-xs text-slate-600">
              Build command: <span className="font-mono text-slate-900">npm run build</span>
              <br />
              Start command: <span className="font-mono text-slate-900">npm run start</span>
            </p>
            <p className="text-xs text-slate-600">
              Optional free-tier keys: add your free Google AI Studio{' '}
              <span className="font-mono">GEMINI_API_KEY</span>, free Meta Developer{' '}
              <span className="font-mono">FACEBOOK_APP_ID</span> /{' '}
              <span className="font-mono">FACEBOOK_APP_SECRET</span>, and{' '}
              <span className="font-mono">STRIPE_SECRET_KEY</span> when ready to collect live card
              payments.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <p className="font-semibold text-slate-900">3. Facebook OAuth Redirect URI</p>
            <p className="text-xs font-mono text-slate-800 break-all">{callbackUrl}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          Close Guide
        </button>
      </div>
    </div>
  );
};
