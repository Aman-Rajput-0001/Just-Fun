"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function DesktopNavigation() {
  const path = usePathname();
  return <nav aria-label="Main navigation" className="desktop-discovery-nav">
    {[["Home", "/"], ["Properties", "/search"], ["Projects", "/projects"], ["Services", "/services"], ["Contact us", "/contact"]].map(([label, href]) => <Link key={href} href={href} onClick={href === "/" ? () => window.scrollTo({ top: 0, behavior: "instant" }) : undefined} aria-current={(href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined}>{label}</Link>)}
  </nav>;
}
