import { Footer } from "./Footer";

const MAIN_LINKS = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/marketplace", label: "Giveaway Hub" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export default function ContentPageLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-neutral-900">
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="mb-8 space-y-3">
          <h1 className="text-3xl font-bold text-orange-500 sm:text-4xl">{title}</h1>
          {subtitle && <p className="text-base text-neutral-600">{subtitle}</p>}
        </header>
        <div className="space-y-8 text-[15px] leading-relaxed text-neutral-700">
          {children}
        </div>
      </main>
      <Footer
        logo={<img src="/favicon.ico" alt="FEUD" className="h-8 w-auto opacity-90" />}
        brandName=""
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
