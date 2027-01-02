#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { age, c, footer, main, mapConcurrent, parseArgs, price, readBatchFile, toCsv, usd } from "../lib/core.js";
import { sendWebhook, toHtml, toMarkdown, toSarif } from "../lib/format.js";
import { startMcpServer } from "../lib/mcp.js";
import { CHAINS, resolveChain } from "../lib/chains.js";
import { assess, gather } from "../lib/assess.js";

const HELP = `multichain-rug-checker: universal 16-chain rug pull & honeypot scanner + MCP server

Usage:
  rug-scan <address> [<address> ...] [--chain <name>] [options]
  rug-scan --batch-file tokens.txt [options]
  rug-scan --mcp

Options:
  --chain <name>       Chain name/alias/ID (auto-detected if omitted)
  --batch-file <path>  Read addresses from a file (one per line, '#' comments ignored)
  --stdin              Read addresses from stdin (one per line, '#' comments ignored)
  --concurrency <n>    Parallel scans for batch mode (1-10, default 3)
  --sort <key>         Sort batch results descending by score, liquidity, or mcap
  --list-chains        List all 16 supported chains and aliases
  --rpc <url>          Custom RPC URL override (EVM / Robinhood)
  --json               Structured JSON output
  --csv                RFC 4180 CSV summary table
  --md                 GitHub/Discord-ready Markdown audit report
  --sarif              SARIF 2.1.0 JSON for GitHub Code Scanning
  --html <path>        Write a standalone dark HTML audit report ('-' for stdout)
  --only-risky         Show only CAUTION and HIGH RISK tokens (score >= 25)
  --webhook <url>      POST alert to Discord or JSON webhook when score >= --fail-on
  --fail-on <n>        Exit code 2 if any token scores >= n (default 60)
  --mcp                Start zero-key MCP stdio server for Claude / Cursor / Windsurf
  --version, -v        Show package version
  --help, -h           Show this help

Examples:
  rug-scan 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --chain bnb
  rug-scan 0x5884aD2f920c162CFBbACc88C9C51AA75eC09E02 --chain rh-testnet --html audit.html
  rug-scan --batch-file watchlist.txt --md --fail-on 50
  rug-scan --mcp
`;

const ICON = { danger: c.red("✖"), warn: c.yellow("▲"), ok: c.green("✔") };
const SORT_KEYS = new Set(["score", "liquidity", "mcap"]);

function formatRecord(data, result) {
  const name = data.goplus?.token_name || data.honeypot?.token?.name || data.report?.tokenMeta?.name
    || data.jetton?.metadata?.name || data.explorerToken?.name || data.onChain?.name || data.pair?.baseToken?.name || "Unknown token";
  const symbol = data.goplus?.token_symbol || data.honeypot?.token?.symbol || data.report?.tokenMeta?.symbol
    || data.jetton?.metadata?.symbol || data.explorerToken?.symbol || data.onChain?.symbol || data.pair?.baseToken?.symbol || "?";
  const holders = data.goplus?.holder_count ?? data.honeypot?.token?.totalHolders ?? data.explorerToken?.holders_count ?? null;

  return {
    chain: data.chain,
    chainName: data.chainName,
    address: data.address,
    name,
    symbol,
    ...result,
    holders: holders != null ? Number(holders) : null,
    proxyType: data.onChain?.proxyType || null,
    unavailable: data.unavailable,
    market: data.pair ? {
      dex: data.pair.dexId,
      priceUsd: Number(data.pair.priceUsd),
      liquidityUsd: data.pair.liquidity?.usd ?? null,
      marketCap: data.pair.marketCap ?? data.pair.fdv ?? null,
      url: data.pair.url,
    } : null,
  };
}

/** Build MCP tool definitions for Claude Desktop, Cursor, and Windsurf. */
export function buildMcpTools({ gatherData = gather } = {}) {
  return [
    {
      name: "check_token",
      description: "Scan any token across 16 blockchains (Ethereum, BNB, Base, Arbitrum, Optimism, Polygon, Avalanche, Linea, Blast, Sonic, Berachain, Robinhood Chain, Solana, Sui, TON) for rug pulls, honeypots, taxes, proxy upgrades, and liquidity risks. Zero API keys required.",
      inputSchema: {
        type: "object",
        properties: {
          address: { type: "string", description: "Token contract address or mint (EVM 0x..., Solana base58, Sui 0x...::mod::Type, TON EQ...)." },
          chain: { type: "string", description: "Optional chain name/alias/ID (e.g. eth, bnb, base, arb, rh, sol, sui, ton). Auto-detected if omitted." },
        },
        required: ["address"],
      },
      handler: async ({ address, chain }) => {
        const data = await gatherData(address, { chain });
        return formatRecord(data, assess(data));
      },
    },
    {
      name: "batch_check_tokens",
      description: "Scan up to 10 tokens in parallel and return a sorted risk summary (highest risk first).",
      inputSchema: {
        type: "object",
        properties: {
          addresses: { type: "array", items: { type: "string" }, description: "Up to 10 token addresses to scan." },
          chain: { type: "string", description: "Optional chain override for all addresses." },
        },
        required: ["addresses"],
      },
      handler: async ({ addresses, chain }) => {
        if (!Array.isArray(addresses) || !addresses.length) throw new Error("addresses must be a non-empty array.");
        const slice = addresses.slice(0, 10);
        const rows = await mapConcurrent(slice, 3, async (addr) => {
          const data = await gatherData(addr, { chain });
          return formatRecord(data, assess(data));
        });
        rows.sort((a, b) => b.score - a.score);
        return rows;
      },
    },
    {
      name: "list_chains",
      description: "List all 16 supported blockchains, aliases, and chain IDs.",
      inputSchema: { type: "object", properties: {} },
      handler: async () => Object.values(CHAINS).map(({ key, aliases, type, id, name }) => ({ key, aliases, type, id, name })),
    },
  ];
}

async function readStdinLines(stdinStream = process.stdin) {
  const chunks = [];
  for await (const chunk of stdinStream) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk);
  }
  return Buffer.concat(chunks)
    .toString("utf8")
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, "").trim())
    .filter(Boolean);
}

/** Parse optional `<chain>:<address>` prefix when `<chain>` resolves to a known chain. */
export function parseChainAddress(entry) {
  const raw = String(entry || "").trim();
  const idx = raw.indexOf(":");
  if (idx > 0) {
    const prefix = raw.slice(0, idx);
    const rest = raw.slice(idx + 1).trim();
    const chain = resolveChain(prefix);
    if (chain && rest && !rest.startsWith(":")) {
      return { address: rest, chain: chain.key };
    }
  }
  return { address: raw, chain: undefined };
}

/** Run the CLI. Dependencies are injectable so output formats can be tested offline. */
export async function run(argv, {
  gatherData = gather,
  log = console.log,
  exit = process.exit,
  setExitCode = (code) => { process.exitCode = code; },
  writeFile = writeFileSync,
  webhookSender = sendWebhook,
  mcpStarter = startMcpServer,
  stdin = process.stdin,
} = {}) {
  const args = parseArgs(argv, { booleans: ["list-chains", "json", "csv", "md", "sarif", "mcp", "help", "version", "stdin", "only-risky"] });
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

  if (args.version) {
    log(pkg.version);
    return [];
  }
  if (args.mcp) {
    mcpStarter({
      serverInfo: { name: "multichain-rug-checker", version: pkg.version },
      tools: buildMcpTools({ gatherData }),
    });
    return [];
  }
  if (args["list-chains"]) {
    const chains = Object.values(CHAINS);
    if (args.json) {
      log(JSON.stringify(chains.map(({ key, id, type, name, aliases }) => ({ key, id: id ?? null, type, name, aliases })), null, 2));
    } else {
      for (const ch of chains) {
        log(`${ch.key.padEnd(20)} ${String(ch.id ?? ch.type).padEnd(8)} ${ch.name}  (${ch.aliases.join(", ") || "-"})`);
      }
    }
    return [];
  }
  if (args.help) {
    log(HELP);
    exit(0);
    return [];
  }

  const batchPath = args["batch-file"];
  if (batchPath !== undefined && (typeof batchPath !== "string" || !batchPath)) {
    throw new Error("Option --batch-file requires a <path>.");
  }
  const stdinAddresses = args.stdin ? await readStdinLines(stdin) : [];
  const addresses = [...args._, ...(batchPath === undefined ? [] : readBatchFile(batchPath)), ...stdinAddresses];
  if (!addresses.length) {
    log(HELP);
    exit(1);
    return [];
  }

  const failOn = args["fail-on"] !== undefined ? Number(args["fail-on"]) : 60;
  if (!Number.isFinite(failOn) || failOn < 0 || failOn > 100) {
    throw new Error(`Invalid --fail-on value "${args["fail-on"]}". Expected 0-100.`);
  }
  const concurrency = args.concurrency !== undefined ? Number(args.concurrency) : 3;
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 10) {
    throw new Error(`Invalid --concurrency value "${args.concurrency}". Expected integer 1-10.`);
  }
  const sortBy = args.sort;
  if (sortBy !== undefined && (typeof sortBy !== "string" || !SORT_KEYS.has(sortBy))) {
    throw new Error(`Invalid --sort value "${sortBy}". Expected score, liquidity, or mcap.`);
  }
  const formatFlags = ["json", "csv", "md", "sarif"].filter((flag) => args[flag]);
  if (formatFlags.length > 1) {
    throw new Error(`Conflicting output format flags: ${formatFlags.map((flag) => `--${flag}`).join(", ")}. Choose only one.`);
  }

  const results = await mapConcurrent(addresses, concurrency, async (entry) => {
    const { address, chain } = parseChainAddress(entry);
    const data = await gatherData(address, { chain: chain ?? args.chain, rpcUrl: args.rpc });
    const result = assess(data);
    return { data, record: formatRecord(data, result) };
  });
  if (sortBy === "score") {
    results.sort((a, b) => b.record.score - a.record.score);
  } else if (sortBy === "liquidity") {
    results.sort((a, b) => (b.record.market?.liquidityUsd ?? -1) - (a.record.market?.liquidityUsd ?? -1));
  } else if (sortBy === "mcap") {
    results.sort((a, b) => (b.record.market?.marketCap ?? -1) - (a.record.market?.marketCap ?? -1));
  }
  const filteredResults = args["only-risky"] ? results.filter((x) => x.record.score >= 25) : results;
  const records = filteredResults.map((x) => x.record);

  if (args.html) {
    const html = toHtml(records, { title: "Multi-Chain Token Security Report" });
    if (args.html === true || args.html === "-") {
      log(html);
    } else {
      writeFile(args.html, html, "utf8");
      if (!args.json && !args.csv && !args.md && !args.sarif) log(c.green(`Saved HTML report to ${args.html}`));
    }
  }

  if (args.json) {
    const single = addresses.length === 1 && records.length === 1 && !args["only-risky"];
    log(JSON.stringify(single ? records[0] : records, null, 2));
  } else if (args.csv) {
    log(toCsv(records));
  } else if (args.md) {
    log(toMarkdown(records, { title: "Multi-Chain Token Security Audit" }));
  } else if (args.sarif) {
    log(JSON.stringify(toSarif(records, { toolVersion: pkg.version }), null, 2));
  } else if (args.html !== true && args.html !== "-") {
    if (args["only-risky"] && !filteredResults.length) {
      log(c.green("No risky tokens found (score >= 25)."));
    }
    for (const { data, record } of filteredResults) {
      const colour = record.score >= 60 ? c.red : record.score >= 25 ? c.yellow : c.green;
      log(`\n${c.bold(`${record.name} (${record.symbol})`)}  ${c.dim(record.address)}  ${c.cyan(`[${record.chainName}]`)}`);
      if (data.pair) {
        log(c.dim(`${price(data.pair.priceUsd)}  ·  mcap ${usd(data.pair.marketCap ?? data.pair.fdv)}  ·  liquidity ${usd(data.pair.liquidity?.usd)}  ·  age ${data.pair.pairCreatedAt ? age(Date.now() - data.pair.pairCreatedAt) : "-"}`));
      }
      log(`\nRisk score ${colour(c.bold(`${record.score}/100`))}  ${colour(record.verdict)}\n`);
      for (const f of record.findings) {
        log(`  ${ICON[f.level]} ${f.level === "ok" ? f.title : c.bold(f.title)}\n    ${c.dim(f.detail)}`);
      }
      if (record.unavailable.length) log(c.yellow(`\n  Not checked: ${record.unavailable.join(", ")} unavailable.`));
    }
    log(c.dim("\nA low score is not a guarantee. Always verify contract logic before trading."));
    footer("/rug-pull-scanner", "Full multi-chain safety terminal");
  }

  const flagged = records.filter((r) => r.score >= failOn);
  if (args.webhook && flagged.length) {
    if (typeof args.webhook !== "string") throw new Error("Option --webhook requires a URL.");
    await webhookSender(args.webhook, flagged);
  }
  if (flagged.length) setExitCode(2);
  return records;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(() => run(process.argv.slice(2)));
}
