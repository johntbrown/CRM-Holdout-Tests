import { CAPTION_CUES, CaptionCue, VIDEO_CHAPTERS } from '../data/explainerScript';

export interface SoundEngineCallbacks {
  onVoicesLoaded?: (voices: SpeechSynthesisVoice[]) => void;
}

/**
 * Combines subtle procedural Web Audio API sound design (ambient studio pad,
 * scene transition whooshes, checkmark chimes, SRM alert tone) with optional
 * Web Speech API narration synchronized to the video timeline.
 */
export class ExplainerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientRunning = false;

  private sfxEnabled = true;
  private voiceEnabled = true;
  private playbackRate = 1;
  private selectedVoiceURI: string | null = null;
  private lastSpokenCueId: string | null = null;
  private lastChapterIdx = -1;
  private triggeredBeats = new Set<string>();

  // Optional MediaStreamDestination used during WebM video export
  private exportDest: MediaStreamAudioDestinationNode | null = null;

  constructor(callbacks?: SoundEngineCallbacks) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const notifyVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0 && callbacks?.onVoicesLoaded) {
          callbacks.onVoicesLoaded(voices);
        }
      };
      notifyVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', notifyVoices);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.75;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.0;
      this.ambientGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.42;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getExportAudioStream(): MediaStream | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    if (!this.exportDest) {
      this.exportDest = ctx.createMediaStreamDestination();
      this.masterGain.connect(this.exportDest);
    }
    return this.exportDest.stream;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(enabled && this.ambientRunning ? 0.055 : 0, this.ctx.currentTime, 0.15);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.42 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
  }

  public setVoiceURI(uri: string | null): void {
    this.selectedVoiceURI = uri;
  }

  public startPlayback(currentTimeSec: number): void {
    const ctx = this.ensureContext();
    if (ctx && !this.ambientRunning) {
      this.startAmbientPad(ctx);
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.sfxEnabled ? 0.055 : 0, this.ctx.currentTime, 0.35);
    }
    this.syncToTime(currentTimeSec, true);
  }

  public pausePlayback(): void {
    this.stopSpeech();
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
  }

  public resetTracking(currentTimeSec: number): void {
    this.stopSpeech();
    this.lastSpokenCueId = null;
    this.triggeredBeats.clear();
    this.lastChapterIdx = this.getChapterIndex(currentTimeSec);
  }

  public syncToTime(timeSec: number, isPlaying: boolean, allowSpeech = true): void {
    if (!isPlaying) return;

    const chapterIdx = this.getChapterIndex(timeSec);
    if (chapterIdx !== this.lastChapterIdx) {
      if (this.lastChapterIdx !== -1 && this.sfxEnabled) {
        this.playTransitionWhoosh();
      }
      this.lastChapterIdx = chapterIdx;
    }

    // Subtle choreographed SFX cues tied to visual beats
    if (this.sfxEnabled) {
      this.checkBeat(timeSec, 'intro-t1', 3.5, () => this.playSoftPop(540));
      this.checkBeat(timeSec, 'intro-t2', 5.2, () => this.playSoftPop(600));
      this.checkBeat(timeSec, 'intro-t3', 6.9, () => this.playSoftPop(660));
      this.checkBeat(timeSec, 'intro-t4', 8.6, () => this.playSoftPop(720));
      this.checkBeat(timeSec, 'intro-t5', 10.3, () => this.playSoftPop(800));

      this.checkBeat(timeSec, 'lift-reveal', 32.0, () => this.playChime(659.25, 880));
      this.checkBeat(timeSec, 'srm-alert', 71.0, () => this.playAlertPulse());
      this.checkBeat(timeSec, 'pipe-alert', 86.0, () => this.playAlertPulse());

      this.checkBeat(timeSec, 'chk-1', 150.0, () => this.playSoftPop(523.25));
      this.checkBeat(timeSec, 'chk-2', 152.2, () => this.playSoftPop(587.33));
      this.checkBeat(timeSec, 'chk-3', 154.4, () => this.playSoftPop(659.25));
      this.checkBeat(timeSec, 'chk-4', 156.6, () => this.playSoftPop(783.99));
      this.checkBeat(timeSec, 'chk-5', 158.8, () => this.playChime(783.99, 1046.5));
    }

    // Synchronized Web Speech voiceover
    if (allowSpeech && this.voiceEnabled) {
      const activeCue = this.getActiveCue(timeSec);
      if (activeCue && activeCue.id !== this.lastSpokenCueId) {
        // Only trigger if near start of cue (within 1.8s) so scrubbing doesn't lag
        if (timeSec - activeCue.startSec < 1.8) {
          this.lastSpokenCueId = activeCue.id;
          this.speakCue(activeCue);
        }
      }
    }
  }

  private checkBeat(timeSec: number, id: string, triggerSec: number, fn: () => void): void {
    if (timeSec >= triggerSec && timeSec < triggerSec + 0.35 && !this.triggeredBeats.has(id)) {
      this.triggeredBeats.add(id);
      fn();
    }
  }

  private getChapterIndex(timeSec: number): number {
    for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
      if (timeSec >= VIDEO_CHAPTERS[i].startSec) return i;
    }
    return 0;
  }

  private getActiveCue(timeSec: number): CaptionCue | null {
    for (const cue of CAPTION_CUES) {
      if (timeSec >= cue.startSec && timeSec <= cue.endSec) {
        return cue;
      }
    }
    return null;
  }

  private speakCue(cue: CaptionCue): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cue.text);
      const voices = window.speechSynthesis.getVoices();
      const chosen = this.pickVoice(voices);
      if (chosen) utter.voice = chosen;
      // Slightly brisk natural narrator cadence scaled by playbackRate
      utter.rate = Math.min(2, Math.max(0.6, 1.06 * this.playbackRate));
      utter.pitch = 1.0;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis may be unavailable in restricted contexts
    }
  }

  private pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
    if (!voices.length) return null;
    if (this.selectedVoiceURI) {
      const exact = voices.find((v) => v.voiceURI === this.selectedVoiceURI);
      if (exact) return exact;
    }
    const preferred = [
      'Google US English',
      'Samantha',
      'Daniel',
      'Aaron',
      'Microsoft Aria',
      'Microsoft Guy',
    ];
    for (const name of preferred) {
      const found = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'));
      if (found) return found;
    }
    return voices.find((v) => v.lang.startsWith('en')) || voices[0];
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  private startAmbientPad(ctx: AudioContext): void {
    if (!this.ambientGain) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.connect(this.ambientGain);

    // Warm C-major9 / A-minor9 ambient chord bed
    const freqs = [110, 164.81, 220, 261.63];
    this.ambientOscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });
    this.ambientRunning = true;
  }

  private playSoftPop(freq: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playChime(f1: number, f2: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [f1, f2].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  private playAlertPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [330, 277.18].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  private playTransitionWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.24);
    filter.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(now);
  }

  public dispose(): void {
    this.stopSpeech();
    this.ambientOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore
      }
    });
    this.ambientOscs = [];
    this.ambientRunning = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
