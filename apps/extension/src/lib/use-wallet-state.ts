import { useCallback, useEffect, useState } from "react";
import { callBackground } from "./rpc";
import type { WalletState, PendingTxRequest, PendingConnectionRequest } from "./messages";

export function useWalletState() {
  const [state, setState] = useState<WalletState | null>(null);
  const [pendingTx, setPendingTx] = useState<PendingTxRequest | null>(null);
  const [pendingConnection, setPendingConnection] = useState<PendingConnectionRequest | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [walletState, pendingTxResult, pendingConnectionResult] = await Promise.all([
      callBackground<WalletState>({ type: "GET_STATE" }),
      callBackground<PendingTxRequest | null>({ type: "GET_PENDING_TX" }),
      callBackground<PendingConnectionRequest | null>({ type: "GET_PENDING_CONNECTION" }),
    ]);
    setState(walletState);
    setPendingTx(pendingTxResult);
    setPendingConnection(pendingConnectionResult);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { state, pendingTx, pendingConnection, loading, refresh };
}
