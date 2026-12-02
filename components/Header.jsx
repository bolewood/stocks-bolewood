"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname();
  const headerRef = useRef(null);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const apply = () => {
      document.documentElement.style.setProperty("--site-header-h", `${el.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const links = [
    { href: "/", label: "Home" },
    { href: "/vcx", label: "VCX" },
    { href: "/dxyz", label: "DXYZ" },
    { href: "/book", label: "Book" },
    { href: "/spread", label: "Spread" },
    // Temporary: standing Anthropic IPO tape until the listing. Remove after.
    { href: "/anthropic-ipo-tape", label: "IPO tape", highlight: true },
    { href: "/ai", label: "AI Per $" },
    // Archived tools (/private-tape, /echo, /sftby, /muse) are linked from the
    // home page and footer only; see components/ArchivedBanner.jsx.
    { href: "/about", label: "About" },
  ];

  return (
    <header ref={headerRef} style={styles.header}>
      <div style={styles.inner} className="site-header-inner">
        <Link href="/" style={styles.brand}>
          <span style={styles.brandName}>stocks.bolewood.com</span>
        </Link>
        <nav style={styles.nav} className="site-header-nav">
          {links.map(({ href, label, highlight }) => {
            const isActive =
              href === "/"
                ? pathname === "/"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                style={{
                  ...styles.link,
                  ...(highlight ? styles.linkHighlight : {}),
                  ...(isActive ? styles.linkActive : {}),
                }}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

const styles = {
  header: {
    borderBottom: "1px solid #e7e5e4",
    background: "#fefdf8",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  inner: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "14px 56px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    textDecoration: "none",
    color: "#1c1917",
  },
  brandName: {
    fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
    fontSize: "13px",
    fontWeight: 600,
    letterSpacing: "0.04em",
  },
  nav: {
    display: "flex",
    gap: "28px",
    alignItems: "center",
  },
  link: {
    fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
    fontSize: "12px",
    fontWeight: 500,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "#78716c",
    textDecoration: "none",
    padding: "4px 0",
    transition: "color 0.15s ease",
  },
  linkHighlight: {
    color: "#14532d",
    background: "#dcfce7",
    padding: "2px 6px",
  },
  linkActive: {
    color: "#d97706",
    borderBottom: "2px solid #d97706",
  },
};
