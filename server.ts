import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  type BusinessProfile,
  type CtaType,
  type FacebookPageInfo,
  type PlanTier,
  type PostItem,
  type TargetType,
  type UserWorkspace,
  createDemoWorkspace,
  readStore,
  writeStore,
} from './server/store';

dotenv.config();

const PORT = 3000;
const SESSION_COOKIE_NAME = 'cft_session';
const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

interface AuthedRequest extends Request {
  user?: UserWorkspace;
  sessionToken?: string;
}

function getAppUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      try {
        result[key] = decodeURIComponent(value);
      } catch {
        result[key] = value;
      }
    }
  }
  return result;
}

function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=2592000`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

function validateSafeUrl(raw: string, allowedProtocols: string[]): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (!allowedProtocols.includes(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function validateImageDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (trimmed.length > 6 * 1024 * 1024) {
    throw new Error('Image payload exceeds 6MB limit.');
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error('Unsupported image format. Only PNG, JPEG, or WebP data URLs are allowed.');
}

function buildCtaDetails(
  ctaType: CtaType,
  rawValue: string,
  prefillMessage: string
): { ctaValue: string; ctaLabel: string } {
  const cleanDigits = rawValue.replace(/[^\d+]/g, '');
  if (ctaType === 'whatsapp') {
    const waDigits = cleanDigits.replace(/^\+/, '');
    if (!waDigits) return { ctaValue: '', ctaLabel: 'Send WhatsApp Message' };
    const textParam = prefillMessage.trim()
      ? `?text=${encodeURIComponent(prefillMessage.trim())}`
      : '';
    return {
      ctaValue: `https://wa.me/${waDigits}${textParam}`,
      ctaLabel: 'Message on WhatsApp',
    };
  }
  if (ctaType === 'call') {
    if (!cleanDigits) return { ctaValue: '', ctaLabel: 'Call Now' };
    return {
      ctaValue: `tel:${cleanDigits}`,
      ctaLabel: `Call ${cleanDigits}`,
    };
  }
  if (ctaType === 'link') {
    const safe = validateSafeUrl(rawValue, ['https:', 'http:']);
    return {
      ctaValue: safe ?? '',
      ctaLabel: 'Learn More',
    };
  }
  return { ctaValue: '', ctaLabel: '' };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your free Google AI Studio Gemini API key in environment secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generatePostWithGemini(
  profile: BusinessProfile,
  topic?: string
): Promise<{
  headline: string;
  subheadline: string;
  badgeText: string;
  caption: string;
  hashtags: string[];
  recommendedCta: CtaType;
  templateStyle: 'editorial' | 'photo_overlay' | 'bold_offer' | 'clean_card';
  backdropId: 'minimal' | 'cafe' | 'workspace' | 'solid';
  accentColor: string;
}> {
  const ai = getAiClient();

  const ctaContext =
    profile.defaultCtaType === 'whatsapp' && profile.whatsappNumber
      ? `Include a friendly invitation to message on WhatsApp (${profile.whatsappNumber}).`
      : profile.defaultCtaType === 'call' && profile.phoneNumber
        ? `Include a friendly invitation to call (${profile.phoneNumber}).`
        : profile.defaultCtaType === 'link' && profile.websiteUrl
          ? `Include an invitation to visit ${profile.websiteUrl}.`
          : 'Keep the post warm and engaging.';

  const prompt = `Create one high-converting Facebook Page post and matching static image graphic text (NO video references) for this business:
- Business Name: ${profile.businessName}
- Category: ${profile.category}
- Products & Services: ${profile.productsServices}
- Target Audience: ${profile.targetAudience}
- Brand Tone: ${profile.brandTone}
- Language: ${profile.language}
- Topic or Today's Focus: ${topic?.trim() || 'Daily customer spotlight, key product benefit, and clear call to action'}
- Call-to-Action Context: ${ctaContext}

Return structured JSON with:
1. headline: punchy 4-8 word headline for the static image poster
2. subheadline: 8-14 word supporting line for the image poster
3. badgeText: short 2-3 word label (e.g. "Fresh Today", "Special Offer", "Now Open")
4. caption: engaging Facebook caption in ${profile.language} (2-4 short sentences, no markdown, no video mentions)
5. hashtags: 3 to 5 relevant hashtags starting with #
6. recommendedCta: one of "whatsapp", "call", "link", "none"
7. templateStyle: one of "editorial", "photo_overlay", "bold_offer", "clean_card"
8. backdropId: one of "minimal", "cafe", "workspace", "solid"
9. accentColor: hex color matching the business mood (e.g. "#1877F2", "#0F766E", "#1E293B", "#B45309")`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a practical social media marketing copywriter for small businesses. Write natural, authentic Facebook posts with matching static graphic copy. Never mention AI or video generation.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          subheadline: { type: Type.STRING },
          badgeText: { type: Type.STRING },
          caption: { type: Type.STRING },
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedCta: { type: Type.STRING },
          templateStyle: { type: Type.STRING },
          backdropId: { type: Type.STRING },
          accentColor: { type: Type.STRING },
        },
        required: [
          'headline',
          'subheadline',
          'badgeText',
          'caption',
          'hashtags',
          'recommendedCta',
          'templateStyle',
          'backdropId',
          'accentColor',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  const validCta: CtaType =
    parsed.recommendedCta === 'whatsapp' ||
    parsed.recommendedCta === 'call' ||
    parsed.recommendedCta === 'link' ||
    parsed.recommendedCta === 'none'
      ? parsed.recommendedCta
      : profile.defaultCtaType;

  const validTemplate =
    parsed.templateStyle === 'editorial' ||
    parsed.templateStyle === 'photo_overlay' ||
    parsed.templateStyle === 'bold_offer' ||
    parsed.templateStyle === 'clean_card'
      ? parsed.templateStyle
      : 'photo_overlay';

  const validBackdrop =
    parsed.backdropId === 'minimal' ||
    parsed.backdropId === 'cafe' ||
    parsed.backdropId === 'workspace' ||
    parsed.backdropId === 'solid'
      ? parsed.backdropId
      : 'minimal';

  const colorStr = typeof parsed.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(parsed.accentColor)
    ? parsed.accentColor
    : '#1877F2';

  const hashtags = Array.isArray(parsed.hashtags)
    ? parsed.hashtags
        .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
        .slice(0, 6)
        .map((h) => (h.startsWith('#') ? h : `#${h.replace(/\s+/g, '')}`))
    : [];

  return {
    headline: String(parsed.headline || profile.businessName).slice(0, 120),
    subheadline: String(parsed.subheadline || profile.productsServices).slice(0, 180),
    badgeText: String(parsed.badgeText || 'Featured').slice(0, 32),
    caption: String(parsed.caption || '').slice(0, 3000),
    hashtags,
    recommendedCta: validCta,
    templateStyle: validTemplate,
    backdropId: validBackdrop,
    accentColor: colorStr,
  };
}

async function publishPostToFacebook(
  user: UserWorkspace,
  post: PostItem
): Promise<{ facebookPostId: string; permalinkUrl: string }> {
  const page = user.pages.find((p) => p.id === post.pageId);

  // Build message including CTA link when posting to Facebook Page
  const hashtagsLine = post.hashtags.length > 0 ? `\n\n${post.hashtags.join(' ')}` : '';
  const ctaLine =
    post.ctaType !== 'none' && post.ctaValue
      ? `\n\n${post.ctaLabel || 'Connect with us'}: ${post.ctaValue}`
      : '';
  const fullMessage = `${post.caption}${ctaLine}${hashtagsLine}`.trim();

  if (!user.isDemo && post.targetType === 'page' && page?.accessToken) {
    if (post.imageDataUrl) {
      const match = post.imageDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const buffer = Buffer.from(match[2], 'base64');
        const form = new FormData();
        form.append('source', new Blob([buffer], { type: mimeType }), 'post-graphic.png');
        form.append('caption', fullMessage);
        form.append('access_token', page.accessToken);

        const fbRes = await fetch(`${GRAPH_API_BASE}/${encodeURIComponent(page.id)}/photos`, {
          method: 'POST',
          body: form,
        });
        const fbData = (await fbRes.json()) as {
          id?: string;
          post_id?: string;
          error?: { message?: string };
        };
        if (!fbRes.ok || fbData.error) {
          throw new Error(fbData.error?.message || 'Facebook Graph API photo publish failed.');
        }
        const fbPostId = fbData.post_id || fbData.id || `fb_${Date.now()}`;
        return {
          facebookPostId: fbPostId,
          permalinkUrl: `https://www.facebook.com/${fbPostId}`,
        };
      }
    }

    const params = new URLSearchParams({
      message: fullMessage,
      access_token: page.accessToken,
    });
    if (post.ctaType === 'link' && post.ctaValue) {
      params.set('link', post.ctaValue);
    }
    const fbRes = await fetch(`${GRAPH_API_BASE}/${encodeURIComponent(page.id)}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const fbData = (await fbRes.json()) as { id?: string; error?: { message?: string } };
    if (!fbRes.ok || fbData.error) {
      throw new Error(fbData.error?.message || 'Facebook Graph API feed publish failed.');
    }
    const fbPostId = fbData.id || `fb_${Date.now()}`;
    return {
      facebookPostId: fbPostId,
      permalinkUrl: `https://www.facebook.com/${fbPostId}`,
    };
  }

  // Sandbox / Demo publishing (or Profile share-ready state)
  const simulatedId = `fb_pub_${crypto.randomBytes(5).toString('hex')}`;
  return {
    facebookPostId: simulatedId,
    permalinkUrl: 'https://www.facebook.com',
  };
}

function getUserPostsCount(userId: string): number {
  const store = readStore();
  return Object.values(store.posts).filter(
    (p) => p.userId === userId && p.status === 'published'
  ).length;
}

function checkSubscriptionAllowsPublish(user: UserWorkspace): boolean {
  if (user.plan === 'pro' || user.plan === 'growth') {
    return true;
  }
  const used = getUserPostsCount(user.id);
  return used < user.trialPostsLimit;
}

async function runScheduledAndDailyJobs(): Promise<{
  publishedCount: number;
  dailyGeneratedCount: number;
  errors: string[];
}> {
  const store = readStore();
  const now = new Date();
  const todayDateStr = now.toISOString().slice(0, 10);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  let publishedCount = 0;
  let dailyGeneratedCount = 0;
  const errors: string[] = [];

  // 1. Publish any due scheduled posts
  const duePosts = Object.values(store.posts).filter(
    (p) => p.status === 'scheduled' && p.scheduledAt && new Date(p.scheduledAt) <= now
  );

  for (const post of duePosts) {
    const user = store.users[post.userId];
    if (!user) continue;
    if (!checkSubscriptionAllowsPublish(user)) {
      post.status = 'failed';
      post.errorMessage = 'Free trial post limit reached. Upgrade via Card Checkout to continue auto-posting.';
      continue;
    }
    try {
      const result = await publishPostToFacebook(user, post);
      post.status = 'published';
      post.publishedAt = new Date().toISOString();
      post.facebookPostId = result.facebookPostId;
      post.permalinkUrl = result.permalinkUrl;
      post.errorMessage = undefined;
      publishedCount += 1;
    } catch (err) {
      post.status = 'failed';
      post.errorMessage = err instanceof Error ? err.message : 'Publishing error';
      errors.push(post.errorMessage);
    }
  }

  // 2. Check Daily Auto-Post schedules for users who enabled dailyAutoPostEnabled
  for (const user of Object.values(store.users)) {
    const profile = user.businessProfile;
    if (!profile.dailyAutoPostEnabled) continue;
    if (user.lastAutoPostDate === todayDateStr) continue;
    if (currentHHMM < profile.dailyPostTime) continue;
    if (!checkSubscriptionAllowsPublish(user)) continue;

    // Only auto-generate when GEMINI_API_KEY is present
    if (!process.env.GEMINI_API_KEY?.trim()) continue;

    try {
      const generated = await generatePostWithGemini(profile);
      const selectedPage =
        user.pages.find((p) => p.id === profile.selectedPageId) ?? user.pages[0];
      const rawCtaValue =
        generated.recommendedCta === 'whatsapp'
          ? profile.whatsappNumber
          : generated.recommendedCta === 'call'
            ? profile.phoneNumber
            : generated.recommendedCta === 'link'
              ? profile.websiteUrl
              : '';
      const cta = buildCtaDetails(
        generated.recommendedCta,
        rawCtaValue,
        profile.ctaPrefillMessage
      );

      const newPost: PostItem = {
        id: `post_${crypto.randomBytes(6).toString('hex')}`,
        userId: user.id,
        headline: generated.headline,
        subheadline: generated.subheadline,
        badgeText: generated.badgeText,
        caption: generated.caption,
        hashtags: generated.hashtags,
        templateStyle: generated.templateStyle,
        backdropId: generated.backdropId,
        accentColor: generated.accentColor,
        ctaType: generated.recommendedCta,
        ctaValue: cta.ctaValue,
        ctaLabel: cta.ctaLabel,
        targetType: profile.targetType,
        pageId: selectedPage?.id || 'personal_profile',
        pageName:
          profile.targetType === 'profile'
            ? `${user.name} (Profile)`
            : selectedPage?.name || profile.businessName,
        status: 'published',
        scheduledAt: now.toISOString(),
        publishedAt: now.toISOString(),
        isDailyAuto: true,
        comments: [],
        createdAt: now.toISOString(),
      };

      const pubRes = await publishPostToFacebook(user, newPost);
      newPost.facebookPostId = pubRes.facebookPostId;
      newPost.permalinkUrl = pubRes.permalinkUrl;
      store.posts[newPost.id] = newPost;
      user.lastAutoPostDate = todayDateStr;
      dailyGeneratedCount += 1;
      publishedCount += 1;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Daily auto-post failed');
    }
  }

  writeStore(store);
  return { publishedCount, dailyGeneratedCount, errors };
}

function authenticate(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME] || null;
  const token = bearerToken || cookieToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Facebook.' });
    return;
  }

  // For cookie-only mutations, verify custom header or matching origin
  if (!bearerToken && cookieToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const requestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host');
    const originHost = origin ? (() => { try { return new URL(origin).host; } catch { return ''; } })() : '';
    if (!requestedWith && originHost !== host) {
      res.status(403).json({ error: 'Cross-site mutation blocked.' });
      return;
    }
  }

  const store = readStore();
  const session = store.sessions[token];
  if (!session) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const user = store.users[session.userId];
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  req.user = user;
  req.sessionToken = token;
  next();
}

function sanitizeUserForClient(user: UserWorkspace) {
  const publishedCount = getUserPostsCount(user.id);
  return {
    id: user.id,
    facebookUserId: user.facebookUserId,
    name: user.name,
    avatarUrl: user.avatarUrl,
    isDemo: user.isDemo,
    pages: user.pages.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      fanCount: p.fanCount,
      avatarUrl: p.avatarUrl,
    })),
    businessProfile: user.businessProfile,
    plan: user.plan,
    billingStatus: user.billingStatus,
    cardLast4: user.cardLast4,
    trialPostsLimit: user.trialPostsLimit,
    publishedCount,
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    facebookOAuthConfigured: Boolean(
      process.env.FACEBOOK_APP_ID?.trim() && process.env.FACEBOOK_APP_SECRET?.trim()
    ),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // 1. Health & Auth Config
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Connect Facebook Tasks' });
  });

  app.get('/api/auth/session', (req: AuthedRequest, res) => {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookies = parseCookies(req.headers.cookie);
    const token = bearerToken || cookies[SESSION_COOKIE_NAME];

    if (!token) {
      res.json({ authenticated: false, facebookOAuthConfigured: Boolean(process.env.FACEBOOK_APP_ID?.trim() && process.env.FACEBOOK_APP_SECRET?.trim()) });
      return;
    }

    const store = readStore();
    const session = store.sessions[token];
    const user = session ? store.users[session.userId] : undefined;
    if (!session || !user) {
      res.json({ authenticated: false, facebookOAuthConfigured: Boolean(process.env.FACEBOOK_APP_ID?.trim() && process.env.FACEBOOK_APP_SECRET?.trim()) });
      return;
    }

    res.json({
      authenticated: true,
      token,
      user: sanitizeUserForClient(user),
    });
  });

  // 2. Facebook OAuth 2.0 URL Generator (Provider URL directly for popup)
  app.get('/api/auth/facebook/url', (req, res) => {
    const appId = process.env.FACEBOOK_APP_ID?.trim();
    const appSecret = process.env.FACEBOOK_APP_SECRET?.trim();
    const redirectUri = `${getAppUrl(req)}/auth/callback`;

    if (!appId || !appSecret) {
      res.json({
        configured: false,
        redirectUri,
      });
      return;
    }

    const state = crypto.randomBytes(24).toString('hex');
    const store = readStore();
    store.oauthStates[state] = { state, createdAt: Date.now() };
    // Prune expired states (> 15 mins)
    const cutoff = Date.now() - 15 * 60 * 1000;
    for (const key of Object.keys(store.oauthStates)) {
      if (store.oauthStates[key].createdAt < cutoff) {
        delete store.oauthStates[key];
      }
    }
    writeStore(store);

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      response_type: 'code',
      scope: 'public_profile,pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement',
    });

    res.json({
      configured: true,
      url: `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`,
      redirectUri,
    });
  });

  // 3. Facebook OAuth Callback Handler
  const handleFacebookCallback = async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const appId = process.env.FACEBOOK_APP_ID?.trim();
    const appSecret = process.env.FACEBOOK_APP_SECRET?.trim();
    const redirectUri = `${getAppUrl(req)}/auth/callback`;

    const store = readStore();
    const validState = state && store.oauthStates[state];
    if (!code || !validState || !appId || !appSecret) {
      res.status(400).send(`
        <!doctype html>
        <html><body style="font-family:sans-serif;padding:24px;">
          <h3>Facebook Login Cancelled or Invalid</h3>
          <p>Please close this window and try connecting again.</p>
        </body></html>
      `);
      return;
    }
    delete store.oauthStates[state];

    try {
      const tokenParams = new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri,
        code,
      });
      const tokenRes = await fetch(`${GRAPH_API_BASE}/oauth/access_token?${tokenParams.toString()}`);
      const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: { message?: string } };
      if (!tokenRes.ok || !tokenJson.access_token) {
        throw new Error(tokenJson.error?.message || 'Failed to exchange Facebook authorization code.');
      }

      const accessToken = tokenJson.access_token;
      const [meRes, pagesRes] = await Promise.all([
        fetch(`${GRAPH_API_BASE}/me?fields=id,name,picture.type(large)&access_token=${encodeURIComponent(accessToken)}`),
        fetch(`${GRAPH_API_BASE}/me/accounts?fields=id,name,category,fan_count,access_token,picture&access_token=${encodeURIComponent(accessToken)}`),
      ]);

      const meData = (await meRes.json()) as {
        id?: string;
        name?: string;
        picture?: { data?: { url?: string } };
      };
      const pagesData = (await pagesRes.json()) as {
        data?: Array<{
          id: string;
          name: string;
          category?: string;
          fan_count?: number;
          access_token?: string;
          picture?: { data?: { url?: string } };
        }>;
      };

      const fbId = meData.id || `fb_${crypto.randomBytes(6).toString('hex')}`;
      const existingUser = Object.values(store.users).find((u) => u.facebookUserId === fbId);

      const mappedPages: FacebookPageInfo[] = (pagesData.data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category || 'Facebook Page',
        fanCount: p.fan_count || 0,
        avatarUrl: p.picture?.data?.url || '/src/assets/images/business_page_avatar_1796815921828.jpg',
        accessToken: p.access_token,
      }));

      const userId = existingUser?.id || `fbuser_${crypto.randomBytes(6).toString('hex')}`;
      const defaultPage = mappedPages[0];
      const user: UserWorkspace = existingUser
        ? {
            ...existingUser,
            name: meData.name || existingUser.name,
            avatarUrl: meData.picture?.data?.url || existingUser.avatarUrl,
            isDemo: false,
            userAccessToken: accessToken,
            pages: mappedPages.length > 0 ? mappedPages : existingUser.pages,
          }
        : {
            id: userId,
            facebookUserId: fbId,
            name: meData.name || 'Facebook Business User',
            avatarUrl: meData.picture?.data?.url || '/src/assets/images/business_page_avatar_1796815921828.jpg',
            isDemo: false,
            userAccessToken: accessToken,
            pages: mappedPages,
            businessProfile: {
              businessName: defaultPage?.name || `${meData.name || 'My'} Business`,
              category: defaultPage?.category || 'Local Business',
              productsServices: '',
              targetAudience: '',
              brandTone: 'Friendly',
              language: 'English',
              targetType: mappedPages.length > 0 ? 'page' : 'profile',
              selectedPageId: defaultPage?.id || '',
              dailyAutoPostEnabled: false,
              dailyPostTime: '09:00',
              defaultCtaType: 'whatsapp',
              whatsappNumber: '',
              phoneNumber: '',
              websiteUrl: '',
              ctaPrefillMessage: 'Hi! I saw your Facebook post and want to know more.',
            },
            plan: 'trial',
            billingStatus: 'trialing',
            trialPostsLimit: 5,
            createdAt: new Date().toISOString(),
          };

      const sessionToken = crypto.randomBytes(32).toString('hex');
      store.users[user.id] = user;
      store.sessions[sessionToken] = {
        token: sessionToken,
        userId: user.id,
        createdAt: Date.now(),
      };
      writeStore(store);

      setSessionCookie(res, sessionToken);
      const safePayload = JSON.stringify({ type: 'OAUTH_AUTH_SUCCESS', token: sessionToken });
      res.send(`<!doctype html>
        <html>
          <body style="font-family:sans-serif;padding:24px;">
            <p>Facebook account connected. Returning to Connect Facebook Tasks...</p>
            <script>
              if (window.opener) {
                window.opener.postMessage(${safePayload}, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
          </body>
        </html>`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OAuth error';
      res.status(500).send(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;"><h3>Connection Failed</h3><p>${msg.replace(/[<>&]/g, '')}</p></body></html>`);
    }
  };

  app.get(['/auth/callback', '/auth/callback/'], handleFacebookCallback);

  // 4. Demo Facebook Login (for instant sandbox testing without Meta App credentials)
  app.post('/api/auth/demo-login', (_req, res) => {
    const store = readStore();
    const { user, seedPosts } = createDemoWorkspace();
    const sessionToken = crypto.randomBytes(32).toString('hex');

    store.users[user.id] = user;
    for (const p of seedPosts) {
      store.posts[p.id] = p;
    }
    store.sessions[sessionToken] = {
      token: sessionToken,
      userId: user.id,
      createdAt: Date.now(),
    };
    writeStore(store);

    setSessionCookie(res, sessionToken);
    res.json({
      authenticated: true,
      token: sessionToken,
      user: sanitizeUserForClient(user),
    });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookies = parseCookies(req.headers.cookie);
    const token = bearerToken || cookies[SESSION_COOKIE_NAME];

    if (token) {
      const store = readStore();
      delete store.sessions[token];
      writeStore(store);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // 5. Business Profile Endpoints
  app.get('/api/business-profile', authenticate, (req: AuthedRequest, res) => {
    res.json({ businessProfile: req.user!.businessProfile });
  });

  app.put('/api/business-profile', authenticate, (req: AuthedRequest, res) => {
    const body = req.body as Partial<BusinessProfile>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid business profile payload.' });
      return;
    }

    const store = readStore();
    const user = store.users[req.user!.id];
    const current = user.businessProfile;

    const validTone =
      body.brandTone === 'Friendly' ||
      body.brandTone === 'Professional' ||
      body.brandTone === 'Promotional' ||
      body.brandTone === 'Educational'
        ? body.brandTone
        : current.brandTone;

    const validCta: CtaType =
      body.defaultCtaType === 'whatsapp' ||
      body.defaultCtaType === 'call' ||
      body.defaultCtaType === 'link' ||
      body.defaultCtaType === 'none'
        ? body.defaultCtaType
        : current.defaultCtaType;

    const validTarget: TargetType =
      body.targetType === 'page' || body.targetType === 'profile'
        ? body.targetType
        : current.targetType;

    const safeWebsite =
      typeof body.websiteUrl === 'string' && body.websiteUrl.trim()
        ? validateSafeUrl(body.websiteUrl, ['https:', 'http:']) ?? current.websiteUrl
        : typeof body.websiteUrl === 'string'
          ? ''
          : current.websiteUrl;

    const timeStr =
      typeof body.dailyPostTime === 'string' && /^\d{2}:\d{2}$/.test(body.dailyPostTime)
        ? body.dailyPostTime
        : current.dailyPostTime;

    user.businessProfile = {
      businessName: String(body.businessName ?? current.businessName).trim().slice(0, 120),
      category: String(body.category ?? current.category).trim().slice(0, 120),
      productsServices: String(body.productsServices ?? current.productsServices).trim().slice(0, 1000),
      targetAudience: String(body.targetAudience ?? current.targetAudience).trim().slice(0, 600),
      brandTone: validTone,
      language: String(body.language ?? current.language).trim().slice(0, 60),
      targetType: validTarget,
      selectedPageId: String(body.selectedPageId ?? current.selectedPageId).trim().slice(0, 120),
      dailyAutoPostEnabled:
        typeof body.dailyAutoPostEnabled === 'boolean'
          ? body.dailyAutoPostEnabled
          : current.dailyAutoPostEnabled,
      dailyPostTime: timeStr,
      defaultCtaType: validCta,
      whatsappNumber: String(body.whatsappNumber ?? current.whatsappNumber).trim().slice(0, 32),
      phoneNumber: String(body.phoneNumber ?? current.phoneNumber).trim().slice(0, 32),
      websiteUrl: safeWebsite,
      ctaPrefillMessage: String(body.ctaPrefillMessage ?? current.ctaPrefillMessage).trim().slice(0, 240),
    };

    writeStore(store);
    res.json({ user: sanitizeUserForClient(user) });
  });

  // 6. AI Content & Graphic Direction Generation (Gemini Free Tier: gemini-4-hydrogen)
  app.post('/api/ai/generate-post', authenticate, async (req: AuthedRequest, res) => {
    try {
      const { topic } = (req.body || {}) as { topic?: string };
      const profile = req.user!.businessProfile;
      if (!profile.businessName.trim() || !profile.productsServices.trim()) {
        res.status(400).json({
          error: 'Please fill in your Business Name and Products/Services first so AI can write tailored posts.',
        });
        return;
      }

      const generated = await generatePostWithGemini(profile, topic);
      res.json({ generated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI generation failed.';
      res.status(502).json({ error: msg });
    }
  });

  // 7. Posts List, Creation, Scheduling, Publishing, Editing, Deleting
  app.get('/api/posts', authenticate, (req: AuthedRequest, res) => {
    const store = readStore();
    const items = Object.values(store.posts)
      .filter((p) => p.userId === req.user!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ posts: items });
  });

  app.post('/api/posts', authenticate, async (req: AuthedRequest, res) => {
    try {
      const body = req.body as {
        action?: 'publish_now' | 'schedule' | 'draft';
        headline?: string;
        subheadline?: string;
        badgeText?: string;
        caption?: string;
        hashtags?: string[];
        templateStyle?: 'editorial' | 'photo_overlay' | 'bold_offer' | 'clean_card';
        backdropId?: 'minimal' | 'cafe' | 'workspace' | 'solid';
        accentColor?: string;
        imageDataUrl?: string;
        ctaType?: CtaType;
        ctaRawValue?: string;
        ctaPrefillMessage?: string;
        targetType?: TargetType;
        pageId?: string;
        scheduledAt?: string;
      };

      const action = body.action || 'schedule';
      const caption = String(body.caption || '').trim();
      if (!caption) {
        res.status(400).json({ error: 'Post caption cannot be empty.' });
        return;
      }

      const store = readStore();
      const user = store.users[req.user!.id];
      if (action === 'publish_now' && !checkSubscriptionAllowsPublish(user)) {
        res.status(402).json({
          error: 'Free trial limit (5 published posts) reached. Upgrade via Debit/Credit Card to publish unlimited posts.',
          upgradeRequired: true,
        });
        return;
      }

      const imageDataUrl = validateImageDataUrl(body.imageDataUrl);
      const ctaType: CtaType =
        body.ctaType === 'whatsapp' ||
        body.ctaType === 'call' ||
        body.ctaType === 'link' ||
        body.ctaType === 'none'
          ? body.ctaType
          : 'none';
      const ctaDetails = buildCtaDetails(
        ctaType,
        String(body.ctaRawValue || ''),
        String(body.ctaPrefillMessage || user.businessProfile.ctaPrefillMessage)
      );

      if (ctaType !== 'none' && !ctaDetails.ctaValue) {
        res.status(400).json({
          error: `Please provide a valid ${ctaType === 'whatsapp' ? 'WhatsApp number' : ctaType === 'call' ? 'phone number' : 'https:// website link'} for your Call-to-Action button.`,
        });
        return;
      }

      const targetType: TargetType = body.targetType === 'profile' ? 'profile' : 'page';
      const selectedPage =
        user.pages.find((p) => p.id === (body.pageId || user.businessProfile.selectedPageId)) ??
        user.pages[0];

      const post: PostItem = {
        id: `post_${crypto.randomBytes(6).toString('hex')}`,
        userId: user.id,
        headline: String(body.headline || user.businessProfile.businessName).slice(0, 120),
        subheadline: String(body.subheadline || '').slice(0, 180),
        badgeText: String(body.badgeText || '').slice(0, 32),
        caption: caption.slice(0, 3000),
        hashtags: Array.isArray(body.hashtags)
          ? body.hashtags.filter((h): h is string => typeof h === 'string').slice(0, 10)
          : [],
        templateStyle: body.templateStyle || 'photo_overlay',
        backdropId: body.backdropId || 'minimal',
        accentColor:
          typeof body.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(body.accentColor)
            ? body.accentColor
            : '#1877F2',
        imageDataUrl,
        ctaType,
        ctaValue: ctaDetails.ctaValue,
        ctaLabel: ctaDetails.ctaLabel,
        targetType,
        pageId: targetType === 'profile' ? 'personal_profile' : selectedPage?.id || 'default_page',
        pageName:
          targetType === 'profile'
            ? `${user.name} (Profile)`
            : selectedPage?.name || user.businessProfile.businessName,
        status: action === 'draft' ? 'draft' : action === 'schedule' ? 'scheduled' : 'published',
        scheduledAt:
          action === 'schedule'
            ? body.scheduledAt && !Number.isNaN(Date.parse(body.scheduledAt))
              ? new Date(body.scheduledAt).toISOString()
              : new Date(Date.now() + 60 * 60 * 1000).toISOString()
            : null,
        publishedAt: null,
        comments: [],
        createdAt: new Date().toISOString(),
      };

      if (action === 'publish_now') {
        const pub = await publishPostToFacebook(user, post);
        post.publishedAt = new Date().toISOString();
        post.facebookPostId = pub.facebookPostId;
        post.permalinkUrl = pub.permalinkUrl;
      }

      store.posts[post.id] = post;
      writeStore(store);
      res.status(201).json({ post, user: sanitizeUserForClient(user) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save post.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/posts/:id/publish', authenticate, async (req: AuthedRequest, res) => {
    const store = readStore();
    const post = store.posts[req.params.id];
    if (!post || post.userId !== req.user!.id) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const user = store.users[req.user!.id];
    if (!checkSubscriptionAllowsPublish(user)) {
      res.status(402).json({
        error: 'Free trial limit reached. Upgrade via Debit/Credit Card to publish more posts.',
        upgradeRequired: true,
      });
      return;
    }

    try {
      const pub = await publishPostToFacebook(user, post);
      post.status = 'published';
      post.publishedAt = new Date().toISOString();
      post.facebookPostId = pub.facebookPostId;
      post.permalinkUrl = pub.permalinkUrl;
      post.errorMessage = undefined;
      writeStore(store);
      res.json({ post, user: sanitizeUserForClient(user) });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Publish failed.' });
    }
  });

  app.delete('/api/posts/:id', authenticate, (req: AuthedRequest, res) => {
    const store = readStore();
    const post = store.posts[req.params.id];
    if (!post || post.userId !== req.user!.id) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    delete store.posts[req.params.id];
    writeStore(store);
    res.json({ ok: true });
  });

  // 8. Facebook Comments Management
  app.post('/api/facebook/posts/:id/comments', authenticate, async (req: AuthedRequest, res) => {
    const message = String((req.body as { message?: string })?.message || '').trim();
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Comment message must be 1 to 2000 characters.' });
      return;
    }

    const store = readStore();
    const post = store.posts[req.params.id];
    if (!post || post.userId !== req.user!.id) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const user = store.users[req.user!.id];
    const page = user.pages.find((p) => p.id === post.pageId);

    let commentId = `cmt_${crypto.randomBytes(5).toString('hex')}`;
    if (!user.isDemo && page?.accessToken && post.facebookPostId) {
      try {
        const params = new URLSearchParams({
          message,
          access_token: page.accessToken,
        });
        const fbRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(post.facebookPostId)}/comments`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString(),
          }
        );
        const fbData = (await fbRes.json()) as { id?: string; error?: { message?: string } };
        if (!fbRes.ok || fbData.error) {
          throw new Error(fbData.error?.message || 'Facebook comment API error');
        }
        if (fbData.id) commentId = fbData.id;
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Failed to post comment to Facebook.',
        });
        return;
      }
    }

    post.comments.push({
      id: commentId,
      authorName: post.pageName || user.name,
      message,
      createdAt: new Date().toISOString(),
      isPageReply: true,
    });
    writeStore(store);
    res.status(201).json({ post });
  });

  // 9. Scheduler / GitHub Actions Cron Endpoint
  app.post('/api/cron/run', async (req: AuthedRequest, res) => {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const headerSecret = req.headers['x-cron-secret'];

    // Allow either valid CRON_SECRET header OR authenticated user trigger
    if (cronSecret && headerSecret === cronSecret) {
      const result = await runScheduledAndDailyJobs();
      res.json(result);
      return;
    }

    authenticate(req, res, async () => {
      const result = await runScheduledAndDailyJobs();
      const store = readStore();
      const user = store.users[req.user!.id];
      res.json({ ...result, user: user ? sanitizeUserForClient(user) : undefined });
    });
  });

  // 10. Debit/Credit Card SaaS Billing (Stripe Checkout or Built-in Sandbox Card Checkout)
  app.post('/api/billing/create-checkout-session', authenticate, async (req: AuthedRequest, res) => {
    const { plan } = (req.body || {}) as { plan?: PlanTier };
    const selectedPlan: PlanTier = plan === 'growth' ? 'growth' : 'pro';
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();

    if (!stripeKey) {
      res.json({
        mode: 'sandbox',
        plan: selectedPlan,
        amountUsd: selectedPlan === 'growth' ? 39 : 19,
      });
      return;
    }

    try {
      const appUrl = getAppUrl(req);
      const amountCents = selectedPlan === 'growth' ? '3900' : '1900';
      const params = new URLSearchParams({
        'payment_method_types[0]': 'card',
        mode: 'subscription',
        success_url: `${appUrl}/?checkout=success&plan=${selectedPlan}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/?checkout=cancelled`,
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][product_data][name]':
          selectedPlan === 'growth'
            ? 'Connect Facebook Tasks — Growth Plan'
            : 'Connect Facebook Tasks — Pro Monthly',
        'line_items[0][price_data][recurring][interval]': 'month',
        'line_items[0][price_data][unit_amount]': amountCents,
        'line_items[0][quantity]': '1',
        client_reference_id: req.user!.id,
      });

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const stripeData = (await stripeRes.json()) as {
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok || !stripeData.url) {
        throw new Error(stripeData.error?.message || 'Stripe Checkout session failed.');
      }

      res.json({ mode: 'stripe', url: stripeData.url });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to start card checkout.',
      });
    }
  });

  app.post('/api/billing/sandbox-checkout', authenticate, (req: AuthedRequest, res) => {
    if (process.env.STRIPE_SECRET_KEY?.trim()) {
      res.status(400).json({ error: 'Live Stripe mode is active; use Stripe Checkout.' });
      return;
    }
    const { plan, cardNumber, cardholderName, expiry, cvc } = (req.body || {}) as {
      plan?: PlanTier;
      cardNumber?: string;
      cardholderName?: string;
      expiry?: string;
      cvc?: string;
    };

    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
      res.status(400).json({ error: 'Enter a valid 16-digit debit or credit card number.' });
      return;
    }
    if (!String(cardholderName || '').trim()) {
      res.status(400).json({ error: 'Cardholder name is required.' });
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(String(expiry || '').trim())) {
      res.status(400).json({ error: 'Expiry must be in MM/YY format.' });
      return;
    }
    if (!/^\d{3,4}$/.test(String(cvc || '').trim())) {
      res.status(400).json({ error: 'CVC must be 3 or 4 digits.' });
      return;
    }

    const store = readStore();
    const user = store.users[req.user!.id];
    user.plan = plan === 'growth' ? 'growth' : 'pro';
    user.billingStatus = 'active';
    user.cardLast4 = digits.slice(-4);
    writeStore(store);

    res.json({ ok: true, user: sanitizeUserForClient(user) });
  });

  app.post('/api/billing/verify-stripe-session', authenticate, async (req: AuthedRequest, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    const sessionId = String((req.body as { sessionId?: string })?.sessionId || '').trim();
    const plan = (req.body as { plan?: PlanTier })?.plan === 'growth' ? 'growth' : 'pro';

    if (!stripeKey || !sessionId) {
      res.status(400).json({ error: 'Missing Stripe session verification parameters.' });
      return;
    }

    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${stripeKey}` },
      }
    );
    const data = (await stripeRes.json()) as {
      payment_status?: string;
      client_reference_id?: string;
    };
    if (!stripeRes.ok || data.payment_status !== 'paid') {
      res.status(400).json({ error: 'Payment not completed yet.' });
      return;
    }
    if (data.client_reference_id && data.client_reference_id !== req.user!.id) {
      res.status(403).json({ error: 'Session does not belong to current user.' });
      return;
    }

    const store = readStore();
    const user = store.users[req.user!.id];
    user.plan = plan;
    user.billingStatus = 'active';
    writeStore(store);
    res.json({ ok: true, user: sanitizeUserForClient(user) });
  });

  // Periodic background scheduler for due posts & daily auto-posts
  setInterval(() => {
    void runScheduledAndDailyJobs().catch((err) => {
      console.error('Scheduler tick error:', err);
    });
  }, 30_000);

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Connect Facebook Tasks running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
