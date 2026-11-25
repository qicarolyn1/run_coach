"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export type PageLink = {
  label: string;
  href: string;
  external?: boolean;
};

const linkClass = "block rounded-md px-3 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-zinc-800";

export default function PageMenu({ links }: { links: PageLink[] }) {
  const menu = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) closeMenu();
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  return (
    <details
      ref={menu}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.currentTarget.querySelector("summary")?.focus();
        closeMenu();
      }}
    >
      <summary
        aria-label="Pages"
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-md border border-zinc-300 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-zinc-700 dark:hover:bg-zinc-800 [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden="true" className="flex flex-col gap-1">
          <span className="h-0.5 w-5 rounded-full bg-current" />
          <span className="h-0.5 w-5 rounded-full bg-current" />
          <span className="h-0.5 w-5 rounded-full bg-current" />
        </span>
      </summary>

      <nav aria-label="Pages" className="absolute right-0 top-full z-20 mt-2 w-48 rounded-lg border border-zinc-200 bg-background p-1.5 shadow-lg dark:border-zinc-700">
        <ul>
          {links.map(({ href, label, external }) => (
            <li key={href}>
              {external ? (
                <a href={href} className={linkClass} onClick={closeMenu}>{label}</a>
              ) : (
                <Link href={href} className={linkClass} onClick={closeMenu}>{label}</Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
