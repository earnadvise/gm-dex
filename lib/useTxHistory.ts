import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface TxRecord {
  hash: string;
  kind: "Swap" | "Liquidity" | "Withdraw";
  summary: string;
  timestamp: number;
}

const MAX_RECORDS = 25;
const CHANGE_EVENT = "gmdex:tx-history-changed";
const keyFor = (address: string) => `gmdex:tx-history:${address.toLowerCase()}`;

function readRaw(address: string | undefined): string {
  if (!address || typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(keyFor(address)) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function write(address: string, records: TxRecord[] | null) {
  try {
    if (records === null) window.localStorage.removeItem(keyFor(address));
    else window.localStorage.setItem(keyFor(address), JSON.stringify(records));
  } catch {
    // Storage can be unavailable (private mode). History is optional, so ignore.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Per-wallet activity list kept in this browser only. It never leaves the device. */
export function useTxHistory(address: string | undefined) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(address), () => "[]");

  const records = useMemo<TxRecord[]>(() => {
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as TxRecord[]) : [];
    } catch {
      return [];
    }
  }, [raw]);

  const addRecord = useCallback(
    (record: Omit<TxRecord, "timestamp">) => {
      if (!address) return;
      const current = records.filter((r) => r.hash !== record.hash);
      write(address, [{ ...record, timestamp: Date.now() }, ...current].slice(0, MAX_RECORDS));
    },
    [address, records]
  );

  const clear = useCallback(() => {
    if (address) write(address, null);
  }, [address]);

  return { records, addRecord, clear };
}
