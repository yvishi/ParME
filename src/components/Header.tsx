"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

const nav = [
  { href: "/#concerns", label: "Concerns" },
  { href: "/#about", label: "About Priti" },
  { href: "/#services", label: "Services" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <Logo className="size-10 shrink-0 transition group-hover:rotate-12" />
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl font-bold text-brand">{site.name}</span>
            <span className="font-serif text-sm text-rose italic">{site.brand}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-semibold text-ink/80 lg:flex" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="transition hover:text-brand">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/book" className="btn-primary hidden px-5 py-2.5 text-sm sm:inline-flex">
            Book a session
          </Link>
          <button
            type="button"
            className="rounded-full p-2 text-brand lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-line bg-white px-4 pt-2 pb-5 lg:hidden" aria-label="Mobile">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-3 font-semibold text-ink hover:bg-blush-soft"
            >
              {n.label}
            </Link>
          ))}
          <Link href="/book" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">
            Book a session
          </Link>
        </nav>
      )}
    </header>
  );
}
