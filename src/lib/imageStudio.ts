import type { BackdropId, CtaType, TemplateStyle } from '../types';

export const BACKDROP_PATHS: Record<Exclude<BackdropId, 'solid'>, string> = {
  minimal: '/src/assets/images/promo_studio_minimal_1796815921222.jpg',
  cafe: '/src/assets/images/promo_cafe_lifestyle_1796815921745.jpg',
  workspace: '/src/assets/images/promo_tech_workspace_1796815921452.jpg',
};

export interface RenderGraphicOptions {
  businessName: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  templateStyle: TemplateStyle;
  backdropId: BackdropId;
  customPhotoUrl?: string;
  accentColor: string;
  ctaType: CtaType;
  ctaDisplayText?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderPostGraphicDataUrl(opts: RenderGraphicOptions): Promise<string> {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const accent = /^#[0-9A-Fa-f]{6}$/.test(opts.accentColor) ? opts.accentColor : '#1877F2';
  const photoSource =
    opts.customPhotoUrl ||
    (opts.backdropId !== 'solid' ? BACKDROP_PATHS[opts.backdropId] : undefined);

  let bgImg: HTMLImageElement | null = null;
  if (photoSource) {
    try {
      bgImg = await loadImage(photoSource);
    } catch {
      bgImg = null;
    }
  }

  // Base Canvas Fill
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, size, size);

  if (opts.templateStyle === 'photo_overlay' || opts.templateStyle === 'bold_offer') {
    if (bgImg) {
      const scale = Math.max(size / bgImg.width, size / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, (size - dw) / 2, (size - dh) / 2, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Contrast scrim for crisp legibility
    const scrim = ctx.createLinearGradient(0, 0, 0, size);
    if (opts.templateStyle === 'bold_offer') {
      scrim.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
      scrim.addColorStop(0.45, 'rgba(15, 23, 42, 0.72)');
      scrim.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
    } else {
      scrim.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
      scrim.addColorStop(0.45, 'rgba(15, 23, 42, 0.20)');
      scrim.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, size, size);

    // Top brand header
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.businessName.toUpperCase().slice(0, 32), 72, 92);

    if (opts.badgeText.trim()) {
      ctx.font = '600 24px "DM Sans", sans-serif';
      const label = opts.badgeText.trim().slice(0, 26);
      const textWidth = ctx.measureText(label).width;
      const bx = 72;
      const by = opts.templateStyle === 'bold_offer' ? 430 : 540;
      roundRectPath(ctx, bx, by, textWidth + 44, 48, 8);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(label, bx + 22, by + 32);
    }

    // Headline
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 68px "Plus Jakarta Sans", sans-serif';
    const headlineY = opts.templateStyle === 'bold_offer' ? 555 : 665;
    const hLines = wrapTextLines(ctx, opts.headline, size - 144, 3);
    hLines.forEach((line, idx) => {
      ctx.fillText(line, 72, headlineY + idx * 78);
    });

    // Subheadline
    const subY = headlineY + hLines.length * 78 + 20;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.95)';
    ctx.font = '400 32px "DM Sans", sans-serif';
    const sLines = wrapTextLines(ctx, opts.subheadline, size - 144, 2);
    sLines.forEach((line, idx) => {
      ctx.fillText(line, 72, subY + idx * 44);
    });
  } else if (opts.templateStyle === 'editorial') {
    // Crisp split editorial card (top photo, bottom clean slate panel)
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, size, size);

    if (bgImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, size, 520);
      ctx.clip();
      const scale = Math.max(size / bgImg.width, 520 / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, (size - dw) / 2, (520 - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, size, 520);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 520, size, 560);

    // Hairline divider
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 520, size, 2);

    ctx.fillStyle = accent;
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    const kicker = opts.badgeText.trim()
      ? `${opts.businessName} · ${opts.badgeText}`
      : opts.businessName;
    ctx.fillText(kicker.toUpperCase().slice(0, 44), 72, 590);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 58px "Plus Jakarta Sans", sans-serif';
    const hLines = wrapTextLines(ctx, opts.headline, size - 144, 3);
    hLines.forEach((line, idx) => {
      ctx.fillText(line, 72, 670 + idx * 68);
    });

    ctx.fillStyle = '#475569';
    ctx.font = '400 30px "DM Sans", sans-serif';
    const sLines = wrapTextLines(ctx, opts.subheadline, size - 144, 2);
    sLines.forEach((line, idx) => {
      ctx.fillText(line, 72, 670 + hLines.length * 68 + 22 + idx * 42);
    });
  } else {
    // clean_card typographic announcement
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    roundRectPath(ctx, 48, 48, size - 96, size - 96, 28);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.businessName.toUpperCase().slice(0, 36), 96, 130);

    if (opts.badgeText.trim()) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 26px "DM Sans", sans-serif';
      ctx.fillText(opts.badgeText.trim(), 96, 178);
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 74px "Plus Jakarta Sans", sans-serif';
    const hLines = wrapTextLines(ctx, opts.headline, size - 192, 4);
    hLines.forEach((line, idx) => {
      ctx.fillText(line, 96, 330 + idx * 86);
    });

    ctx.fillStyle = '#475569';
    ctx.font = '400 34px "DM Sans", sans-serif';
    const sLines = wrapTextLines(ctx, opts.subheadline, size - 192, 3);
    sLines.forEach((line, idx) => {
      ctx.fillText(line, 96, 330 + hLines.length * 86 + 34 + idx * 48);
    });
  }

  // Footer CTA Callout Strip inside Graphic (if CTA enabled)
  if (opts.ctaType !== 'none' && opts.ctaDisplayText?.trim()) {
    const stripBg = opts.ctaType === 'whatsapp' ? '#16A34A' : accent;
    const isLightBg = opts.templateStyle === 'editorial' || opts.templateStyle === 'clean_card';
    const barY = isLightBg ? 940 : 948;
    roundRectPath(ctx, 72, barY, size - 144, 72, 14);
    ctx.fillStyle = stripBg;
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    const prefix =
      opts.ctaType === 'whatsapp'
        ? 'WhatsApp:'
        : opts.ctaType === 'call'
          ? 'Call Now:'
          : 'Visit:';
    const ctaText = `${prefix} ${opts.ctaDisplayText.trim()}`.slice(0, 48);
    ctx.fillText(ctaText, 102, barY + 45);
  }

  return canvas.toDataURL('image/png', 0.92);
}
