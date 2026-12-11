import React, { useState } from 'react';
import { Check, Copy, Download, FileText, Image as ImageIcon } from 'lucide-react';
import {
  CAPTION_CUES,
  VIDEO_CHAPTERS,
  formatTimecode,
  generateSrtContent,
  generateYoutubeDescription,
} from '../data/explainerScript';

const THUMBNAIL_BG_URL = '/src/assets/images/youtube_thumbnail_srm_1797003512533.jpg';

const YOUTUBE_TITLE =
  'Before You Trust CRM Lift: The Holdout Integrity Checklist & SRM Calculator Explained';

export const YoutubeKitPanel: React.FC = () => {
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [thumbHeadline, setThumbHeadline] = useState('IS YOUR CRM HOLDOUT BROKEN?');
  const [thumbSubline, setThumbSubline] = useState('The 5-Step SRM Audit & Chi-Square Guide');
  const [thumbError, setThumbError] = useState(false);

  const descriptionText = generateYoutubeDescription();

  const copyText = async (text: string, which: 'title' | 'desc') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'title') {
        setCopiedTitle(true);
        setTimeout(() => setCopiedTitle(false), 2000);
      } else {
        setCopiedDesc(true);
        setTimeout(() => setCopiedDesc(false), 2000);
      }
    } catch {
      // Ignore
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSrt = () => {
    downloadFile(generateSrtContent(), 'crm-holdout-integrity-explainer.srt', 'text/plain;charset=utf-8');
  };

  const handleDownloadScript = () => {
    const scriptBody = VIDEO_CHAPTERS.map((ch) => {
      const cues = CAPTION_CUES.filter((c) => c.chapterIndex === ch.index)
        .map((c) => `[${formatTimecode(c.startSec)}] ${c.text}`)
        .join('\n');
      return `=== Chapter ${ch.index + 1}: ${ch.title} (${formatTimecode(ch.startSec)} - ${formatTimecode(
        ch.endSec
      )}) ===\nVisual: ${ch.visualFocus}\n\n${cues}\n`;
    }).join('\n');
    downloadFile(scriptBody, 'crm-holdout-explainer-script.txt', 'text/plain;charset=utf-8');
  };

  const handleDownloadThumbnailPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const finalize = () => {
      // Left-side measured dark gradient scrim for crisp 4.5:1+ headline legibility
      const scrim = ctx.createLinearGradient(0, 0, 780, 0);
      scrim.addColorStop(0, 'rgba(13, 22, 31, 0.94)');
      scrim.addColorStop(0.65, 'rgba(13, 22, 31, 0.72)');
      scrim.addColorStop(1, 'rgba(13, 22, 31, 0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, 1280, 720);

      // Kicker
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#55B8A8';
      ctx.fillText('LIFECYCLE EXPERIMENTATION', 68, 184);

      // Headline wrapped nicely on left half
      ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      const words = thumbHeadline.split(' ');
      let line = '';
      let y = 268;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 590 && line) {
          ctx.fillText(line, 68, y);
          line = w;
          y += 78;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 68, y);

      // Subline
      ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = '#C6D9E6';
      ctx.fillText(thumbSubline, 68, y + 58);

      // Bottom accent bar
      ctx.fillStyle = '#E3785B';
      ctx.fillRect(68, y + 92, 112, 6);

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'crm-holdout-youtube-thumbnail-1280x720.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 'image/png');
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = THUMBNAIL_BG_URL;
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 1280, 720);
      finalize();
    };
    img.onerror = () => {
      ctx.fillStyle = '#15212D';
      ctx.fillRect(0, 0, 1280, 720);
      finalize();
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#F1F5F8]">
            YouTube Publishing Kit
          </h2>
          <p className="mt-1 text-sm text-[#9CB3C5]">
            Ready-to-upload thumbnail art, timecoded YouTube description chapters, `.srt` closed captions, and narration script.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSrt}
            className="flex items-center gap-1.5 rounded-lg border border-[#324C62] bg-[#182836] px-3.5 py-2 text-xs font-medium text-[#EDF3F7] hover:border-[#55B8A8] hover:text-[#55B8A8] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download .SRT Captions
          </button>
          <button
            type="button"
            onClick={handleDownloadScript}
            className="flex items-center gap-1.5 rounded-lg border border-[#324C62] bg-[#182836] px-3.5 py-2 text-xs font-medium text-[#EDF3F7] hover:border-[#55B8A8] hover:text-[#55B8A8] whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5" />
            Download Full Script
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive 16:9 YouTube Thumbnail Studio */}
        <div className="space-y-4 rounded-xl border border-[#283D4F] bg-[#15222E] p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#F1F5F8]">
              16:9 YouTube Thumbnail Preview
            </h3>
            <button
              type="button"
              onClick={handleDownloadThumbnailPng}
              className="flex items-center gap-1.5 rounded-lg bg-[#38988E] px-3 py-1.5 text-xs font-semibold text-[#0E1A22] hover:bg-[#49B0A4] whitespace-nowrap shrink-0"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Download PNG (1280×720)
            </button>
          </div>

          {/* Live Composited Thumbnail Preview */}
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#2E465A] bg-[#15212D]">
            {!thumbError ? (
              <img
                src={THUMBNAIL_BG_URL}
                alt="CRM Holdout Integrity YouTube thumbnail artwork"
                referrerPolicy="no-referrer"
                onError={() => setThumbError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#16232F] via-[#1C2E3D] to-[#131E29]" />
            )}

            {/* Measured Scrim Overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0D161F]/95 via-[#0D161F]/65 to-transparent" />

            {/* Crisp Left Typography */}
            <div className="absolute inset-y-0 left-0 flex w-[62%] flex-col justify-center p-6 sm:p-8">
              <div className="font-mono text-[10px] font-semibold tracking-wider text-[#55B8A8] sm:text-xs">
                LIFECYCLE EXPERIMENTATION
              </div>
              <div className="font-display mt-2 text-xl leading-tight font-extrabold text-white sm:text-2xl md:text-3xl">
                {thumbHeadline}
              </div>
              <div className="mt-2 text-xs text-[#C6D9E6] sm:text-sm">
                {thumbSubline}
              </div>
              <div className="mt-4 h-1 w-14 bg-[#E3785B]" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="thumb-headline" className="block text-xs text-[#8FA8BA]">
                Thumbnail Headline
              </label>
              <input
                id="thumb-headline"
                type="text"
                value={thumbHeadline}
                onChange={(e) => setThumbHeadline(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#2C4255] bg-[#101A23] px-3 py-2 text-xs text-[#EDF3F7] focus:border-[#55B8A8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="thumb-subline" className="block text-xs text-[#8FA8BA]">
                Thumbnail Subtitle
              </label>
              <input
                id="thumb-subline"
                type="text"
                value={thumbSubline}
                onChange={(e) => setThumbSubline(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#2C4255] bg-[#101A23] px-3 py-2 text-xs text-[#EDF3F7] focus:border-[#55B8A8] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Title & Timecoded YouTube Description */}
        <div className="flex flex-col space-y-4 rounded-xl border border-[#283D4F] bg-[#15222E] p-5 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8FA8BA]">Recommended Video Title</span>
              <button
                type="button"
                onClick={() => copyText(YOUTUBE_TITLE, 'title')}
                className="flex items-center gap-1 text-xs font-medium text-[#55B8A8] hover:text-[#7CD7C7] whitespace-nowrap shrink-0"
              >
                {copiedTitle ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedTitle ? 'Copied' : 'Copy Title'}
              </button>
            </div>
            <div className="mt-1.5 rounded-lg border border-[#253A4B] bg-[#101A23] px-3.5 py-2.5 text-sm font-semibold text-[#F1F5F8]">
              {YOUTUBE_TITLE}
            </div>
          </div>

          <div className="flex flex-1 flex-col">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8FA8BA]">
                YouTube Description & Chapter Timestamps
              </span>
              <button
                type="button"
                onClick={() => copyText(descriptionText, 'desc')}
                className="flex items-center gap-1 text-xs font-medium text-[#55B8A8] hover:text-[#7CD7C7] whitespace-nowrap shrink-0"
              >
                {copiedDesc ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedDesc ? 'Copied Description' : 'Copy Description'}
              </button>
            </div>
            <textarea
              readOnly
              value={descriptionText}
              rows={12}
              className="mt-1.5 flex-1 resize-none rounded-lg border border-[#253A4B] bg-[#101A23] p-3.5 font-mono text-[11.5px] leading-relaxed text-[#C6D8E5] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
