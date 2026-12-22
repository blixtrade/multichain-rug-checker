export interface ChainSpec {
  key: string;
  aliases: string[];
  type: "evm" | "robinhood" | "solana" | "sui" | "ton";
  id: number | null;
  name: string;
  dexChainId: string;
  rpc?: string;
}
export declare const CHAINS: Record<string, ChainSpec>;
export declare function resolveChain(input: string): ChainSpec | null;
export declare function detectAddressFormat(address: string): "evm" | "solana" | "sui" | "ton" | null;
export declare function detectChain(address: string, chainHint?: string): Promise<ChainSpec>;
export declare function gather(address: string, opts?: { chain?: string; rpcUrl?: string }): Promise<Record<string, any>>;
export declare function assess(data: Record<string, any>): { score: number; verdict: "LOW RISK" | "CAUTION" | "HIGH RISK"; taxes: { buyPct: number | null; sellPct: number | null }; findings: Array<{ level: string; points: number; title: string; detail: string }> };
export declare function check(address: string, opts?: { chain?: string; rpcUrl?: string; now?: number }): Promise<Record<string, any>>;
