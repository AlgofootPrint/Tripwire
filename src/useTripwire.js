import { useCallback, useEffect, useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { fetchCovers, fetchProtocol, fetchWallet } from "./chain.js";
import { MARKETS } from "./config.js";
import { parsePriceUpdate } from "./pyth.js";

/** Live protocol state: Pyth prices stream over websocket; the rest polls. */
export function useTripwire() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [protocol, setProtocol] = useState(null);
  const [prices, setPrices] = useState({});
  const [account, setAccount] = useState(null);
  const [myCovers, setMyCovers] = useState([]);
  const [allCovers, setAllCovers] = useState([]);
  const [error, setError] = useState(null);
  const owner = wallet.publicKey;
  const tick = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++tick.current;
    try {
      const [p, covers] = await Promise.all([fetchProtocol(connection), fetchCovers(connection).catch(() => null)]);
      if (id !== tick.current) return;
      setProtocol(p);
      if (covers) {
        setAllCovers(covers);
        setMyCovers(owner ? covers.filter((c) => c.owner.equals(owner)) : []);
      }
      if (p.markets) setPrices((old) => {
        const next = { ...old };
        for (const m of p.markets) if (m.price && (!old[m.symbol] || m.price.publishTime >= old[m.symbol].publishTime)) next[m.symbol] = m.price;
        return next;
      });
      if (owner) setAccount(await fetchWallet(connection, owner));
      else setAccount(null);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [connection, owner]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 8000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const subs = MARKETS.map((m) =>
      connection.onAccountChange(
        m.priceAccount,
        (info) => {
          try {
            const p = parsePriceUpdate(info.data, m.feedId);
            setPrices((old) => (old[m.symbol]?.publishTime > p.publishTime ? old : { ...old, [m.symbol]: p }));
          } catch {}
        },
        "confirmed",
      ),
    );
    return () => subs.forEach((s) => connection.removeAccountChangeListener(s));
  }, [connection]);

  return { protocol, prices, account, myCovers, allCovers, error, refresh, wallet, connection };
}
