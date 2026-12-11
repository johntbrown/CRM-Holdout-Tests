import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Download,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAPTION_CUES,
  TOTAL_DURATION_SEC,
  VIDEO_CHAPTERS,
  formatTimecode,
} from '../data/explainerScript';
import { ExplainerAudioEngine } from '../engine/audioEngine';
import { renderExplainerFrame } from '../engine/canvasRenderer';

const BACKDROP_URL = '/src/assets/images/slate_blueprint_backdrop_1797003511595.jpg';
const SPEEDS = [0.75, 1, 1.25, 1.5];

interface VideoPlayerProps {
  currentTime: number;
  isPlaying: boolean;
  onTimeChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  exportModalOpen: boolean;
  onExportModalChange: (open: boolean) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  currentTime,
  isPlaying,
  onTimeChange,
  onPlayingChange,
  exportModalOpen,
  onExportModalChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<ExplainerAudioEngine | null>(null);

  const timeRef = useRef(currentTime);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(1);

  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);

  // Scrubber hover preview state
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ pct: number; sec: number; title: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Export modal state
  const [exportScope, setExportScope] = useState<'full' | 'chapter'>('full');
  const [burnCaptions, setBurnCaptions] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const cancelExportRef = useRef(false);

  useEffect(() => {
    const jumped = Math.abs(timeRef.current - currentTime) > 0.45;
    timeRef.current = currentTime;
    if (jumped) {
      audioRef.current?.resetTracking(currentTime);
      if (isPlayingRef.current) {
        audioRef.current?.syncToTime(currentTime, true);
      }
    }
  }, [currentTime]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = playbackSpeed;
    audioRef.current?.setPlaybackRate(playbackSpeed);
  }, [playbackSpeed]);

  // Preload blueprint backdrop image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = BACKDROP_URL;
    img.onload = () => {
      backdropImgRef.current = img;
    };
  }, []);

  // Initialize audio engine
  useEffect(() => {
    const engine = new ExplainerAudioEngine({
      onVoicesLoaded: (loaded) => {
        const english = loaded.filter((v) => v.lang.toLowerCase().startsWith('en'));
        setVoices(english.length > 0 ? english : loaded);
      },
    });
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setVoiceEnabled(voiceOn);
  }, [voiceOn]);

  useEffect(() => {
    audioRef.current?.setSfxEnabled(sfxOn);
  }, [sfxOn]);

  useEffect(() => {
    audioRef.current?.setVoiceURI(selectedVoiceURI || null);
  }, [selectedVoiceURI]);

  // Active chapter & caption
  const activeChapter = useMemo(() => {
    for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
      if (currentTime >= VIDEO_CHAPTERS[i].startSec) return VIDEO_CHAPTERS[i];
    }
    return VIDEO_CHAPTERS[0];
  }, [currentTime]);

  const activeCaption = useMemo(() => {
    return CAPTION_CUES.find((c) => currentTime >= c.startSec && currentTime <= c.endSec) || null;
  }, [currentTime]);

  // Render canvas at crisp HiDPI resolution
  const drawAtTime = useCallback((t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(1280 * dpr);
    const targetH = Math.round(720 * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    renderExplainerFrame(ctx, t, {
      backdropImage: backdropImgRef.current,
      showBurnedCaptions: false,
    });
    ctx.restore();
  }, []);

  // Master 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlayingRef.current && !exporting) {
        let nextT = timeRef.current + dt * speedRef.current;
        if (nextT >= TOTAL_DURATION_SEC) {
          nextT = TOTAL_DURATION_SEC;
          isPlayingRef.current = false;
          onPlayingChange(false);
          audioRef.current?.pausePlayback();
        }
        timeRef.current = nextT;
        onTimeChange(nextT);
        audioRef.current?.syncToTime(nextT, true);
      }

      drawAtTime(timeRef.current);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [drawAtTime, exporting, onPlayingChange, onTimeChange]);

  // Sync audio play/pause transitions
  const togglePlay = useCallback(() => {
    if (exporting) return;
    if (isPlayingRef.current) {
      onPlayingChange(false);
      audioRef.current?.pausePlayback();
    } else {
      let startAt = timeRef.current;
      if (startAt >= TOTAL_DURATION_SEC - 0.1) {
        startAt = 0;
        timeRef.current = 0;
        onTimeChange(0);
        audioRef.current?.resetTracking(0);
      }
      onPlayingChange(true);
      audioRef.current?.startPlayback(startAt);
    }
  }, [exporting, onPlayingChange, onTimeChange]);

  const seekTo = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC, sec));
      timeRef.current = clamped;
      onTimeChange(clamped);
      audioRef.current?.resetTracking(clamped);
      if (isPlayingRef.current) {
        audioRef.current?.syncToTime(clamped, true);
      }
      drawAtTime(clamped);
    },
    [drawAtTime, onTimeChange]
  );

  const jumpChapter = useCallback(
    (delta: number) => {
      const nextIdx = Math.max(0, Math.min(VIDEO_CHAPTERS.length - 1, activeChapter.index + delta));
      seekTo(VIDEO_CHAPTERS[nextIdx].startSec);
    },
    [activeChapter.index, seekTo]
  );

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (exportModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo(timeRef.current + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo(timeRef.current - 5);
      } else if (e.key.toLowerCase() === 'c') {
        setCaptionsOn((v) => !v);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportModalOpen, seekTo, toggleFullscreen, togglePlay]);

  // Scrubber pointer interaction
  const calcScrubSec = (clientX: number) => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return pct * TOTAL_DURATION_SEC;
  };

  const handleScrubMove = (clientX: number) => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const sec = pct * TOTAL_DURATION_SEC;
    let ch = VIDEO_CHAPTERS[0];
    for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
      if (sec >= VIDEO_CHAPTERS[i].startSec) {
        ch = VIDEO_CHAPTERS[i];
        break;
      }
    }
    setHoverInfo({ pct: pct * 100, sec, title: ch.shortTitle });
    if (isDragging) {
      seekTo(sec);
    }
  };

  useEffect(() => {
    if (!isDragging) return;
    const onUp = () => setIsDragging(false);
    const onMove = (e: PointerEvent) => seekTo(calcScrubSec(e.clientX));
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointermove', onMove);
    };
  }, [isDragging, seekTo]);

  // Real 720p WebM Video Export via Offscreen Canvas + MediaRecorder + Web Audio
  const handleStartExport = async () => {
    if (typeof MediaRecorder === 'undefined') {
      setExportError('Your browser does not support MediaRecorder WebM video export.');
      return;
    }

    // Pause interactive playback first
    onPlayingChange(false);
    audioRef.current?.pausePlayback();

    setExportError(null);
    setExporting(true);
    setExportProgress(0);
    cancelExportRef.current = false;

    const startSec = exportScope === 'full' ? 0 : activeChapter.startSec;
    const endSec = exportScope === 'full' ? TOTAL_DURATION_SEC : activeChapter.endSec;
    const clipDuration = Math.max(1, endSec - startSec);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1280;
    exportCanvas.height = 720;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) {
      setExportError('Unable to create 2D export canvas context.');
      setExporting(false);
      return;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

    const videoStream = exportCanvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    // Attach procedural studio audio track if SFX enabled
    const audioStream = sfxOn ? audioRef.current?.getExportAudioStream() : null;
    if (audioStream) {
      audioStream.getAudioTracks().forEach((t) => tracks.push(t));
    }

    const combinedStream = new MediaStream(tracks);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 4_500_000,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType }));
      };
    });

    audioRef.current?.resetTracking(startSec);
    if (sfxOn) {
      audioRef.current?.startPlayback(startSec);
    }
    recorder.start(250);

    const startedAt = performance.now();
    await new Promise<void>((resolve) => {
      const step = () => {
        if (cancelExportRef.current) {
          resolve();
          return;
        }
        const elapsed = (performance.now() - startedAt) / 1000;
        const simSec = Math.min(endSec, startSec + elapsed);

        renderExplainerFrame(ctx, simSec, {
          backdropImage: backdropImgRef.current,
          showBurnedCaptions: burnCaptions,
        });
        audioRef.current?.syncToTime(simSec, true, false);
        setExportProgress(Math.min(100, (elapsed / clipDuration) * 100));

        if (simSec >= endSec) {
          resolve();
        } else {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    });

    audioRef.current?.pausePlayback();
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    const blob = await donePromise;
    setExporting(false);

    if (!cancelExportRef.current && blob.size > 0) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        exportScope === 'full'
          ? 'crm-holdout-integrity-explainer-720p.webm'
          : `crm-holdout-chapter-${activeChapter.index + 1}-${activeChapter.id}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onExportModalChange(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-xl border border-[#2C4255] bg-[#0F1922] shadow-2xl"
    >
      {/* 16:9 Video Canvas Stage */}
      <div
        className="relative aspect-video w-full cursor-pointer select-none bg-[#111B24]"
        onClick={togglePlay}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="CRM Holdout Integrity Explainer Video Stage"
        />

        {/* Crisp YouTube-Style Live Closed Captions */}
        {captionsOn && activeCaption && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6 md:bottom-5"
          >
            <div className="max-w-3xl rounded-md bg-[#0B131B]/88 px-4 py-2 text-center text-sm leading-relaxed text-[#F5F9FC] shadow-lg ring-1 ring-white/10 md:text-base">
              {activeCaption.text}
            </div>
          </div>
        )}

        {/* Center Play Overlay when paused at 0:00 or paused mid-video */}
        {!isPlaying && !exporting && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 transition-opacity">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#38988E]/95 text-[#0E1A22] shadow-xl ring-4 ring-[#55B8A8]/25 transition-transform hover:scale-105 md:h-20 md:w-20">
              {currentTime >= TOTAL_DURATION_SEC - 0.1 ? (
                <RotateCcw className="h-8 w-8" />
              ) : (
                <Play className="ml-1 h-8 w-8 fill-current" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* YouTube-Style Segmented Chapter Timeline + Control Bar */}
      <div className="border-t border-[#223546] bg-[#131F2A] px-4 pt-3 pb-3">
        {/* Segmented Chapter Scrubber */}
        <div
          ref={scrubberRef}
          role="slider"
          aria-label="Video timeline scrubber"
          aria-valuemin={0}
          aria-valuemax={TOTAL_DURATION_SEC}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          className="group relative mb-3 flex h-5 cursor-pointer items-center"
          onPointerDown={(e) => {
            setIsDragging(true);
            seekTo(calcScrubSec(e.clientX));
          }}
          onPointerMove={(e) => handleScrubMove(e.clientX)}
          onPointerLeave={() => setHoverInfo(null)}
        >
          {/* Chapter Preview Tooltip */}
          {hoverInfo && (
            <div
              style={{ left: `${Math.min(90, Math.max(10, hoverInfo.pct))}%` }}
              className="pointer-events-none absolute -top-11 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#344E63] bg-[#0D1720]/95 px-2.5 py-1 text-xs text-[#EDF3F7] shadow-lg"
            >
              <span className="font-mono-tabular text-[#55B8A8]">
                {formatTimecode(hoverInfo.sec)}
              </span>
              <span className="mx-1.5 text-[#5D768B]">·</span>
              <span className="font-medium">{hoverInfo.title}</span>
            </div>
          )}

          {/* Chapter Segments Track */}
          <div className="flex w-full items-center gap-[3px]">
            {VIDEO_CHAPTERS.map((ch) => {
              const segWidthPct = ((ch.endSec - ch.startSec) / TOTAL_DURATION_SEC) * 100;
              const segFillPct =
                currentTime <= ch.startSec
                  ? 0
                  : currentTime >= ch.endSec
                    ? 100
                    : ((currentTime - ch.startSec) / (ch.endSec - ch.startSec)) * 100;
              return (
                <div
                  key={ch.id}
                  style={{ width: `${segWidthPct}%` }}
                  className="relative h-1.5 overflow-hidden rounded-[2px] bg-[#293D4E] transition-all group-hover:h-2"
                >
                  <div
                    style={{ width: `${segFillPct}%` }}
                    className="h-full bg-[#55B8A8]"
                  />
                </div>
              );
            })}
          </div>

          {/* Scrubber Playhead Thumb */}
          <div
            style={{ left: `${(currentTime / TOTAL_DURATION_SEC) * 100}%` }}
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0F1922] bg-[#55B8A8] shadow transition-transform group-hover:scale-125"
          />
        </div>

        {/* Transport & Audio Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#38988E] text-[#0D1A22] transition-colors hover:bg-[#49B0A4] focus-visible:outline-2 focus-visible:outline-[#55B8A8]"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => jumpChapter(-1)}
              aria-label="Previous chapter"
              title="Previous chapter"
              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-[#B2C5D4] transition-colors hover:bg-[#223546] hover:text-white"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => jumpChapter(1)}
              aria-label="Next chapter"
              title="Next chapter"
              className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-[#B2C5D4] transition-colors hover:bg-[#223546] hover:text-white"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <div className="ml-1 flex items-center gap-2 text-xs text-[#9BB2C4]">
              <span className="font-mono-tabular font-medium text-[#EDF3F7]">
                {formatTimecode(currentTime)}
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-mono-tabular">{formatTimecode(TOTAL_DURATION_SEC)}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden max-w-[200px] truncate font-medium text-[#D6E3ED] sm:inline">
                {activeChapter.index + 1}. {activeChapter.shortTitle}
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="relative flex items-center gap-1 sm:gap-1.5">
            {/* Voiceover Toggle + Voice Picker */}
            <div className="relative flex items-center">
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                aria-label={voiceOn ? 'Mute narration voiceover' : 'Enable narration voiceover'}
                title={voiceOn ? 'Voiceover on' : 'Voiceover muted'}
                className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  voiceOn
                    ? 'bg-[#1F3443] text-[#55B8A8] hover:bg-[#274052]'
                    : 'text-[#89A1B4] hover:bg-[#223546] hover:text-white'
                }`}
              >
                {voiceOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                <span className="hidden md:inline">Voiceover</span>
              </button>

              {voices.length > 0 && voiceOn && (
                <button
                  type="button"
                  onClick={() => setShowVoiceMenu((s) => !s)}
                  className="ml-0.5 flex h-9 items-center rounded-lg px-2 text-xs text-[#89A1B4] hover:bg-[#223546] hover:text-white whitespace-nowrap shrink-0"
                  title="Choose narrator voice"
                >
                  Voice
                </button>
              )}

              {showVoiceMenu && (
                <div className="absolute right-0 bottom-12 z-30 w-64 rounded-lg border border-[#30475B] bg-[#14212C] p-2 shadow-2xl">
                  <div className="mb-1.5 flex items-center justify-between px-2 py-1 text-xs font-medium text-[#9BB2C4]">
                    <span>Narrator Voice</span>
                    <button
                      type="button"
                      onClick={() => setShowVoiceMenu(false)}
                      className="text-[#89A1B4] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="max-h-48 space-y-0.5 overflow-y-auto">
                    {voices.slice(0, 12).map((v) => (
                      <button
                        key={v.voiceURI}
                        type="button"
                        onClick={() => {
                          setSelectedVoiceURI(v.voiceURI);
                          setShowVoiceMenu(false);
                        }}
                        className={`block w-full truncate rounded px-2 py-1.5 text-left text-xs transition-colors ${
                          selectedVoiceURI === v.voiceURI
                            ? 'bg-[#254050] text-[#55B8A8]'
                            : 'text-[#CFE0EC] hover:bg-[#1E3040]'
                        }`}
                      >
                        {v.name} ({v.lang})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Ambient Audio & SFX Toggle */}
            <button
              type="button"
              onClick={() => setSfxOn((v) => !v)}
              aria-label={sfxOn ? 'Mute studio audio effects' : 'Enable studio audio effects'}
              title={sfxOn ? 'Audio & SFX on' : 'Audio & SFX muted'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                sfxOn ? 'text-[#CFE0EC] hover:bg-[#223546]' : 'text-[#738A9E] hover:bg-[#223546]'
              }`}
            >
              {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {/* Captions (CC) Toggle */}
            <button
              type="button"
              onClick={() => setCaptionsOn((v) => !v)}
              aria-label="Toggle closed captions"
              title="Closed Captions (C)"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                captionsOn
                  ? 'bg-[#1F3443] text-[#55B8A8]'
                  : 'text-[#89A1B4] hover:bg-[#223546] hover:text-white'
              }`}
            >
              <Captions className="h-4 w-4" />
            </button>

            {/* Playback Speed Cycle */}
            <button
              type="button"
              onClick={() => {
                const idx = SPEEDS.indexOf(playbackSpeed);
                setPlaybackSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
              }}
              title="Playback speed"
              className="font-mono-tabular flex h-9 items-center justify-center rounded-lg px-2 text-xs font-medium text-[#CFE0EC] hover:bg-[#223546] whitespace-nowrap shrink-0"
            >
              {playbackSpeed}x
            </button>

            {/* Export Video Trigger */}
            <button
              type="button"
              onClick={() => onExportModalChange(true)}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#345066] bg-[#1A2B39] px-3 text-xs font-medium text-[#EDF3F7] transition-colors hover:border-[#55B8A8] hover:text-[#55B8A8] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export WebM</span>
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title="Fullscreen (F)"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#B2C5D4] hover:bg-[#223546] hover:text-white"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Export WebM Video Modal */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#314A5E] bg-[#16232F] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="export-modal-title" className="font-display text-lg font-bold text-[#F1F5F8]">
                  Export YouTube Explainer Video (.webm)
                </h3>
                <p className="mt-1 text-sm text-[#9BB2C4]">
                  Renders crisp 1280×720 HD video at 30fps with procedural studio sound directly in your browser.
                </p>
              </div>
              {!exporting && (
                <button
                  type="button"
                  onClick={() => onExportModalChange(false)}
                  aria-label="Close export modal"
                  className="rounded-lg p-1.5 text-[#8EA6B8] hover:bg-[#223546] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-5 space-y-4">
              {/* Scope Selector */}
              <div>
                <label className="block text-xs font-medium text-[#9BB2C4]">Export Range</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => setExportScope('full')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                      exportScope === 'full'
                        ? 'border-[#55B8A8] bg-[#1E3542] text-white'
                        : 'border-[#2B4052] bg-[#121D27] text-[#A2B8C9] hover:border-[#3E586E]'
                    }`}
                  >
                    <div className="font-semibold">Full Explainer (2:48)</div>
                    <div className="mt-0.5 text-[#8CA4B6]">All 8 chapters · 168 seconds</div>
                  </button>

                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => setExportScope('chapter')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                      exportScope === 'chapter'
                        ? 'border-[#55B8A8] bg-[#1E3542] text-white'
                        : 'border-[#2B4052] bg-[#121D27] text-[#A2B8C9] hover:border-[#3E586E]'
                    }`}
                  >
                    <div className="truncate font-semibold">
                      Current Chapter ({formatTimecode(activeChapter.endSec - activeChapter.startSec)})
                    </div>
                    <div className="mt-0.5 truncate text-[#8CA4B6]">
                      Ch. {activeChapter.index + 1}: {activeChapter.shortTitle}
                    </div>
                  </button>
                </div>
              </div>

              {/* Burned-in captions toggle */}
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#293D4E] bg-[#121D27] px-3.5 py-3">
                <div>
                  <div className="text-sm font-medium text-[#EDF3F7]">Burn closed captions into video</div>
                  <div className="text-xs text-[#8CA4B6]">
                    Recommended if you want readable subtitles even without uploading the .srt track
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={burnCaptions}
                  disabled={exporting}
                  onChange={(e) => setBurnCaptions(e.target.checked)}
                  className="h-4 w-4 accent-[#38988E]"
                />
              </label>

              {exportError && (
                <div className="rounded-lg border border-[#E3785B]/45 bg-[#E3785B]/10 px-3.5 py-2.5 text-xs text-[#F5B09E]">
                  {exportError}
                </div>
              )}

              {exporting && (
                <div className="space-y-2 rounded-lg border border-[#2C4255] bg-[#111B24] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#EDF3F7]">Recording 720p WebM video...</span>
                    <span className="font-mono-tabular font-semibold text-[#55B8A8]">
                      {Math.round(exportProgress)}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#243646]">
                    <div
                      style={{ width: `${exportProgress}%` }}
                      className="h-full bg-[#55B8A8] transition-all duration-150"
                    />
                  </div>
                  <p className="text-xs text-[#89A1B4]">
                    Keep this tab visible while recording completes. For studio voiceover in YouTube, pair this file with your narrated mic track or the exported .srt captions.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              {exporting ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelExportRef.current = true;
                  }}
                  className="rounded-lg border border-[#E3785B]/50 px-4 py-2 text-xs font-semibold text-[#F2A48F] hover:bg-[#E3785B]/15 whitespace-nowrap shrink-0"
                >
                  Cancel Export
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onExportModalChange(false)}
                    className="rounded-lg px-4 py-2 text-xs font-medium text-[#9BB2C4] hover:bg-[#223546] hover:text-white whitespace-nowrap shrink-0"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleStartExport}
                    className="flex items-center gap-2 rounded-lg bg-[#38988E] px-4 py-2 text-xs font-semibold text-[#0E1A22] hover:bg-[#49B0A4] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Start Recording & Download
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
