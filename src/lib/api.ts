import type {
  BackdropId,
  BusinessProfile,
  CtaType,
  GeneratedPostCreative,
  PlanTier,
  PostItem,
  TargetType,
  TemplateStyle,
  UserWorkspace,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    upgradeRequired?: boolean;
  };

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      upgradeRequired?: boolean;
    };
    err.status = res.status;
    err.upgradeRequired = data.upgradeRequired;
    throw err;
  }

  return data;
}

export const api = {
  getSession: () =>
    apiFetch<{
      authenticated: boolean;
      token?: string;
      user?: UserWorkspace;
      facebookOAuthConfigured: boolean;
    }>('/api/auth/session'),

  getFacebookAuthUrl: () =>
    apiFetch<{ configured: boolean; url?: string; redirectUri: string }>('/api/auth/facebook/url'),

  demoLogin: () =>
    apiFetch<{ authenticated: boolean; token: string; user: UserWorkspace }>(
      '/api/auth/demo-login',
      { method: 'POST' }
    ),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  saveBusinessProfile: (profile: Partial<BusinessProfile>) =>
    apiFetch<{ user: UserWorkspace }>('/api/business-profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

  generatePost: (topic?: string) =>
    apiFetch<{ generated: GeneratedPostCreative }>('/api/ai/generate-post', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    }),

  getPosts: () => apiFetch<{ posts: PostItem[] }>('/api/posts'),

  createPost: (payload: {
    action: 'publish_now' | 'schedule' | 'draft';
    headline: string;
    subheadline: string;
    badgeText: string;
    caption: string;
    hashtags: string[];
    templateStyle: TemplateStyle;
    backdropId: BackdropId;
    accentColor: string;
    imageDataUrl?: string;
    ctaType: CtaType;
    ctaRawValue: string;
    ctaPrefillMessage: string;
    targetType: TargetType;
    pageId: string;
    scheduledAt?: string;
  }) =>
    apiFetch<{ post: PostItem; user: UserWorkspace }>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  publishPostNow: (id: string) =>
    apiFetch<{ post: PostItem; user: UserWorkspace }>(`/api/posts/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    }),

  deletePost: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  addComment: (postId: string, message: string) =>
    apiFetch<{ post: PostItem }>(`/api/facebook/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  runSchedulerNow: () =>
    apiFetch<{
      publishedCount: number;
      dailyGeneratedCount: number;
      errors: string[];
      user?: UserWorkspace;
    }>('/api/cron/run', { method: 'POST' }),

  createCheckoutSession: (plan: PlanTier) =>
    apiFetch<{ mode: 'stripe' | 'sandbox'; url?: string; plan?: PlanTier; amountUsd?: number }>(
      '/api/billing/create-checkout-session',
      {
        method: 'POST',
        body: JSON.stringify({ plan }),
      }
    ),

  sandboxCheckout: (payload: {
    plan: PlanTier;
    cardNumber: string;
    cardholderName: string;
    expiry: string;
    cvc: string;
  }) =>
    apiFetch<{ ok: boolean; user: UserWorkspace }>('/api/billing/sandbox-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyStripeSession: (sessionId: string, plan: PlanTier) =>
    apiFetch<{ ok: boolean; user: UserWorkspace }>('/api/billing/verify-stripe-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId, plan }),
    }),
};
