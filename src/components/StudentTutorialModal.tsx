import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Home,
  Images,
  KeyRound,
  Lock,
  Mail,
  MousePointerClick,
  Pause,
  Phone,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { backgroundTune } from '../lib/backgroundTune';
import { smartVoice } from '../lib/smartVoice';

export interface TutorialStep {
  id: string;
  stepNumber: number;
  titleBn: string;
  shortLabelBn: string;
  targetLabelBn: string;
  durationSec: number;
  subtitleBn: string;
  narrationBn: string;
  highlights: string[];
  accentHex: string;
  badgeText: string;
  urlPath: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'intro-welcome',
    stepNumber: 0,
    titleBn: '👑 WELCOME ISMAIL HOSSAIN (সাব্বির ভাই KING) · ওয়াসিম স্যার ফিজিক্স',
    shortLabelBn: '👑 রয়্যাল ওয়েলকাম',
    targetLabelBn: 'সাব্বির ভাই KING 👑 ও সকল শিক্ষার্থী',
    durationSec: 9,
    subtitleBn:
      '👑 Welcome Ismail Hossain (সাব্বির ভাই The King 👑) এবং চট্টগ্রামসহ সারা দেশের সকল মেধাবী শিক্ষার্থীদের ওয়াসিম স্যার ফিজিক্স ডিজিটাল প্ল্যাটফর্মে স্বাগতম!',
    narrationBn:
      'আসসালামু আলাইকুম! ইসমাইল হোসেন, সাব্বির ভাই দ্যা কিং, এবং দেশের সকল মেধাবী শিক্ষার্থীদের ওয়াসিম স্যার ফিজিক্স ডিজিটাল প্ল্যাটফর্মে আন্তরিক স্বাগতম। এই ভিডিওতে মোবাইল স্ক্রিনে ওয়েবসাইট ব্যবহারের সহজ নিয়ম দেখানো হচ্ছে। চলুন শুরু করা যাক!',
    highlights: [
      '👑 Welcome Ismail Hossain (সাব্বির ভাই King) ও সকল মেধাবী শিক্ষার্থী!',
      'মোবাইল স্ক্রিনে কীভাবে রেজিস্ট্রেশন, লগইন, ক্লাস ও রেজাল্ট দেখবে তা সহজে দেখানো হচ্ছে।',
    ],
    accentHex: '#F59E0B',
    badgeText: '👑 KING WELCOME & INTRO',
    urlPath: 'wasimsirphysics.web.app/welcome',
  },
  {
    id: 'enter-portal',
    stepNumber: 1,
    titleBn: 'হোমপেজ থেকে "স্টুডেন্ট প্যানেল"-এ প্রবেশ',
    shortLabelBn: 'হোমপেজ → স্টুডেন্ট প্যানেল',
    targetLabelBn: 'এখানে ক্লিক করে ঢোকো',
    durationSec: 9,
    subtitleBn:
      'পুরো ওয়েবসাইটের উপরের ডানদিকে "স্টুডেন্ট প্যানেল" বাটনে অথবা হিরো অংশের "স্টুডেন্ট রেজিস্ট্রেশন / লগইন" বক্সে ক্লিক করো।',
    narrationBn:
      'আসসালামু আলাইকুম। ওয়াসিম স্যার ফিজিক্স ওয়েবসাইটে স্বাগতম। প্রথমে পুরো ওয়েবসাইটের উপরের ডানদিকে স্টুডেন্ট প্যানেল বাটনে অথবা মাঝে স্টুডেন্ট রেজিস্ট্রেশন বাটনে ক্লিক করো।',
    highlights: [
      'উপরের নেভিগেশন বারে হোম, ইন্সট্রাক্টর, গ্যালারি, নোটিশ, পাঠ্যক্রম ও ফিজিক্স ল্যাব সবার জন্য খোলা।',
      'ক্লাস, নোট ও রেজাল্টের জন্য বক্স করা "স্টুডেন্ট প্যানেল" বাটনে প্রবেশ করতে হবে।',
    ],
    accentHex: '#A855F7',
    badgeText: 'ধাপ ১ · ওয়েবসাইট নেভিগেশন',
    urlPath: 'wasimsirphysics.web.app',
  },
  {
    id: 'register',
    stepNumber: 2,
    titleBn: '"নতুন রেজিস্ট্রেশন" ট্যাবে ক্লিক ও ফর্ম পূরণ',
    shortLabelBn: 'নতুন রেজিস্ট্রেশন',
    targetLabelBn: 'নতুন শিক্ষার্থী হলে এখানে ঢোকো',
    durationSec: 10,
    subtitleBn:
      'পোর্টাল পেজে "নতুন রেজিস্ট্রেশন" ট্যাব বক্সে ক্লিক করে নাম, অফিসের ১১ ডিজিট মোবাইল নাম্বার, আসল Gmail ও পাসওয়ার্ড দিয়ে সাবমিট করো।',
    narrationBn:
      'স্টুডেন্ট প্যানেলে ঢুকে নতুন রেজিস্ট্রেশন ট্যাবে ক্লিক করো। এরপর বক্স করা ঘরে তোমার পুরো নাম, অফিসে ভর্তির মোবাইল নাম্বার, আসল জিমেইল এবং পাসওয়ার্ড দিয়ে রেজিস্ট্রেশন সম্পন্ন করো।',
    highlights: [
      'সবার উপরে "Student Login (স্টুডেন্ট)" সিলেক্ট থাকা অবস্থায় "নতুন রেজিস্ট্রেশন" ট্যাবে যাও।',
      'পাসওয়ার্ড ভুলে গেলে রিসেটের জন্য আসল ও সচল Gmail দেওয়া বাধ্যতামূলক।',
    ],
    accentHex: '#F472B6',
    badgeText: 'ধাপ ২ · রেজিস্ট্রেশন ফর্ম',
    urlPath: 'wasimsirphysics.web.app/portal',
  },
  {
    id: 'verify-approve',
    stepNumber: 3,
    titleBn: 'Gmail ভেরিফিকেশন ও অ্যাপ্রুভাল নিশ্চিতকরণ',
    shortLabelBn: 'ভেরিফিকেশন বক্স',
    targetLabelBn: 'ভেরিফাই করে এই বাটনে চাপ দাও',
    durationSec: 9,
    subtitleBn:
      'তোমার Gmail ইনবক্স (বা Spam) থেকে লিংকে ক্লিক করো, তারপর ওয়েবসাইটের বক্স করা "আমি ভেরিফাই করেছি (এগিয়ে যাও)" বাটনে চাপ দাও।',
    narrationBn:
      'রেজিস্ট্রেশনের পর জিমেইল ইনবক্স বা স্প্যাম ফোল্ডার থেকে লিংকে ক্লিক করো। এরপর স্ক্রিনে দেখানো আমি ভেরিফাই করেছি বাটনে ক্লিক করলে স্যারের অ্যাপ্রুভালের পর ক্লাসরুম খুলে যাবে।',
    highlights: [
      'ভেরিফিকেশন লিংক না পেলে Gmail-এর Spam বা Promotions ফোল্ডার চেক করো।',
      'নিচের ফর্ম পূরণ না হয়ে থাকলে নাম ও নাম্বার দিয়ে "অ্যাপ্রুভাল রিকোয়েস্ট পাঠাও"-এ চাপ দাও।',
    ],
    accentHex: '#38BDF8',
    badgeText: 'ধাপ ৩ · Gmail ও অ্যাপ্রুভাল',
    urlPath: 'wasimsirphysics.web.app/verify',
  },
  {
    id: 'login-tabs',
    stepNumber: 4,
    titleBn: '"মোবাইল নাম্বার" ও "Gmail" আলাদা ট্যাবে লগইন',
    shortLabelBn: 'মোবাইল / Gmail ট্যাব',
    targetLabelBn: 'লগইন করতে এই ট্যাব বেছে নাও',
    durationSec: 9,
    subtitleBn:
      '"স্টুডেন্ট লগইন" প্যানেলে মোবাইল নাম্বার ও Gmail-এর আলাদা ট্যাব আছে। প্রি-রেজিস্টার্ড নাম্বার হলে প্রথমবার নতুন পাসওয়ার্ড দিয়েই ঢোকা যায়!',
    narrationBn:
      'লগইন করার সময় মোবাইল নাম্বার অথবা জিমেইল আলাদা ট্যাব থেকে যেকোনো একটি বেছে পাসওয়ার্ড দাও। তারপর নিচের স্টুডেন্ট প্যানেলে প্রবেশ করো বাটনে ক্লিক করো।',
    highlights: [
      'মোবাইল নাম্বার ট্যাবে ১১ ডিজিটের নাম্বার আর Gmail ট্যাবে সম্পূর্ণ ইমেইল দিতে হবে।',
      'পাসওয়ার্ড ভুলে গেলে বক্স করা "পাসওয়ার্ড ভুলে গেছো? Gmail রিসেট"-এ ক্লিক করো।',
    ],
    accentHex: '#22C55E',
    badgeText: 'ধাপ ৪ · সহজ লগইন',
    urlPath: 'wasimsirphysics.web.app/login',
  },
  {
    id: 'classroom',
    stepNumber: 5,
    titleBn: '"আমার ক্লাসরুম"-এ অধ্যায়, ভিডিও ও Board PDF',
    shortLabelBn: 'ক্লাসরুম ও নোট বক্স',
    targetLabelBn: 'ক্লাস ও PDF দেখতে এখানে ক্লিক করো',
    durationSec: 10,
    subtitleBn:
      'ড্যাশবোর্ডে ঢুকে "আমার ক্লাসরুম" ট্যাবে অধ্যায় সিলেক্ট করো, ডানদিক থেকে লেকচার বেছে ভিডিও দেখো এবং "বোর্ড নোট PDF" ডাউনলোড করো।',
    narrationBn:
      'অ্যাপ্রুভাল হয়ে গেলে আমার ক্লাসরুম ট্যাবে ঢুকতে পারবে। এখান থেকে অধ্যায় এক থেকে দশ বেছে লেকচার ভিডিও দেখো, বোর্ড নোট পিডিএফ ডাউনলোড করো এবং সম্পন্ন চিহ্নিত করো।',
    highlights: [
      'ডানদিকের প্লেলিস্ট থেকে অধ্যায় ও লেকচার নির্বাচন করে প্লে করা যায়।',
      'প্রতিটি ক্লাসের নিচে ডাউনলোডযোগ্য "বোর্ড নোট PDF" এবং ফিজিক্স ল্যাব সিমুলেশন আছে।',
    ],
    accentHex: '#38BDF8',
    badgeText: 'ধাপ ৫ · রেকর্ডেড ক্লাসরুম',
    urlPath: 'wasimsirphysics.web.app/classroom',
  },
  {
    id: 'results-notices',
    stepNumber: 6,
    titleBn: '"প্রোফাইল ও রেজাল্ট", "ব্যাচ নোটিশ" ও "ফিজিক্স ল্যাব"',
    shortLabelBn: 'রেজাল্ট, নোটিশ ও ল্যাব',
    targetLabelBn: 'রেজাল্ট ও নোটিশ দেখতে এখানে যাও',
    durationSec: 9,
    subtitleBn:
      'বক্স করা "প্রোফাইল ও রেজাল্ট" ট্যাবে CQ/MCQ নম্বর দেখো, "ব্যাচ নোটিশ"-এ পরীক্ষার রুটিন দেখো আর প্র্যাকটিসের জন্য "ফিজিক্স ল্যাব"-এ ঢোকো।',
    narrationBn:
      'সবশেষে প্রোফাইল ও রেজাল্ট ট্যাবে তোমার পরীক্ষার নম্বর ও মেরিট র‍্যাংক দেখতে পারবে। এছাড়া ব্যাচ নোটিশ ট্যাবে রুটিন এবং উপরের ফিজিক্স ল্যাব ট্যাবে লাইভ সিমুলেশন অনুশীলন করতে পারবে।',
    highlights: [
      'প্রোফাইল ট্যাব থেকে নিজের ছবি, কলেজ ও অভিভাবকের নাম্বার আপডেট করা যায়।',
      'যেকোনো সহায়তার জন্য হেল্পলাইনে (+880 1600-653568) কল বা WhatsApp করো।',
    ],
    accentHex: '#EC4899',
    badgeText: 'ধাপ ৬ · রেজাল্ট, নোটিশ ও ল্যাব',
    urlPath: 'wasimsirphysics.web.app/profile',
  },
];

export const TOTAL_DURATION_SEC = TUTORIAL_STEPS.reduce((sum, s) => sum + s.durationSec, 0);

export function formatTimestamp(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCanvasFocusBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  accentHex: string,
  pulse: number,
  labelAbove = true,
) {
  const pad = 4 + pulse * 3;
  const bx = x - pad;
  const by = y - pad;
  const bw = w + pad * 2;
  const bh = h + pad * 2;

  ctx.save();
  // Outer translucent glow
  roundRectPath(ctx, bx - 4, by - 4, bw + 8, bh + 8, 12);
  ctx.strokeStyle = `${accentHex}55`;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Crisp bright focus box
  roundRectPath(ctx, bx, by, bw, bh, 10);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Corner brackets
  const cl = 12;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  const corners: [number, number, number, number][] = [
    [bx, by, 1, 1],
    [bx + bw, by, -1, 1],
    [bx, by + bh, 1, -1],
    [bx + bw, by + bh, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * cl, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * cl);
    ctx.stroke();
  });

  // Label Callout Tag
  ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
  const tw = Math.max(148, ctx.measureText(label).width + 26);
  const tagX = Math.min(1200 - tw, Math.max(48, bx + bw / 2 - tw / 2));
  const tagY = labelAbove ? Math.max(66, by - 36) : by + bh + 10;

  roundRectPath(ctx, tagX, tagY, tw, 28, 7);
  ctx.fillStyle = accentHex;
  ctx.fill();
  ctx.fillStyle = '#090D16';
  ctx.fillText(label, tagX + 13, tagY + 19);

  // Mouse Pointer Arrow near bottom-right of box
  const px = bx + bw - 10;
  const py = by + bh - 8 + pulse * 4;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + 18, py + 10);
  ctx.lineTo(px + 10, py + 13);
  ctx.lineTo(px + 14, py + 23);
  ctx.lineTo(px + 9, py + 25);
  ctx.lineTo(px + 5, py + 15);
  ctx.lineTo(px - 2, py + 20);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.restore();
}

function drawTutorialFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  stepIndex: number,
  localProgress: number,
  overallProgress: number,
) {
  const W = 1280;
  const H = 720;
  const step = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];
  const pulse = 0.5 + 0.5 * Math.sin(localProgress * Math.PI * 5);

  // Dark slate backdrop
  ctx.fillStyle = '#0A0D13';
  ctx.fillRect(0, 0, W, H);

  // Top Tutorial Header
  ctx.fillStyle = '#14171D';
  ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = '#262B36';
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(W, 56);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 20px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('ওয়াসিম স্যার ফিজিক্স · পূর্ণাঙ্গ ওয়েবসাইট গাইড', 36, 35);

  ctx.fillStyle = step.accentHex;
  ctx.font = 'bold 16px "Noto Sans Bengali", sans-serif';
  ctx.fillText(`ধাপ ${step.stepNumber}/${TUTORIAL_STEPS.length} · ${step.badgeText}`, W - 360, 35);

  // Full Browser Frame displaying the ENTIRE website
  const bx = 42;
  const by = 72;
  const bw = W - 84;
  const bh = H - 208;
  roundRectPath(ctx, bx, by, bw, bh, 16);
  ctx.fillStyle = '#0D1017';
  ctx.fill();
  ctx.strokeStyle = '#2E3442';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Browser URL Chrome
  roundRectPath(ctx, bx, by, bw, 36, 14);
  ctx.fillStyle = '#14171D';
  ctx.fill();
  roundRectPath(ctx, bx + 18, by + 7, 360, 22, 6);
  ctx.fillStyle = '#0C0E13';
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText(step.urlPath, bx + 30, by + 22);

  // Site Navbar inside Browser
  const navY = by + 36;
  ctx.fillStyle = '#111318';
  ctx.fillRect(bx + 1, navY, bw - 2, 48);
  ctx.strokeStyle = '#262B36';
  ctx.beginPath();
  ctx.moveTo(bx, navY + 48);
  ctx.lineTo(bx + bw, navY + 48);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 18px "Anek Bangla", sans-serif';
  ctx.fillText('ওয়াসিম স্যার ফিজিক্স', bx + 28, navY + 30);

  // Top-right navbar buttons (Homepage | Student Panel | Admin Panel)
  const spBtnX = bx + bw - 315;
  const spBtnY = navY + 9;
  const spBtnW = 148;
  const spBtnH = 30;
  if (stepIndex > 0) {
    roundRectPath(ctx, bx + bw - 415, spBtnY, 88, 30, 7);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#2E3442';
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText('← হোমপেজ', bx + bw - 404, spBtnY + 20);
  }

  roundRectPath(ctx, spBtnX, spBtnY, spBtnW, spBtnH, 7);
  ctx.fillStyle = '#9333EA';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText('স্টুডেন্ট প্যানেল', spBtnX + 26, spBtnY + 20);

  roundRectPath(ctx, bx + bw - 156, spBtnY, 134, 30, 7);
  ctx.fillStyle = '#38BDF8';
  ctx.fill();
  ctx.fillStyle = '#090D16';
  ctx.fillText('অ্যাডমিন প্যানেল', bx + bw - 138, spBtnY + 20);

  const contentY = navY + 52;

  if (stepIndex === 0) {
    // SCENE 0: ROYAL WELCOME FOR ISMAIL HOSSAIN (SABBIR BHAI THE KING 👑)
    roundRectPath(ctx, bx + 160, contentY + 24, bw - 320, bh - 110, 16);
    ctx.fillStyle = '#141724';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Golden Crown & Royal Badge
    roundRectPath(ctx, bx + 220, contentY + 54, bw - 440, 52, 26);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 22px "Anek Bangla", sans-serif';
    ctx.fillText('👑 WELCOME ISMAIL HOSSAIN (সাব্বির ভাই KING 👑)', bx + 300, contentY + 88);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "Anek Bangla", sans-serif';
    ctx.fillText('ওয়াসিম স্যার ফিজিক্স ডিজিটাল ক্লাসরুম', bx + 280, contentY + 160);

    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 18px "Noto Sans Bengali", sans-serif';
    ctx.fillText('কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান', bx + 310, contentY + 196);

    roundRectPath(ctx, bx + 220, contentY + 224, bw - 440, 84, 12);
    ctx.fillStyle = '#0F121C';
    ctx.fill();
    ctx.strokeStyle = '#2E3442';
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 16px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সাব্বির ভাই ও সকল মেধাবী শিক্ষার্থীদের আন্তরিক স্বাগতম!', bx + 250, contentY + 256);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('মোবাইল স্ক্রিনে কীভাবে রেজিস্ট্রেশন, লগইন, ক্লাস ও নোট পাবে তা ধাপে ধাপে দেখানো হচ্ছে।', bx + 250, contentY + 285);

    drawCanvasFocusBox(ctx, bx + 220, contentY + 54, bw - 440, 52, '👑 রয়্যাল স্বাগতম ও পরিচিতি', '#F59E0B', pulse, false);
  } else if (stepIndex === 1) {
    // Full Public Homepage Miniature
    const tabs = ['হোম', 'ইন্সট্রাক্টর', 'গ্যালারি', 'নোটিশ', 'পাঠ্যক্রম', 'ফিজিক্স ল্যাব'];
    ctx.fillStyle = '#14171D';
    ctx.fillRect(bx + 1, contentY, bw - 2, 36);
    tabs.forEach((t, idx) => {
      const tx = bx + 260 + idx * 116;
      roundRectPath(ctx, tx, contentY + 6, 102, 24, 6);
      ctx.fillStyle = idx === 0 ? '#CBD5E1' : '#181C24';
      ctx.fill();
      ctx.fillStyle = idx === 0 ? '#111318' : '#CBD5E1';
      ctx.font = '600 12px "Noto Sans Bengali", sans-serif';
      ctx.fillText(t, tx + 16, contentY + 22);
    });

    // Hero Left Copy + Right Gallery Collage
    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('Wasim Sir Physics · চট্টগ্রামের পদার্থবিজ্ঞানের বৃহত্তম প্ল্যাটফর্ম', bx + 32, contentY + 70);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 28px "Anek Bangla", sans-serif';
    ctx.fillText('কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান।', bx + 32, contentY + 112);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('সকল এইচএসসি শিক্ষার্থীর জন্য অধ্যায়ভিত্তিক রেকর্ডেড ক্লাস, বোর্ড নোট ও নোটিশ এক জায়গায়।', bx + 32, contentY + 144);

    // Hero Primary CTA
    const heroBtnX = bx + 32;
    const heroBtnY = contentY + 172;
    roundRectPath(ctx, heroBtnX, heroBtnY, 245, 42, 8);
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    ctx.fillStyle = '#111318';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্টুডেন্ট রেজিস্ট্রেশন / লগইন →', heroBtnX + 20, heroBtnY + 26);

    // Right Collage preview boxes (dimmed)
    roundRectPath(ctx, bx + 660, contentY + 52, 500, 128, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#2D3340';
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('মতি টাওয়ার (৫ম তলা), চকবাজার · পূর্ণাঙ্গ ক্লাসরুম গ্যালারি', bx + 685, contentY + 122);

    // Bottom 5 Section Cards strip
    ['ইন্সট্রাক্টর', 'ক্যাম্পাস গ্যালারি', 'নোটিশ বোর্ড', 'পাঠ্যক্রম ১০ অধ্যায়', 'ফিজিক্স ল্যাব'].forEach((card, idx) => {
      const cx = bx + 32 + idx * 228;
      roundRectPath(ctx, cx, contentY + 258, 212, 108, 10);
      ctx.fillStyle = '#141821';
      ctx.fill();
      ctx.strokeStyle = '#262B36';
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
      ctx.fillText(card, cx + 18, contentY + 300);
    });

    // Draw focus boxes on BOTH Student Panel nav button & Hero CTA (alternating emphasis)
    if (localProgress < 0.55) {
      drawCanvasFocusBox(ctx, spBtnX, spBtnY, spBtnW, spBtnH, '১. এখানে "স্টুডেন্ট প্যানেল"-এ ক্লিক করো', '#A855F7', pulse, false);
    } else {
      drawCanvasFocusBox(ctx, heroBtnX, heroBtnY, 245, 42, 'অথবা এখান থেকে রেজিস্ট্রেশন / লগইন করো', '#F472B6', pulse, true);
    }
  } else if (stepIndex === 2) {
    // Full Student Portal: Registration Tab & Fields
    const cardX = bx + 300;
    const cardY = contentY + 14;
    const cardW = 590;
    const cardH = 382;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();

    // Role Switcher
    roundRectPath(ctx, cardX, cardY, cardW / 2, 38, 0);
    ctx.fillStyle = '#1F2430';
    ctx.fill();
    ctx.fillStyle = '#C084FC';
    ctx.font = 'bold 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText('Student Login (স্টুডেন্ট)', cardX + 68, cardY + 24);
    ctx.fillStyle = '#64748B';
    ctx.fillText('Admin Panel (Wasim Sir)', cardX + cardW / 2 + 65, cardY + 24);

    // Login / Register Switch
    const regTabX = cardX + cardW / 2 + 4;
    const regTabY = cardY + 52;
    const regTabW = (cardW - 60) / 2;
    roundRectPath(ctx, cardX + 28, regTabY, cardW - 56, 36, 8);
    ctx.fillStyle = '#0C0E13';
    ctx.fill();
    roundRectPath(ctx, regTabX, regTabY + 4, regTabW, 28, 6);
    ctx.fillStyle = '#A855F7';
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্টুডেন্ট লগইন', cardX + 95, regTabY + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('নতুন রেজিস্ট্রেশন ✓', regTabX + 68, regTabY + 22);

    const fields = [
      { label: 'তোমার পুরো নাম *', val: 'নাফিস রহমান' },
      { label: 'অফিস মোবাইল নাম্বার (১১ ডিজিট) *', val: '01712345678' },
      { label: 'তোমার আসল Gmail *', val: 'nafis.hsc28@gmail.com' },
      { label: 'পাসওয়ার্ড (৬+ অক্ষর) *', val: '••••••••' },
    ];
    fields.forEach((f, idx) => {
      const fy = regTabY + 50 + idx * 50;
      roundRectPath(ctx, cardX + 28, fy, cardW - 56, 40, 8);
      ctx.fillStyle = '#0C0E13';
      ctx.fill();
      ctx.strokeStyle = '#2E3442';
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 12px "Noto Sans Bengali", sans-serif';
      ctx.fillText(f.label, cardX + 42, fy + 24);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 14px "IBM Plex Mono", "Noto Sans Bengali", monospace';
      ctx.fillText(f.val, cardX + 290, fy + 25);
    });

    const subBtnX = cardX + 28;
    const subBtnY = regTabY + 258;
    roundRectPath(ctx, subBtnX, subBtnY, cardW - 56, 40, 8);
    ctx.fillStyle = '#9333EA';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('রেজিস্ট্রেশন সম্পন্ন করো', subBtnX + 180, subBtnY + 25);

    if (localProgress < 0.3) {
      drawCanvasFocusBox(ctx, regTabX, regTabY + 4, regTabW, 28, '১. "নতুন রেজিস্ট্রেশন" ট্যাবে ক্লিক করো', '#F472B6', pulse, false);
    } else if (localProgress < 0.72) {
      drawCanvasFocusBox(ctx, cardX + 28, regTabY + 50, cardW - 56, 190, '২. নাম, নাম্বার, Gmail ও পাসওয়ার্ড দাও', '#F472B6', pulse, true);
    } else {
      drawCanvasFocusBox(ctx, subBtnX, subBtnY, cardW - 56, 40, '৩. এখানে ক্লিক করে সাবমিট করো', '#22C55E', pulse, true);
    }
  } else if (stepIndex === 3) {
    // Full Verification + Approval Request Page inside Browser
    const leftX = bx + 44;
    const topY = contentY + 24;
    roundRectPath(ctx, leftX, topY, 540, 350, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();

    ctx.fillStyle = '#F9A8D4';
    ctx.font = 'bold 18px "Noto Sans Bengali", sans-serif';
    ctx.fillText('১ম ধাপ · Gmail ভেরিফিকেশন ও অ্যাপ্রুভাল', leftX + 26, topY + 42);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('Gmail ইনবক্স বা Spam-এর লিংকে ক্লিক করার পর নিচের বাটনে চাপ দাও:', leftX + 26, topY + 78);

    const verBtnX = leftX + 26;
    const verBtnY = topY + 104;
    roundRectPath(ctx, verBtnX, verBtnY, 270, 40, 8);
    ctx.fillStyle = '#9333EA';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('আমি ভেরিফাই করেছি (এগিয়ে যাও)', verBtnX + 20, verBtnY + 25);

    roundRectPath(ctx, leftX + 26, topY + 174, 488, 120, 10);
    ctx.fillStyle = '#121F1A';
    ctx.fill();
    ctx.strokeStyle = '#22C55E';
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 15px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্যারের অ্যাপ্রুভালের অপেক্ষায় · Approved হলেই ক্লাসরুম চালু!', leftX + 44, topY + 225);

    // Right Form Card
    const rightX = bx + 610;
    roundRectPath(ctx, rightX, topY, 540, 350, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 17px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ব্যাচ অ্যাপ্রুভালের জন্য তথ্য জমা দাও', rightX + 26, topY + 42);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('পুরো নাম · মোবাইল নাম্বার · কলেজের নাম', rightX + 26, topY + 95);

    const reqBtnX = rightX + 26;
    const reqBtnY = topY + 268;
    roundRectPath(ctx, reqBtnX, reqBtnY, 240, 42, 8);
    ctx.fillStyle = '#9333EA';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('অ্যাপ্রুভাল রিকোয়েস্ট পাঠাও', reqBtnX + 28, reqBtnY + 26);

    if (localProgress < 0.55) {
      drawCanvasFocusBox(ctx, verBtnX, verBtnY, 270, 40, 'Gmail ভেরিফাই করে এখানে ক্লিক করো', '#38BDF8', pulse, false);
    } else {
      drawCanvasFocusBox(ctx, reqBtnX, reqBtnY, 240, 42, 'তথ্য দিয়ে অ্যাপ্রুভাল রিকোয়েস্ট পাঠাও', '#22C55E', pulse, true);
    }
  } else if (stepIndex === 4) {
    // Full Student Login Card with Separate Mobile & Gmail Tabs
    const cardX = bx + 320;
    const cardY = contentY + 20;
    const cardW = 550;
    const cardH = 365;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 20px "Anek Bangla", sans-serif';
    ctx.fillText('স্টুডেন্ট লগইন', cardX + 28, cardY + 42);

    const tabBoxX = cardX + 28;
    const tabBoxY = cardY + 72;
    const tabBoxW = cardW - 56;
    roundRectPath(ctx, tabBoxX, tabBoxY, tabBoxW, 42, 8);
    ctx.fillStyle = '#0C0E13';
    ctx.fill();

    const useGmail = localProgress >= 0.48;
    const halfW = (tabBoxW - 12) / 2;
    const mobTabX = tabBoxX + 4;
    const gmTabX = tabBoxX + 8 + halfW;

    roundRectPath(ctx, mobTabX, tabBoxY + 4, halfW, 34, 6);
    ctx.fillStyle = !useGmail ? '#181C24' : 'transparent';
    ctx.fill();
    ctx.fillStyle = !useGmail ? '#38BDF8' : '#94A3B8';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('মোবাইল নাম্বার', mobTabX + 66, tabBoxY + 26);

    roundRectPath(ctx, gmTabX, tabBoxY + 4, halfW, 34, 6);
    ctx.fillStyle = useGmail ? '#181C24' : 'transparent';
    ctx.fill();
    ctx.fillStyle = useGmail ? '#C084FC' : '#94A3B8';
    ctx.fillText('Gmail', gmTabX + 94, tabBoxY + 26);

    roundRectPath(ctx, tabBoxX, tabBoxY + 60, tabBoxW, 44, 8);
    ctx.fillStyle = '#0C0E13';
    ctx.fill();
    ctx.strokeStyle = '#2E3442';
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.fillText(useGmail ? 'nafis.hsc28@gmail.com' : '01712345678', tabBoxX + 18, tabBoxY + 88);

    roundRectPath(ctx, tabBoxX, tabBoxY + 122, tabBoxW, 44, 8);
    ctx.fillStyle = '#0C0E13';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('পাসওয়ার্ড: ••••••••', tabBoxX + 18, tabBoxY + 150);

    const loginBtnX = tabBoxX;
    const loginBtnY = tabBoxY + 190;
    roundRectPath(ctx, loginBtnX, loginBtnY, tabBoxW, 44, 8);
    ctx.fillStyle = '#9333EA';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px "Noto Sans Bengali", sans-serif';
    ctx.fillText('স্টুডেন্ট প্যানেলে প্রবেশ করো', loginBtnX + 148, loginBtnY + 28);

    if (localProgress < 0.48) {
      drawCanvasFocusBox(ctx, mobTabX, tabBoxY + 4, halfW, 34, 'মোবাইল নাম্বার দিয়ে ঢুকতে এই ট্যাব', '#38BDF8', pulse, true);
    } else if (localProgress < 0.78) {
      drawCanvasFocusBox(ctx, gmTabX, tabBoxY + 4, halfW, 34, 'Gmail দিয়ে ঢুকতে এই আলাদা ট্যাব', '#A855F7', pulse, true);
    } else {
      drawCanvasFocusBox(ctx, loginBtnX, loginBtnY, tabBoxW, 44, 'এবার এখানে ক্লিক করে প্রবেশ করো', '#22C55E', pulse, true);
    }
  } else if (stepIndex === 5) {
    // Full Classroom View inside Browser
    const barX = bx + 28;
    const barY = contentY + 14;
    roundRectPath(ctx, barX, barY, bw - 56, 46, 10);
    ctx.fillStyle = '#181C24';
    ctx.fill();

    const clsTabX = barX + 8;
    roundRectPath(ctx, clsTabX, barY + 6, 172, 34, 8);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('আমার ক্লাসরুম', clsTabX + 34, barY + 28);

    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('প্রোফাইল ও রেজাল্ট', clsTabX + 205, barY + 28);
    ctx.fillText('ব্যাচ নোটিশ (৩)', clsTabX + 390, barY + 28);

    // Left Video Stage
    const vidX = bx + 28;
    const vidY = barY + 62;
    roundRectPath(ctx, vidX, vidY, 720, 250, 12);
    ctx.fillStyle = '#0B1220';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(vidX + 360, vidY + 115, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.moveTo(vidX + 350, vidY + 100);
    ctx.lineTo(vidX + 378, vidY + 115);
    ctx.lineTo(vidX + 350, vidY + 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 16px "Noto Sans Bengali", sans-serif';
    ctx.fillText('অধ্যায় ০২ · ভেক্টর · লেকচার ০১', vidX + 24, vidY + 225);

    const pdfBtnX = vidX + 28;
    const pdfBtnY = vidY + 264;
    roundRectPath(ctx, pdfBtnX, pdfBtnY, 172, 36, 8);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.font = 'bold 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বোর্ড নোট PDF', pdfBtnX + 36, pdfBtnY + 23);

    roundRectPath(ctx, pdfBtnX + 190, pdfBtnY, 195, 36, 8);
    ctx.fillStyle = '#12241A';
    ctx.fill();
    ctx.strokeStyle = '#22C55E';
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.fillText('✓ সম্পন্ন চিহ্নিত করো', pdfBtnX + 210, pdfBtnY + 23);

    // Right Playlist
    const plX = bx + 770;
    roundRectPath(ctx, plX, vidY, 398, 300, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#262B36';
    ctx.stroke();
    ['অধ্যায় ০২ · লেকচার ০১', 'অধ্যায় ০২ · লেকচার ০২', 'অধ্যায় ০২ · লেকচার ০৩'].forEach((item, idx) => {
      roundRectPath(ctx, plX + 18, vidY + 24 + idx * 78, 362, 62, 8);
      ctx.fillStyle = idx === 0 ? '#1F2430' : '#0C0E13';
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? '#F472B6' : '#262B36';
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
      ctx.fillText(item, plX + 34, vidY + 60 + idx * 78);
    });

    if (localProgress < 0.35) {
      drawCanvasFocusBox(ctx, clsTabX, barY + 6, 172, 34, '১. "আমার ক্লাসরুম" ট্যাবে ক্লিক করো', '#38BDF8', pulse, false);
    } else if (localProgress < 0.7) {
      drawCanvasFocusBox(ctx, plX + 18, vidY + 24, 362, 62, '২. ডানদিক থেকে যেকোনো লেকচার বেছে নাও', '#F472B6', pulse, true);
    } else {
      drawCanvasFocusBox(ctx, pdfBtnX, pdfBtnY, 172, 36, '৩. এখান থেকে PDF বোর্ড নোট নাও', '#22C55E', pulse, true);
    }
  } else {
    // Full Profile, Results, Notices & Physics Lab
    const barX = bx + 28;
    const barY = contentY + 14;
    roundRectPath(ctx, barX, barY, bw - 56, 46, 10);
    ctx.fillStyle = '#181C24';
    ctx.fill();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('আমার ক্লাসরুম', barX + 42, barY + 28);

    const profTabX = barX + 195;
    roundRectPath(ctx, profTabX, barY + 6, 198, 34, 8);
    ctx.fillStyle = '#EC4899';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('প্রোফাইল ও রেজাল্ট', profTabX + 26, barY + 28);

    const notTabX = barX + 412;
    roundRectPath(ctx, notTabX, barY + 6, 165, 34, 8);
    ctx.fillStyle = '#22C55E';
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.fillText('ব্যাচ নোটিশ (৩)', notTabX + 24, barY + 28);

    // Result card + Notice card
    roundRectPath(ctx, bx + 28, barY + 66, 560, 290, 12);
    ctx.fillStyle = '#181C24';
    ctx.fill();
    ctx.strokeStyle = '#EC4899';
    ctx.stroke();
    ctx.fillStyle = '#F9A8D4';
    ctx.font = 'bold 16px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ব্যক্তিগত পরীক্ষার রেজাল্ট ও প্রোফাইল', bx + 54, barY + 108);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 34px "IBM Plex Mono", monospace';
    ctx.fillText('94 / 100 (Merit #3)', bx + 54, barY + 168);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('CQ: 69 · MCQ: 25 · রোল ও প্রোফাইল আপডেট সুবিধা', bx + 54, barY + 210);

    roundRectPath(ctx, bx + 610, barY + 66, 558, 290, 12);
    ctx.fillStyle = '#121F1A';
    ctx.fill();
    ctx.strokeStyle = '#22C55E';
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 16px "Noto Sans Bengali", sans-serif';
    ctx.fillText('ব্যাচ নোটিশ ও জরুরি হেল্পলাইন', bx + 636, barY + 108);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 15px "Noto Sans Bengali", sans-serif';
    ctx.fillText('পরীক্ষার রুটিন ও আপডেট নোটিশে পাবে।', bx + 636, barY + 158);
    ctx.fillText('হেল্পলাইন: +880 1600-653568 (কল / WhatsApp)', bx + 636, barY + 200);

    if (localProgress < 0.5) {
      drawCanvasFocusBox(ctx, profTabX, barY + 6, 198, 34, 'রেজাল্ট দেখতে "প্রোফাইল ও রেজাল্ট"-এ যাও', '#EC4899', pulse, false);
    } else {
      drawCanvasFocusBox(ctx, notTabX, barY + 6, 165, 34, 'নোটিশ ও রুটিনের জন্য এখানে ঢোকো', '#22C55E', pulse, false);
    }
  }

  // Bottom Subtitle Banner
  roundRectPath(ctx, 42, H - 122, W - 84, 78, 12);
  ctx.fillStyle = 'rgba(12, 14, 19, 0.96)';
  ctx.fill();
  ctx.strokeStyle = '#2E3442';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 19px "Noto Sans Bengali", sans-serif';
  const subLines = wrapCanvasText(ctx, step.subtitleBn, W - 140);
  subLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 68, H - 88 + idx * 27);
  });

  // Video Timeline Bar at bottom
  ctx.fillStyle = '#1E2430';
  ctx.fillRect(42, H - 26, W - 84, 8);
  ctx.fillStyle = step.accentHex;
  ctx.fillRect(42, H - 26, (W - 84) * Math.min(1, Math.max(0, overallProgress)), 8);
}

interface HighlightBoxProps {
  active: boolean;
  label: string;
  accent?: 'purple' | 'pink' | 'sky' | 'green';
  labelPosition?: 'top' | 'bottom';
  children: React.ReactNode;
  className?: string;
}

export function HighlightTargetBox({
  active,
  label,
  accent = 'pink',
  labelPosition = 'bottom',
  children,
  className = '',
}: HighlightBoxProps) {
  const palette = {
    purple: {
      ring: 'border-purple-400 shadow-[0_0_24px_rgba(168,85,247,0.45)]',
      tag: 'bg-purple-500 text-white border-purple-300',
      corner: 'border-purple-200',
      pointer: 'text-purple-200',
    },
    pink: {
      ring: 'border-pink-400 shadow-[0_0_24px_rgba(244,114,182,0.45)]',
      tag: 'bg-pink-500 text-white border-pink-300',
      corner: 'border-pink-200',
      pointer: 'text-pink-200',
    },
    sky: {
      ring: 'border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.45)]',
      tag: 'bg-sky-400 text-slate-950 border-sky-200',
      corner: 'border-sky-200',
      pointer: 'text-sky-200',
    },
    green: {
      ring: 'border-green-400 shadow-[0_0_24px_rgba(34,197,94,0.45)]',
      tag: 'bg-green-400 text-slate-950 border-green-200',
      corner: 'border-green-200',
      pointer: 'text-green-200',
    },
  }[accent];

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`relative z-20 ${className}`}>
      {/* Drawn Glowing Focus Box + Corner Brackets */}
      <div
        className={`relative rounded-xl border-2 ${palette.ring} p-1 bg-[#0C0E13]/35 transition-all duration-300`}
      >
        {/* Corner Reticle Marks */}
        <span className={`pointer-events-none absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 ${palette.corner}`} />
        <span className={`pointer-events-none absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 ${palette.corner}`} />
        <span className={`pointer-events-none absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 ${palette.corner}`} />
        <span className={`pointer-events-none absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 ${palette.corner}`} />

        {children}

        {/* Pointer Cursor Affordance */}
        <MousePointerClick
          className={`pointer-events-none w-5 h-5 absolute -bottom-2.5 -right-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${palette.pointer}`}
        />
      </div>

      {/* Explicit Callout Tag */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-md border shadow-lg ${palette.tag} ${
          labelPosition === 'top' ? '-top-7' : '-bottom-7'
        }`}
      >
        {label}
      </div>
    </div>
  );
}

interface StudentTutorialModalProps {
  open: boolean;
  onClose: () => void;
  onStartPortal?: () => void;
}

export function StudentTutorialModal({
  open,
  onClose,
  onStartPortal,
}: StudentTutorialModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceSupportNote, setVoiceSupportNote] = useState<string | null>(null);
  const [exportingVideo, setExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const lastSpokenStepRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const stepOffsets = useMemo(() => {
    let acc = 0;
    return TUTORIAL_STEPS.map((s) => {
      const start = acc;
      acc += s.durationSec;
      return { start, end: acc, step: s };
    });
  }, []);

  const currentStepIdx = useMemo(() => {
    const idx = stepOffsets.findIndex((item) => elapsedSec < item.end);
    return idx === -1 ? TUTORIAL_STEPS.length - 1 : idx;
  }, [elapsedSec, stepOffsets]);

  const currentOffset = stepOffsets[currentStepIdx];
  const currentStep = currentOffset.step;
  const localStepProgress = Math.min(
    1,
    Math.max(0, (elapsedSec - currentOffset.start) / currentStep.durationSec),
  );

  const stopSpeech = useCallback(() => {
    smartVoice.cancel();
  }, []);

  const speakStep = useCallback((step: TutorialStep) => {
    backgroundTune.playSlideChime();
    smartVoice.speak(step.narrationBn, {
      onEnd: () => {
        setVoiceSupportNote(null);
      },
    });
  }, []);

  useEffect(() => {
    if (!open) {
      stopSpeech();
      backgroundTune.stop();
      lastSpokenStepRef.current = -1;
      return;
    }
    setElapsedSec(0);
    setIsPlaying(true);
    setExportStatus(null);
    backgroundTune.start();
  }, [open, stopSpeech]);

  useEffect(() => {
    if (!open || !isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTimeRef.current = null;
      stopSpeech();
      backgroundTune.stop();
      return;
    }

    backgroundTune.start();

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const delta = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      setElapsedSec((prev) => {
        const next = prev + delta;
        if (next >= TOTAL_DURATION_SEC) {
          setIsPlaying(false);
          return TOTAL_DURATION_SEC;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameTimeRef.current = null;
    };
  }, [open, isPlaying, stopSpeech]);

  useEffect(() => {
    if (!open || !isPlaying) {
      stopSpeech();
      return;
    }
    if (lastSpokenStepRef.current !== currentStepIdx) {
      lastSpokenStepRef.current = currentStepIdx;
      speakStep(currentStep);
    }
  }, [open, isPlaying, currentStepIdx, currentStep, speakStep, stopSpeech]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const jumpToStep = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, idx));
    lastSpokenStepRef.current = -1;
    setElapsedSec(stepOffsets[safeIdx].start);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (elapsedSec >= TOTAL_DURATION_SEC - 0.05) {
      lastSpokenStepRef.current = -1;
      setElapsedSec(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleDownloadWebmVideo = async () => {
    if (exportingVideo) return;
    if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
      setExportStatus('এই ব্রাউজারে সরাসরি ভিডিও ডাউনলোড সাপোর্ট নেই — Chrome বা Edge ব্যবহার করো।');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof canvas.captureStream !== 'function') {
      setExportStatus('ক্যানভাস ভিডিও রেন্ডার করা যায়নি।');
      return;
    }

    const mimeTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const supportedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m));
    if (!supportedMime) {
      setExportStatus('এই ব্রাউজার WebM ভিডিও এনকোডিং সাপোর্ট করে না।');
      return;
    }

    setExportingVideo(true);
    setExportProgress(0);
    setExportStatus('পূর্ণ ওয়েবসাইট গাইড ভিডিও (HD) তৈরি হচ্ছে...');

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: supportedMime,
        videoBitsPerSecond: 2_800_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      recorder.start(250);

      const exportStepSec = 4;
      const exportTotalSec = TUTORIAL_STEPS.length * exportStepSec;
      const fps = 25;
      const totalFrames = exportTotalSec * fps;

      for (let frame = 0; frame <= totalFrames; frame++) {
        const tSec = frame / fps;
        const idx = Math.min(
          TUTORIAL_STEPS.length - 1,
          Math.floor(tSec / exportStepSec),
        );
        const localProg = (tSec - idx * exportStepSec) / exportStepSec;
        drawTutorialFrameToCanvas(ctx, idx, localProg, tSec / exportTotalSec);
        if (frame % 8 === 0) {
          setExportProgress(Math.round((frame / totalFrames) * 100));
        }
        await new Promise((r) => window.setTimeout(r, 1000 / fps));
      }

      recorder.stop();
      await donePromise;
      stream.getTracks().forEach((t) => t.stop());

      const blob = new Blob(chunks, { type: supportedMime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wasim-sir-physics-full-website-guide-bangla.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setExportProgress(100);
      setExportStatus('টিউটোরিয়াল ভিডিও ডাউনলোড সম্পন্ন হয়েছে! এখন WhatsApp বা Facebook গ্রুপে শেয়ার করতে পারবে।');
    } catch {
      setExportStatus('ভিডিও ফাইল তৈরি করতে সমস্যা হয়েছে — সরাসরি প্লেয়ার থেকে টিউটোরিয়াল দেখো।');
    } finally {
      setExportingVideo(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="পূর্ণাঙ্গ ওয়েবসাইট বাংলা ভিডিও টিউটোরিয়াল"
    >
      <div className="w-full max-w-6xl bg-[#111318] border border-[#2A303D] rounded-2xl overflow-hidden shadow-2xl my-auto">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#14171D] border-b border-[#262B36] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-pink-300 mb-0.5">
              ওয়াসিম স্যার ফিজিক্স · পূর্ণাঙ্গ ওয়েবসাইট গাইড (কোথায় কোন বক্সে ঢুকতে হবে)
            </p>
            <h2 className="font-display text-base sm:text-xl font-bold text-slate-50 truncate">
              পুরো ওয়েবসাইট ও প্রতিটি ধাপের গাইড বক্স — বাংলা ভিডিও টিউটোরিয়াল
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exportingVideo}
              onClick={() => void handleDownloadWebmVideo()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-green-400 hover:bg-green-300 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {exportingVideo ? `তৈরি হচ্ছে ${exportProgress}%` : 'ভিডিও ডাউনলোড (HD)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="টিউটোরিয়াল বন্ধ করো"
              className="p-2 text-slate-400 hover:text-white bg-[#181C24] border border-[#2E3442] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(voiceSupportNote || exportStatus) && (
          <div className="px-4 sm:px-6 py-2 bg-[#181C24] border-b border-[#262B36] text-xs">
            {exportStatus ? (
              <span className="text-green-300 font-medium">{exportStatus}</span>
            ) : (
              <span className="text-sky-300">{voiceSupportNote}</span>
            )}
          </div>
        )}

        {/* Two-Zone Layout: Full Website Interactive Preview Stage + Step Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left 8 Cols: Full Website Wireframe Stage + Controls */}
          <div className="lg:col-span-8 p-3.5 sm:p-5 bg-[#0C0E13] border-b lg:border-b-0 lg:border-r border-[#262B36] flex flex-col justify-between gap-4">
            {/* Browser Frame displaying the ENTIRE website */}
            <div className="rounded-xl overflow-hidden border border-[#2A303D] bg-[#0D1017] shadow-inner flex flex-col">
              {/* Browser Address Chrome */}
              <div className="px-3 py-2 bg-[#14171D] border-b border-[#262B36] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-semibold text-sky-300 whitespace-nowrap">
                    {currentStep.badgeText}
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-slate-400 bg-[#0C0E13] border border-[#262B36] rounded px-2 py-0.5 truncate">
                    {currentStep.urlPath}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatTimestamp(elapsedSec)} / {formatTimestamp(TOTAL_DURATION_SEC)}
                </span>
              </div>

              {/* Miniature Real Site Navbar */}
              <div className="px-3 sm:px-4 py-2.5 bg-[#111318] border-b border-[#262B36] flex items-center justify-between gap-2">
                <span className="font-display text-xs sm:text-sm font-bold text-slate-100 whitespace-nowrap">
                  ওয়াসিম স্যার ফিজিক্স
                </span>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {currentStepIdx > 0 && (
                    <span className="px-2 py-1 text-[10px] font-semibold text-slate-300 bg-[#181C24] border border-[#2E3442] rounded-md whitespace-nowrap">
                      ← হোমপেজ
                    </span>
                  )}

                  <HighlightTargetBox
                    active={currentStepIdx === 0 && localStepProgress < 0.55}
                    label="১. এখানে ক্লিক করে ঢোকো"
                    accent="purple"
                    labelPosition="bottom"
                  >
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold text-white bg-purple-600 rounded-md whitespace-nowrap">
                      <UserCheck className="w-3 h-3" />
                      <span>স্টুডেন্ট প্যানেল</span>
                    </span>
                  </HighlightTargetBox>

                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-slate-950 bg-sky-400/80 rounded-md whitespace-nowrap opacity-75">
                    <ShieldCheck className="w-3 h-3" />
                    <span className="hidden sm:inline">অ্যাডমিন প্যানেল</span>
                    <span className="sm:hidden">অ্যাডমিন</span>
                  </span>
                </div>
              </div>

              {/* Miniature Public Section Navigation Bar (shown on Homepage or when referencing Labs/Notices) */}
              {(currentStepIdx === 0 || currentStepIdx === 5) && (
                <div className="px-3 py-1.5 bg-[#14171D] border-b border-[#262B36] flex items-center justify-center gap-1.5 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'home', label: 'হোম', icon: Home, active: currentStepIdx === 0 },
                    { id: 'inst', label: 'ইন্সট্রাক্টর', icon: Award, active: false },
                    { id: 'gal', label: 'গ্যালারি', icon: Images, active: false },
                    { id: 'not', label: 'নোটিশ', icon: Bell, active: false },
                    { id: 'cur', label: 'পাঠ্যক্রম', icon: BookOpen, active: false },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <span
                        key={tab.id}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md border whitespace-nowrap ${
                          tab.active
                            ? 'bg-[#CBD5E1] text-[#111318] border-[#E2E8F0]'
                            : 'bg-[#181C24] text-slate-400 border-[#2A303D]'
                        }`}
                      >
                        <Icon className="w-2.5 h-2.5" />
                        <span>{tab.label}</span>
                      </span>
                    );
                  })}

                  <HighlightTargetBox
                    active={currentStepIdx === 5 && localStepProgress >= 0.72}
                    label="সিমুলেশনের জন্য ফিজিক্স ল্যাব"
                    accent="sky"
                    labelPosition="bottom"
                  >
                    <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md border bg-[#1F151C] text-rose-200 border-[#3D2535] whitespace-nowrap">
                      <Atom className="w-2.5 h-2.5 text-rose-300" />
                      <span>ফিজিক্স ল্যাব</span>
                    </span>
                  </HighlightTargetBox>
                </div>
              )}

              {/* FULL WEBSITE SCREEN BODY PER STEP */}
              <div className="p-3 sm:p-4 min-h-[295px] sm:min-h-[330px] observatory-grid-bg flex flex-col justify-between gap-3">
                {/* SCENE 0: ROYAL WELCOME & INTRO FOR ISMAIL HOSSAIN (SABBIR BHAI THE KING 👑) */}
                {currentStepIdx === 0 && (
                  <div className="my-auto text-center space-y-3.5 py-4">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-amber-500/20 border-2 border-amber-400/80 text-amber-300 text-xs sm:text-sm font-extrabold shadow-[0_0_25px_rgba(245,158,11,0.35)] animate-pulse">
                      <span className="text-base">👑</span>
                      <span>WELCOME ISMAIL HOSSAIN (সাব্বির ভাই THE KING 👑)</span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-md">
                        ওয়াসিম স্যার ফিজিক্স ডিজিটাল প্ল্যাটফর্ম
                      </h3>
                      <p className="text-xs sm:text-sm font-bold text-amber-300">
                        কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান
                      </p>
                    </div>

                    <div className="max-w-md mx-auto p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/40 shadow-xl text-xs text-slate-200 leading-relaxed space-y-1">
                      <div className="font-bold text-amber-400 text-sm">
                        সাব্বির ভাই ও সকল মেধাবী শিক্ষার্থীদের রাজকীয় স্বাগতম! 👑
                      </div>
                      <p>
                        এই ভিডিওতে সরাসরি মোবাইল স্ক্রিনে দেখবে কীভাবে ওয়েবসাইটে নতুন রেজিস্ট্রেশন করবে, মোবাইল বা জিমেইল দিয়ে সহজে লগইন করবে এবং ক্লাসরুম, বোর্ড নোট ও রেজাল্ট দেখবে।
                      </p>
                    </div>
                  </div>
                )}

                {/* SCENE 1: ENTIRE HOMEPAGE */}
                {currentStepIdx === 1 && (
                  <div className="space-y-3 my-auto">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                      <div className="sm:col-span-7 bg-[#14171D]/90 border border-[#262B36] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <div className="text-[10px] text-sky-300 font-medium">
                            Wasim Sir Physics · চট্টগ্রামের বৃহত্তম প্ল্যাটফর্ম
                          </div>
                          <div className="font-display text-sm sm:text-base font-bold text-slate-50 leading-snug">
                            কঠিন সূত্র নয়—যুক্তির আলোয় জয় করো পদার্থবিজ্ঞান।
                          </div>
                          <p className="text-[10px] text-slate-400">
                            অধ্যায়ভিত্তিক রেকর্ডেড ক্লাস, হ্যান্ড-রিটেন বোর্ড নোট ও ব্যাচ নোটিশ এখন এক ক্লাসরুমে।
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <HighlightTargetBox
                            active={localStepProgress >= 0.55}
                            label="অথবা এখান থেকে পোর্টালে ঢোকো"
                            accent="pink"
                            labelPosition="top"
                          >
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#111318] bg-[#CBD5E1] rounded-md whitespace-nowrap">
                              <span>স্টুডেন্ট রেজিস্ট্রেশন / লগইন</span>
                              <ArrowRight className="w-3 h-3" />
                            </div>
                          </HighlightTargetBox>
                          <span className="px-2.5 py-1.5 text-[10px] text-slate-400 bg-[#181C24] border border-[#2A303D] rounded-md">
                            ১২টি দৃশ্যপট দেখো
                          </span>
                        </div>
                      </div>

                      <div className="sm:col-span-5 grid grid-rows-2 gap-2 opacity-80">
                        <div className="bg-[#181C24] border border-[#2D3340] rounded-xl p-2.5 flex flex-col justify-end">
                          <div className="text-[9px] text-pink-300 font-medium">মতি টাওয়ার (৫ম তলা), চকবাজার</div>
                          <div className="text-[10px] font-semibold text-slate-200">পূর্ণাঙ্গ ক্লাসরুম ও ৪কে স্মার্টবোর্ড</div>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {['বোর্ড ৩য়', 'বোর্ড ৪র্থ', '১২৭১/১৩০০'].map((tag) => (
                            <div
                              key={tag}
                              className="bg-[#181C24] border border-[#2D3340] rounded-lg p-1.5 flex items-end justify-center text-[9px] font-semibold text-pink-200"
                            >
                              {tag}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Full Page Lower Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 opacity-75">
                      {[
                        'ইন্সট্রাক্টর ও যোগাযোগ',
                        'ক্যাম্পাস গ্যালারি',
                        'নোটিশ বোর্ড',
                        'পাঠ্যক্রম ১০ অধ্যায়',
                        'ফিজিক্স ল্যাব',
                      ].map((sec) => (
                        <div
                          key={sec}
                          className="px-2.5 py-2 rounded-lg bg-[#14171D] border border-[#262B36] text-[10px] font-semibold text-slate-300 truncate"
                        >
                          {sec}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SCENE 2: REGISTRATION INSIDE PORTAL PAGE */}
                {currentStepIdx === 2 && (
                  <div className="max-w-md w-full mx-auto bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden my-auto">
                    <div className="grid grid-cols-2 border-b border-[#262B36] bg-[#14171D] text-[11px] font-semibold">
                      <div className="py-2 text-center bg-[#181C24] text-purple-300 border-b-2 border-purple-400">
                        Student Login (স্টুডেন্ট)
                      </div>
                      <div className="py-2 text-center text-slate-500">
                        Admin Panel (Wasim Sir)
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[#0C0E13] border border-[#262B36] rounded-lg text-[11px] font-semibold">
                        <div className="py-1.5 text-center text-slate-400">স্টুডেন্ট লগইন</div>
                        <HighlightTargetBox
                          active={localStepProgress < 0.3}
                          label="১. নতুন হলে এখানে ক্লিক করো"
                          accent="pink"
                          labelPosition="top"
                        >
                          <div className="py-1.5 text-center bg-purple-600 text-white rounded-md">
                            নতুন রেজিস্ট্রেশন ✓
                          </div>
                        </HighlightTargetBox>
                      </div>

                      <HighlightTargetBox
                        active={localStepProgress >= 0.3 && localStepProgress < 0.72}
                        label="২. নাম, অফিস নাম্বার, Gmail ও পাসওয়ার্ড লিখো"
                        accent="pink"
                        labelPosition="top"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] p-1">
                          <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#2E3442]">
                            <div className="text-[10px] text-slate-400">তোমার পুরো নাম *</div>
                            <div className="font-semibold text-slate-100">নাফিস রহমান</div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#2E3442]">
                            <div className="text-[10px] text-slate-400">অফিস মোবাইল নাম্বার *</div>
                            <div className="font-mono text-sky-300">01712345678</div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#2E3442]">
                            <div className="text-[10px] text-slate-400">তোমার আসল Gmail *</div>
                            <div className="font-mono text-pink-300">nafis@gmail.com</div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#2E3442]">
                            <div className="text-[10px] text-slate-400">পাসওয়ার্ড (৬+ অক্ষর) *</div>
                            <div className="font-mono text-purple-300">••••••••</div>
                          </div>
                        </div>
                      </HighlightTargetBox>

                      <HighlightTargetBox
                        active={localStepProgress >= 0.72}
                        label="৩. এখানে ক্লিক করে সাবমিট করো"
                        accent="green"
                        labelPosition="top"
                      >
                        <div className="py-2 text-center text-xs font-semibold text-white bg-purple-600 rounded-lg">
                          রেজিস্ট্রেশন সম্পন্ন করো
                        </div>
                      </HighlightTargetBox>
                    </div>
                  </div>
                )}

                {/* SCENE 3: GMAIL VERIFICATION & APPROVAL REQUEST FULL PAGE */}
                {currentStepIdx === 3 && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 my-auto items-stretch">
                    <div className="sm:col-span-6 bg-[#181C24] border border-[#262B36] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-sky-300">
                          ১ম ধাপ · Gmail ভেরিফিকেশন
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          তোমার Gmail ইনবক্স (বা Spam) থেকে ভেরিফিকেশন লিংকে ক্লিক করে নিচের বাটনে চাপ দাও:
                        </p>
                      </div>

                      <HighlightTargetBox
                        active={localStepProgress < 0.55}
                        label="Gmail ভেরিফাই করে এখানে চাপ দাও"
                        accent="sky"
                        labelPosition="top"
                      >
                        <div className="py-2 px-3 text-center text-xs font-semibold text-white bg-purple-600 rounded-lg">
                          আমি ভেরিফাই করেছি (এগিয়ে যাও)
                        </div>
                      </HighlightTargetBox>

                      <div className="p-2.5 rounded-lg bg-[#121F1A] border border-green-700/60 text-[11px] text-green-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>স্যার অ্যাপ্রুভ করলেই ক্লাসরুম খুলে যাবে</span>
                      </div>
                    </div>

                    <div className="sm:col-span-6 bg-[#181C24] border border-[#262B36] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-100">
                          ব্যাচ অ্যাপ্রুভালের জন্য তথ্য জমা দাও
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                          <div className="p-1.5 rounded bg-[#0C0E13] border border-[#2E3442] text-slate-300">
                            নাম: নাফিস রহমান
                          </div>
                          <div className="p-1.5 rounded bg-[#0C0E13] border border-[#2E3442] font-mono text-sky-300">
                            01712345678
                          </div>
                        </div>
                        <div className="p-1.5 rounded bg-[#0C0E13] border border-[#2E3442] text-[10px] text-slate-400">
                          কলেজ: চট্টগ্রাম কলেজ
                        </div>
                      </div>

                      <HighlightTargetBox
                        active={localStepProgress >= 0.55}
                        label="এখানে ক্লিক করে রিকোয়েস্ট পাঠাও"
                        accent="green"
                        labelPosition="top"
                      >
                        <div className="py-2 px-3 text-center text-xs font-semibold text-white bg-purple-600 rounded-lg">
                          অ্যাপ্রুভাল রিকোয়েস্ট পাঠাও
                        </div>
                      </HighlightTargetBox>
                    </div>
                  </div>
                )}

                {/* SCENE 4: LOGIN TABS (MOBILE vs GMAIL) */}
                {currentStepIdx === 4 && (
                  <div className="max-w-md w-full mx-auto bg-[#181C24] border border-[#262B36] rounded-xl overflow-hidden my-auto">
                    <div className="grid grid-cols-2 border-b border-[#262B36] bg-[#14171D] text-[11px] font-semibold">
                      <div className="py-2 text-center bg-[#181C24] text-purple-300 border-b-2 border-purple-400">
                        Student Login (স্টুডেন্ট)
                      </div>
                      <div className="py-2 text-center text-slate-500">
                        Admin Panel (Wasim Sir)
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0C0E13] border border-[#262B36] rounded-lg text-[11px] font-semibold">
                        <HighlightTargetBox
                          active={localStepProgress < 0.45}
                          label="মোবাইল দিয়ে ঢুকতে এই ট্যাব"
                          accent="sky"
                          labelPosition="top"
                        >
                          <div
                            className={`inline-flex w-full items-center justify-center gap-1 py-1.5 rounded-md ${
                              localStepProgress < 0.45
                                ? 'bg-[#181C24] text-sky-300 border border-sky-500/40'
                                : 'text-slate-400'
                            }`}
                          >
                            <Phone className="w-3 h-3" />
                            <span>মোবাইল নাম্বার</span>
                          </div>
                        </HighlightTargetBox>

                        <HighlightTargetBox
                          active={localStepProgress >= 0.45 && localStepProgress < 0.78}
                          label="Gmail দিয়ে ঢুকতে এই ট্যাব"
                          accent="purple"
                          labelPosition="top"
                        >
                          <div
                            className={`inline-flex w-full items-center justify-center gap-1 py-1.5 rounded-md ${
                              localStepProgress >= 0.45
                                ? 'bg-[#181C24] text-purple-300 border border-purple-500/40'
                                : 'text-slate-400'
                            }`}
                          >
                            <Mail className="w-3 h-3" />
                            <span>Gmail</span>
                          </div>
                        </HighlightTargetBox>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#0C0E13] border border-[#2E3442] font-mono text-xs text-slate-100">
                        {localStepProgress < 0.45 ? '01712345678' : 'nafis.hsc28@gmail.com'}
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <KeyRound className="w-3 h-3" />
                          <span>পাসওয়ার্ড: ••••••••</span>
                        </span>
                        <span className="text-pink-300 font-semibold">পাসওয়ার্ড ভুলে গেছো? Gmail রিসেট</span>
                      </div>

                      <HighlightTargetBox
                        active={localStepProgress >= 0.78}
                        label="এবার এই বাটনে ক্লিক করে ঢোকো"
                        accent="green"
                        labelPosition="top"
                      >
                        <div className="py-2 text-center text-xs font-semibold text-white bg-purple-600 rounded-lg">
                          স্টুডেন্ট প্যানেলে প্রবেশ করো →
                        </div>
                      </HighlightTargetBox>
                    </div>
                  </div>
                )}

                {/* SCENE 5: FULL CLASSROOM PAGE */}
                {currentStepIdx === 5 && (
                  <div className="space-y-2.5 my-auto">
                    {/* Workspace Tab Navigation */}
                    <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#181C24] border border-[#262B36] rounded-xl text-[11px] font-semibold">
                      <HighlightTargetBox
                        active={localStepProgress < 0.33}
                        label="১. ক্লাসরুমে ঢুকতে এই ট্যাব"
                        accent="sky"
                        labelPosition="bottom"
                      >
                        <span className="px-2.5 py-1.5 rounded-lg bg-sky-400 text-slate-950 inline-flex items-center gap-1">
                          <Video className="w-3 h-3" />
                          <span>আমার ক্লাসরুম</span>
                        </span>
                      </HighlightTargetBox>
                      <span className="px-2.5 py-1.5 rounded-lg text-slate-300">
                        প্রোফাইল ও রেজাল্ট
                      </span>
                      <span className="px-2.5 py-1.5 rounded-lg text-slate-300">
                        ব্যাচ নোটিশ (৩)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
                      {/* Left Video + PDF Button */}
                      <div className="sm:col-span-7 bg-[#181C24] border border-[#262B36] rounded-xl p-2.5 space-y-2 flex flex-col justify-between">
                        <div className="bg-[#0B1220] border border-[#262B36] rounded-lg p-4 flex flex-col items-center justify-center text-center gap-1.5">
                          <div className="w-9 h-9 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center">
                            <Play className="w-4 h-4 fill-current" />
                          </div>
                          <div className="text-xs font-semibold text-slate-100">
                            অধ্যায় ০২ · ভেক্টর · লেকচার ০১
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <HighlightTargetBox
                            active={localStepProgress >= 0.68}
                            label="৩. এখান থেকে PDF নোট নাও"
                            accent="green"
                            labelPosition="top"
                          >
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold text-slate-950 bg-sky-400 rounded-md">
                              <FileText className="w-3 h-3" />
                              <span>বোর্ড নোট PDF</span>
                            </span>
                          </HighlightTargetBox>
                          <span className="inline-flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold text-green-300 bg-green-950/60 border border-green-700 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>সম্পন্ন চিহ্নিত করো</span>
                          </span>
                        </div>
                      </div>

                      {/* Right Lecture Selector */}
                      <div className="sm:col-span-5 bg-[#181C24] border border-[#262B36] rounded-xl p-2.5 space-y-1.5 text-[10px]">
                        <div className="text-slate-400 font-semibold px-1">অধ্যায় ও লেকচার তালিকা</div>
                        <HighlightTargetBox
                          active={localStepProgress >= 0.33 && localStepProgress < 0.68}
                          label="২. এখান থেকে ক্লাস সিলেক্ট করো"
                          accent="pink"
                          labelPosition="top"
                        >
                          <div className="p-2 rounded-lg bg-[#1F2430] border border-pink-400/70 text-slate-100 font-semibold">
                            অধ্যায় ০২ · লেকচার ০১ · ভেক্টর বিভাজন
                          </div>
                        </HighlightTargetBox>
                        <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#262B36] text-slate-400">
                          অধ্যায় ০২ · লেকচার ০২ · নদী ও নৌকা
                        </div>
                        <div className="p-2 rounded-lg bg-[#0C0E13] border border-[#262B36] text-slate-400">
                          অধ্যায় ০৩ · গতিবিদ্যা · প্রক্ষেপক
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 6: RESULTS, NOTICES & PHYSICS LAB */}
                {currentStepIdx === 6 && (
                  <div className="space-y-2.5 my-auto">
                    <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#181C24] border border-[#262B36] rounded-xl text-[11px] font-semibold">
                      <span className="px-2.5 py-1.5 rounded-lg text-slate-400">আমার ক্লাসরুম</span>

                      <HighlightTargetBox
                        active={localStepProgress < 0.38}
                        label="১. রেজাল্ট ও প্রোফাইল এখানে"
                        accent="pink"
                        labelPosition="bottom"
                      >
                        <span className="px-2.5 py-1.5 rounded-lg bg-pink-500 text-white inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          <span>প্রোফাইল ও রেজাল্ট</span>
                        </span>
                      </HighlightTargetBox>

                      <HighlightTargetBox
                        active={localStepProgress >= 0.38 && localStepProgress < 0.72}
                        label="২. রুটিন ও নোটিশ এখানে"
                        accent="green"
                        labelPosition="bottom"
                      >
                        <span className="px-2.5 py-1.5 rounded-lg bg-green-400 text-slate-950 inline-flex items-center gap-1">
                          <Bell className="w-3 h-3" />
                          <span>ব্যাচ নোটিশ (৩)</span>
                        </span>
                      </HighlightTargetBox>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div
                        className={`bg-[#14171D] border rounded-xl p-3.5 space-y-1.5 transition-opacity ${
                          localStepProgress < 0.38 ? 'border-pink-400 opacity-100' : 'border-[#262B36] opacity-70'
                        }`}
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-300">
                          <Award className="w-4 h-4" />
                          <span>প্রোফাইল ও পরীক্ষার রেজাল্ট</span>
                        </div>
                        <div className="font-mono text-lg font-bold text-slate-50 tabular-nums">
                          94 / 100 · Merit #3
                        </div>
                        <p className="text-[11px] text-slate-300">
                          CQ: 69 · MCQ: 25 · এখান থেকে নিজের তথ্যও আপডেট করা যায়।
                        </p>
                      </div>

                      <div
                        className={`bg-[#14171D] border rounded-xl p-3.5 space-y-1.5 transition-opacity ${
                          localStepProgress >= 0.38 && localStepProgress < 0.72
                            ? 'border-green-400 opacity-100'
                            : 'border-[#262B36] opacity-70'
                        }`}
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-300">
                          <Bell className="w-4 h-4" />
                          <span>ব্যাচ নোটিশ ও হেল্পলাইন</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          পরীক্ষার রুটিন, ক্লাস আপডেট ও প্রয়োজনীয় বিজ্ঞপ্তি।
                        </p>
                        <div className="font-mono text-xs text-sky-300">+880 1600-653568</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Live Subtitle Strip inside Browser Footer */}
                <div className="bg-[#0C0E13]/95 border border-[#262B36] rounded-lg px-3.5 py-2.5 text-center">
                  <p className="text-xs sm:text-sm font-medium text-slate-100 leading-relaxed">
                    {currentStep.subtitleBn}
                  </p>
                </div>
              </div>
            </div>

            {/* Scrubber + Playback Controls */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-slate-400 tabular-nums w-9">
                  {formatTimestamp(elapsedSec)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={TOTAL_DURATION_SEC}
                  step={0.1}
                  value={elapsedSec}
                  aria-label="টিউটোরিয়াল ভিডিও টাইমলাইন"
                  onChange={(e) => {
                    lastSpokenStepRef.current = -1;
                    setElapsedSec(Number(e.target.value));
                  }}
                  className="flex-1 accent-purple-500 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-slate-400 tabular-nums w-9 text-right">
                  {formatTimestamp(TOTAL_DURATION_SEC)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => jumpToStep(currentStepIdx - 1)}
                    disabled={currentStepIdx === 0}
                    aria-label="আগের ধাপ"
                    className="p-2 text-slate-300 hover:text-white bg-[#181C24] border border-[#262B36] rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>
                      {isPlaying
                        ? 'বিরতি (Pause)'
                        : elapsedSec >= TOTAL_DURATION_SEC - 0.05
                          ? 'আবার দেখো'
                          : 'চালু করো (Play)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStep(currentStepIdx + 1)}
                    disabled={currentStepIdx === TUTORIAL_STEPS.length - 1}
                    aria-label="পরের ধাপ"
                    className="p-2 text-slate-300 hover:text-white bg-[#181C24] border border-[#262B36] rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStep(0)}
                    aria-label="প্রথম থেকে শুরু করো"
                    className="p-2 text-slate-300 hover:text-white bg-[#181C24] border border-[#262B36] rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {onStartPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      onClose();
                      onStartPortal();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <span>এখনই রেজিস্ট্রেশন / লগইন করো</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Chapter Steps + Key Tips */}
          <div className="lg:col-span-4 p-4 sm:p-5 bg-[#14171D] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400 mb-2">
                সবগুলো ধাপ (যেকোনো ধাপে ক্লিক করে বক্স দেখো)
              </div>
              {TUTORIAL_STEPS.map((step, idx) => {
                const isActive = idx === currentStepIdx;
                const isDone = idx < currentStepIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      isActive
                        ? 'bg-[#181C24] border-purple-500/70'
                        : 'bg-[#111318] border-[#262B36] hover:border-[#384152]'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-bold mt-0.5 shrink-0 ${
                        isActive
                          ? 'text-pink-300'
                          : isDone
                            ? 'text-green-400'
                            : 'text-slate-500'
                      }`}
                    >
                      0{step.stepNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-slate-200'}`}>
                          {step.shortLabelBn}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                          {formatTimestamp(stepOffsets[idx].start)}
                        </span>
                      </div>
                      {isActive && (
                        <ul className="mt-2 space-y-1 text-[11px] text-slate-300 leading-relaxed">
                          {step.highlights.map((tip) => (
                            <li key={tip} className="flex items-start gap-1.5">
                              <span className="text-sky-400 mt-0.5 shrink-0">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0C0E13] border border-[#262B36] space-y-1 text-[11px] text-slate-300">
              <div className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                <Lock className="w-3.5 h-3.5" />
                <span>জরুরি সহায়তা</span>
              </div>
              <p className="leading-relaxed">
                অ্যাকাউন্ট অ্যাপ্রুভাল বা লগইন নিয়ে কোনো সমস্যা হলে হেল্পলাইনে (<span className="font-mono text-sky-300">+880 1600-653568</span>) কল বা WhatsApp করো।
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
