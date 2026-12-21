"use client";

import { useEffect } from "react";

export default function SiteTheme() {
  useEffect(() => {
    const apply = () => {
      const hour = new Date().getHours();
      document.documentElement.dataset.theme = hour < 7 || hour >= 19 ? "dark" : "light";
    };
    apply();
    const timer = setInterval(apply, 60000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
