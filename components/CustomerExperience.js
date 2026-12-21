"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function CustomerExperience({ children }) {
  const root = useRef(null);
  const path = usePathname();
  useEffect(() => {
    const apply = () => {
      const hour = new Date().getHours();
      if (root.current) root.current.dataset.theme = hour < 7 || hour >= 19 ? "dark" : "light";
    };
    apply();
    const timer = setInterval(apply, 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const observed = new WeakSet();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("heading-visible"); observer.unobserve(entry.target); }
    }), { threshold: .3 });
    const scan = () => root.current.querySelectorAll("main h2").forEach(heading => {
      if (heading.closest(".home-page:not([data-home-ready])") || observed.has(heading)) return;
      observed.add(heading); heading.classList.add("architectural-heading");
      if (reduced.matches) heading.classList.add("heading-visible"); else observer.observe(heading);
    });
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(root.current, { childList: true, subtree: true, attributeFilter: ["data-home-ready"] });
    const scroll = () => root.current?.querySelector(".customer-shell > header")?.classList.toggle("header-scrolled", window.scrollY > 24);
    scroll(); window.addEventListener("scroll", scroll, { passive: true });
    return () => { observer.disconnect(); mutations.disconnect(); window.removeEventListener("scroll", scroll); };
  }, [path]);
  return <div ref={root} className="customer-experience">{children}</div>;
}
