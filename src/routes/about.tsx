import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Check, Copy, Heart, MessageCircle, QrCode, Smartphone } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Mohammed Nafih C C | Shareek" },
      { name: "description", content: "About Shareek and its creator Mohammed Nafih C C." },
    ],
  }),
  component: AboutPage,
});

const UPI_ID = "nafihcc1234-2@okcici";
const UPI_PAYEE_NAME = "Mohammed Nafih C C";
const UPI_URI = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_PAYEE_NAME)}&tn=${encodeURIComponent("Shareek Support")}&cu=INR`;
const UPI_QR_URL = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&color=181a1b&bgcolor=ffffff&data=${encodeURIComponent(UPI_URI)}`;

function AboutPage() {
  const [showSupport, setShowSupport] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-16 space-y-8">
      <section className="glass-panel rounded-3xl p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          About Shareek
        </p>
        <h1 className="mt-2 text-3xl sm:text-5xl font-semibold text-deep font-display leading-tight">
          Mohammed Nafih C C
        </h1>
        <div className="mt-5 w-14 h-px bg-gold" />
        <p className="mt-5 text-base leading-relaxed text-muted-foreground max-w-2xl">
          Shareek (شَرِيك) is built to be a quiet, fast, ad-free companion for daily Salah, reading the Noble Quran, authentic Hisn al-Muslim supplications, finding the Qibla, and staying mindful of prayer times.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href="https://wa.me/919048291729"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-brand text-primary-foreground px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-brand-soft transition"
          >
            <MessageCircle className="size-4" />
            <span>Message on WhatsApp</span>
            <ArrowUpRight className="size-4" />
          </a>

          <button
            type="button"
            onClick={() => setShowSupport((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-surface text-sm font-semibold text-deep hover:bg-mist transition cursor-pointer"
          >
            <Heart className="size-4 text-brand" />
            <span>{showSupport ? "Hide Support Details" : "Support Project (Optional)"}</span>
          </button>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">+91 90482 91729</p>
      </section>

      {showSupport && (
        <section className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
          <div className="p-3 rounded-2xl bg-white border border-hairline shrink-0">
            <img
              src={UPI_QR_URL}
              alt={`UPI QR for ${UPI_ID}`}
              className="size-40 object-contain"
            />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Sadaqah Jariyah · Optional Support
            </p>
            <h2 className="mt-1 text-xl font-semibold text-deep font-display">
              Keep Shareek Ad-Free
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
              Shareek is completely free with zero ads. If you wish to support hosting or development via UPI:
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-hairline">
              <span className="text-xs font-mono font-semibold text-deep truncate select-all">
                {UPI_ID}
              </span>
              <button
                type="button"
                onClick={copyUpi}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline shrink-0 cursor-pointer"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={UPI_URI}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft transition"
              >
                <Smartphone className="size-3.5" />
                <span>Open UPI App</span>
              </a>
              <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-muted-foreground">
                <QrCode className="size-3.5" /> Scan QR with any UPI app
              </span>
            </div>
          </div>
        </section>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground px-2">
        <Link to="/methodology" className="hover:text-brand transition">
          Prayer calculation methodology →
        </Link>
        <Link to="/admin" className="hover:text-brand transition">
          Blog Admin
        </Link>
      </div>
    </main>
  );
}
