import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
ArrowDown,
ArrowUpRight,
Instagram,
Mail,
MessageCircle,
Play,
} from "lucide-react";
import { api } from "./api";
import { Admin } from "./Admin";
import type { Settings, UgcItem } from "./types";
import { parseVideoUrl, videoThumbnail } from "./video";

// Binary assets are decoded from assets-src/*.b64 into public/assets at
// build time (GitHub push is text-only) and served from /assets.
const heroVideo = "/assets/hero.mp4";
const heroPoster = "/assets/hero-poster.jpg";
const founderPhoto = "/assets/founder.jpg";

function useHashAdmin() {
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash === "#admin");
  useEffect(() => {
    const onChange = () => {
      setIsAdmin(window.location.hash === "#admin");
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return isAdmin;
}

// Owner-only entry, deliberately unlabelled on the public page: tapping the
// kiuix wordmark 5 times within 3 seconds opens the (password-protected)
// admin. Opening the page with #admin works too.
function useSecretAdminTap() {
  const tapsRef = useRef<number[]>([]);
  return (scrollToTop: boolean) =>
    (e: ReactMouseEvent) => {
      e.preventDefault();
      const now = Date.now();
      tapsRef.current = [...tapsRef.current.filter((t) => now - t < 3000), now];
      if (tapsRef.current.length >= 5) {
        tapsRef.current = [];
        window.location.hash = "admin";
      } else if (scrollToTop && tapsRef.current.length === 1) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
}

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("is-in");
            io.disconnect();
          }
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function SectionHead({
  index,
  label,
  title,
  intro,
}: {
  index: string;
  label: string;
  title: string;
  intro?: string;
}) {
  return (
    <Reveal>
      <div className="flex items-baseline gap-4">
        <span className="font-mono-x text-xs text-[var(--accent)]">{index}</span>
        <span className="font-mono-x text-xs text-[var(--dim)]">{label}</span>
        <span className="h-px flex-1 bg-[var(--border)]" aria-hidden />
      </div>
      <h2 className="font-display mt-6 max-w-2xl text-4xl font-semibold leading-[1.05] sm:text-5xl">
        {title}
      </h2>
      {intro ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{intro}</p> : null}
    </Reveal>
  );
}

function Hero({ settings }: { settings: Settings }) {
  const [reducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const mediaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = mediaRef.current;
        if (el) el.style.transform = `translateY(${Math.min(window.scrollY * 0.22, 160)}px) scale(1.08)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  const custom = settings.heroVideoUrl ? parseVideoUrl(settings.heroVideoUrl) : null;
  const lines = settings.heroHeadline
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden">
      <div ref={mediaRef} className="absolute inset-0 will-change-transform" aria-hidden>
        {reducedMotion ? (
          <img src={heroPoster} alt="" className="h-full w-full object-cover" />
        ) : custom?.kind === "iframe" ? (
          <iframe
            src={custom.src}
            title=""
            className="pointer-events-none h-full w-full scale-[1.35] border-0"
            allow="autoplay; encrypted-media"
          />
        ) : (
          <video
            className="h-full w-full object-cover"
            src={custom?.kind === "file" ? custom.src : heroVideo}
            poster={heroPoster}
            autoPlay
            muted
            loop
            playsInline
          />
        )}
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-[var(--bg)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-14 pt-36 sm:px-8">
        <p className="rise-mask">
          <span className="rise-line font-mono-x text-[11px] text-[var(--accent)] sm:text-xs">
            <span className="pulse-dot mr-2.5 inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)] align-middle" />
            {settings.heroEyebrow}
          </span>
        </p>
        <h1 className="font-display mt-5 text-[13.5vw] font-semibold leading-[0.98] sm:text-7xl lg:text-[92px]">
          {lines.map((line, i) => (
            <span key={i} className="rise-mask">
              <span className="rise-line" style={{ animationDelay: `${120 + i * 140}ms` }}>
                {line}
              </span>
            </span>
          ))}
        </h1>
        <Reveal delay={350}>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
            {settings.heroSubtext}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {settings.heroCtaText ? (
              <a
                href={settings.heroCtaLink || "#contact"}
                target={settings.heroCtaLink.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)] transition hover:bg-white"
              >
                <MessageCircle size={17} aria-hidden />
                {settings.heroCtaText}
              </a>
            ) : null}
            {settings.heroSecondaryText ? (
              <a
                href="#collection"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 text-sm font-medium text-white backdrop-blur-sm transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {settings.heroSecondaryText}
                <ArrowDown size={16} aria-hidden />
              </a>
            ) : null}
          </div>
        </Reveal>
      </div>

      <div className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <span className="font-mono-x text-[10px] text-white/50">Scroll</span>
          <ArrowDown size={15} className="scroll-cue text-[var(--accent)]" aria-hidden />
          <span className="font-mono-x text-[10px] text-white/50">Worldwide</span>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const words = [
    "AI automation",
    "UGC ads",
    "WhatsApp replies",
    "Lead follow-up",
    "Ad hooks & scripts",
    "Booking systems",
    "Product demos",
    "CRM automation",
  ];
  const row = [...words, ...words];
  return (
    <div className="overflow-hidden border-y border-[var(--border)] py-4" aria-hidden>
      <div className="marquee-track flex w-max items-center gap-8 pr-8">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-8 whitespace-nowrap">
            <span className="font-display text-lg font-medium text-white/85">{w}</span>
            <span className="h-1 w-1 rounded-full bg-[var(--accent)]" />
          </span>
        ))}
      </div>
    </div>
  );
}

function ServiceBlock({
  index,
  label,
  title,
  intro,
  services,
}: {
  index: string;
  label: string;
  title: string;
  intro: string;
  services: Settings["automationServices"];
}) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <SectionHead index={index} label={label} title={title} intro={intro} />
      <div className="mt-12">
        {services.map((s, i) => (
          <Reveal key={`${s.title}-${i}`} delay={i * 70}>
            <div className="group grid gap-2 border-t border-[var(--border)] py-7 transition-colors last:border-b hover:bg-white/[0.02] sm:grid-cols-[72px_1fr_1.2fr] sm:items-baseline sm:gap-6 sm:px-3">
              <span className="font-mono-x text-xs text-[var(--dim)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-xl font-semibold leading-snug transition-colors group-hover:text-[var(--accent)] sm:text-2xl">
                {s.title}
              </h3>
              <p className="leading-relaxed text-[var(--dim)]">{s.description}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function UgcCard({ item }: { item: UgcItem }) {
  const [playing, setPlaying] = useState(false);
  const embed = item.videoUrl ? parseVideoUrl(item.videoUrl) : null;
  const thumb = item.thumbnailUrl || (item.videoUrl ? videoThumbnail(item.videoUrl) : "");
  const isDemo = !item.videoUrl;

  return (
    <article className="overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)]">
      <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#070b09]">
        {playing && embed?.kind === "iframe" ? (
          <iframe
            src={embed.src}
            title={item.title}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : playing && embed?.kind === "file" ? (
          <video
            src={embed.src}
            className="absolute inset-0 h-full w-full object-cover"
            controls
            autoPlay
            playsInline
          />
        ) : (
          <>
            {thumb ? (
              <img
                src={thumb}
                alt={item.title}
                className="absolute inset-0 h-full w-full object-cover opacity-90"
                loading="lazy"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(120% 70% at 50% 0%, rgba(159,232,212,0.20), rgba(5,8,7,0) 60%), radial-gradient(90% 60% at 80% 100%, rgba(207,233,255,0.10), rgba(5,8,7,0) 55%)",
                }}
                aria-hidden
              />
            )}
            <div className="absolute inset-x-0 top-0 flex flex-wrap items-start gap-1.5 p-3 sm:justify-between sm:p-3.5">
              <span className="font-mono-x max-w-full truncate rounded-full border border-white/20 bg-black/40 px-2.5 py-1 text-[9px] text-white/85 backdrop-blur-sm">
                {item.category}
              </span>
              {isDemo ? (
                <span className="font-mono-x whitespace-nowrap rounded-full bg-[var(--accent)] px-2.5 py-1 text-[9px] font-semibold text-[var(--on-accent)]">
                  Demo concept
                </span>
              ) : null}
            </div>
            {embed ? (
              embed.kind === "link" ? (
                <a
                  href={embed.src}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Watch ${item.title}`}
                  className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg shadow-black/40 transition hover:bg-[var(--accent)] sm:h-16 sm:w-16"
                >
                  <Play size={22} className="ml-0.5" aria-hidden />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  aria-label={`Play ${item.title}`}
                  className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg shadow-black/40 transition hover:bg-[var(--accent)] sm:h-16 sm:w-16"
                >
                  <Play size={22} className="ml-0.5" aria-hidden />
                </button>
              )
            ) : null}
            {item.hook ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 pt-12 sm:p-4 sm:pt-14">
                <p className="font-display line-clamp-3 break-words text-sm font-medium leading-snug text-white sm:text-[15px]">
                  {item.hook}
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="px-3.5 py-3 sm:px-4 sm:py-3.5">
        <h3 className="line-clamp-2 min-h-10 break-words text-sm font-semibold leading-5">
          {item.title}
        </h3>
        <p className="mt-0.5 truncate text-xs leading-4 text-[var(--dim)]">{item.category}</p>
      </div>
    </article>
  );
}

function Collection({ settings, ugc }: { settings: Settings; ugc: UgcItem[] }) {
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(ugc.map((u) => u.category)))],
    [ugc],
  );
  const [filter, setFilter] = useState("All");
  const shown = filter === "All" ? ugc : ugc.filter((u) => u.category === filter);

  return (
    <section id="collection" className="border-y border-[var(--border)] bg-[var(--surface)]/40">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          index="03"
          label="Work"
          title={settings.collectionTitle}
          intro={settings.collectionIntro}
        />
        {categories.length > 2 ? (
          <div
            className="mt-8 flex flex-wrap gap-2 sm:mt-10"
            role="group"
            aria-label="Filter UGC ads by category"
          >
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                aria-pressed={filter === c}
                className={`inline-flex min-h-11 max-w-full items-center break-words rounded-full border px-5 py-2.5 text-center text-[15px] font-semibold leading-snug transition ${
                  filter === c
                    ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
                    : "border-[var(--border)] text-[var(--dim)] hover:border-[var(--accent)] hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        ) : null}
        {shown.length === 0 ? (
          <p className="mt-12 text-[var(--dim)]">No UGC ads in this category yet.</p>
        ) : (
          <div className="mt-8 grid grid-cols-1 justify-items-center gap-8 sm:mt-10 sm:grid-cols-2 sm:items-start sm:gap-5 lg:grid-cols-3">
            {shown.map((item, i) => (
              <Reveal
                key={item.id}
                delay={(i % 3) * 80}
                className="w-full max-w-[300px] sm:max-w-none"
              >
                <UgcCard item={item} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Process() {
  const steps = [
    {
      title: "Send your link",
      text: "Share your product, shop, or service on WhatsApp, Instagram, or email. Tell us the goal — sales, bookings, or leads.",
    },
    {
      title: "We build the angle",
      text: "Hooks, scripts, and the automation flow are mapped around your offer before anything is produced.",
    },
    {
      title: "Launch & follow up",
      text: "Ads go live, replies and follow-ups run automatically, and you see every conversation in one place.",
    },
  ];
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <SectionHead index="04" label="How it works" title="From first message to running system." />
      <div className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
        {steps.map((s, i) => (
          <Reveal key={s.title} delay={i * 90}>
            <div className="border-t border-[var(--border)] pt-6">
              <span className="font-display text-5xl font-semibold text-[var(--accent)]/90">
                {i + 1}
              </span>
              <h3 className="font-display mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-[var(--dim)]">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Founder({ settings }: { settings: Settings }) {
  if (!settings.founderName) return null;
  return (
    <section className="border-y border-[var(--border)]">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-20 sm:px-8 sm:py-24 md:grid-cols-[320px_1fr] md:gap-16">
        <Reveal>
          <div className="relative mx-auto w-full max-w-[320px]">
            <div
              className="absolute -inset-3 rounded-[28px] border border-[var(--border)]"
              aria-hidden
            />
            <img
              src={settings.founderPhotoUrl || founderPhoto}
              alt={`${settings.founderName}, ${settings.founderRole}`}
              className="relative aspect-[4/5] w-full rounded-[22px] object-cover"
              loading="lazy"
            />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <p className="font-mono-x text-xs text-[var(--accent)]">05 · Founder</p>
          <h2 className="font-display mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
            {settings.founderName}
          </h2>
          <p className="mt-2 text-sm font-medium text-[var(--dim)]">{settings.founderRole}</p>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            {settings.founderBio}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function Contact({ settings }: { settings: Settings }) {
  const links = [
    settings.whatsappUrl
      ? { label: "WhatsApp", sub: "Fastest reply", href: settings.whatsappUrl, Icon: MessageCircle }
      : null,
    settings.instagramUrl
      ? {
          label: "Instagram",
          sub: settings.instagramHandle || "DM us",
          href: settings.instagramUrl,
          Icon: Instagram,
        }
      : null,
    settings.email
      ? { label: "Email", sub: settings.email, href: `mailto:${settings.email}`, Icon: Mail }
      : null,
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <section id="contact" className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <SectionHead index="06" label="Contact" title={settings.contactTitle} intro={settings.contactText} />
      <div className="mt-12 grid gap-3 sm:grid-cols-3 sm:gap-5">
        {links.map(({ label, sub, href, Icon }, i) => (
          <Reveal key={label} delay={i * 80}>
            <a
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="group flex items-center justify-between gap-4 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)]"
            >
              <span>
                <Icon size={22} className="text-[var(--accent)]" aria-hidden />
                <span className="font-display mt-3 block text-lg font-semibold">{label}</span>
                <span className="mt-0.5 block break-all text-sm text-[var(--dim)]">{sub}</span>
              </span>
              <ArrowUpRight
                size={20}
                className="shrink-0 text-[var(--dim)] transition group-hover:text-[var(--accent)]"
                aria-hidden
              />
            </a>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function App() {
  const isAdmin = useHashAdmin();
  const secretTap = useSecretAdminTap();
  const site = useQuery({ queryKey: ["site"], queryFn: () => api.getSite() });

  if (isAdmin) return <Admin />;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.07] bg-black/45 backdrop-blur-md pt-safe">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a
            href="#top"
            onClick={secretTap(true)}
            className="font-display inline-flex min-h-11 items-center text-[22px] font-bold lowercase tracking-tight"
          >
            kiuix<span className="text-[var(--accent)]">.</span>
          </a>
          <nav className="flex items-center gap-2.5 sm:gap-3" aria-label="Site">
            <a
              href="#collection"
              className="hidden min-h-11 items-center rounded-full border border-white/25 px-5 text-[15px] font-semibold text-white transition hover:border-[var(--accent)] hover:text-[var(--accent)] sm:inline-flex"
            >
              UGC ads
            </a>
            <a
              href="#contact"
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-bold text-[var(--on-accent)] transition hover:bg-white"
            >
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        {site.isPending ? (
          <div className="flex min-h-[100svh] items-center justify-center">
            <p className="font-display text-2xl font-semibold lowercase">
              kiuix<span className="text-[var(--accent)]">.</span>
            </p>
          </div>
        ) : site.error || !site.data ? (
          <div className="flex min-h-[100svh] flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-[var(--dim)]">The site could not load just now.</p>
            <button
              type="button"
              onClick={() => site.refetch()}
              className="min-h-11 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)]"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <Hero settings={site.data.settings} />
            <Marquee />
            <ServiceBlock
              index="01"
              label="Services"
              title={site.data.settings.automationTitle}
              intro={site.data.settings.automationIntro}
              services={site.data.settings.automationServices}
            />
            <div className="border-t border-[var(--border)]">
              <ServiceBlock
                index="02"
                label="Services"
                title={site.data.settings.ugcTitle}
                intro={site.data.settings.ugcIntro}
                services={site.data.settings.ugcServices}
              />
            </div>
            <Collection settings={site.data.settings} ugc={site.data.ugc} />
            <Process />
            <Founder settings={site.data.settings} />
            <Contact settings={site.data.settings} />
          </>
        )}
      </main>

      <footer className="border-t border-[var(--border)] pb-safe">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-7 sm:px-8">
          <button
            type="button"
            onClick={secretTap(false)}
            aria-label="kiuix"
            className="font-display inline-flex min-h-11 items-center text-lg font-bold lowercase"
          >
            kiuix<span className="text-[var(--accent)]">.</span>
          </button>
          <p className="text-sm text-[var(--dim)]">
            {site.data?.settings.footerText ?? "kiuix — AI automation & UGC ads, worldwide."}
          </p>
        </div>
      </footer>
    </div>
  );
}
