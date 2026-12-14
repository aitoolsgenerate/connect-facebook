import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type CtaType = 'whatsapp' | 'call' | 'link' | 'none';
export type TargetType = 'page' | 'profile';
export type PlanTier = 'trial' | 'pro' | 'growth';
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export interface FacebookPageInfo {
  id: string;
  name: string;
  category: string;
  fanCount: number;
  avatarUrl: string;
  accessToken?: string;
}

export interface FacebookComment {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
  isPageReply?: boolean;
}

export interface BusinessProfile {
  businessName: string;
  category: string;
  productsServices: string;
  targetAudience: string;
  brandTone: 'Friendly' | 'Professional' | 'Promotional' | 'Educational';
  language: string;
  targetType: TargetType;
  selectedPageId: string;
  dailyAutoPostEnabled: boolean;
  dailyPostTime: string; // HH:MM (24h)
  defaultCtaType: CtaType;
  whatsappNumber: string;
  phoneNumber: string;
  websiteUrl: string;
  ctaPrefillMessage: string;
}

export interface PostItem {
  id: string;
  userId: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  caption: string;
  hashtags: string[];
  templateStyle: 'editorial' | 'photo_overlay' | 'bold_offer' | 'clean_card';
  backdropId: 'minimal' | 'cafe' | 'workspace' | 'solid';
  accentColor: string;
  imageDataUrl?: string;
  ctaType: CtaType;
  ctaValue: string;
  ctaLabel: string;
  targetType: TargetType;
  pageId: string;
  pageName: string;
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  facebookPostId?: string;
  permalinkUrl?: string;
  errorMessage?: string;
  isDailyAuto?: boolean;
  comments: FacebookComment[];
  createdAt: string;
}

export interface UserWorkspace {
  id: string;
  facebookUserId: string;
  name: string;
  avatarUrl: string;
  isDemo: boolean;
  userAccessToken?: string;
  pages: FacebookPageInfo[];
  businessProfile: BusinessProfile;
  plan: PlanTier;
  billingStatus: 'trialing' | 'active';
  cardLast4?: string;
  trialPostsLimit: number;
  lastAutoPostDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

export interface OAuthStateRecord {
  state: string;
  createdAt: number;
}

export interface StoreSchema {
  users: Record<string, UserWorkspace>;
  sessions: Record<string, SessionRecord>;
  oauthStates: Record<string, OAuthStateRecord>;
  posts: Record<string, PostItem>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const EMPTY_STORE: StoreSchema = {
  users: {},
  sessions: {},
  oauthStates: {},
  posts: {},
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readStore(): StoreSchema {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    writeStore(EMPTY_STORE);
    return structuredClone(EMPTY_STORE);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      users: parsed.users ?? {},
      sessions: parsed.sessions ?? {},
      oauthStates: parsed.oauthStates ?? {},
      posts: parsed.posts ?? {},
    };
  } catch {
    return structuredClone(EMPTY_STORE);
  }
}

export function writeStore(data: StoreSchema): void {
  ensureDataDir();
  const tempPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function createDemoWorkspace(): { user: UserWorkspace; seedPosts: PostItem[] } {
  const userId = `demo_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  tomorrow.setHours(9, 0, 0, 0);

  const page1: FacebookPageInfo = {
    id: 'page_brightleaf_roastery',
    name: 'BrightLeaf Artisan Roasters',
    category: 'Coffee Shop & Local Bakery',
    fanCount: 4820,
    avatarUrl: '/src/assets/images/business_page_avatar_1796815921828.jpg',
  };

  const page2: FacebookPageInfo = {
    id: 'page_urbancraft_studio',
    name: 'UrbanCraft Home Studio',
    category: 'Home Goods & Decor',
    fanCount: 2190,
    avatarUrl: '/src/assets/images/business_page_avatar_1796815921828.jpg',
  };

  const user: UserWorkspace = {
    id: userId,
    facebookUserId: `fb_demo_${crypto.randomBytes(4).toString('hex')}`,
    name: 'Amina Tariq',
    avatarUrl: '/src/assets/images/business_page_avatar_1796815921828.jpg',
    isDemo: true,
    pages: [page1, page2],
    businessProfile: {
      businessName: 'BrightLeaf Artisan Roasters',
      category: 'Specialty Coffee & Fresh Bakery',
      productsServices:
        'Single-origin espresso blends, sourdough pastries, same-day office coffee boxes, and custom gift tins.',
      targetAudience: 'Local coffee lovers, remote professionals, and weekend families within 10 miles.',
      brandTone: 'Friendly',
      language: 'English',
      targetType: 'page',
      selectedPageId: page1.id,
      dailyAutoPostEnabled: true,
      dailyPostTime: '09:00',
      defaultCtaType: 'whatsapp',
      whatsappNumber: '+15550194820',
      phoneNumber: '+15550194820',
      websiteUrl: 'https://brightleafroasters.example.com',
      ctaPrefillMessage: 'Hi! I saw your Facebook post and would like to order.',
    },
    plan: 'trial',
    billingStatus: 'trialing',
    trialPostsLimit: 5,
    createdAt: now.toISOString(),
  };

  const publishedPost: PostItem = {
    id: `post_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    headline: 'Fresh Morning Pour-Over & Warm Sourdough',
    subheadline: 'Order an office pastry box before 11 AM for free local drop-off.',
    badgeText: 'Daily Fresh Batch',
    caption:
      'Good mornings start with freshly roasted single-origin beans and warm sourdough straight from our stone oven. Tap the WhatsApp button below to reserve your morning box before 11 AM!',
    hashtags: ['#BrightLeafRoasters', '#FreshCoffee', '#LocalBakery', '#MorningFuel'],
    templateStyle: 'photo_overlay',
    backdropId: 'cafe',
    accentColor: '#1877F2',
    ctaType: 'whatsapp',
    ctaValue: 'https://wa.me/15550194820?text=Hi!%20I%20saw%20your%20Facebook%20post%20and%20would%20like%20to%20order.',
    ctaLabel: 'Send WhatsApp Message',
    targetType: 'page',
    pageId: page1.id,
    pageName: page1.name,
    status: 'published',
    scheduledAt: null,
    publishedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
    facebookPostId: 'fb_post_1049281',
    permalinkUrl: 'https://www.facebook.com',
    comments: [
      {
        id: 'cmt_101',
        authorName: 'Zainab Khan',
        message: 'Do you deliver cinnamon knots to Downtown North as well?',
        createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'cmt_102',
        authorName: 'BrightLeaf Artisan Roasters',
        message: 'Yes! Message us on WhatsApp with your street address and we will include them in the 11 AM run.',
        createdAt: new Date(now.getTime() - 90 * 60 * 1000).toISOString(),
        isPageReply: true,
      },
    ],
    createdAt: new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString(),
  };

  const scheduledPost: PostItem = {
    id: `post_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    headline: 'Weekend Coffee Tasting Flight',
    subheadline: 'Three seasonal roasts paired with cardamom butter croissants.',
    badgeText: 'Scheduled Daily Post',
    caption:
      'Looking for a relaxing weekend ritual? Drop by BrightLeaf Artisan Roasters for our 3-cup tasting flight, or send us a quick WhatsApp message to hold a table for your group.',
    hashtags: ['#WeekendCoffee', '#ArtisanRoast', '#CafeCulture'],
    templateStyle: 'editorial',
    backdropId: 'minimal',
    accentColor: '#1877F2',
    ctaType: 'whatsapp',
    ctaValue: 'https://wa.me/15550194820?text=Hi!%20I%20want%20to%20reserve%20a%20tasting%20flight.',
    ctaLabel: 'Book via WhatsApp',
    targetType: 'page',
    pageId: page1.id,
    pageName: page1.name,
    status: 'scheduled',
    scheduledAt: tomorrow.toISOString(),
    publishedAt: null,
    isDailyAuto: true,
    comments: [],
    createdAt: now.toISOString(),
  };

  return { user, seedPosts: [publishedPost, scheduledPost] };
}
