export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  readMinutes: number;
}

export const DEFAULT_GITHUB_OWNER = "nafihcc";
export const DEFAULT_GITHUB_REPO = "shareek-v2";
export const DEFAULT_GITHUB_BRANCH = "main";
export const BLOGS_FILE_PATH = "public/content/blogs.json";

const BLOG_CACHE_KEY = "shareek.blogs.cache";
const BLOG_LOCAL_KEY = "shareek.blogs.local";
const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

export function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 72) || `post-${Date.now()}`
  );
}

export function readLocalAdminBlogs(): BlogPost[] | null {
  try {
    const raw = localStorage.getItem(BLOG_LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BlogPost[]) : null;
  } catch {
    return null;
  }
}

export function writeLocalAdminBlogs(posts: BlogPost[]): void {
  try {
    localStorage.setItem(BLOG_LOCAL_KEY, JSON.stringify(posts));
    localStorage.setItem(BLOG_CACHE_KEY, JSON.stringify(posts));
  } catch {
    /* ignore */
  }
}

export async function fetchAllBlogsBase(): Promise<BlogPost[]> {
  const rawUrl = `https://raw.githubusercontent.com/${DEFAULT_GITHUB_OWNER}/${DEFAULT_GITHUB_REPO}/${DEFAULT_GITHUB_BRANCH}/${BLOGS_FILE_PATH}?t=${Date.now()}`;
  const localUrl = `${BASE}/content/blogs.json`;

  const tryParse = async (url: string, timeoutMs: number): Promise<BlogPost[] | null> => {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) return null;
      const data = (await res.json()) as unknown;
      if (!Array.isArray(data)) return null;
      return data as BlogPost[];
    } catch {
      return null;
    }
  };

  // If admin edited locally on this device and hasn't synced to GitHub yet, show local draft overrides first
  const localOverride = readLocalAdminBlogs();

  const remote = await tryParse(rawUrl, 3800);
  if (remote) {
    try {
      localStorage.setItem(BLOG_CACHE_KEY, JSON.stringify(remote));
    } catch {
      /* ignore */
    }
    return localOverride ?? remote;
  }

  if (localOverride) return localOverride;

  const local = await tryParse(localUrl, 2500);
  if (local) return local;

  try {
    const cached = localStorage.getItem(BLOG_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as BlogPost[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* ignore */
  }

  return [];
}

export async function fetchPublishedBlogs(): Promise<BlogPost[]> {
  const all = await fetchAllBlogsBase();
  return all
    .filter((p) => p.published)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ── GitHub Contents API CMS helpers ──────────────────────────────────

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const cleaned = b64.replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function verifyGitHubAccess(
  token: string,
  owner = DEFAULT_GITHUB_OWNER,
  repo = DEFAULT_GITHUB_REPO,
): Promise<{ login: string; canPush: boolean }> {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
  };
  const userRes = await fetch("https://api.github.com/user", { headers });
  if (!userRes.ok) {
    throw new Error("Invalid GitHub token or expired credentials.");
  }
  const user = (await userRes.json()) as { login: string };

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  if (!repoRes.ok) {
    throw new Error(`Repository ${owner}/${repo} not found or inaccessible with this token.`);
  }
  const repoInfo = (await repoRes.json()) as { permissions?: { push?: boolean } };
  return {
    login: user.login,
    canPush: Boolean(repoInfo.permissions?.push ?? true),
  };
}

export async function loadAdminBlogs(
  token: string,
  owner = DEFAULT_GITHUB_OWNER,
  repo = DEFAULT_GITHUB_REPO,
  branch = DEFAULT_GITHUB_BRANCH,
): Promise<{ posts: BlogPost[]; sha: string | null }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${BLOGS_FILE_PATH}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (res.status === 404) {
    const base = await fetchAllBlogsBase();
    return { posts: base, sha: null };
  }

  if (!res.ok) {
    throw new Error(`Failed to load blogs from GitHub (${res.status}).`);
  }

  const data = (await res.json()) as { content?: string; sha?: string };
  const decoded = data.content ? fromBase64Utf8(data.content) : "[]";
  const parsed = JSON.parse(decoded) as BlogPost[];
  return {
    posts: Array.isArray(parsed) ? parsed : [],
    sha: data.sha ?? null,
  };
}

export async function saveAdminBlogs(
  token: string,
  posts: BlogPost[],
  sha: string | null,
  commitMessage: string,
  owner = DEFAULT_GITHUB_OWNER,
  repo = DEFAULT_GITHUB_REPO,
  branch = DEFAULT_GITHUB_BRANCH,
): Promise<{ newSha: string; commitUrl?: string }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${BLOGS_FILE_PATH}`;
  const formatted = JSON.stringify(posts, null, 2) + "\n";

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: toBase64Utf8(formatted),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message || `GitHub commit failed (${res.status}).`);
  }

  const result = (await res.json()) as {
    content?: { sha?: string };
    commit?: { html_url?: string };
  };

  try {
    localStorage.removeItem(BLOG_LOCAL_KEY);
    localStorage.setItem(BLOG_CACHE_KEY, JSON.stringify(posts));
  } catch {
    /* ignore */
  }

  return {
    newSha: result.content?.sha ?? "",
    commitUrl: result.commit?.html_url,
  };
}
