import { useCallback, useEffect, useState } from "react";

export interface TxRecord {
  hash: string;
  kind: "Swap" | "Liquidity" | "Withdraw";
  summary: string;
  timestamp: number;
}

const MAX_RECORDS = 25;
const keyFor = (address: string) => `gmdex:tx-history:${address.toLowerCase()}`;

function read(address: string | undefined): TxRecord[] {
  if (!address || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(keyFor(address));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Per-wallet activity list kept in this browser only. It never leaves the device. */
export function useTxHistory(address: string | undefined) {
  const [records, setRecords] = useState<TxRecord[]>([]);

  useEffect(() => {
    setRecords(read(address));
  }, [address]);

  const addRecord = useCallback(
    (record: Omit<TxRecord, "timestamp">) => {
      if (!address) return;
      const current = read(address).filter((r) => r.hash !== record.hash);
      const next = [{ ...record, timestamp: Date.now() }, ...current].slice(0, MAX_RECORDS);
      try {
        window.localStorage.setItem(keyFor(address), JSON.stringify(next));
      } catch {
        // Storage can be unavailable (private mode). History is optional, so ignore.
      }
      setRecords(next);
    },
    [address]
  );

  const clear = useCallback(() => {
    if (!address) return;
    try {
      window.localStorage.removeItem(keyFor(address));
    } catch {
      // ignore
    }
    setRecords([]);
  }, [address]);

  return { records, addRecord, clear };
}
