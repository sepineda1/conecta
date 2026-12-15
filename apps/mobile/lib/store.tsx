import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Counts, Role, SyncOp } from "@ipuc/shared/constants";
import { sumCounts } from "@ipuc/shared/constants";
import { api } from "./api";
import { newId } from "./id";

export type Session = {
  token: string;
  user: { id: string; username: string; name: string; role: Role };
};

export type Cult = {
  id: string;
  date: string;
  type: string;
  note: string;
  counts: Counts;
  total: number;
  version: number;
};

export type Friend = {
  id: string;
  name: string;
  phone: string;
  notes: string;
  refamId: string | null;
  version: number;
};

export type Refam = {
  id: string;
  name: string;
  code: string;
  leaderName: string;
  helpers: string;
  location: string;
  active: boolean;
  leaderUserId: string | null;
  friendIds: string[];
  version: number;
};

export type Visit = {
  id: string;
  cultId: string;
  friendId: string;
  version: number;
};

type Records = {
  cults: Cult[];
  friends: Friend[];
  refams: Refam[];
  visits: Visit[];
};

type Store = {
  session: Session | null;
  records: Records;
  queue: SyncOp[];
  online: boolean;
  syncing: boolean;
  status: string;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sync: () => Promise<void>;
  enqueue: (op: Omit<SyncOp, "op">) => void;
};

const Ctx = createContext<Store | null>(null);
const empty: Records = { cults: [], friends: [], refams: [], visits: [] };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [records, setRecords] = useState<Records>(empty);
  const [queue, setQueue] = useState<SyncOp[]>([]);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState("Listo");
  const [ready, setReady] = useState(false);
  const queueRef = useRef(queue);
  const recordsRef = useRef(records);
  const syncingRef = useRef(false);
  queueRef.current = queue;
  recordsRef.current = records;

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem("ipuc-session");
      if (raw) setSession(JSON.parse(raw));
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!session) return;
    const key = `ipuc-data:${session.user.username}`;
    (async () => {
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        setRecords(parsed.records || empty);
        setQueue(parsed.queue || []);
      }
    })();
  }, [session?.user.username]);

  useEffect(() => {
    if (!session || !ready) return;
    AsyncStorage.setItem(
      `ipuc-data:${session.user.username}`,
      JSON.stringify({ records, queue })
    );
  }, [records, queue, session, ready]);

  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      const isOnline = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      setOnline(isOnline);
      setStatus(
        isOnline
          ? `En línea · ${queueRef.current.length} pendientes`
          : "Sin internet · conserva registros"
      );
    });
  }, []);

  const sync = useCallback(async () => {
    if (!session || syncingRef.current || !online) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      let currentQueue = queueRef.current;
      if (currentQueue.length) {
        const result = await api<{
          accepted: string[];
          conflicts: { op: string }[];
        }>("/sync", {
          method: "POST",
          token: session.token,
          body: JSON.stringify({ operations: currentQueue.slice(0, 500) }),
        });
        currentQueue = currentQueue.filter(
          (op) => !result.accepted.includes(op.op)
        );
        setQueue(currentQueue);
        if (result.conflicts.length) {
          setStatus(`Revisar ${result.conflicts.length} conflictos`);
        }
      }
      const remote = await api<Records>("/records", { token: session.token });
      const pendingIds = new Set(currentQueue.map((q) => q.id));
      const local = recordsRef.current;
      setRecords({
        cults: [
          ...remote.cults.filter((c) => !pendingIds.has(c.id)),
          ...local.cults.filter((c) => pendingIds.has(c.id)),
        ],
        friends: [
          ...remote.friends.filter((c) => !pendingIds.has(c.id)),
          ...local.friends.filter((c) => pendingIds.has(c.id)),
        ],
        refams: [
          ...remote.refams.filter((c) => !pendingIds.has(c.id)),
          ...local.refams.filter((c) => pendingIds.has(c.id)),
        ],
        visits: [
          ...remote.visits.filter((c) => !pendingIds.has(c.id)),
          ...local.visits.filter((c) => pendingIds.has(c.id)),
        ],
      });
      setStatus(`En línea · ${currentQueue.length} pendientes`);
    } catch (e) {
      setStatus(
        e instanceof Error ? `Sin sincronizar: ${e.message}` : "Sin sincronizar"
      );
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [session, online]);

  useEffect(() => {
    if (!session || !online) return;
    sync();
    const t = setInterval(() => {
      sync();
    }, 30000);
    return () => clearInterval(t);
  }, [session, online, sync]);

  const enqueue = useCallback((op: Omit<SyncOp, "op">) => {
    const full: SyncOp = { ...op, op: newId() };
    setQueue((q) => [...q, full]);
    setRecords((r) => {
      if (op.entity === "cult") {
        const data = op.data as {
          date: string;
          type: string;
          note?: string;
          counts: Counts;
        };
        const cult: Cult = {
          id: op.id,
          date: data.date,
          type: data.type,
          note: data.note || "",
          counts: data.counts,
          total: sumCounts(data.counts),
          version: op.version + 1,
        };
        return { ...r, cults: [...r.cults.filter((c) => c.id !== op.id), cult] };
      }
      if (op.entity === "friend") {
        const data = op.data as Friend;
        return {
          ...r,
          friends: [
            ...r.friends.filter((c) => c.id !== op.id),
            { ...data, id: op.id, version: op.version + 1 },
          ],
        };
      }
      if (op.entity === "refam") {
        const data = op.data as Refam;
        return {
          ...r,
          refams: [
            ...r.refams.filter((c) => c.id !== op.id),
            {
              ...data,
              id: op.id,
              friendIds: data.friendIds || [],
              version: op.version + 1,
            },
          ],
        };
      }
      if (op.entity === "visit") {
        const data = op.data as Visit;
        return {
          ...r,
          visits: [
            ...r.visits.filter((c) => c.id !== op.id),
            { ...data, id: op.id, version: op.version + 1 },
          ],
        };
      }
      return r;
    });
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data = await api<Session>("/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    await AsyncStorage.setItem("ipuc-session", JSON.stringify(data));
    setSession(data);
  }, []);

  const logout = useCallback(async () => {
    if (queueRef.current.length) {
      throw new Error("Sincroniza los cambios pendientes antes de salir");
    }
    await AsyncStorage.removeItem("ipuc-session");
    setSession(null);
    setRecords(empty);
    setQueue([]);
  }, []);

  const value = useMemo(
    () => ({
      session,
      records,
      queue,
      online,
      syncing,
      status,
      login,
      logout,
      sync,
      enqueue,
    }),
    [session, records, queue, online, syncing, status, login, logout, sync, enqueue]
  );

  if (!ready) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("StoreProvider requerido");
  return ctx;
}
