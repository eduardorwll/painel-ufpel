// Proxy local: OpenAI-compatible (localhost) -> OpenCode Go, injetando o
// `x-opencode-session` e o User-Agent que o Go exige para roteamento.
//
// Uso: OPENCODE_API_KEY=... bun scripts/opencode-proxy.ts
// Depois: OPENAI_BASE_URL=http://127.0.0.1:8787/v1
const KEY = process.env.OPENCODE_API_KEY;
if (!KEY) {
  console.error("OPENCODE_API_KEY ausente");
  process.exit(1);
}

const UPSTREAM = "https://opencode.ai/zen/go/v1";
const SESSION = process.env.OPENCODE_SESSION || `e-ufpel-graphify-${Date.now()}`;
const PORT = Number(process.env.PROXY_PORT || 8787);

Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/health") return new Response("ok");

    // /v1/chat/completions -> https://opencode.ai/zen/go/v1/chat/completions
    const target = `${UPSTREAM}${url.pathname.replace(/^\/v1/, "")}${url.search}`;
    const headers = new Headers(req.headers);
    headers.set("authorization", `Bearer ${KEY}`);
    headers.set("x-opencode-session", SESSION);
    headers.set("user-agent", "e-UFPEL-graphify/0.2");
    headers.delete("host");
    // Corpo já é enviado em buffer; evita content-length/encoding divergentes.
    headers.delete("content-length");
    headers.delete("content-encoding");

    const body =
      req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
    if (process.env.PROXY_DEBUG === "1" && body) {
      await Bun.write("/tmp/e-ufpel-proxy-req.json", body);
    }
    const upstream = await fetch(target, { method: req.method, headers, body });
    if (process.env.PROXY_DEBUG === "1" && upstream.status >= 400) {
      await Bun.write("/tmp/e-ufpel-proxy-resp.txt", await upstream.clone().text());
    }
    // O fetch do Bun descomprime o corpo; não repassar encoding/length antigos.
    const outHeaders = new Headers(upstream.headers);
    outHeaders.delete("content-encoding");
    outHeaders.delete("content-length");
    outHeaders.delete("transfer-encoding");
    outHeaders.delete("connection");
    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  },
});

console.log(`proxy OpenCode Go em http://127.0.0.1:${PORT}/v1 (session ${SESSION})`);
