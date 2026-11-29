"use client";

/**
 * Global single-channel audio controller for Watson's voice.
 * Guarantees ZERO overlapping audio across tabs, hero/dock transitions,
 * rapid proactive reactions, or in-flight TTS fetches.
 */
class WatsonVoiceController {
  private seq = 0;
  private activeAbort: AbortController | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private lastSpokenId: string | null = null;
  private enabled = false;
  private speaking = false;
  private listeners = new Set<(state: { speaking: boolean; enabled: boolean }) => void>();

  private notify() {
    for (const fn of this.listeners) {
      fn({ speaking: this.speaking, enabled: this.enabled });
    }
  }

  public subscribe(fn: (state: { speaking: boolean; enabled: boolean }) => void) {
    this.listeners.add(fn);
    fn({ speaking: this.speaking, enabled: this.enabled });
    return () => {
      this.listeners.delete(fn);
    };
  }

  public isEnabled() {
    return this.enabled;
  }

  public setEnabled(next: boolean) {
    this.enabled = next;
    if (!next) {
      this.stop();
    } else {
      this.notify();
    }
  }

  public stop() {
    // Advance sequence so any in-flight async fetch immediately aborts/discards
    this.seq += 1;

    if (this.activeAbort) {
      try {
        this.activeAbort.abort();
      } catch {
        // ignore
      }
      this.activeAbort = null;
    }

    if (this.activeAudio) {
      try {
        this.activeAudio.onplay = null;
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.src = "";
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }

    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // ignore
      }
      this.activeObjectUrl = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    this.speaking = false;
    this.notify();
  }

  public async speakIfNew(messageId: string, text: string, expression?: string | null) {
    if (!this.enabled) return;
    if (this.lastSpokenId === messageId) return;
    this.lastSpokenId = messageId;
    await this.speak(text, expression);
  }

  public async speak(text: string, expression?: string | null) {
    if (!this.enabled) return;
    const clean = text
      .replace(/\*[^*]+\*/g, "")
      .replace(/\s*[\u2014\u2013]\s*/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return;

    // Immediately stop any active or pending speech before starting the new one
    this.stop();
    const mySeq = this.seq;
    const controller = new AbortController();
    this.activeAbort = controller;

    try {
      const res = await fetch("/api/watson/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: clean,
          expression: expression || "neutral",
        }),
      });

      // Discard immediately if another speak/stop happened while fetching!
      if (mySeq !== this.seq || !this.enabled) return;

      if (res.ok) {
        const blob = await res.blob();
        if (mySeq !== this.seq || !this.enabled) return;

        const url = URL.createObjectURL(blob);
        this.activeObjectUrl = url;
        const audio = new Audio(url);
        audio.volume = 0.88;
        this.activeAudio = audio;

        audio.onplay = () => {
          if (mySeq === this.seq) {
            this.speaking = true;
            this.notify();
          }
        };
        audio.onended = () => {
          if (mySeq === this.seq) {
            this.speaking = false;
            this.notify();
          }
        };
        audio.onerror = () => {
          if (mySeq === this.seq) {
            this.speaking = false;
            this.notify();
          }
        };

        await audio.play();
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (mySeq !== this.seq || !this.enabled) return;
    }

    // Calm browser voice fallback ONLY if still the active sequence
    if (
      mySeq === this.seq &&
      this.enabled &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /ava|samantha|aria|jenny|google us english/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith("en-US"));
      if (preferred) utter.voice = preferred;
      utter.rate = 0.92;
      utter.pitch = 0.96;
      utter.volume = 0.85;
      utter.onstart = () => {
        if (mySeq === this.seq) {
          this.speaking = true;
          this.notify();
        }
      };
      utter.onend = () => {
        if (mySeq === this.seq) {
          this.speaking = false;
          this.notify();
        }
      };
      window.speechSynthesis.speak(utter);
    }
  }
}

export const watsonVoice = new WatsonVoiceController();
