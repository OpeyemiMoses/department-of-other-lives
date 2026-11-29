/**
 * Fly.io Sprites Connector client for OpenRouter.
 *
 * Inside a Fly.io Sprite, raw OpenRouter API keys NEVER touch the Sprite filesystem
 * or environment. Instead, requests go to the Fly Sprites Connector gateway:
 *   https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/<path>
 * The Sprite can also auto-discover its authorized OpenRouter `gateway_base_url`
 * from `GET https://api.sprites.dev/v1/gateway/list`.
 * No Authorization header is sent: the gateway authenticates the calling Sprite
 * via Fly.io's request signature and injects credentials upstream.
 */

export interface ConnectorCallResult {
  usedConnector: boolean;
  provider: "fly-sprites-openrouter-connector" | "deterministic-archival-engine";
  model: string;
  content: string | null;
  error?: string;
}

interface DiscoveredGateway {
  gatewayBaseUrl: string;
  connectionId?: string;
  discoveredAt: number;
}

let cachedDiscovery: DiscoveredGateway | null = null;

function isRunningInSprite(): boolean {
  return Boolean(
    process.env.SPRITE_NAME ||
      process.env.FLY_APP_NAME ||
      process.env.SPRITE_ID
  );
}

async function discoverOpenRouterGateway(): Promise<string | null> {
  // 1. Explicit full gateway URL override if set
  if (process.env.SPRITES_OPENROUTER_GATEWAY_URL) {
    return process.env.SPRITES_OPENROUTER_GATEWAY_URL.replace(/\/$/, "");
  }

  // 2. Live auto-discovery from Sprites gateway list (cached 60s)
  if (
    cachedDiscovery &&
    Date.now() - cachedDiscovery.discoveredAt < 60_000
  ) {
    return cachedDiscovery.gatewayBaseUrl;
  }

  if (isRunningInSprite()) {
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
            gateway_base_url?: string;
          }>;
          connected?: Array<{
            provider?: string;
            id?: string;
            gateway_base_url?: string;
          }>;
        };
        const items = [
          ...(Array.isArray(data.connections) ? data.connections : []),
          ...(Array.isArray(data.connected) ? data.connected : []),
        ];
        const orConn = items.find(
          (c) =>
            c.provider?.toLowerCase() === "openrouter" && c.gateway_base_url
        );
        if (orConn?.gateway_base_url) {
          const clean = orConn.gateway_base_url.replace(/\/$/, "");
          cachedDiscovery = {
            gatewayBaseUrl: clean,
            connectionId: orConn.id,
            discoveredAt: Date.now(),
          };
          return clean;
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
    return `${baseUrl}/${connectionId}`;
  }

  return null;
}

const FREE_MODEL_CASCADE = [
  "nvidia/nemotron-3.5-super-vl:free",
  "google/gemma-4-31b-it:free",
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
];

function getModelCascade(skipModels?: string[]): string[] {
  const skip = new Set(skipModels || []);
  const configured = process.env.SPRITES_OPENROUTER_MODEL?.trim();
  const base =
    !configured ||
    configured === "openrouter/free" ||
    configured === "nvidia/nemotron-3.5-lightning:free"
      ? FREE_MODEL_CASCADE
      : [configured, ...FREE_MODEL_CASCADE.filter((m) => m !== configured)];
  const filtered = base.filter((m) => !skip.has(m));
  return filtered.length > 0 ? filtered : FREE_MODEL_CASCADE;
}

export function getConnectorStatus() {
  const cascade = getModelCascade();
  const model = cascade[0];
  const connectionId = process.env.SPRITES_OPENROUTER_CONNECTION_ID || "";
  const direct = process.env.SPRITES_OPENROUTER_GATEWAY_URL || "";
  const discovered = cachedDiscovery?.gatewayBaseUrl || "";
  const configured = Boolean(direct || discovered || connectionId);

  return {
    configured,
    endpoint: configured
      ? "https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/..."
      : null,
    model,
    cascade,
    runningInSprite: isRunningInSprite(),
  };
}

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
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
  const cascade = getModelCascade(opts.skipModels).slice(0, 4);
  const gatewayBase = await discoverOpenRouterGateway();

  if (!gatewayBase) {
    return {
      usedConnector: false,
      provider: "deterministic-archival-engine",
      model: cascade[0],
      content: null,
      error:
        "No authorized OpenRouter Sprites Connector detected yet (configure in Fly Dashboard -> Sprites -> Connectors or via /v1/oauth/connections/provision).",
    };
  }

  // Official Fly Sprites OpenRouter Connector gateway URL:
  // https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions
  const chatPath = gatewayBase.endsWith("/v1/chat/completions")
    ? gatewayBase
    : gatewayBase.endsWith("/v1")
      ? `${gatewayBase}/chat/completions`
      : `${gatewayBase}/v1/chat/completions`;

  const messageList: ChatTurn[] = opts.messages
    ? [{ role: "system", content: opts.systemPrompt }, ...opts.messages]
    : [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content: opts.userPrompt || "" },
      ];

  const errors: string[] = [];
  const deadline = Date.now() + (opts.totalBudgetMs ?? 20_000);

  for (const model of cascade) {
    const remaining = deadline - Date.now();
    if (remaining < 2_500) break;
    try {
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(),
        Math.min(11_000, remaining)
      );

      const requestPayload: Record<string, unknown> = {
        model,
        temperature: opts.temperature ?? 0.88,
        presence_penalty: 0.65,
        frequency_penalty: 0.45,
        max_tokens: Math.max(opts.maxTokens ?? 1100, 1200),
        reasoning: { effort: "none" },
        messages: messageList,
      };
      if (!model.includes(":free") && model !== "openrouter/free") {
        requestPayload.response_format = { type: "json_object" };
      }

      // IMPORTANT: Never send Authorization header — Fly Sprites Gateway authenticates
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
        errors.push(`${model}: HTTP ${res.status} (${errText.slice(0, 90)})`);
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

  return {
    usedConnector: false,
    provider: "deterministic-archival-engine",
    model: cascade[0],
    content: null,
    error: `All cascade models failed: ${errors.join(" | ").slice(0, 320)}`,
  };
}
