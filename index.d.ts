export interface ChainSpec {
  key: string;
  aliases: string[];
  type: "evm" | "robinhood" | "solana" | "sui" | "ton";
  id: number | null;
  name: string;
  dexChainId: string;
  rpc?: string;
  rpcs?: string[];
  explorerApi?: string;
  goplus?: boolean;
  honeypot?: boolean;
}

export interface Finding {
  level: "danger" | "warn" | "ok";
  points: number;
  title: string;
  detail: string;
}

export interface Assessment {
  score: number;
  verdict: "LOW RISK" | "CAUTION" | "HIGH RISK";
  taxes: { buyPct: number | null; sellPct: number | null };
  findings: Finding[];
}

export interface BytecodeAnalysis {
  isContract: boolean;
  byteLength: number;
  isMinimalProxy: boolean;
  minimalProxyTarget: string | null;
  hasSelfDestruct: boolean;
  hasDelegateCall: boolean;
  hasCreate2: boolean;
  selectors: Array<{ key: string; selector: string; label: string; severity: string }>;
}

export declare const CHAINS: Record<string, ChainSpec>;
export declare const MCP_PROTOCOL_VERSION: string;
export declare function resolveChain(input: string): ChainSpec | null;
export declare function detectAddressFormat(address: string): "evm" | "solana" | "sui" | "ton" | null;
export declare function detectChain(address: string, chainHint?: string): Promise<ChainSpec>;
export declare function gather(address: string, opts?: { chain?: string; rpcUrl?: string }): Promise<Record<string, any>>;
export declare function assess(data: Record<string, any>): Assessment;
export declare function check(address: string, opts?: { chain?: string; rpcUrl?: string; now?: number }): Promise<Record<string, any> & Assessment>;
export declare function isEvmAddress(s: unknown): boolean;
export declare function analyzeBytecode(code: string): BytecodeAnalysis;
export declare function identifyLocker(address: string, tag?: string): string | null;
export declare function readBatchFile(path: string): string[];
export declare function mapConcurrent<T, R>(items: T[], concurrency: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]>;
export declare function toCsv(results: Array<Record<string, any>>): string;
export declare function toMarkdown(results: Record<string, any> | Array<Record<string, any>>, opts?: { title?: string }): string;
export declare function toHtml(results: Record<string, any> | Array<Record<string, any>>, opts?: { title?: string; generatedAt?: string }): string;
export declare function toSarif(results: Record<string, any> | Array<Record<string, any>>, opts?: { toolVersion?: string }): Record<string, any>;
export declare function buildWebhookPayload(url: string, results: Record<string, any> | Array<Record<string, any>>): Record<string, any>;
export declare function sendWebhook(url: string, results: Record<string, any> | Array<Record<string, any>>, opts?: { timeout?: number }): Promise<{ ok: boolean; status: number }>;
export declare function createMcpHandler(opts: { serverInfo: { name: string; version: string }; tools: Array<{ name: string; description: string; inputSchema: Record<string, any>; handler: (args: Record<string, any>) => Promise<any> }> }): (msg: Record<string, any>) => Promise<Record<string, any> | null>;
export declare function startMcpServer(opts: { serverInfo: { name: string; version: string }; tools: Array<any> }): void;
