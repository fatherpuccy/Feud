import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export function Footer({
  logo,
  brandName,
  socialLinks,
  mainLinks,
  legalLinks,
  copyright,
}) {
  return (
    <footer className="mt-auto border-t border-neutral-100 bg-white pb-6 pt-16 lg:pb-8 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
        <div className="md:flex md:items-start md:justify-between">
          <Link
            to="/"
            className="flex items-center gap-x-2"
            aria-label={brandName}
          >
            {logo}
            {brandName && <span className="font-bold text-xl">{brandName}</span>}
          </Link>
          {socialLinks && socialLinks.length > 0 && (
            <ul className="flex list-none mt-6 md:mt-0 space-x-3">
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
        <div className="border-t mt-6 pt-6 md:mt-4 md:pt-8 lg:grid lg:grid-cols-10">
          <nav className="lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap -my-1 -mx-2 lg:justify-end">
              {mainLinks.map((link, i) => (
                <li key={i} className="my-1 mx-2 shrink-0">
                  {link.href.startsWith("http") || link.href.startsWith("mailto") ? (
                    <a href={link.href} className="text-sm text-neutral-500 hover:text-black hover:underline" target={link.href.startsWith("http") ? "_blank" : undefined} rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}>
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      to={link.href}
                      className="text-sm text-neutral-500 hover:text-black hover:underline"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 lg:mt-0 lg:col-[4/11]">
            <ul className="list-none flex flex-wrap -my-1 -mx-3 lg:justify-end">
              {legalLinks.map((link, i) => (
                <li key={i} className="my-1 mx-3 shrink-0">
                  <Link
                    to={link.href}
                    className="text-sm text-neutral-500 hover:text-black hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 text-sm leading-6 text-neutral-400 whitespace-nowrap lg:mt-0 lg:row-[1/3] lg:col-[1/4]">
            <div>{copyright.text}</div>
            {copyright.license && <div className="mt-2 text-xs normal-case">{copyright.license}</div>}
          </div>
        </div>
      </div>
    </footer>
  );
}
