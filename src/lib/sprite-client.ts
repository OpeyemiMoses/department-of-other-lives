/**
 * Authenticated internal client communicating with the Fly.io Sprite Agent Service.
 * Never exposes provider tokens to the browser or Next.js frontend.
 */

export interface SpriteAgentMeta {
  module: string;
  usedConnector: boolean;
  provider: string;
  model: string;
  warning?: string;
}

export interface SpriteHealthStatus {
  reachable: boolean;
  service: string;
  runtime: string;
  connectorConfigured: boolean;
  connectorEndpoint: string | null;
  model: string | null;
  error?: string;
}

function getSpriteConfig() {
  const url = (process.env.SPRITE_AGENT_URL || "http://127.0.0.1:8080").replace(
    /\/$/,
    ""
  );
  const token =
    process.env.SPRITE_SERVICE_TOKEN || "dool-local-sprite-token-7x29";
  return { url, token };
}

export async function checkSpriteHealth(): Promise<SpriteHealthStatus> {
  const { url } = getSpriteConfig();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${url}/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        reachable: false,
        service: "dool-sprite-agent",
        runtime: "unreachable",
        connectorConfigured: false,
        connectorEndpoint: null,
        model: null,
        error: `HTTP ${res.status}`,
      };
    }
    const data = await res.json();
    return {
      reachable: true,
      service: data.service || "dool-sprite-agent",
      runtime: data.runtime || "unknown",
      connectorConfigured: Boolean(data.connectorConfigured),
      connectorEndpoint: data.connectorEndpoint ?? null,
      model: data.model ?? null,
    };
  } catch (err) {
    return {
      reachable: false,
      service: "dool-sprite-agent",
      runtime: "offline",
      connectorConfigured: false,
      connectorEndpoint: null,
      model: null,
      error: err instanceof Error ? err.message : "Sprite unreachable",
    };
  }
}

export async function callSpriteAgent<TProposal>(
  path: string,
  payload: Record<string, unknown>
): Promise<{ proposal: TProposal; meta: SpriteAgentMeta }> {
  const { url, token } = getSpriteConfig();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28_000);

  const res = await fetch(`${url}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-DOOL-Service-Token": token,
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
    cache: "no-store",
  });

  clearTimeout(timer);

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(
      data.error || `Sprite agent request ${path} failed (HTTP ${res.status})`
    );
  }

  return {
    proposal: data.proposal as TProposal,
    meta: data.meta as SpriteAgentMeta,
  };
}
