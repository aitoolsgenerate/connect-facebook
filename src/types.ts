export type CtaType = 'whatsapp' | 'call' | 'link' | 'none';
export type TargetType = 'page' | 'profile';
export type PlanTier = 'trial' | 'pro' | 'growth';
export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';
export type TemplateStyle = 'editorial' | 'photo_overlay' | 'bold_offer' | 'clean_card';
export type BackdropId = 'minimal' | 'cafe' | 'workspace' | 'solid';

export interface FacebookPageInfo {
  id: string;
  name: string;
  category: string;
  fanCount: number;
  avatarUrl: string;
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
  dailyPostTime: string;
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
  templateStyle: TemplateStyle;
  backdropId: BackdropId;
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
  pages: FacebookPageInfo[];
  businessProfile: BusinessProfile;
  plan: PlanTier;
  billingStatus: 'trialing' | 'active';
  cardLast4?: string;
  trialPostsLimit: number;
  publishedCount: number;
  stripeConfigured: boolean;
  facebookOAuthConfigured: boolean;
}

export interface GeneratedPostCreative {
  headline: string;
  subheadline: string;
  badgeText: string;
  caption: string;
  hashtags: string[];
  recommendedCta: CtaType;
  templateStyle: TemplateStyle;
  backdropId: BackdropId;
  accentColor: string;
}
