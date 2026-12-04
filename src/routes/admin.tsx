import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  GitBranch,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  DEFAULT_GITHUB_BRANCH,
  DEFAULT_GITHUB_OWNER,
  DEFAULT_GITHUB_REPO,
  estimateReadMinutes,
  fetchAllBlogsBase,
  loadAdminBlogs,
  saveAdminBlogs,
  slugify,
  verifyGitHubAccess,
  writeLocalAdminBlogs,
  type BlogPost,
} from "@/lib/blogs";
import { ArticleBody } from "@/routes/blogs";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Blog Admin | Shareek" }],
  }),
  component: AdminPage,
});

// SHA-256 digest of "username:password"
const ADMIN_CRED_SHA256 = "1545e11e3e4d02b4e7fddea86bcd3095e7410e6c3cb3ef5a2a2082a6904b419e";
const SESSION_KEY = "shareek.admin.session";
const TOKEN_KEY = "shareek.admin.ghToken";
const REPO_CFG_KEY = "shareek.admin.repoCfg";

const BLOG_CATEGORIES = ["Reflections", "Fiqh & Prayer", "Quran", "Updates", "Sunnah"] as const;

async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Minimal pure-JS SHA-256 fallback for insecure local HTTP previews
  const rightRotate = (v: number, a: number) => (v >>> a) | (v << (32 - a));
  const maxWord = Math.pow(2, 32);
  const words: number[] = [];
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);
  view.setUint32(padded.length - 8, Math.floor(bitLen / maxWord), false);
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  for (let i = 0; i < padded.length; i += 64) {
    for (let j = 0; j < 16; j++) words[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = rightRotate(words[j - 15]!, 7) ^ rightRotate(words[j - 15]!, 18) ^ (words[j - 15]! >>> 3);
      const s1 = rightRotate(words[j - 2]!, 17) ^ rightRotate(words[j - 2]!, 19) ^ (words[j - 2]! >>> 10);
      words[j] = (words[j - 16]! + s0 + words[j - 7]! + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h as [number, number, number, number, number, number, number, number];
    for (let j = 0; j < 64; j++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + k[j]! + words[j]!) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    h[0] = (h[0]! + a) | 0; h[1] = (h[1]! + b) | 0; h[2] = (h[2]! + c) | 0; h[3] = (h[3]! + d) | 0;
    h[4] = (h[4]! + e) | 0; h[5] = (h[5]! + f) | 0; h[6] = (h[6]! + g) | 0; h[7] = (h[7]! + hh) | 0;
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

function AdminPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  // GitHub Auto-Sync optional token state
  const [showGhSetup, setShowGhSetup] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const [owner, setOwner] = useState(DEFAULT_GITHUB_OWNER);
  const [repo, setRepo] = useState(DEFAULT_GITHUB_REPO);
  const [branch, setBranch] = useState(DEFAULT_GITHUB_BRANCH);
  const [activeToken, setActiveToken] = useState<string>("");
  const [ghUser, setGhUser] = useState<string | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghConnecting, setGhConnecting] = useState(false);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [sha, setSha] = useState<string | null>(null);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; url?: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedSession =
        localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      if (savedSession === "nafihcc") {
        setSignedInUser("nafihcc");
      }

      const cfgRaw = localStorage.getItem(REPO_CFG_KEY);
      const cfg = cfgRaw ? (JSON.parse(cfgRaw) as { owner?: string; repo?: string; branch?: string }) : {};
      if (cfg.owner) setOwner(cfg.owner);
      if (cfg.repo) setRepo(cfg.repo);
      if (cfg.branch) setBranch(cfg.branch);

      const savedToken = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
      if (savedToken) {
        setTokenInput(savedToken);
        void connectGitHub(savedToken, cfg);
      } else {
        void fetchAllBlogsBase().then(setPosts);
      }
    } catch {
      void fetchAllBlogsBase().then(setPosts);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const digest = await sha256Hex(`${username.trim()}:${password}`);
    if (digest !== ADMIN_CRED_SHA256) {
      setLoginError("Incorrect username or password.");
      return;
    }
    setSignedInUser("nafihcc");
    setPassword("");
    try {
      if (rememberMe) localStorage.setItem(SESSION_KEY, "nafihcc");
      else sessionStorage.setItem(SESSION_KEY, "nafihcc");
    } catch {
      /* ignore */
    }
    if (!activeToken) {
      const list = await fetchAllBlogsBase();
      setPosts(list);
    }
  };

  const connectGitHub = async (
    tok: string,
    cfgOverride?: { owner?: string; repo?: string; branch?: string },
  ) => {
    const o = (cfgOverride?.owner ?? owner).trim();
    const r = (cfgOverride?.repo ?? repo).trim();
    const b = (cfgOverride?.branch ?? branch).trim();
    if (!tok.trim()) return;

    setGhConnecting(true);
    setGhError(null);
    try {
      const info = await verifyGitHubAccess(tok.trim(), o, r);
      if (!info.canPush) {
        throw new Error(`Signed in as ${info.login}, but token lacks write permission to ${o}/${r}.`);
      }
      const loaded = await loadAdminBlogs(tok.trim(), o, r, b);
      setActiveToken(tok.trim());
      setGhUser(info.login);
      setPosts(loaded.posts);
      setSha(loaded.sha);
      setShowGhSetup(false);
      try {
        localStorage.setItem(REPO_CFG_KEY, JSON.stringify({ owner: o, repo: r, branch: b }));
        localStorage.setItem(TOKEN_KEY, tok.trim());
      } catch {
        /* ignore */
      }
    } catch (err) {
      setGhError(err instanceof Error ? err.message : "Could not connect GitHub.");
    } finally {
      setGhConnecting(false);
    }
  };

  const handleSignOut = () => {
    setSignedInUser(null);
    setEditing(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  };

  const disconnectGitHub = () => {
    setActiveToken("");
    setGhUser(null);
    setTokenInput("");
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  };

  const startNewPost = () => {
    const nowIso = new Date().toISOString();
    setEditing({
      id: `post-${Date.now()}`,
      slug: "",
      title: "",
      category: "Reflections",
      excerpt: "",
      content: "",
      coverImage: "",
      published: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      readMinutes: 1,
    });
    setPreviewMode(false);
    setStatusMsg(null);
    setSaveError(null);
  };

  const persistPosts = async (nextPosts: BlogPost[], commitMsg: string) => {
    setSaving(true);
    setSaveError(null);
    setStatusMsg(null);

    // Always save locally so the post is live immediately on this device
    writeLocalAdminBlogs(nextPosts);
    setPosts(nextPosts);

    if (activeToken) {
      try {
        const res = await saveAdminBlogs(
          activeToken,
          nextPosts,
          sha,
          commitMsg,
          owner.trim(),
          repo.trim(),
          branch.trim(),
        );
        setSha(res.newSha);
        setStatusMsg({
          text: "Published to GitHub! Live for all website and APK users.",
          url: res.commitUrl,
        });
      } catch (err) {
        setSaveError(
          `Saved locally on this device, but GitHub push failed: ${
            err instanceof Error ? err.message : "Unknown error"
          }`,
        );
      }
    } else {
      setStatusMsg({
        text: "Saved & published on this device! Connect GitHub Sync above to publish to all worldwide users.",
      });
    }
    setSaving(false);
  };

  const handleSaveEditing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim() || !editing.content.trim()) return;

    const prepared: BlogPost = {
      ...editing,
      slug: editing.slug.trim() || slugify(editing.title),
      excerpt:
        editing.excerpt.trim() ||
        editing.content.replace(/[#>*`]/g, "").trim().slice(0, 150) + "…",
      updatedAt: new Date().toISOString(),
      readMinutes: estimateReadMinutes(editing.content),
    };

    const exists = posts.some((p) => p.id === prepared.id);
    const nextPosts = exists
      ? posts.map((p) => (p.id === prepared.id ? prepared : p))
      : [prepared, ...posts];

    await persistPosts(nextPosts, `${exists ? "Update" : "Publish"} blog: ${prepared.title}`);
    setEditing(null);
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    const nextPosts = posts.filter((p) => p.id !== post.id);
    await persistPosts(nextPosts, `Delete blog: ${post.title}`);
  };

  const handleTogglePublished = async (post: BlogPost) => {
    const nextPosts = posts.map((p) =>
      p.id === post.id ? { ...p, published: !p.published, updatedAt: new Date().toISOString() } : p,
    );
    await persistPosts(
      nextPosts,
      `${post.published ? "Unpublish" : "Publish"} blog: ${post.title}`,
    );
  };

  const downloadJsonBackup = () => {
    const blob = new Blob([JSON.stringify(posts, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "blogs.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!signedInUser) {
    return (
      <main className="max-w-md mx-auto px-4 sm:px-6 pt-10 pb-20">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="size-12 rounded-2xl bg-brand/12 text-brand grid place-items-center mb-4">
            <Lock className="size-5" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
            Shareek Studio
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-deep font-display">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
            Sign in with your administrator username and password to write, edit, and manage blog articles.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-deep">Username</label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-sm text-deep outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-deep">Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-sm text-deep outline-none focus:border-brand"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Stay signed in on this device</span>
            </label>

            {loginError && <p className="text-xs text-destructive font-medium">{loginError}</p>}

            <button
              type="submit"
              className="menu-btn w-full py-3 rounded-2xl bg-brand text-primary-foreground text-sm font-semibold hover:bg-brand-soft cursor-pointer shadow-xs"
            >
              Sign in to Admin Studio
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-20">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
            Signed in as {signedInUser}
            {ghUser ? ` · GitHub synced (@${ghUser})` : " · Local Studio Mode"}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-deep font-display">Blog Studio</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGhSetup((v) => !v)}
            className={`menu-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              ghUser
                ? "bg-brand/10 border-brand/30 text-brand"
                : "bg-panel border-hairline text-deep hover:bg-mist"
            }`}
          >
            <GitBranch className="size-3.5" />
            <span>{ghUser ? "GitHub Connected" : "Connect GitHub Sync"}</span>
          </button>

          <button
            type="button"
            onClick={downloadJsonBackup}
            className="menu-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline bg-panel text-xs font-semibold text-deep hover:bg-mist cursor-pointer"
            title="Download blogs.json"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>

          {!editing && (
            <button
              type="button"
              onClick={startNewPost}
              className="menu-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft cursor-pointer"
            >
              <Plus className="size-4" />
              <span>New Article</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="menu-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline bg-panel text-xs font-semibold text-deep hover:bg-mist cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Optional GitHub Sync Setup Drawer */}
      {showGhSetup && (
        <section className="mb-6 glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-deep flex items-center gap-1.5">
                <KeyRound className="size-4 text-brand" />
                <span>GitHub Auto-Publish Setup</span>
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Optional: paste your GitHub Personal Access Token once on this device so articles you publish go live for all website & APK visitors automatically.
              </p>
            </div>
            {ghUser && (
              <button
                type="button"
                onClick={disconnectGitHub}
                className="text-xs font-semibold text-destructive hover:underline cursor-pointer"
              >
                Disconnect
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-4 gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="GitHub token (ghp_…)"
              className="sm:col-span-2 rounded-xl border border-input bg-surface px-3 py-2 text-xs font-mono text-deep outline-none focus:border-brand"
            />
            <input
              value={`${owner}/${repo}`}
              onChange={(e) => {
                const [o, r] = e.target.value.split("/");
                setOwner(o ?? "");
                setRepo(r ?? "");
              }}
              placeholder="owner/repo"
              className="rounded-xl border border-input bg-surface px-3 py-2 text-xs text-deep outline-none focus:border-brand"
            />
            <button
              type="button"
              disabled={ghConnecting || !tokenInput.trim()}
              onClick={() => void connectGitHub(tokenInput)}
              className="menu-btn px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
            >
              {ghConnecting ? "Connecting…" : "Save & Connect"}
            </button>
          </div>
          {ghError && <p className="text-xs text-destructive">{ghError}</p>}
        </section>
      )}

      {statusMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-brand/10 border border-brand/25 flex flex-wrap items-center justify-between gap-2 text-xs text-deep">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4 text-brand shrink-0" />
            {statusMsg.text}
          </span>
          {statusMsg.url && (
            <a
              href={statusMsg.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
            >
              View commit <ExternalLink className="size-3" />
            </a>
          )}
        </div>
      )}

      {saveError && (
        <div className="mb-5 p-4 rounded-2xl bg-destructive/10 border border-destructive/25 text-xs text-destructive">
          {saveError}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSaveEditing} className="glass-panel rounded-3xl p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
            <h2 className="text-lg font-semibold text-deep">
              {posts.some((p) => p.id === editing.id) ? "Edit Article" : "Write New Article"}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((v) => !v)}
                className="menu-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface text-xs font-semibold text-deep hover:bg-mist cursor-pointer"
              >
                <Eye className="size-3.5" />
                <span>{previewMode ? "Edit Markdown" : "Preview"}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3 py-1.5 rounded-xl border border-hairline text-xs font-semibold text-muted-foreground hover:text-deep cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="py-2">
              <p className="text-xs font-semibold text-brand">{editing.category}</p>
              <h1 className="text-3xl font-semibold text-deep font-display mt-1">
                {editing.title || "Untitled Article"}
              </h1>
              <div className="mt-5 pt-5 border-t border-hairline">
                <ArticleBody content={editing.content} />
              </div>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-deep">Title</label>
                  <input
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        title: e.target.value,
                        slug: editing.slug || slugify(e.target.value),
                      })
                    }
                    placeholder="Article headline…"
                    className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-sm text-deep outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-deep">Category</label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-input bg-surface px-3 py-2.5 text-sm text-deep outline-none focus:border-brand"
                  >
                    {BLOG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-deep">Slug</label>
                  <input
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-xs font-mono text-deep outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-deep">Cover Image URL (optional)</label>
                  <input
                    value={editing.coverImage ?? ""}
                    onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                    placeholder="https://…"
                    className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-xs text-deep outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-deep">Excerpt</label>
                <input
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  placeholder="Short 1–2 line summary shown on the Blogs page"
                  className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-sm text-deep outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-deep">
                  Content (Markdown · Arabic paragraphs automatically format RTL)
                </label>
                <textarea
                  required
                  rows={12}
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  placeholder={
                    "Write your article here...\n\n### Subheading\n\nUse **bold**, *italic*, - bullet lists, or > blockquotes."
                  }
                  className="mt-1 w-full rounded-2xl border border-input bg-surface p-4 text-sm text-deep outline-none focus:border-brand font-sans leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-deep cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                  />
                  <span>Published (visible on Blogs page)</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="menu-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <UploadCloud className="size-4 animate-pulse" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  <span>
                    {saving
                      ? "Saving…"
                      : activeToken
                        ? "Publish to GitHub"
                        : "Save & Publish"}
                  </span>
                </button>
              </div>
            </>
          )}
        </form>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      post.published
                        ? "bg-brand/12 text-brand"
                        : "bg-mist text-muted-foreground"
                    }`}
                  >
                    {post.published ? "Published" : "Draft"}
                  </span>
                  <span className="text-muted-foreground">{post.category}</span>
                  <span className="text-muted-foreground">
                    · {new Date(post.createdAt).toLocaleDateString("en-GB")}
                  </span>
                </div>
                <p className="mt-1 text-base font-semibold text-deep truncate">{post.title}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleTogglePublished(post)}
                  className="menu-btn px-3 py-1.5 rounded-xl border border-hairline text-xs font-semibold text-deep hover:bg-mist cursor-pointer"
                >
                  {post.published ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(post);
                    setPreviewMode(false);
                    setStatusMsg(null);
                  }}
                  className="menu-btn px-3 py-1.5 rounded-xl bg-brand/12 text-brand text-xs font-semibold hover:bg-brand/20 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(post)}
                  aria-label="Delete article"
                  className="menu-btn p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-mist cursor-pointer"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
