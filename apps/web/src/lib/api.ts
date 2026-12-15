const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export type Session = {
  token: string;
  user: { id: string; username: string; name: string; role: string };
};

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("ipuc-session");
  return raw ? JSON.parse(raw) : null;
}

export function setSession(session: Session | null) {
  if (!session) localStorage.removeItem("ipuc-session");
  else localStorage.setItem("ipuc-session", JSON.stringify(session));
}

export async function api<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, ...init } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data as T;
}
