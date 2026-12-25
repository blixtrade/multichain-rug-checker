export { CHAINS, resolveChain, detectAddressFormat } from "./lib/chains.js";
export { detectChain, gather, assess } from "./lib/assess.js";
export { isEvmAddress, analyzeBytecode, identifyLocker, readBatchFile, mapConcurrent, toCsv, usd, price, age } from "./lib/core.js";
export { toMarkdown, toHtml, toSarif, buildWebhookPayload, sendWebhook, escapeHtml } from "./lib/format.js";
export { createMcpHandler, startMcpServer, MCP_PROTOCOL_VERSION } from "./lib/mcp.js";
import { gather, assess } from "./lib/assess.js";

/** Check any token across 16 chains (auto-detected or explicit { chain }) and return its 0-100 risk score. */
export async function check(address, { chain, rpcUrl, now = Date.now() } = {}) {
  const data = await gather(address, { chain, rpcUrl });
  return { ...data, ...assess({ ...data, now }) };
}
