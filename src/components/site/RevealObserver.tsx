"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Elements marked [data-reveal] rise into view as they enter the screen.
 * Without JavaScript (no .reveal-on on <html>) they are simply shown.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("reveal-on");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-shown", "");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // sections hidden during the intro hold are observed too: they report in once shown
    document.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
