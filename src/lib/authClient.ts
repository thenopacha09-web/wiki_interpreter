import { AdminUserSummary, Term, User, UserRole } from "../types";

// Keep signed session bearer token strictly in JavaScript memory (never in localStorage)
let inMemoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function apiFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryAuthToken) {
    headers["Authorization"] = `Bearer ${inMemoryAuthToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallbackMessage =
      res.status === 403
        ? "Forbidden (403): Access denied or invalid administrator authorization."
        : `Request failed (${res.status})`;
    const err = new Error(data.error || fallbackMessage) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data.code;
    throw err;
  }

  return data as T;
}

export interface BootstrapStatus {
  hasAdmin: boolean;
  totalUsers: number;
}

export async function fetchBootstrapStatus(): Promise<BootstrapStatus> {
  return apiFetch<BootstrapStatus>("/api/auth/bootstrap-status", { method: "GET" });
}

export async function fetchCurrentSession(): Promise<{ user: User | null }> {
  try {
    const res = await apiFetch<{ user: User | null; token?: string }>("/api/auth/me", { method: "GET" });
    if (res.token) {
      setInMemoryAuthToken(res.token);
    } else if (!res.user) {
      setInMemoryAuthToken(null);
    }
    return { user: res.user };
  } catch {
    return { user: null };
  }
}

export async function loginWithPassword(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const res = await apiFetch<{ user: User; token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setInMemoryAuthToken(res.token);
  return res;
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
  bootstrapSecret?: string;
  certTitle?: string;
  primaryDomain?: string;
}): Promise<{ user: User; token: string }> {
  const res = await apiFetch<{ user: User; token: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setInMemoryAuthToken(res.token);
  return res;
}

export interface AiTermBreakdown {
  termEng?: string;
  termSpa?: string;
  altTranslations?: string[];
  partOfSpeech?: string;
  definition?: string;
  contextSentenceEng?: string;
  contextSentenceSpa?: string;
  culturalNotes?: string;
  regionalTags?: string[];
}

export async function requestAiTranslation(payload: {
  text: string;
  domain: string;
  sourceLang: string;
  targetLang: string;
}): Promise<{ result: AiTermBreakdown; source: string }> {
  return apiFetch("/api/gemini/translate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function requestAiSpeech(payload: {
  text: string;
  voiceName: string;
}): Promise<{ audio?: string }> {
  return apiFetch("/api/gemini/tts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutSession(): Promise<void> {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } catch {
    // ignore network errors on logout
  } finally {
    setInMemoryAuthToken(null);
  }
}

export async function updateMyProfile(payload: {
  name: string;
  email: string;
  certTitle: string;
  primaryDomain: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<{ user: User; token?: string }> {
  const res = await apiFetch<{ user: User; token?: string }>("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  if (res.token) {
    setInMemoryAuthToken(res.token);
  }
  return res;
}

// ==================== ADMIN USER & ROLE MANAGEMENT ====================

export async function fetchAdminUsers(): Promise<{ users: AdminUserSummary[] }> {
  return apiFetch<{ users: AdminUserSummary[] }>("/api/admin/users", {
    method: "GET",
  });
}

export async function updateUserRoleByAdmin(
  userId: string,
  role: UserRole
): Promise<{ user: AdminUserSummary }> {
  return apiFetch<{ user: AdminUserSummary }>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function deleteUserByAdmin(userId: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

// ==================== SHARED TEAM GLOSSARY SNAPSHOT ====================

export async function fetchSharedGlossary(): Promise<{
  terms: Term[] | null;
  updatedAt: string | null;
  updatedBy: string | null;
}> {
  try {
    return await apiFetch("/api/glossary", { method: "GET" });
  } catch {
    return { terms: null, updatedAt: null, updatedBy: null };
  }
}

export async function publishSharedGlossary(
  terms: Term[]
): Promise<{ ok: boolean; count: number; updatedAt: string }> {
  const sharedTerms = terms.map(({ isFavorite: _favorite, isQuickPinned: _pinned, ...term }) => term);
  return apiFetch("/api/glossary", {
    method: "PUT",
    body: JSON.stringify({ terms: sharedTerms }),
  });
}

export async function fetchGlossaryTerms(): Promise<Term[]> {
  const response = await apiFetch<{ terms: Term[] }>("/api/terms", { method: "GET" });
  return response.terms;
}

export async function saveGlossaryTerm(term: Term): Promise<{ ok: boolean }> {
  const { isFavorite: _favorite, isQuickPinned: _pinned, ...sharedTerm } = term;
  return apiFetch(`/api/terms/${encodeURIComponent(term.id)}`, {
    method: "PUT",
    body: JSON.stringify(sharedTerm),
  });
}

export async function saveGlossaryTerms(
  terms: Term[]
): Promise<{ ok: boolean; count: number; updatedAt: string }> {
  const sharedTerms = terms.map(({ isFavorite: _favorite, isQuickPinned: _pinned, ...term }) => term);
  return apiFetch("/api/terms", {
    method: "PUT",
    body: JSON.stringify({ terms: sharedTerms }),
  });
}

export async function deleteGlossaryTerm(id: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/terms/${encodeURIComponent(id)}`, { method: "DELETE" });
}
