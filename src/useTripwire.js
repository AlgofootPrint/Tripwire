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
  const [payouts, setPayouts] = useState([]);
  const lastStatus = useRef(new Map());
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
        const mine = owner ? covers.filter((c) => c.owner.equals(owner)) : [];
        const fresh = [];
        for (const c of mine) {
          const key = c.address.toBase58();
          const before = lastStatus.current.get(key);
          if (before === 0 && c.status === 1) fresh.push(c);
          lastStatus.current.set(key, c.status);
        }
        if (fresh.length) setPayouts((p) => [...fresh, ...p]);
        setMyCovers(mine);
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

  const dismissPayout = (address) => setPayouts((p) => p.filter((c) => !c.address.equals(address)));
  return { protocol, prices, account, myCovers, allCovers, error, refresh, wallet, connection, payouts, dismissPayout };
}
