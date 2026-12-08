import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Calendar, Clock, FileText, PenSquare, Search } from "lucide-react";
import { fetchPublishedBlogs, type BlogPost } from "@/lib/blogs";

export const Route = createFileRoute("/blogs")({
  head: () => ({
    meta: [
      { title: "Blogs & Reflections | Shareek" },
      {
        name: "description",
        content: "Articles, reflections, and updates from Shareek.",
      },
    ],
  }),
  component: BlogsPage,
});

function renderInline(text: string): React.ReactNode[] {
  // Simple safe inline formatting for **bold**, *italic*, `code`
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-mist text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function ArticleBody({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);
  return (
    <div className="space-y-4 text-base leading-relaxed text-deep/90">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={idx} className="text-xl font-semibold text-deep font-display pt-3">
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h2 key={idx} className="text-2xl font-semibold text-deep font-display pt-4">
              {trimmed.slice(3)}
            </h2>
          );
        }
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-brand pl-4 py-1 text-deep/80 italic bg-surface rounded-r-xl"
            >
              {renderInline(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith("- ")) {
          const items = trimmed.split("\n").map((l) => l.replace(/^-\s+/, ""));
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5">
              {items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        // Detect predominantly Arabic block for proper RTL rendering
        const arabicChars = (trimmed.match(/[\u0600-\u06FF]/g) ?? []).length;
        if (arabicChars > trimmed.length * 0.4) {
          return (
            <p
              key={idx}
              lang="ar"
              dir="rtl"
              className="font-arabic text-2xl sm:text-3xl leading-[2.1] text-right text-deep py-2"
            >
              {trimmed}
            </p>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

function BlogsPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchPublishedBlogs()
      .then((list) => setPosts(list))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set(posts.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    });
  }, [posts, category, query]);

  if (activePost) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-16">
        <button
          type="button"
          onClick={() => setActivePost(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer mb-6"
        >
          <ArrowLeft className="size-4" />
          <span>Back to all articles</span>
        </button>

        <article className="glass-panel rounded-3xl p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-3">
            <span className="px-2.5 py-0.5 rounded-full bg-brand/10 text-brand font-semibold">
              {activePost.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="size-3.5" />
              {new Date(activePost.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {activePost.readMinutes} min read
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold text-deep font-display leading-tight">
            {activePost.title}
          </h1>

          {activePost.coverImage && (
            <img
              src={activePost.coverImage}
              alt={activePost.title}
              className="mt-6 w-full max-h-80 object-cover rounded-2xl border border-hairline"
            />
          )}

          <div className="mt-6 pt-6 border-t border-hairline">
            <ArticleBody content={activePost.content} />
          </div>
        </article>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <header className="border-b border-hairline pb-6 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Journal · مقالات
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
            Articles & Reflections
          </h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-xl">
            Notes on prayer timing, Sunnah practices, and Shareek updates.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-panel text-xs font-semibold text-deep hover:border-brand/40 transition"
        >
          <PenSquare className="size-3.5 text-brand" />
          <span>Admin Editor</span>
        </Link>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                category === c
                  ? "bg-brand text-primary-foreground border-brand"
                  : "bg-panel border-hairline text-deep hover:bg-mist"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search articles…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-input bg-panel pl-9 pr-3 py-2 text-sm sm:text-xs text-deep outline-none focus:border-brand"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground py-12 text-center">Loading articles…</p>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <FileText className="size-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm font-semibold text-deep">No articles published yet.</p>
          <p className="text-xs text-muted-foreground mt-1">
            Publish your first article from the Admin page.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setActivePost(post)}
              className="glass-panel rounded-3xl p-6 text-left hover:border-brand/40 transition flex flex-col justify-between cursor-pointer"
            >
              <div>
                {post.coverImage && (
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-44 object-cover rounded-2xl mb-4 border border-hairline"
                  />
                )}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="px-2.5 py-0.5 rounded-full bg-brand/10 text-brand font-semibold">
                    {post.category}
                  </span>
                  <span>·</span>
                  <span>{post.readMinutes} min read</span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-deep font-display leading-snug">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-hairline flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {new Date(post.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="font-semibold text-brand">Read article →</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
