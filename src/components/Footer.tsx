import Link from "next/link";
import { Phone } from "lucide-react";
import { site } from "@/lib/site";
import { InstagramIcon, WhatsAppIcon } from "./Icon";
import { Logo } from "./Logo";

const COPYRIGHT_YEAR = 2026;

export function Footer() {
  return (
    <footer className="mt-24 bg-gradient-to-br from-brand to-plum text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Logo className="size-12 shrink-0" />
            <div>
              <p className="font-serif text-2xl font-bold">{site.name}</p>
              <p className="font-serif text-petal italic">{site.brand}</p>
            </div>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">
            {site.role}. Guiding parents of children under 10 through early development, behaviour and nutrition.
          </p>
        </div>

        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-petal uppercase">Get in touch</p>
          <ul className="mt-4 space-y-3 text-sm">
            {site.phone && (
              <li>
                <a href={site.phoneHref} className="inline-flex items-center gap-3 hover:text-petal">
                  <Phone className="size-4" aria-hidden /> {site.phone}
                </a>
              </li>
            )}
            {site.whatsappHref && (
              <li>
                <a href={site.whatsappHref} target="_blank" rel="noopener" className="inline-flex items-center gap-3 hover:text-petal">
                  <WhatsAppIcon className="size-4" /> Chat on WhatsApp
                </a>
              </li>
            )}
            <li>
              <a href={site.instagramHref} target="_blank" rel="noopener" className="inline-flex items-center gap-3 hover:text-petal">
                <InstagramIcon className="size-4" /> @{site.instagram}
              </a>
            </li>
            {site.email && (
              <li>
                <a href={`mailto:${site.email}`} className="hover:text-petal">
                  {site.email}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-petal uppercase">Information</p>
          <ul className="mt-4 space-y-3 text-sm text-white/85">
            <li><Link href="/book" className="hover:text-petal">Book a session</Link></li>
            <li><Link href="/policies/privacy" className="hover:text-petal">Privacy policy</Link></li>
            <li><Link href="/policies/terms" className="hover:text-petal">Terms of service</Link></li>
            <li><Link href="/policies/refunds" className="hover:text-petal">Cancellation & refunds</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/60 sm:px-6">
          © {COPYRIGHT_YEAR} {site.name} · {site.brand}. Payments secured by Razorpay.
        </p>
      </div>
    </footer>
  );
}
