import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  KeyRound,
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
  loadAdminBlogs,
  saveAdminBlogs,
  slugify,
  verifyGitHubAccess,
  type BlogPost,
} from "@/lib/blogs";
import { ArticleBody } from "@/routes/blogs";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Blog Admin | Shareek" }],
  }),
  component: AdminPage,
});

const TOKEN_KEY = "shareek.admin.ghToken";
const REPO_CFG_KEY = "shareek.admin.repoCfg";

const BLOG_CATEGORIES = ["Reflections", "Fiqh & Prayer", "Quran", "Updates", "Sunnah"] as const;

function AdminPage() {
  const [tokenInput, setTokenInput] = useState("");
  const [owner, setOwner] = useState(DEFAULT_GITHUB_OWNER);
  const [repo, setRepo] = useState(DEFAULT_GITHUB_REPO);
  const [branch, setBranch] = useState(DEFAULT_GITHUB_BRANCH);
  const [rememberToken, setRememberToken] = useState(true);

  const [authedUser, setAuthedUser] = useState<string | null>(null);
  const [activeToken, setActiveToken] = useState<string>("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [sha, setSha] = useState<string | null>(null);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; url?: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const cfgRaw = localStorage.getItem(REPO_CFG_KEY);
      if (cfgRaw) {
        const cfg = JSON.parse(cfgRaw) as { owner?: string; repo?: string; branch?: string };
        if (cfg.owner) setOwner(cfg.owner);
        if (cfg.repo) setRepo(cfg.repo);
        if (cfg.branch) setBranch(cfg.branch);
      }
      const savedToken = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
      if (savedToken) {
        setTokenInput(savedToken);
        void signInWithToken(savedToken, cfgRaw ? JSON.parse(cfgRaw) : {});
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithToken = async (
    tok: string,
    cfgOverride?: { owner?: string; repo?: string; branch?: string },
  ) => {
    const o = cfgOverride?.owner ?? owner;
    const r = cfgOverride?.repo ?? repo;
    const b = cfgOverride?.branch ?? branch;

    setAuthLoading(true);
    setAuthError(null);
    try {
      const info = await verifyGitHubAccess(tok.trim(), o.trim(), r.trim());
      if (!info.canPush) {
        throw new Error(`Signed in as ${info.login}, but token lacks write permission to ${o}/${r}.`);
      }
      const loaded = await loadAdminBlogs(tok.trim(), o.trim(), r.trim(), b.trim());
      setAuthedUser(info.login);
      setActiveToken(tok.trim());
      setPosts(loaded.posts);
      setSha(loaded.sha);

      try {
        localStorage.setItem(REPO_CFG_KEY, JSON.stringify({ owner: o, repo: r, branch: b }));
        if (rememberToken) {
          localStorage.setItem(TOKEN_KEY, tok.trim());
        } else {
          sessionStorage.setItem(TOKEN_KEY, tok.trim());
        }
      } catch {
        /* ignore */
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    setAuthedUser(null);
    setActiveToken("");
    setTokenInput("");
    setEditing(null);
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

  const commitAllPosts = async (nextPosts: BlogPost[], commitMsg: string) => {
    setSaving(true);
    setSaveError(null);
    setStatusMsg(null);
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
      setPosts(nextPosts);
      setSha(res.newSha);
      setStatusMsg({
        text: "Published to GitHub! Visitors and app users will see the update immediately.",
        url: res.commitUrl,
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to publish to GitHub.");
    } finally {
      setSaving(false);
    }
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

    await commitAllPosts(nextPosts, `${exists ? "Update" : "Publish"} blog: ${prepared.title}`);
    setEditing(null);
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    const nextPosts = posts.filter((p) => p.id !== post.id);
    await commitAllPosts(nextPosts, `Delete blog: ${post.title}`);
  };

  const handleTogglePublished = async (post: BlogPost) => {
    const nextPosts = posts.map((p) =>
      p.id === post.id ? { ...p, published: !p.published, updatedAt: new Date().toISOString() } : p,
    );
    await commitAllPosts(
      nextPosts,
      `${post.published ? "Unpublish" : "Publish"} blog: ${post.title}`,
    );
  };

  if (!authedUser) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 pt-10 pb-20">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="size-11 rounded-2xl bg-brand/10 text-brand grid place-items-center mb-4">
            <KeyRound className="size-5" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            GitHub-Backed CMS
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-deep font-display">
            Blog Admin Sign In
          </h1>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            Sign in with your GitHub Personal Access Token (with{" "}
            <code className="px-1 py-0.5 rounded bg-mist font-mono">repo</code> or{" "}
            <code className="px-1 py-0.5 rounded bg-mist font-mono">contents:write</code> scope)
            to publish articles directly to your repository without needing a separate server.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void signInWithToken(tokenInput);
            }}
            className="mt-5 space-y-3.5"
          >
            <div>
              <label className="text-xs font-semibold text-deep">GitHub Personal Access Token</label>
              <input
                type="password"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="ghp_… or github_pat_…"
                className="mt-1 w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-sm text-deep outline-none focus:border-brand font-mono"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground">Owner</label>
                <input
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-surface px-3 py-2 text-xs text-deep outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground">Repo</label>
                <input
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-surface px-3 py-2 text-xs text-deep outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground">Branch</label>
                <input
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-input bg-surface px-3 py-2 text-xs text-deep outline-none focus:border-brand"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={rememberToken}
                onChange={(e) => setRememberToken(e.target.checked)}
                className="rounded"
              />
              <span>Remember token on this device</span>
            </label>

            {authError && <p className="text-xs text-destructive">{authError}</p>}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-2xl bg-brand text-primary-foreground text-sm font-semibold hover:bg-brand-soft transition disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? "Verifying access…" : "Sign in to Blog Admin"}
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
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Signed in as @{authedUser} · {owner}/{repo}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-deep font-display">Blog Studio</h1>
        </div>

        <div className="flex items-center gap-2">
          {!editing && (
            <button
              type="button"
              onClick={startNewPost}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft transition cursor-pointer"
            >
              <Plus className="size-4" />
              <span>New Article</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-panel text-xs font-semibold text-deep hover:bg-mist transition cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface text-xs font-semibold text-deep hover:bg-mist cursor-pointer"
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
                  Content (Markdown · Arabic lines render RTL automatically)
                </label>
                <textarea
                  required
                  rows={12}
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  placeholder={"Write your article here...\n\n### Subheading\n\nUse **bold**, *italic*, - bullet lists, or > blockquotes."}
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft transition disabled:opacity-60 cursor-pointer"
                >
                  {saving ? <UploadCloud className="size-4 animate-pulse" /> : <Save className="size-4" />}
                  <span>{saving ? "Publishing to GitHub…" : "Publish to GitHub"}</span>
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
                        ? "bg-brand/10 text-brand"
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
                  className="px-3 py-1.5 rounded-xl border border-hairline text-xs font-semibold text-deep hover:bg-mist transition cursor-pointer"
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
                  className="px-3 py-1.5 rounded-xl bg-brand/10 text-brand text-xs font-semibold hover:bg-brand/20 transition cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(post)}
                  aria-label="Delete article"
                  className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-mist transition cursor-pointer"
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
