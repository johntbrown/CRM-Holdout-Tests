import { useMemo, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import {
  CAPTION_CUES,
  TOTAL_DURATION_SEC,
  VIDEO_CHAPTERS,
  formatTimecode,
} from './data/explainerScript';
import { VideoPlayer } from './components/VideoPlayer';
import { SrmCalculatorPanel } from './components/SrmCalculatorPanel';
import { AuditChecklistPanel } from './components/AuditChecklistPanel';
import { YoutubeKitPanel } from './components/YoutubeKitPanel';

const SOURCE_POST_URL =
  'https://www.johntbrown.org/post/the-crm-holdout-integrity-checklist-a-sample-ratio-mismatch-calculator';

export default function App() {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [railMode, setRailMode] = useState<'chapters' | 'script'>('chapters');

  const activeChapter = useMemo(() => {
    for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
      if (currentTime >= VIDEO_CHAPTERS[i].startSec) return VIDEO_CHAPTERS[i];
    }
    return VIDEO_CHAPTERS[0];
  }, [currentTime]);

  const activeCueId = useMemo(() => {
    const found = CAPTION_CUES.find(
      (c) => currentTime >= c.startSec && currentTime <= c.endSec
    );
    return found?.id ?? null;
  }, [currentTime]);

  const jumpToTime = (sec: number, autoPlay = false) => {
    setCurrentTime(sec);
    if (autoPlay) setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-[#111B24] text-[#EDF3F7]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#1E3040] bg-[#111B24]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#explainer"
            className="font-display text-lg font-bold tracking-tight text-[#F1F5F8] whitespace-nowrap shrink-0"
          >
            Holdout Integrity
          </a>

          {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#A3B9C9] md:flex"
          >
            <a
              href="#explainer"
              className="transition-colors hover:text-[#F1F5F8] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Explainer
            </a>
            <a
              href="#calculator"
              className="transition-colors hover:text-[#F1F5F8] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              SRM Calculator
            </a>
            <a
              href="#checklist"
              className="transition-colors hover:text-[#F1F5F8] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Audit Checklist
            </a>
            <a
              href="#youtube-kit"
              className="transition-colors hover:text-[#F1F5F8] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              YouTube Kit
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="rounded-lg bg-[#38988E] px-4 py-2 text-xs font-semibold text-[#0E1A22] transition-colors hover:bg-[#4AB2A6] focus-visible:outline-2 focus-visible:outline-[#55B8A8] whitespace-nowrap shrink-0"
            >
              Export Video
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] px-6 py-8">
        {/* Primary Above-the-Fold Video Studio Stage */}
        <section id="explainer" className="scroll-mt-20">
          {/* Quiet Unboxed Editorial Metadata Line (Zero Pills) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8FA8BA]">
            <span>YouTube Explainer</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">8 Chapters</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatTimecode(TOTAL_DURATION_SEC)} Runtime</span>
            <span aria-hidden="true">·</span>
            <span>16:9 HD</span>
            <span aria-hidden="true">·</span>
            <a
              href={SOURCE_POST_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#55B8A8] hover:text-[#7CD7C7] hover:underline"
            >
              Source: John Brown’s CRM Holdout Guide
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <h1 className="font-display mt-2.5 max-w-4xl text-2xl font-extrabold tracking-tight text-[#F5F9FC] [text-wrap:balance] sm:text-3xl lg:text-[2.15rem]">
            The CRM Holdout Integrity Checklist: Sample Ratio Mismatch Explained
          </h1>

          {/* Two-Zone Studio Grid: 16:9 Video Stage + Synced Chapter/Script Rail */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Dominant Anchor (8 cols) */}
            <div className="space-y-4 lg:col-span-8">
              <VideoPlayer
                currentTime={currentTime}
                isPlaying={isPlaying}
                onTimeChange={setCurrentTime}
                onPlayingChange={setIsPlaying}
                exportModalOpen={exportModalOpen}
                onExportModalChange={setExportModalOpen}
              />

              {/* Active Chapter Context Bar Directly Beneath Stage */}
              <div className="rounded-xl border border-[#243849] bg-[#15222E] px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA8BA]">
                  <span className="font-mono-tabular font-semibold text-[#55B8A8]">
                    Chapter {activeChapter.index + 1} of {VIDEO_CHAPTERS.length} ·{' '}
                    {formatTimecode(activeChapter.startSec)} – {formatTimecode(activeChapter.endSec)}
                  </span>
                  <span>Space: Play/Pause · Arrows: ±5s · C: Captions · F: Fullscreen</span>
                </div>
                <h2 className="font-display mt-1.5 text-base font-bold text-[#F1F5F8]">
                  {activeChapter.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#B2C5D4]">
                  {activeChapter.keyTakeaway}
                </p>
              </div>
            </div>

            {/* Right Synchronized Chapters & Live Narration Script Rail (4 cols) */}
            <aside className="flex flex-col overflow-hidden rounded-xl border border-[#243849] bg-[#15222E] lg:col-span-4">
              {/* Segmented Functional Mode Switcher */}
              <div className="flex items-center justify-between border-b border-[#223546] px-4 py-3">
                <div className="flex items-center gap-1 rounded-lg bg-[#0F1922] p-1">
                  <button
                    type="button"
                    onClick={() => setRailMode('chapters')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      railMode === 'chapters'
                        ? 'bg-[#253B4D] text-[#F1F5F8]'
                        : 'text-[#8DA5B8] hover:text-white'
                    }`}
                  >
                    Chapters ({VIDEO_CHAPTERS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRailMode('script')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      railMode === 'script'
                        ? 'bg-[#253B4D] text-[#F1F5F8]'
                        : 'text-[#8DA5B8] hover:text-white'
                    }`}
                  >
                    Narration Script
                  </button>
                </div>

                <span className="font-mono-tabular text-xs text-[#7E97AA]">
                  {formatTimecode(TOTAL_DURATION_SEC)}
                </span>
              </div>

              {/* Scrollable Chapter / Script List */}
              <div className="max-h-[480px] divide-y divide-[#1E2F3E] overflow-y-auto lg:max-h-[545px]">
                {railMode === 'chapters'
                  ? VIDEO_CHAPTERS.map((ch) => {
                      const isActive = ch.index === activeChapter.index;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => jumpToTime(ch.startSec, false)}
                          className={`group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                            isActive
                              ? 'bg-[#1D3140]'
                              : 'hover:bg-[#192836]'
                          }`}
                        >
                          <div className="mt-0.5 flex flex-col items-center shrink-0">
                            <span
                              className={`font-mono-tabular text-xs font-semibold ${
                                isActive ? 'text-[#55B8A8]' : 'text-[#7F98AC]'
                              }`}
                            >
                              {formatTimecode(ch.startSec)}
                            </span>
                            {isActive && (
                              <Play className="mt-1.5 h-3 w-3 fill-[#55B8A8] text-[#55B8A8]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              className={`font-display text-sm font-semibold leading-snug ${
                                isActive ? 'text-white' : 'text-[#DCE7F0] group-hover:text-white'
                              }`}
                            >
                              {ch.index + 1}. {ch.title}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#92AAC0]">
                              {ch.summary}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  : CAPTION_CUES.map((cue) => {
                      const isCurrent = cue.id === activeCueId;
                      return (
                        <button
                          key={cue.id}
                          type="button"
                          onClick={() => jumpToTime(cue.startSec, false)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                            isCurrent
                              ? 'bg-[#1D3140]'
                              : 'hover:bg-[#192836]'
                          }`}
                        >
                          <span
                            className={`font-mono-tabular mt-0.5 shrink-0 text-xs font-medium ${
                              isCurrent ? 'text-[#55B8A8]' : 'text-[#7D96AA]'
                            }`}
                          >
                            {formatTimecode(cue.startSec)}
                          </span>
                          <span
                            className={`text-xs leading-relaxed ${
                              isCurrent ? 'font-medium text-white' : 'text-[#AFC3D2]'
                            }`}
                          >
                            {cue.text}
                          </span>
                        </button>
                      );
                    })}
              </div>
            </aside>
          </div>
        </section>

        {/* Section 2: Interactive Sample Ratio Mismatch Calculator */}
        <section
          id="calculator"
          className="mt-14 scroll-mt-20 border-t border-[#1E3040] pt-12"
        >
          <SrmCalculatorPanel />
        </section>

        {/* Section 3: 5-Step Audit Checklist & SQL Reconciliation Schema */}
        <section
          id="checklist"
          className="mt-14 scroll-mt-20 border-t border-[#1E3040] pt-12"
        >
          <AuditChecklistPanel />
        </section>

        {/* Section 4: YouTube Publishing Kit */}
        <section
          id="youtube-kit"
          className="mt-14 scroll-mt-20 border-t border-[#1E3040] pt-12"
        >
          <YoutubeKitPanel />
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-[#1E3040] bg-[#0E171F]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-[#7F97AA]">
          <div>
            Adapted from John Brown’s{' '}
            <a
              href={SOURCE_POST_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[#A8C1D4] underline decoration-[#3A556B] underline-offset-4 hover:text-[#55B8A8]"
            >
              The CRM Holdout Integrity Checklist: A Sample Ratio Mismatch Calculator
            </a>
          </div>
          <div className="flex items-center gap-4">
            <a href="#explainer" className="hover:text-[#EDF3F7]">
              Back to top
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="text-[#55B8A8] hover:text-[#7CD7C7]"
            >
              Export 720p WebM
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
