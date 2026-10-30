import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { BugReportDialog } from './BugReportDialog';

// Informational/legal pages that should open in a new browser tab.
const NEW_TAB_ROUTES = new Set([
  "/how-it-works",
  "/guides",
  "/blog",
  "/faq",
  "/about",
  "/privacy",
  "/terms",
  "/disclaimer",
]);

function FooterLink({ href, label, className }) {
  const isExternal = href.startsWith("http") || href.startsWith("mailto");
  if (isExternal || NEW_TAB_ROUTES.has(href)) {
    return (
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
      >
        {label}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {label}
    </Link>
  );
}

export function Footer({
  socialLinks,
  mainLinks,
  legalLinks,
  copyright,
  // Follow the page's --k-* theme colours (light/dark) instead of plain white.
  themed = false,
}) {
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const closeBugReport = useCallback(() => setBugReportOpen(false), []);
  const footerRef = useRef(null);
  const linkClass = themed
    ? "text-sm text-[color:var(--k-muted)] hover:text-[color:var(--k-fg)] hover:underline"
    : "text-sm text-neutral-500 hover:text-black hover:underline";
  return (
    <footer ref={footerRef} className={`mt-auto border-t pb-6 pt-10 sm:pt-12 lg:pb-8 lg:pt-24 ${themed ? "border-[color:var(--k-elevated)] bg-[color:var(--k-bg)]" : "border-neutral-100 bg-white"}`}>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:justify-between">
          {socialLinks && socialLinks.length > 0 && (
            <ul className="mt-2 flex list-none space-x-3 md:mt-0">
              {socialLinks.map((link, i) => (
                <li key={i}>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-10 w-10 rounded-full"
                    asChild
                  >
                    <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
                      {link.icon}
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={`mt-6 border-t pt-6 md:mt-4 md:pt-8 lg:grid lg:grid-cols-10 ${themed ? "border-[color:var(--k-elevated)]" : ""}`}>
          <nav className="lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap items-center justify-center gap-x-4 gap-y-1 lg:justify-end">
              {mainLinks.map((link, i) => (
                <li key={i} className="shrink-0">
                  <FooterLink
                    href={link.href}
                    label={link.label}
                    className={linkClass}
                  />
                </li>
              ))}
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={() => setBugReportOpen(true)}
                  className={`${linkClass} font-bold`}
                >
                  Report a bug
                </button>
              </li>
            </ul>
          </nav>
          <div className="mt-6 lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap justify-center gap-x-6 gap-y-1 lg:justify-end">
              {legalLinks.map((link, i) => (
                <li key={i} className="shrink-0">
                  <FooterLink
                    href={link.href}
                    label={link.label}
                    className={linkClass}
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className={`mt-6 text-center text-sm leading-6 ${themed ? "text-[color:var(--k-faint)]" : "text-neutral-400"} whitespace-normal break-words lg:mt-0 lg:row-[1/3] lg:col-[1/4] lg:text-left`}>
            <div>{copyright.text}</div>
            {copyright.license && <div className="mt-2 text-xs normal-case">{copyright.license}</div>}
            {copyright.credit && <div className="mt-1 text-xs normal-case">{copyright.credit}</div>}
          </div>
        </div>
      </div>
      <BugReportDialog
        open={bugReportOpen}
        onClose={closeBugReport}
        container={footerRef.current?.closest(".feud-home") || undefined}
      />
    </footer>
  );
}
