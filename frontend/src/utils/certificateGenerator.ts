import logoUrl from '../assets/risingstar10x-logo.jpg';

export type CertificateFormat = 'png' | 'jpeg';

export interface CertificateParams {
  recipientName: string;
  certificateType: 'YOGA_WEEK' | 'MASTERY';
  programTitle: string;
  subtitle: string;
  description: string;
  completionDate: string;
  certificateId: string;
}

const CANVAS_WIDTH = 1600;
const CANVAS_HEIGHT = 1131;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawVerifiedSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();

  // Outer dashed ring
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#F2F9E6';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#166534';
  ctx.stroke();

  // Inner solid ring
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#65A30D';
  ctx.stroke();

  // Center star
  const spikes = 5;
  const outerRadius = 18;
  const innerRadius = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy - 4 + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#15803D';
  ctx.fill();

  // Seal label
  ctx.fillStyle = '#14532D';
  ctx.font = '700 10px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VERIFIED', cx, cy + 24);

  ctx.restore();
}

export async function renderCertificateToDataUrl(
  params: CertificateParams,
  format: CertificateFormat = 'png'
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize canvas context.');
  }

  // 1. Clean warm-white background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle ambient corner glows
  const topGlow = ctx.createRadialGradient(CANVAS_WIDTH - 140, 120, 20, CANVAS_WIDTH - 140, 120, 520);
  topGlow.addColorStop(0, 'rgba(190, 242, 100, 0.22)');
  topGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const bottomGlow = ctx.createRadialGradient(140, CANVAS_HEIGHT - 120, 20, 140, CANVAS_HEIGHT - 120, 480);
  bottomGlow.addColorStop(0, 'rgba(22, 101, 52, 0.08)');
  bottomGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 2. Outer card frame
  const pad = 44;
  drawRoundedRect(ctx, pad, pad, CANVAS_WIDTH - pad * 2, CANVAS_HEIGHT - pad * 2, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#DCE5D5';
  ctx.stroke();

  // Inner fine border
  const innerPad = 62;
  drawRoundedRect(ctx, innerPad, innerPad, CANVAS_WIDTH - innerPad * 2, CANVAS_HEIGHT - innerPad * 2, 16);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#166534';
  ctx.stroke();

  // Top gradient accent bar inside frame
  const barGrad = ctx.createLinearGradient(innerPad, 0, CANVAS_WIDTH - innerPad, 0);
  barGrad.addColorStop(0, '#0D5C2E');
  barGrad.addColorStop(0.5, '#22A121');
  barGrad.addColorStop(1, '#84CC16');
  ctx.fillStyle = barGrad;
  ctx.fillRect(innerPad + 32, innerPad - 1, CANVAS_WIDTH - (innerPad + 32) * 2, 6);

  // Corner geometric accents
  const cornerSize = 24;
  ctx.strokeStyle = '#65A30D';
  ctx.lineWidth = 3.5;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(innerPad + 16, innerPad + 16 + cornerSize);
  ctx.lineTo(innerPad + 16, innerPad + 16);
  ctx.lineTo(innerPad + 16 + cornerSize, innerPad + 16);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH - innerPad - 16 - cornerSize, innerPad + 16);
  ctx.lineTo(CANVAS_WIDTH - innerPad - 16, innerPad + 16);
  ctx.lineTo(CANVAS_WIDTH - innerPad - 16, innerPad + 16 + cornerSize);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(innerPad + 16, CANVAS_HEIGHT - innerPad - 16 - cornerSize);
  ctx.lineTo(innerPad + 16, CANVAS_HEIGHT - innerPad - 16);
  ctx.lineTo(innerPad + 16 + cornerSize, CANVAS_HEIGHT - innerPad - 16);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH - innerPad - 16 - cornerSize, CANVAS_HEIGHT - innerPad - 16);
  ctx.lineTo(CANVAS_WIDTH - innerPad - 16, CANVAS_HEIGHT - innerPad - 16);
  ctx.lineTo(CANVAS_WIDTH - innerPad - 16, CANVAS_HEIGHT - innerPad - 16 - cornerSize);
  ctx.stroke();

  // 3. RisingStar10x Logo (top center)
  try {
    const logo = await loadImage(logoUrl);
    const maxLogoW = 310;
    const maxLogoH = 155;
    const scale = Math.min(maxLogoW / logo.width, maxLogoH / logo.height);
    const drawW = logo.width * scale;
    const drawH = logo.height * scale;
    ctx.drawImage(logo, (CANVAS_WIDTH - drawW) / 2, 98, drawW, drawH);
  } catch {
    ctx.fillStyle = '#0D5C2E';
    ctx.font = '800 40px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RisingStar10x', CANVAS_WIDTH / 2, 170);
  }

  // 4. Certificate Heading
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Pill badge
  const pillW = 360;
  const pillH = 38;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  const pillY = 282;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 19);
  ctx.fillStyle = '#ECF7D6';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#BEF264';
  ctx.stroke();

  ctx.fillStyle = '#14532D';
  ctx.font = '700 15px "Inter", sans-serif';
  ctx.fillText('CERTIFICATE OF COMPLETION', CANVAS_WIDTH / 2, pillY + pillH / 2 + 1);

  // Subtitle
  ctx.fillStyle = '#475569';
  ctx.font = '600 18px "Inter", sans-serif';
  ctx.fillText(params.subtitle.toUpperCase(), CANVAS_WIDTH / 2, 355);

  // Decorative divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2 - 220, 390);
  ctx.lineTo(CANVAS_WIDTH / 2 + 220, 390);
  ctx.stroke();

  // 5. Presented To
  ctx.fillStyle = '#64748B';
  ctx.font = '500 20px "Inter", sans-serif';
  ctx.fillText('This certificate is proudly presented to', CANVAS_WIDTH / 2, 442);

  // Recipient Name (auto-fit width)
  const displayName = params.recipientName.trim() || 'RisingStar Member';
  let nameFontSize = 64;
  ctx.font = `800 ${nameFontSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
  while (ctx.measureText(displayName).width > 1120 && nameFontSize > 34) {
    nameFontSize -= 2;
    ctx.font = `800 ${nameFontSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
  }
  ctx.fillStyle = '#111315';
  ctx.fillText(displayName, CANVAS_WIDTH / 2, 518);

  // Name underline
  const nameWidth = Math.min(Math.max(ctx.measureText(displayName).width + 80, 340), 960);
  const lineGrad = ctx.createLinearGradient(
    CANVAS_WIDTH / 2 - nameWidth / 2,
    0,
    CANVAS_WIDTH / 2 + nameWidth / 2,
    0
  );
  lineGrad.addColorStop(0, 'rgba(22, 101, 52, 0.15)');
  lineGrad.addColorStop(0.5, '#22A121');
  lineGrad.addColorStop(1, 'rgba(22, 101, 52, 0.15)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2 - nameWidth / 2, 566);
  ctx.lineTo(CANVAS_WIDTH / 2 + nameWidth / 2, 566);
  ctx.stroke();

  // 6. Achievement Title & Description
  ctx.fillStyle = '#475569';
  ctx.font = '500 21px "Inter", sans-serif';
  ctx.fillText('for successfully completing', CANVAS_WIDTH / 2, 622);

  ctx.fillStyle = '#0D5C2E';
  ctx.font = '800 36px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(params.programTitle, CANVAS_WIDTH / 2, 676);

  ctx.fillStyle = '#334155';
  ctx.font = '400 21px "Inter", sans-serif';
  const descLines = wrapText(ctx, params.description, 1020).slice(0, 3);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, 732 + idx * 32);
  });

  // 7. Footer Metadata Row
  const footerY = 925;
  const leftX = 300;
  const rightX = CANVAS_WIDTH - 300;

  // Left: Date
  ctx.fillStyle = '#111315';
  ctx.font = '700 20px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(params.completionDate, leftX, footerY - 12);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX - 130, footerY + 12);
  ctx.lineTo(leftX + 130, footerY + 12);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.fillText('DATE OF COMPLETION', leftX, footerY + 34);

  // Center: Verified Seal
  drawVerifiedSeal(ctx, CANVAS_WIDTH / 2, footerY + 4);

  // Right: Brand Authority & Certificate ID
  ctx.fillStyle = '#111315';
  ctx.font = '700 20px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText('RisingStar10x', rightX, footerY - 12);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX - 130, footerY + 12);
  ctx.lineTo(rightX + 130, footerY + 12);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.fillText(`CERT ID: ${params.certificateId}`, rightX, footerY + 34);

  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  return canvas.toDataURL(mimeType, 0.95);
}

export async function downloadCertificate(
  params: CertificateParams,
  format: CertificateFormat,
  filenameBase: string
): Promise<void> {
  const dataUrl = await renderCertificateToDataUrl(params, format);
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const safeBase = filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${safeBase || 'certificate'}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function formatCertificateDate(isoOrDateString?: string | null): string {
  const parsed = isoOrDateString ? new Date(isoOrDateString) : new Date();
  const valid = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return valid.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}
