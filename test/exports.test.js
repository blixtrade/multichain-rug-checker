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
  for (const flag of ["--batch-file", "--md", "--sarif", "--html", "--webhook", "--mcp", "--concurrency"]) {
    assert.ok(help.includes(flag), `missing ${flag} in --help`);
  }
  const chainsOut = execFileSync(process.execPath, [bin, "--list-chains"], { encoding: "utf8" });
  for (const ch of ["ethereum", "bsc", "base", "arbitrum", "robinhood", "solana", "sui", "ton"]) {
    assert.ok(chainsOut.includes(ch), `missing ${ch} in --list-chains`);
  }
});

test("CLI --list-chains --json outputs valid JSON with all chains offline", async () => {
  const lines = [];
  await run(["--list-chains", "--json"], { log: (s) => lines.push(s) });
  const parsed = JSON.parse(lines.join("\n"));
  const expected = Object.values(mod.CHAINS);
  assert.equal(Array.isArray(parsed), true);
  assert.equal(parsed.length, expected.length);
  assert.deepEqual(
    parsed.map((ch) => ch.key),
    expected.map((ch) => ch.key),
  );
  for (const ch of parsed) {
    assert.equal(typeof ch.key, "string");
    assert.ok(ch.id === null || typeof ch.id === "number");
    assert.equal(typeof ch.type, "string");
    assert.equal(typeof ch.name, "string");
    assert.equal(Array.isArray(ch.aliases), true);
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

test("CLI rejects conflicting stdout format flags before scanning", async () => {
  let called = 0;
  const gatherData = async () => {
    called += 1;
    return fakeGather(ADDR_A);
  };
  for (const [flags, expected] of [
    [["--json", "--csv"], /--json, --csv/],
    [["--md", "--sarif"], /--md, --sarif/],
    [["--json", "--csv", "--md", "--sarif"], /--json, --csv, --md, --sarif/],
  ]) {
    await assert.rejects(run([ADDR_A, ...flags], { gatherData }), (err) => {
      assert.match(err.message, /Conflicting output format flags/);
      assert.match(err.message, expected);
      return true;
    });
  }
  assert.equal(called, 0);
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

test("CLI --only-risky filters out LOW RISK tokens in text and --json output and is documented in --help", async () => {
  const helpLogs = [];
  await run(["--help"], { log: (m) => helpLogs.push(m), exit: () => {} });
  assert.ok(helpLogs.join("\n").includes("--only-risky"));

  const SAFE_ADDR = "0x1111111111111111111111111111111111111111";
  const CAUTION_ADDR = "0x2222222222222222222222222222222222222222";
  const HIGH_ADDR = "0x3333333333333333333333333333333333333333";

  const stubGather = async (address) => {
    const lower = address.toLowerCase();
    if (lower === SAFE_ADDR) {
      return {
        chain: "ethereum", chainName: "Ethereum", chainType: "evm", address: lower,
        goplus: { token_name: "CleanToken", token_symbol: "CLEAN", is_open_source: "1", is_honeypot: "0" },
        honeypot: null, pair: { dexId: "uniswap", priceUsd: "1.0", liquidity: { usd: 500000 }, fdv: 1000000 },
        onChain: null, unavailable: [],
      };
    }
    if (lower === CAUTION_ADDR) {
      return {
        chain: "ethereum", chainName: "Ethereum", chainType: "evm", address: lower,
        goplus: { token_name: "WarnToken", token_symbol: "WARN", is_open_source: "0", is_honeypot: "0", is_mintable: "1" },
        honeypot: null, pair: { dexId: "uniswap", priceUsd: "1.0", liquidity: { usd: 500000 }, fdv: 1000000 },
        onChain: null, unavailable: [],
      };
    }
    return {
      chain: "ethereum", chainName: "Ethereum", chainType: "evm", address: lower,
      goplus: { token_name: "RugToken", token_symbol: "RUG", is_open_source: "0", is_honeypot: "1" },
      honeypot: null, pair: { dexId: "uniswap", priceUsd: "1.0", liquidity: { usd: 1000 }, fdv: 1000000 },
      onChain: null, unavailable: [],
    };
  };

  // Text output hides CleanToken and keeps WarnToken + RugToken.
  const textLogs = [];
  await run([SAFE_ADDR, CAUTION_ADDR, HIGH_ADDR, "--only-risky"], {
    gatherData: stubGather,
    log: (m) => textLogs.push(m),
    setExitCode: () => {},
  });
  const textOut = textLogs.join("\n");
  assert.ok(!textOut.includes("CleanToken"));
  assert.ok(textOut.includes("WarnToken"));
  assert.ok(textOut.includes("RugToken"));

  // JSON output contains only tokens with score >= 25.
  const jsonLogs = [];
  await run([SAFE_ADDR, CAUTION_ADDR, HIGH_ADDR, "--only-risky", "--json"], {
    gatherData: stubGather,
    log: (m) => jsonLogs.push(m),
    setExitCode: () => {},
  });
  const parsed = JSON.parse(jsonLogs.join("\n"));
  assert.equal(Array.isArray(parsed), true);
  assert.deepEqual(parsed.map((r) => r.symbol), ["WARN", "RUG"]);
  assert.ok(parsed.every((r) => r.score >= 25));

  // When every token is LOW RISK, --only-risky prints empty JSON array / clean text message.
  const emptyJsonLogs = [];
  await run([SAFE_ADDR, "--only-risky", "--json"], {
    gatherData: stubGather,
    log: (m) => emptyJsonLogs.push(m),
    setExitCode: () => {},
  });
  assert.deepEqual(JSON.parse(emptyJsonLogs.join("\n")), []);
});
