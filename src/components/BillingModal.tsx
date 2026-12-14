import React, { useState } from 'react';
import { Check, CreditCard, Lock, X } from 'lucide-react';
import { api } from '../lib/api';
import type { PlanTier, UserWorkspace } from '../types';

interface BillingModalProps {
  user: UserWorkspace;
  onClose: () => void;
  onUpgraded: (user: UserWorkspace) => void;
}

export const BillingModal: React.FC<BillingModalProps> = ({ user, onClose, onUpgraded }) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>('pro');
  const [step, setStep] = useState<'plans' | 'sandbox_card'>('plans');
  const [cardholderName, setCardholderName] = useState(user.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartCheckout = async (plan: PlanTier) => {
    setSelectedPlan(plan);
    setError(null);
    setLoading(true);
    try {
      const res = await api.createCheckoutSession(plan);
      if (res.mode === 'stripe' && res.url) {
        window.location.assign(res.url);
        return;
      }
      setStep('sandbox_card');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.sandboxCheckout({
        plan: selectedPlan,
        cardholderName,
        cardNumber,
        expiry,
        cvc,
      });
      onUpgraded(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Card validation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {step === 'plans'
                ? 'Choose a Plan — Debit & Credit Card Access'
                : 'Debit / Credit Card Checkout'}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Current Plan: {user.plan.toUpperCase()} · {user.publishedCount} of{' '}
              {user.plan === 'trial' ? user.trialPostsLimit : 'Unlimited'} posts used
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close billing modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 'plans' ? (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl border-2 border-[#1877F2] bg-slate-50/50 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#1877F2]">Pro Monthly</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  $19<span className="text-xs font-normal text-slate-500">/month</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Unlimited scheduled &amp; daily auto-posts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Unlimited AI copy &amp; 1080×1080 graphics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>WhatsApp, Phone &amp; Link CTA attachments</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleStartCheckout('pro')}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay $19/mo by Card</span>
              </button>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">Growth Studio</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  $39<span className="text-xs font-normal text-slate-500">/month</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Everything in Pro Monthly</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Multi-Page management &amp; comment replies</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>GitHub Actions daily cron webhook</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleStartCheckout('growth')}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay $39/mo by Card</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSandboxSubmit} className="mt-5 space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Test Card Mode (No Live Merchant Key Required):</strong> Add{' '}
              <span className="font-mono">STRIPE_SECRET_KEY</span> in environment variables when
              selling live. To test card checkout now, enter any valid-format test card such as{' '}
              <span className="font-mono">4242 4242 4242 4242</span>.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Cardholder Name
              </label>
              <input
                type="text"
                required
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Debit or Credit Card Number
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="4242 4242 4242 4242"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Expiry (MM/YY)
                </label>
                <input
                  type="text"
                  required
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="12/29"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  CVC
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value)}
                  placeholder="424"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('plans')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Plans
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {loading
                    ? 'Activating Plan...'
                    : `Complete $${selectedPlan === 'growth' ? '39' : '19'}/mo Test Checkout`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
