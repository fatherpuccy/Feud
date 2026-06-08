import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

// Informational/legal pages that should open in a new browser tab.
const NEW_TAB_ROUTES = new Set([
  "/how-it-works",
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
  logo,
  brandName,
  socialLinks,
  mainLinks,
  legalLinks,
  copyright,
}) {
  return (
    <footer className="mt-auto border-t border-neutral-100 bg-white pb-6 pt-10 sm:pt-12 lg:pb-8 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:justify-between">
          <Link
            to="/"
            className="flex items-center gap-x-2"
            aria-label={brandName}
          >
            {logo}
            {brandName && <span className="font-bold text-xl">{brandName}</span>}
          </Link>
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
        <div className="mt-6 border-t pt-6 md:mt-4 md:pt-8 lg:grid lg:grid-cols-10">
          <nav className="lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap justify-center gap-x-4 gap-y-1 lg:justify-end">
              {mainLinks.map((link, i) => (
                <li key={i} className="shrink-0">
                  <FooterLink
                    href={link.href}
                    label={link.label}
                    className="text-sm text-neutral-500 hover:text-black hover:underline"
                  />
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap justify-center gap-x-6 gap-y-1 lg:justify-end">
              {legalLinks.map((link, i) => (
                <li key={i} className="shrink-0">
                  <FooterLink
                    href={link.href}
                    label={link.label}
                    className="text-sm text-neutral-500 hover:text-black hover:underline"
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 text-center text-sm leading-6 text-neutral-400 whitespace-normal break-words lg:mt-0 lg:row-[1/3] lg:col-[1/4] lg:text-left">
            <div>{copyright.text}</div>
            {copyright.license && <div className="mt-2 text-xs normal-case">{copyright.license}</div>}
          </div>
        </div>
      </div>
    </footer>
  );
}
