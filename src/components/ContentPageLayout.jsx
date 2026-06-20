import { Link, useLocation } from "react-router-dom";
import { Footer } from "./Footer";
import { getPostsSortedByDate } from "../lib/blogPosts";
import usePageSeo from "../lib/usePageSeo";

const NAV_LINKS = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/guides", label: "Game Guides" },
  { href: "/blog", label: "Strategy & News" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/disclaimer", label: "Disclaimer" },
];

const MAIN_LINKS = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/guides", label: "Game Guides" },
  { href: "/blog", label: "Strategy & News" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/marketplace", label: "Giveaway Hub" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/disclaimer", label: "Disclaimer" },
];

function PageMenu({ pathname }) {
  const posts = getPostsSortedByDate();
  return (
    <nav aria-label="Pages" className="text-sm">
      <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-widest text-neutral-400">
        More pages
      </p>
      <ul className="flex flex-row flex-wrap gap-2 lg:flex-col lg:gap-1">
        {NAV_LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <li key={link.href}>
              <Link
                to={link.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "block rounded-lg px-3 py-2 font-medium transition-colors",
                  active
                    ? "bg-orange-50 text-orange-600"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
                ].join(" ")}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            to="/marketplace"
            className="block rounded-lg px-3 py-2 font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            Giveaway Hub
          </Link>
        </li>
      </ul>

      <hr className="my-4 border-t border-neutral-200" />

      <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-widest text-neutral-400">
        Strategy &amp; News
      </p>
      <ul className="flex flex-col gap-1">
        {posts.map((post) => {
          const active = pathname === post.path;
          return (
            <li key={post.slug}>
              <Link
                to={post.path}
                aria-current={active ? "page" : undefined}
                className={[
                  "block rounded-lg px-3 py-1.5 text-[13px] leading-snug transition-colors",
                  active
                    ? "bg-orange-50 font-medium text-orange-600"
                    : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900",
                ].join(" ")}
              >
                {post.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function ContentPageLayout({ title, subtitle, documentTitle, description, children }) {
  const { pathname } = useLocation();

  // Derive the meta description from an explicit `description` prop, falling back
  // to the subtitle when it is plain text. Some pages pass JSX as the subtitle
  // (e.g. blog post meta), so we only use it when it is a string.
  const metaDescription =
    description || (typeof subtitle === "string" ? subtitle : undefined);

  usePageSeo({ title: documentTitle || title, description: metaDescription });

  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-neutral-900">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:flex-row lg:gap-12 lg:px-8">
        <aside className="lg:w-56 lg:shrink-0">
          <div className="lg:sticky lg:top-10 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto lg:pr-1">
            <PageMenu pathname={pathname} />
          </div>
        </aside>
        <main className="min-w-0 max-w-3xl flex-1">
          <header className="mb-8 space-y-3">
            <h1 className="text-2xl font-bold text-orange-500 sm:text-4xl">{title}</h1>
            {subtitle && <p className="text-sm text-neutral-600 sm:text-base">{subtitle}</p>}
          </header>
          <div className="space-y-8 text-[15px] leading-relaxed text-neutral-700 break-words">
            {children}
          </div>
        </main>
      </div>
      <Footer
        socialLinks={[]}
        mainLinks={MAIN_LINKS}
        legalLinks={LEGAL_LINKS}
        copyright={{
          text: `© ${new Date().getFullYear()} FEUD. All rights reserved.`,
          license:
            "Feud is a skill-based competitive giveaway hub where players compete to win real items.",
        }}
      />
    </div>
  );
}

export function ContentSection({ heading, children }) {
  return (
    <section className="space-y-3">
      {heading && (
        <h2 className="text-xl font-semibold text-neutral-900 sm:text-2xl">{heading}</h2>
      )}
      {children}
    </section>
  );
}
