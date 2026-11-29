import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const SpeakSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  expression: z.string().optional(),
  voiceProfile: z
    .enum([
      "watson",
      "alt-0",
      "alt-1",
      "alt-2",
      "alt-3",
      "alt-4",
      "chimera",
      "uncle-u99",
    ])
    .optional(),
});

// Warm, crisp, modern, engaging American female narrator voice matching the reference video
const DEFAULT_NEURAL_VOICE =
  process.env.WATSON_NEURAL_VOICE || "en-US-AvaMultilingualNeural";

const VOICE_PROFILE_CONFIG: Record<
  string,
  { voice: string; rate: string; pitch: string }
> = {
  "alt-0": { voice: "en-US-AndrewMultilingualNeural", rate: "-4%", pitch: "-2Hz" },
  "alt-1": { voice: "en-GB-SoniaNeural", rate: "-2%", pitch: "+1Hz" },
  "alt-2": { voice: "en-US-BrianMultilingualNeural", rate: "+6%", pitch: "-4Hz" },
  "alt-3": { voice: "en-GB-RyanNeural", rate: "-5%", pitch: "-5Hz" },
  "alt-4": { voice: "en-US-EmmaMultilingualNeural", rate: "-13%", pitch: "-6Hz" },
  chimera: { voice: "en-US-SteffanNeural", rate: "-9%", pitch: "-8Hz" },
  "uncle-u99": { voice: "en-AU-WilliamNeural", rate: "+5%", pitch: "-7Hz" },
};

const audioCache = new Map<string, Buffer>();
const MAX_CACHE = 60;

function sanitizeSpokenText(raw: string): string {
  // Strip stage directions wrapped in asterisks and any em/en dashes
  return raw
    .replace(/\*[^*]+\*/g, "")
    .replace(/\s*[\u2014\u2013]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function getProsodyForExpression(expression?: string): {
  rate: string;
  pitch: string;
} {
  // Calm, warm, unhurried, reassuring storytelling cadence across all moods
  switch (expression) {
    case "excited":
      return { rate: "-3%", pitch: "-1Hz" };
    case "nervous":
    case "suspicious":
      return { rate: "-8%", pitch: "-3Hz" };
    case "shocked":
      return { rate: "-4%", pitch: "-1Hz" };
    case "concerned":
      return { rate: "-9%", pitch: "-3Hz" };
    default:
      return { rate: "-6%", pitch: "-2Hz" };
  }
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = SpeakSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid speech request" }, { status: 400 });
    }

    const spokenText = sanitizeSpokenText(parsed.data.text);
    if (!spokenText) {
      return NextResponse.json({ error: "Empty spoken text" }, { status: 400 });
    }

    const profileKey = parsed.data.voiceProfile || "watson";
    const profileCfg = VOICE_PROFILE_CONFIG[profileKey];
    const selectedVoice = profileCfg?.voice || DEFAULT_NEURAL_VOICE;
    const cacheKey = `calm-v3::${profileKey}::${parsed.data.expression || "default"}::${spokenText}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "private, max-age=3600",
          "X-Voice-Engine": "cache",
        },
      });
    }

    // Optional ElevenLabs exact cloned voice if user provides key + voice ID (Watson only)
    const elevenKey = process.env.ELEVENLABS_API_KEY;
    const elevenVoiceId = process.env.ELEVENLABS_VOICE_ID;
    if (profileKey === "watson" && elevenKey && elevenVoiceId) {
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${elevenVoiceId}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": elevenKey,
            "Content-Type": "application/json",
            Accept: "audio/mpeg",
          },
          body: JSON.stringify({
            text: spokenText,
            model_id: "eleven_turbo_v2_5",
            voice_settings: { stability: 0.48, similarity_boost: 0.82 },
          }),
        }
      );
      if (elRes.ok) {
        const buf = Buffer.from(await elRes.arrayBuffer());
        audioCache.set(cacheKey, buf);
        return new NextResponse(new Uint8Array(buf), {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "X-Voice-Engine": "elevenlabs",
          },
        });
      }
    }

    // Studio-quality Microsoft Neural TTS (distinct neural voices per character / Watson)
    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      selectedVoice,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const prosody = profileCfg
      ? { rate: profileCfg.rate, pitch: profileCfg.pitch }
      : getProsodyForExpression(parsed.data.expression);
    const { audioStream } = tts.toStream(spokenText, {
      rate: prosody.rate,
      pitch: prosody.pitch,
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const mp3 = Buffer.concat(chunks);
    if (mp3.length === 0) {
      return NextResponse.json(
        { error: "Neural voice stream returned empty audio." },
        { status: 502 }
      );
    }

    if (audioCache.size >= MAX_CACHE) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey) audioCache.delete(oldestKey);
    }
    audioCache.set(cacheKey, mp3);

    return new NextResponse(new Uint8Array(mp3), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=3600",
        "X-Voice-Engine": selectedVoice,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Voice synthesis unavailable",
      },
      { status: 502 }
    );
  }
}
