"use client";

import { watsonVoice } from "./watson-voice";

export type VoicemailVoiceProfile =
  | "alt-0"
  | "alt-1"
  | "alt-2"
  | "alt-3"
  | "alt-4"
  | "chimera"
  | "uncle-u99";

/**
 * Vintage 144 Hz Answering-Machine & Warped Cassette Web Audio DSP Engine.
 * Fetches real neural voice audio from `/api/watson/speak`, routes it through
 * telephone bandpass EQ, warm tape saturation, 144 Hz static bed, and tape flutter,
 * while streaming real-time oscilloscope bars to the UI.
 */
class VoicemailAudioEngine {
  private ctx: AudioContext | null = null;
  private seq = 0;
  private activeAbort: AbortController | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private rafId: number | null = null;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isPlaying() {
    return this.playing;
  }

  public stop() {
    this.seq += 1;
    if (this.activeAbort) {
      try {
        this.activeAbort.abort();
      } catch {
        // ignore
      }
      this.activeAbort = null;
    }
    if (this.rafId !== null && typeof window !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
    this.playing = false;
  }

  private makeTapeSaturationCurve(amount = 22): Float32Array<ArrayBuffer> {
    const samples = 2048;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  private playAnsweringBeep(ctx: AudioContext, startTime: number) {
    // 1. Cassette relay click
    const clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
    const ch = clickBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    }
    const click = ctx.createBufferSource();
    click.buffer = clickBuf;
    const clickGain = ctx.createGain();
    clickGain.gain.value = 0.22;
    click.connect(clickGain).connect(ctx.destination);
    click.start(startTime);
    this.activeSources.push(click);

    // 2. Classic haunting 880Hz answering machine beep
    const beep = ctx.createOscillator();
    const beepGain = ctx.createGain();
    beep.type = "sine";
    beep.frequency.setValueAtTime(880, startTime + 0.12);
    beepGain.gain.setValueAtTime(0.001, startTime + 0.12);
    beepGain.gain.linearRampToValueAtTime(0.09, startTime + 0.14);
    beepGain.gain.setValueAtTime(0.09, startTime + 0.5);
    beepGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.56);
    beep.connect(beepGain).connect(ctx.destination);
    beep.start(startTime + 0.12);
    beep.stop(startTime + 0.58);
    this.activeSources.push(beep);
  }

  private playDisconnectClick(ctx: AudioContext, atTime: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(220, atTime);
    osc.frequency.exponentialRampToValueAtTime(60, atTime + 0.09);
    gain.gain.setValueAtTime(0.08, atTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(atTime);
    osc.stop(atTime + 0.11);
    this.activeSources.push(osc);
  }

  public async playVoicemail(opts: {
    text: string;
    voiceProfile: VoicemailVoiceProfile;
    onLevels?: (bars: number[]) => void;
    onStart?: () => void;
    onEnd?: () => void;
  }): Promise<void> {
    // Ensure Watson never overlaps voicemail playback!
    watsonVoice.stop();
    this.stop();

    const mySeq = this.seq;
    const ctx = this.ensureContext();
    if (!ctx) {
      opts.onEnd?.();
      return;
    }

    const controller = new AbortController();
    this.activeAbort = controller;

    try {
      const res = await fetch("/api/watson/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: opts.text,
          voiceProfile: opts.voiceProfile,
        }),
      });

      if (mySeq !== this.seq) return;
      if (!res.ok) throw new Error("TTS unavailable");

      const arrayBuf = await res.arrayBuffer();
      if (mySeq !== this.seq) return;

      const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
      if (mySeq !== this.seq) return;

      const now = ctx.currentTime;
      this.playing = true;
      opts.onStart?.();

      // Play answering machine click + BEEP
      this.playAnsweringBeep(ctx, now);

      const voiceStart = now + 0.62;
      const duration = audioBuffer.duration;

      // === VINTAGE TELEPHONE + WARPED CASSETTE DSP CHAIN ===
      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      // Slight pitch warble for Chimera / haunted tape feel
      src.playbackRate.value = opts.voiceProfile === "chimera" ? 0.94 : 0.985;

      // Subtle tape wow/flutter LFO on playbackRate
      const flutterLfo = ctx.createOscillator();
      const flutterDepth = ctx.createGain();
      flutterLfo.type = "sine";
      flutterLfo.frequency.value = opts.voiceProfile === "chimera" ? 3.8 : 1.7;
      flutterDepth.gain.value = opts.voiceProfile === "chimera" ? 0.025 : 0.008;
      flutterLfo.connect(flutterDepth).connect(src.playbackRate);

      // Telephone Bandpass EQ (lo-fi radio receiver!)
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 1420;
      bandpass.Q.value = 1.45;

      // Warm analog tape saturation
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeTapeSaturationCurve(18);
      shaper.oversample = "2x";

      // Presence boost
      const masterGain = ctx.createGain();
      masterGain.gain.value = 1.45;

      // Live Oscilloscope Analyser
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;

      src
        .connect(bandpass)
        .connect(shaper)
        .connect(masterGain)
        .connect(analyser)
        .connect(ctx.destination);

      // Background 144 Hz hum + vinyl tape crackle bed
      const totalBedDur = duration + 0.95;
      const noiseBuf = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * totalBedDur),
        ctx.sampleRate
      );
      const noiseData = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        const crackle = Math.random() < 0.0025 ? (Math.random() * 2 - 1) * 0.7 : 0;
        noiseData[i] = (Math.random() * 2 - 1) * 0.14 + crackle;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 2100;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.08;
      noiseSrc.connect(noiseFilter).connect(noiseGain).connect(analyser);

      // Soft 144 Hz carrier drone
      const drone = ctx.createOscillator();
      const droneGain = ctx.createGain();
      drone.type = "sine";
      drone.frequency.value = 144;
      droneGain.gain.value = 0.022;
      drone.connect(droneGain).connect(ctx.destination);

      this.activeSources.push(src, flutterLfo, noiseSrc, drone);
      this.activeNodes.push(
        bandpass,
        shaper,
        masterGain,
        analyser,
        noiseFilter,
        noiseGain,
        droneGain
      );

      flutterLfo.start(voiceStart);
      noiseSrc.start(now + 0.1);
      drone.start(now + 0.1);
      src.start(voiceStart);

      const stopAt = voiceStart + duration / src.playbackRate.value + 0.15;
      flutterLfo.stop(stopAt);
      noiseSrc.stop(stopAt);
      drone.stop(stopAt);
      this.playDisconnectClick(ctx, stopAt);

      // Animate oscilloscope bars
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (mySeq !== this.seq || !this.playing) return;
        analyser.getByteFrequencyData(freqData);
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const val = freqData[i] || 0;
          bars.push(Math.max(10, Math.min(100, Math.round((val / 255) * 100))));
        }
        opts.onLevels?.(bars);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);

      src.onended = () => {
        if (mySeq === this.seq) {
          this.playing = false;
          if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
          }
          opts.onLevels?.(Array(16).fill(8));
          opts.onEnd?.();
        }
      };
    } catch {
      if (mySeq !== this.seq) return;
      this.playing = false;
      opts.onLevels?.(Array(16).fill(8));
      opts.onEnd?.();
    }
  }
}

export const voicemailAudio = new VoicemailAudioEngine();
