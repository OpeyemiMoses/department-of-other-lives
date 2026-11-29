/**
 * Fly.io Sprites Connector client for OpenRouter (with multi-gateway & dual-tier failover).
 *
 * Inside a Fly.io Sprite, raw OpenRouter API keys NEVER touch the Sprite filesystem
 * or environment. Instead, requests go to the Fly Sprites Connector gateway:
 *   https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/<path>
 * The Sprite auto-discovers ALL authorized OpenRouter connections from
 * `GET https://api.sprites.dev/v1/gateway/list` (preferring personal/user-connected
 * accounts ahead of shared provisioned org connections) and authenticates via Fly.io's
 * internal request signature with NO Authorization header.
 */

export interface ConnectorCallResult {
  usedConnector: boolean;
  provider:
    | "fly-sprites-openrouter-connector"
    | "direct-fallback-provider"
    | "deterministic-archival-engine";
  model: string;
  content: string | null;
  error?: string;
}

interface DiscoveredGateway {
  gatewayBaseUrl: string;
  connectionId?: string;
  connectionType?: string;
}

interface DiscoveryCache {
  gateways: DiscoveredGateway[];
  discoveredAt: number;
}

let cachedDiscovery: DiscoveryCache | null = null;

// Per-gateway short cooldowns so an exhausted paid ($0) or daily free (429) tier
// is skipped immediately without wasting round-trip latency, while auto-recovering
// within 60s as soon as credits are added or the daily quota resets.
const paidExhaustedUntil = new Map<string, number>();
const freeExhaustedUntil = new Map<string, number>();
let lastConnectorWarning: string | null = null;

function isRunningInSprite(): boolean {
  return Boolean(
    process.env.SPRITE_NAME ||
      process.env.FLY_APP_NAME ||
      process.env.SPRITE_ID
  );
}

async function discoverOpenRouterGateways(): Promise<DiscoveredGateway[]> {
  const results: DiscoveredGateway[] = [];
  const seen = new Set<string>();
  const addGateway = (
    url: string,
    connectionId?: string,
    connectionType?: string
  ) => {
    const clean = url.replace(/\/$/, "");
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    results.push({ gatewayBaseUrl: clean, connectionId, connectionType });
  };

  // 1. Explicit full gateway URL override if set
  if (process.env.SPRITES_OPENROUTER_GATEWAY_URL) {
    addGateway(process.env.SPRITES_OPENROUTER_GATEWAY_URL, "env-url", "explicit");
  }

  // 2. Live auto-discovery from Sprites gateway list (cached 45s)
  if (
    cachedDiscovery &&
    Date.now() - cachedDiscovery.discoveredAt < 45_000
  ) {
    for (const g of cachedDiscovery.gateways) {
      addGateway(g.gatewayBaseUrl, g.connectionId, g.connectionType);
    }
  } else if (isRunningInSprite()) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch("https://api.sprites.dev/v1/gateway/list", {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          connections?: Array<{
            provider?: string;
            id?: string;
            connection_type?: string;
            gateway_base_url?: string;
          }>;
          connected?: Array<{
            provider?: string;
            id?: string;
            connection_type?: string;
            gateway_base_url?: string;
          }>;
        };
        const items = [
          ...(Array.isArray(data.connections) ? data.connections : []),
          ...(Array.isArray(data.connected) ? data.connected : []),
        ].filter(
          (c) =>
            c.provider?.toLowerCase() === "openrouter" &&
            Boolean(c.gateway_base_url)
        );

        // Prefer personal / oauth / non-provisioned OpenRouter connections first,
        // then provisioned org connections.
        items.sort((a, b) => {
          const aProv = a.connection_type === "provisioned" ? 1 : 0;
          const bProv = b.connection_type === "provisioned" ? 1 : 0;
          return aProv - bProv;
        });

        const discovered: DiscoveredGateway[] = items.map((c) => ({
          gatewayBaseUrl: String(c.gateway_base_url).replace(/\/$/, ""),
          connectionId: c.id,
          connectionType: c.connection_type,
        }));
        cachedDiscovery = { gateways: discovered, discoveredAt: Date.now() };
        for (const g of discovered) {
          addGateway(g.gatewayBaseUrl, g.connectionId, g.connectionType);
        }
      }
    } catch {
      // fall through to env connection ID
    }
  }

  // 3. Explicit connection ID from environment
  const connectionId = process.env.SPRITES_OPENROUTER_CONNECTION_ID || "";
  if (connectionId) {
    const baseUrl = (
      process.env.SPRITES_CONNECTOR_BASE_URL ||
      "https://api.sprites.dev/v1/gateway/openrouter"
    ).replace(/\/$/, "");
    addGateway(`${baseUrl}/${connectionId}`, connectionId, "env-id");
  }

  return results;
}

// Fast, ultra-cheap paid models ($0.075 to $0.15 / 1M tokens) when the OpenRouter
// connector has credits. Automatically skipped (cached 60s) on HTTP 402/403 ($0 balance).
const PAID_FAST_MODELS = [
  "google/gemini-2.5-flash-lite",
  "openai/gpt-4.1-nano",
  "openai/gpt-4o-mini",
  "google/gemini-2.5-flash",
];

// Free OpenRouter models used when credits are $0. Automatically skipped (cached 60s)
// if OpenRouter returns HTTP 429 daily free-tier exhaustion.
const FREE_MODEL_CASCADE = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
];

function isFreeModel(model: string): boolean {
  return model.endsWith(":free") || model === "openrouter/free";
}

function getModelCascade(skipModels?: string[]): string[] {
  const skip = new Set(skipModels || []);
  const configured = process.env.SPRITES_OPENROUTER_MODEL?.trim();
  const combined = [
    ...(configured &&
    configured !== "openrouter/free" &&
    configured !== "nvidia/nemotron-3.5-lightning:free"
      ? [configured]
      : []),
    ...PAID_FAST_MODELS,
    ...FREE_MODEL_CASCADE,
  ];
  const deduped = Array.from(new Set(combined));
  const filtered = deduped.filter((m) => !skip.has(m));
  return filtered.length > 0 ? filtered : deduped;
}

export function getConnectorStatus() {
  const cascade = getModelCascade();
  const model = cascade[0];
  const connectionId = process.env.SPRITES_OPENROUTER_CONNECTION_ID || "";
  const direct = process.env.SPRITES_OPENROUTER_GATEWAY_URL || "";
  const discovered = cachedDiscovery?.gateways?.[0]?.gatewayBaseUrl || "";
  const configured = Boolean(direct || discovered || connectionId);
  const hasDirectFallback = Boolean(
    process.env.GEMINI_API_KEY ||
      process.env.GROQ_API_KEY ||
      process.env.OPENROUTER_API_KEY ||
      process.env.OPENAI_API_KEY
  );

  return {
    configured,
    endpoint: configured
      ? "https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/..."
      : null,
    model,
    cascade,
    runningInSprite: isRunningInSprite(),
    hasDirectFallback,
    lastWarning: lastConnectorWarning,
  };
}

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

async function tryDirectProviderFallback(
  messageList: ChatTurn[],
  temperature: number,
  maxTokens: number,
  deadline: number,
  skipModels?: string[]
): Promise<ConnectorCallResult | null> {
  const skip = new Set(skipModels || []);
  const providers: Array<{
    name: string;
    url: string;
    apiKey: string;
    model: string;
    jsonMode?: boolean;
    extraHeaders?: Record<string, string>;
  }> = [];

  if (process.env.GROQ_API_KEY) {
    const groqModels = process.env.GROQ_MODEL
      ? [
          process.env.GROQ_MODEL,
          "qwen/qwen3.8-27b",
          "openai/gpt-oss-120b",
          "openai/gpt-oss-20b",
        ]
      : [
          "qwen/qwen3.8-27b",
          "openai/gpt-oss-120b",
          "openai/gpt-oss-20b",
        ];
    for (const m of Array.from(new Set(groqModels))) {
      providers.push({
        name: "groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey: process.env.GROQ_API_KEY,
        model: m,
        jsonMode: m !== "openai/gpt-oss-20b",
      });
    }
  }
  if (process.env.GEMINI_API_KEY) {
    providers.push({
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash-lite",
      jsonMode: true,
    });
  }
  if (process.env.OPENROUTER_API_KEY) {
    providers.push({
      name: "openrouter-direct",
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_DIRECT_MODEL || "google/gemini-2.5-flash-lite",
      jsonMode: true,
      extraHeaders: {
        "HTTP-Referer": "https://dool.sprites.app",
        "X-Title": "The Department of Other Lives (D.O.O.L.)",
      },
    });
  }
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      name: "openai-direct",
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || "gpt-4.1-nano",
      jsonMode: true,
    });
  }

  const ordered = providers.filter((p) => !skip.has(`${p.name}:${p.model}`));
  const activeList = ordered.length > 0 ? ordered : providers;

  for (const p of activeList) {
    const remaining = deadline - Date.now();
    if (remaining < 2_500) break;
    try {
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(),
        Math.min(11_000, remaining)
      );
      const isReasoningModel = p.model.includes("gpt-oss");
      const body: Record<string, unknown> = {
        model: p.model,
        temperature,
        max_tokens: isReasoningModel ? Math.max(maxTokens, 1600) : maxTokens,
        messages: messageList,
      };
      if (isReasoningModel) {
        body.reasoning_effort = "low";
      }
      if (p.jsonMode) {
        body.response_format = { type: "json_object" };
      }
      const res = await fetch(p.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${p.apiKey}`,
          ...(p.extraHeaders || {}),
        },
        signal: controller.signal,
        body: JSON.stringify(body),
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const content = data?.choices?.[0]?.message?.content?.trim() ?? null;
      if (content) {
        lastConnectorWarning = null;
        return {
          usedConnector: true,
          provider: "direct-fallback-provider",
          model: `${p.name}:${p.model}`,
          content,
        };
      }
    } catch {
      // try next direct provider
    }
  }
  return null;
}

export async function callOpenRouterViaSpritesConnector(opts: {
  systemPrompt: string;
  userPrompt?: string;
  messages?: ChatTurn[];
  temperature?: number;
  maxTokens?: number;
  skipModels?: string[];
  totalBudgetMs?: number;
}): Promise<ConnectorCallResult> {
  const cascade = getModelCascade(opts.skipModels);
  const gateways = await discoverOpenRouterGateways();

  const messageList: ChatTurn[] = opts.messages
    ? [{ role: "system", content: opts.systemPrompt }, ...opts.messages]
    : [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content: opts.userPrompt || "" },
      ];

  const temperature = opts.temperature ?? 0.8;
  const maxTokens = Math.max(opts.maxTokens ?? 900, 600);
  const errors: string[] = [];
  const deadline = Date.now() + (opts.totalBudgetMs ?? 20_000);

  for (const gw of gateways) {
    const gatewayBase = gw.gatewayBaseUrl;
    const chatPath = gatewayBase.endsWith("/v1/chat/completions")
      ? gatewayBase
      : gatewayBase.endsWith("/v1")
        ? `${gatewayBase}/chat/completions`
        : `${gatewayBase}/v1/chat/completions`;

    let gatewayPaidExhausted =
      (paidExhaustedUntil.get(gatewayBase) ?? 0) > Date.now();
    let gatewayFreeExhausted =
      (freeExhaustedUntil.get(gatewayBase) ?? 0) > Date.now();

    for (const model of cascade) {
      const remaining = deadline - Date.now();
      if (remaining < 2_500) break;

      const modelIsFree = isFreeModel(model);
      if (modelIsFree && gatewayFreeExhausted) continue;
      if (!modelIsFree && gatewayPaidExhausted) continue;

      try {
        const controller = new AbortController();
        const timer = setTimeout(
          () => controller.abort(),
          Math.min(11_000, remaining)
        );

        const requestPayload: Record<string, unknown> = {
          model,
          temperature,
          max_tokens: maxTokens,
          messages: messageList,
        };
        if (
          !modelIsFree &&
          (model.startsWith("openai/") || model.startsWith("google/gemini-"))
        ) {
          requestPayload.response_format = { type: "json_object" };
        }

        // IMPORTANT: Never send Authorization header - Fly Sprites Gateway authenticates
        // the Sprite via Fly.io request signature and injects the org credential upstream.
        const res = await fetch(chatPath, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "HTTP-Referer": "https://dool.sprites.app",
            "X-Title": "The Department of Other Lives (D.O.O.L.)",
          },
          signal: controller.signal,
          body: JSON.stringify(requestPayload),
        });

        clearTimeout(timer);

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          errors.push(`${model}: HTTP ${res.status} (${errText.slice(0, 110)})`);

          // Cache prepaid-credit exhaustion (402/403) so we jump straight to free models
          if (
            !modelIsFree &&
            (res.status === 402 ||
              res.status === 403 ||
              /credits are exhausted|insufficient credits/i.test(errText))
          ) {
            gatewayPaidExhausted = true;
            paidExhaustedUntil.set(gatewayBase, Date.now() + 60_000);
          }

          // Cache OpenRouter daily free-tier exhaustion (429) so we don't burn retries
          if (
            modelIsFree &&
            res.status === 429 &&
            /free-models-per-day|openrouter_free_tier_daily/i.test(errText)
          ) {
            gatewayFreeExhausted = true;
            freeExhaustedUntil.set(gatewayBase, Date.now() + 60_000);
          }
          continue;
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        const content = data?.choices?.[0]?.message?.content?.trim() ?? null;

        if (!content) {
          errors.push(`${model}: empty completion`);
          continue;
        }

        lastConnectorWarning = null;
        return {
          usedConnector: true,
          provider: "fly-sprites-openrouter-connector",
          model,
          content,
        };
      } catch (err) {
        errors.push(
          `${model}: ${err instanceof Error ? err.message : "request failed"}`
        );
      }
    }
  }

  // Optional direct failover ONLY if Fly Sprites Connector failed AND user configured a fallback key
  const directRes = await tryDirectProviderFallback(
    messageList,
    temperature,
    maxTokens,
    deadline,
    opts.skipModels
  );
  if (directRes) return directRes;

  const summary =
    gateways.length === 0
      ? "No authorized OpenRouter Sprites Connector detected."
      : `All connector models unavailable: ${errors.join(" | ").slice(0, 340)}`;
  lastConnectorWarning = summary;

  return {
    usedConnector: false,
    provider: "deterministic-archival-engine",
    model: cascade[0],
    content: null,
    error: summary,
  };
}
