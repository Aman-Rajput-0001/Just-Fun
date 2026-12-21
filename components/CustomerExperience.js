"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function CustomerExperience({ children }) {
  const root = useRef(null);
  const path = usePathname();
  useEffect(() => {
    const scroll = () => root.current?.querySelector(".customer-shell > header")?.classList.toggle("header-scrolled", window.scrollY > 24);
    scroll(); window.addEventListener("scroll", scroll, { passive: true });
    return () => { window.removeEventListener("scroll", scroll); };
  }, [path]);
  return <div ref={root} className="customer-experience">{children}</div>;
}
