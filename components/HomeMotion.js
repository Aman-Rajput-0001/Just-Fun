"use client";
import { useEffect, useRef } from "react";

export default function HomeMotion({ children }) {
  const root = useRef(null);
  useEffect(() => {
    // Allow heading decoration only after React has hydrated this subtree.
    root.current.dataset.homeReady = "true";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (reduced.matches) continue;
          const cards = Array.from(
            entry.target.querySelectorAll(
              ".property-grid > *, .project-grid > *, .category-grid > *, .home-service-card, .about-panel",
            ),
          );
          const targets = cards.length
            ? [entry.target, ...new Set(cards)]
            : [entry.target];
          targets.forEach((target, index) => {
            const animation = target.animate(
              [
                { opacity: 0.35, transform: "translateY(20px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              {
                duration: 650,
                delay: Math.min(index * 85, 340),
                easing: "cubic-bezier(.2,.65,.3,1)",
              },
            );
            animations.add(animation);
            animation.finished
              .then(() => animations.delete(animation))
              .catch(() => animations.delete(animation));
          });
        }
      },
      { threshold: 0.08 },
    );
    root.current
      .querySelectorAll("[data-reveal]")
      .forEach((section) => observer.observe(section));
    const preference = () => {
      if (reduced.matches)
        animations.forEach((animation) => animation.cancel());
    };
    reduced.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
      reduced.removeEventListener("change", preference);
    };
  }, []);
  return (
    <div
      ref={root}
      id="home-top"
      className="home-page space-y-12 px-4 pb-0 pt-6 md:space-y-20"
    >
      {children}
    </div>
  );
}
