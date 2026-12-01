export interface SiteInfo {
  key: string;
  name: string;
  label: string;
  host: string;
  accent: string;
  kind: string;
}

export type PostStatus = "draft" | "published" | "archived";

export interface PostSummary {
  id: number;
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  tags: string[];
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface PostDetail extends PostSummary {
  bodyMd: string;
  bodyHtml: string;
  toc: TocItem[];
  coverKey: string | null;
  createdAt: string;
}

export interface PostPayload {
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  bodyMd: string;
  tags: string[];
  status: PostStatus;
  coverKey: string | null;
  publishedAt: string | null;
}

export interface MediaItem {
  id: number;
  key: string;
  filename: string;
  mime: string;
  size: number;
  alt: string;
  createdAt: string;
  url: string;
}

export interface BlockItem {
  id: number;
  slug: string;
  name: string;
  summary: string;
  tags: string[];
  status: string;
  demoKey: string;
  updatedAt: string;
}

export interface Stats {
  posts: { total: number; published: number; draft: number };
  blocks: number;
  media: number;
}

export interface AuditEntry {
  id: number;
  actor: string;
  action: string;
  target: string;
  detailJson: string;
  createdAt: string;
}

export interface AuditQuery {
  limit?: number;
  offset?: number;
  action?: string;
  q?: string;
  from?: string;
  to?: string;
}

export interface AuditResult {
  entries: AuditEntry[];
  total: number;
}

export interface Identity {
  email: string;
  source: "access" | "dev" | "github";
}

export interface PreviewResult {
  html: string;
  toc: TocItem[];
  readingMinutes: number;
  plainText: string;
}

const DEV_EMAIL_KEY = "meark.dev.email";

export const getDevEmail = (): string => {
  try {
    return localStorage.getItem(DEV_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
};

export const setDevEmail = (email: string): void => {
  localStorage.setItem(DEV_EMAIL_KEY, email);
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("x-meark-request", "admin");

  const devEmail = getDevEmail();
  if (devEmail) headers.set("x-meark-dev-email", devEmail);

  const isJsonBody = init.body !== undefined && !(init.body instanceof FormData);
  if (isJsonBody) headers.set("content-type", "application/json");

  const response = await fetch(path, { ...init, headers });

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
        ? data.error
        : `请求失败（${response.status}）`;
    throw new ApiError(response.status, message, data);
  }

  return data as T;
}

export interface ProfileEntry {
  section: string;
  key: string;
  label: string;
  value: Record<string, unknown>;
  sortOrder: number;
  visible: boolean;
}

export const api = {
  me: () => request<Identity>("/api/me"),
  sites: () => request<{ sites: SiteInfo[] }>("/api/sites").then((r) => r.sites),
  stats: () => request<{ stats: Stats }>("/api/stats").then((r) => r.stats),
  audit: (params: AuditQuery = {}) => {
    const query = new URLSearchParams();
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));
    if (params.action) query.set("action", params.action);
    if (params.q) query.set("q", params.q);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    const suffix = query.toString();
    return request<AuditResult>(`/api/audit${suffix ? `?${suffix}` : ""}`);
  },

  posts: (params: { site?: string; status?: string; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.site) query.set("site", params.site);
    if (params.status) query.set("status", params.status);
    if (params.q) query.set("q", params.q);
    const suffix = query.toString();
    return request<{ posts: PostSummary[] }>(`/api/posts${suffix ? `?${suffix}` : ""}`).then(
      (r) => r.posts,
    );
  },
  post: (id: number) => request<{ post: PostDetail }>(`/api/posts/${id}`).then((r) => r.post),
  createPost: (payload: PostPayload) =>
    request<{ id: number }>("/api/posts", { method: "POST", body: JSON.stringify(payload) }),
  updatePost: (id: number, payload: PostPayload) =>
    request<{ ok: true }>(`/api/posts/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deletePost: (id: number) => request<{ ok: true }>(`/api/posts/${id}`, { method: "DELETE" }),
  preview: (markdown: string) =>
    request<PreviewResult>("/api/preview", {
      method: "POST",
      body: JSON.stringify({ markdown }),
    }),

  media: () => request<{ media: MediaItem[] }>("/api/media").then((r) => r.media),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ key: string; url: string }>("/api/media", { method: "POST", body: form });
  },
  deleteMedia: (id: number) => request<{ ok: true }>(`/api/media/${id}`, { method: "DELETE" }),

  profile: (site = "web") =>
    request<{ site: string; entries: ProfileEntry[] }>(`/api/profile?site=${site}`).then(
      (r) => r.entries,
    ),
  saveProfile: (site: string, entries: ProfileEntry[]) =>
    request<{ ok: true; updated: number }>("/api/profile", {
      method: "PUT",
      body: JSON.stringify({ site, entries }),
    }),

  settings: (site: string) =>
    request<{ site: string; values: Record<string, unknown> }>(`/api/settings?site=${site}`),
  saveSettings: (site: string, values: Record<string, unknown>) =>
    request<{ ok: true }>("/api/settings", {
      method: "PUT",
      body: JSON.stringify({ site, values }),
    }),

  blocks: (site = "blocks") =>
    request<{ blocks: BlockItem[] }>(`/api/blocks?site=${site}`).then((r) => r.blocks),
  setBlockStatus: (id: number, status: string) =>
    request<{ ok: true }>(`/api/blocks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};
