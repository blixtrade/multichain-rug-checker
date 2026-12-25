import test from "node:test";
import assert from "node:assert/strict";
import { buildWebhookPayload, escapeHtml, sendWebhook, toHtml, toMarkdown } from "../lib/format.js";
import { createMcpHandler, MCP_PROTOCOL_VERSION } from "../lib/mcp.js";
import { buildMcpTools } from "../bin/rug-scan.js";

const SAMPLE_RECORD = {
  chain: "base",
  chainName: "Base",
  address: "0x1111111111111111111111111111111111111111",
  name: "SafeCoin <script>alert(1)</script>",
  symbol: "SAFE",
  score: 72,
  verdict: "HIGH RISK",
  taxes: { buyPct: 1, sellPct: 25 },
  holders: 1420,
  proxyType: "EIP-1967",
  market: {
    dex: "uniswap",
    priceUsd: 0.0042,
    liquidityUsd: 18500,
    marketCap: 420000,
    url: "https://dexscreener.com/base/0x1111",
  },
  findings: [
    { level: "danger", points: 45, title: "Extreme sell tax (25.0%)", detail: "Heavy exit tax." },
    { level: "danger", points: 25, title: "Upgradeable proxy (EIP-1967)", detail: "Swappable logic." },
    { level: "ok", points: 0, title: "Verified source code", detail: "Open source." },
  ],
  unavailable: [],
};

test("toMarkdown generates structured single and multi-token reports", () => {
  const single = toMarkdown([SAMPLE_RECORD]);
  assert.ok(single.includes("72/100 HIGH RISK"));
  assert.ok(single.includes("Extreme sell tax (25.0%)"));
  assert.ok(single.includes("✖ DANGER"));

  const multi = toMarkdown([SAMPLE_RECORD, { ...SAMPLE_RECORD, symbol: "OK", score: 5, verdict: "LOW RISK" }]);
  assert.ok(multi.includes("| Token | Chain | Risk Score |"));
  assert.ok(multi.includes("🟢 LOW RISK"));
});

test("toHtml produces standalone dark report and escapes XSS payloads", () => {
  const html = toHtml([SAMPLE_RECORD], { generatedAt: "2026-12-24T00:00:00Z" });
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("Proxy: EIP-1967"));
  assert.ok(html.includes("https://dexscreener.com/base/0x1111"));

  // Reject javascript: URLs in market link
  const badUrlHtml = toHtml([{ ...SAMPLE_RECORD, market: { ...SAMPLE_RECORD.market, url: "javascript:alert(1)" } }]);
  assert.ok(!badUrlHtml.includes("javascript:alert(1)"));
});

test("escapeHtml handles all dangerous entities", () => {
  assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;");
});

test("buildWebhookPayload formats Discord embeds vs generic JSON and sendWebhook validates URLs", async () => {
  const discord = buildWebhookPayload("https://discord.com/api/webhooks/123/abc", [SAMPLE_RECORD]);
  assert.equal(Array.isArray(discord.embeds), true);
  assert.equal(discord.embeds[0].color, 0xf87171);

  const generic = buildWebhookPayload("https://example.com/hook", [SAMPLE_RECORD]);
  assert.equal(generic.source, "blixtrade-rug-checker");
  assert.equal(generic.results.length, 1);

  let posted = null;
  const res = await sendWebhook("https://discord.com/api/webhooks/123/abc", [SAMPLE_RECORD], {
    fetchImpl: async (url, init) => {
      posted = { url, body: JSON.parse(init.body) };
      return new Response(null, { status: 204 });
    },
  });
  assert.equal(res.ok, true);
  assert.equal(posted.body.embeds.length, 1);

  await assert.rejects(sendWebhook("ftp://bad.example/hook", [SAMPLE_RECORD]), /Invalid webhook URL/);
});

test("MCP server handler implements initialize, ping, tools/list, and tools/call offline", async () => {
  const fakeGather = async (address, { chain } = {}) => ({
    chain: chain || "ethereum",
    chainName: "Ethereum",
    chainType: "evm",
    address: address.toLowerCase(),
    goplus: { token_name: "Demo", token_symbol: "DMO", is_open_source: "1", is_honeypot: "0" },
    honeypot: null,
    pair: { dexId: "uniswap", priceUsd: "1.23", liquidity: { usd: 80000 }, fdv: 200000 },
    onChain: null,
    unavailable: [],
  });

  const handler = createMcpHandler({
    serverInfo: { name: "multichain-rug-checker", version: "1.1.0" },
    tools: buildMcpTools({ gatherData: fakeGather }),
  });

  const init = await handler({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(init.result.protocolVersion, MCP_PROTOCOL_VERSION);
  assert.equal(init.result.serverInfo.name, "multichain-rug-checker");

  const notif = await handler({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(notif, null);

  const ping = await handler({ jsonrpc: "2.0", id: 2, method: "ping" });
  assert.deepEqual(ping.result, {});

  const listed = await handler({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.deepEqual(listed.result.tools.map((t) => t.name), ["check_token", "batch_check_tokens", "list_chains"]);

  const chainsCall = await handler({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "list_chains", arguments: {} } });
  const chainsJson = JSON.parse(chainsCall.result.content[0].text);
  assert.ok(chainsJson.length >= 16);

  const checkCall = await handler({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "check_token", arguments: { address: "0x6982508145454Ce325dDbE47a25d4ec3d2311933", chain: "eth" } },
  });
  const parsed = JSON.parse(checkCall.result.content[0].text);
  assert.equal(parsed.symbol, "DMO");
  assert.equal(parsed.score, 0);

  const batchCall = await handler({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: {
      name: "batch_check_tokens",
      arguments: { addresses: ["0x6982508145454Ce325dDbE47a25d4ec3d2311933", "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"], chain: "eth" },
    },
  });
  assert.equal(JSON.parse(batchCall.result.content[0].text).length, 2);

  const unknown = await handler({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "missing_tool" } });
  assert.equal(unknown.error.code, -32602);
});
