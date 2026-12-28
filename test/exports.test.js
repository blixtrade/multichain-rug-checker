import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Readable } from "node:stream";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as mod from "../index.js";
import { parseChainAddress, run } from "../bin/rug-scan.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bin = join(root, "bin/rug-scan.js");

const ADDR_A = "0x6982508145454Ce325dDbE47a25d4ec3d2311933";
const ADDR_B = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";

function fakeGather(address, { chain } = {}) {
  const highRisk = address.toLowerCase() === ADDR_B.toLowerCase();
  return {
    chain: chain || "ethereum",
    chainName: "Ethereum",
    chainType: "evm",
    address: address.toLowerCase(),
    goplus: {
      token_name: highRisk ? "RugCoin" : "SafeCoin",
      token_symbol: highRisk ? "RUG" : "SAFE",
      is_open_source: "1",
      is_honeypot: highRisk ? "1" : "0",
    },
    honeypot: null,
    pair: { dexId: "uniswap", priceUsd: "0.01", liquidity: { usd: 90000 }, fdv: 180000 },
    onChain: null,
    unavailable: [],
  };
}

test("public exports are defined", () => {
  for (const name of [
    "CHAINS", "resolveChain", "detectAddressFormat", "detectChain", "gather", "assess", "check",
    "isEvmAddress", "analyzeBytecode", "identifyLocker", "readBatchFile", "mapConcurrent",
    "toCsv", "toMarkdown", "toHtml", "toSarif", "buildWebhookPayload", "sendWebhook", "createMcpHandler", "startMcpServer",
  ]) {
    assert.ok(name in mod, `missing export ${name}`);
  }
});

test("CLI --version, --help, and --list-chains work offline", () => {
  assert.match(execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" }).trim(), /^\d+\.\d+\.\d+$/);
  const help = execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
  for (const flag of ["--batch-file", "--md", "--sarif", "--html", "--webhook", "--mcp", "--concurrency", "--sort"]) {
    assert.ok(help.includes(flag), `missing ${flag} in --help`);
  }
  const chainsOut = execFileSync(process.execPath, [bin, "--list-chains"], { encoding: "utf8" });
  for (const ch of ["ethereum", "bsc", "base", "arbitrum", "robinhood", "solana", "sui", "ton"]) {
    assert.ok(chainsOut.includes(ch), `missing ${ch} in --list-chains`);
  }
});

test("CLI --stdin parses addresses, strips comments, and works with --json and --csv offline", async () => {
  const stream = Readable.from(["# comment\n", `${ADDR_A}\n`, "\n", `${ADDR_B} # inline comment\n`]);
  const lines = [];
  let exitCode = 0;
  await run(["--stdin", "--json"], {
    gatherData: fakeGather,
    log: (s) => lines.push(s),
    setExitCode: (c) => { exitCode = c; },
    stdin: stream,
  });
  assert.equal(exitCode, 2);
  const parsed = JSON.parse(lines.join("\n"));
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].address, ADDR_A.toLowerCase());
  assert.equal(parsed[1].address, ADDR_B.toLowerCase());

  const csvStream = Readable.from([`${ADDR_A}\n`]);
  const csvLines = [];
  await run(["--stdin", "--csv"], {
    gatherData: fakeGather,
    log: (s) => csvLines.push(s),
    setExitCode: () => {},
    stdin: csvStream,
  });
  assert.ok(csvLines.join("\n").includes("SafeCoin"));
});

test("CLI --batch-file, --md, --html, --webhook, and --fail-on work offline", async () => {
  const dir = mkdtempSync(join(tmpdir(), "mc-rug-"));
  const listFile = join(dir, "tokens.txt");
  writeFileSync(listFile, `# watchlist\n${ADDR_A}\n${ADDR_B} # risky\n`, "utf8");
  try {
    let exitCode = 0;
    let htmlWritten = null;
    let webhookSent = null;
    const lines = [];

    await run(["--batch-file", listFile, "--md", "--html", "out.html", "--webhook", "https://discord.com/api/webhooks/1/2", "--fail-on", "60"], {
      gatherData: fakeGather,
      log: (s) => lines.push(s),
      setExitCode: (c) => { exitCode = c; },
      writeFile: (p, content) => { htmlWritten = { p, content }; },
      webhookSender: async (url, flagged) => { webhookSent = { url, count: flagged.length }; },
    });

    assert.equal(exitCode, 2);
    assert.ok(lines.join("\n").includes("Multi-Chain Token Security Audit"));
    assert.equal(htmlWritten.p, "out.html");
    assert.ok(htmlWritten.content.includes("RugCoin"));
    assert.equal(webhookSent.count, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI --mcp invokes startMcpServer with 3 tools", async () => {
  let started = null;
  await run(["--mcp"], {
    mcpStarter: (opts) => { started = opts; },
  });
  assert.equal(started.serverInfo.name, "multichain-rug-checker");
  assert.equal(started.tools.length, 3);
});

test("CLI validates --concurrency and --fail-on before scanning", async () => {
  await assert.rejects(run([ADDR_A, "--concurrency", "99"], { gatherData: fakeGather }), /Invalid --concurrency/);
  await assert.rejects(run([ADDR_A, "--fail-on", "200"], { gatherData: fakeGather }), /Invalid --fail-on/);
});

test("CLI --batch-file supports optional chain:address lines and preserves raw TON/Sui addresses", async () => {
  assert.deepEqual(parseChainAddress(`bnb:${ADDR_A}`), { address: ADDR_A, chain: "bsc" });
  assert.deepEqual(parseChainAddress(`rh:${ADDR_B}`), { address: ADDR_B, chain: "robinhood" });
  assert.deepEqual(parseChainAddress("0:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"), {
    address: "0:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
    chain: undefined,
  });
  assert.deepEqual(parseChainAddress("0x2::sui::SUI"), { address: "0x2::sui::SUI", chain: undefined });

  const dir = mkdtempSync(join(tmpdir(), "mc-rug-prefix-"));
  const listFile = join(dir, "tokens.txt");
  writeFileSync(listFile, `# mixed lines\nbnb:${ADDR_A}\n${ADDR_B} # auto\n`, "utf8");
  try {
    const seen = [];
    await run(["--batch-file", listFile, "--json"], {
      gatherData: async (address, opts) => {
        seen.push({ address, chain: opts.chain });
        return fakeGather(address, opts);
      },
      log: () => {},
      setExitCode: () => {},
    });
    assert.deepEqual(seen, [
      { address: ADDR_A, chain: "bsc" },
      { address: ADDR_B, chain: undefined },
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI --sort orders batch results by score, liquidity, or mcap and rejects invalid keys before scanning", async () => {
  const ADDR_C = "0x1111111111111111111111111111111111111111";
  const byAddr = {
    [ADDR_A.toLowerCase()]: { name: "LowRisk", symbol: "LOW", isHoneypot: false, liquidityUsd: 50000, marketCap: 500000 },
    [ADDR_B.toLowerCase()]: { name: "HighRisk", symbol: "HIGH", isHoneypot: true, liquidityUsd: 250000, marketCap: 100000 },
    [ADDR_C.toLowerCase()]: { name: "NoMarket", symbol: "NOMKT", isHoneypot: false, pair: null },
  };
  let gatherCalls = 0;
  const customGather = async (address) => {
    gatherCalls += 1;
    const spec = byAddr[address.toLowerCase()];
    return {
      chain: "ethereum",
      chainName: "Ethereum",
      chainType: "evm",
      address: address.toLowerCase(),
      goplus: {
        token_name: spec.name,
        token_symbol: spec.symbol,
        is_open_source: "1",
        is_honeypot: spec.isHoneypot ? "1" : "0",
      },
      honeypot: null,
      pair: spec.pair === null
        ? null
        : { dexId: "uniswap", priceUsd: "0.01", liquidity: { usd: spec.liquidityUsd }, marketCap: spec.marketCap },
      onChain: null,
      unavailable: [],
    };
  };

  for (const badArgs of [[ADDR_A, ADDR_B, "--sort", "unknown"], [ADDR_A, ADDR_B, "--sort"]]) {
    gatherCalls = 0;
    await assert.rejects(
      run(badArgs, { gatherData: customGather, log: () => {}, setExitCode: () => {} }),
      /Invalid --sort/,
    );
    assert.equal(gatherCalls, 0, "should reject invalid --sort before calling gatherData");
  }

  const byScore = await run([ADDR_A, ADDR_B, ADDR_C, "--sort", "score", "--json"], {
    gatherData: customGather,
    log: () => {},
    setExitCode: () => {},
  });
  assert.equal(byScore[0].symbol, "HIGH");
  assert.ok(byScore[0].score >= byScore[1].score && byScore[1].score >= byScore[2].score);

  const byLiq = await run([ADDR_A, ADDR_C, ADDR_B, "--sort", "liquidity", "--json"], {
    gatherData: customGather,
    log: () => {},
    setExitCode: () => {},
  });
  assert.deepEqual(byLiq.map((r) => r.symbol), ["HIGH", "LOW", "NOMKT"]);

  const byMcap = await run([ADDR_C, ADDR_B, ADDR_A, "--sort", "mcap", "--json"], {
    gatherData: customGather,
    log: () => {},
    setExitCode: () => {},
  });
  assert.deepEqual(byMcap.map((r) => r.symbol), ["LOW", "HIGH", "NOMKT"]);
});
