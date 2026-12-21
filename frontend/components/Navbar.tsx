"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Upload, History, Menu, X } from "lucide-react";

/* ── Magnetic button wrapper ─────────────────────────────────────────────── */
function MagneticButton({ children, className, style, href, onClick }: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  href?: string;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) * 0.28;
    const dy = (e.clientY - cy) * 0.28;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const handleMouseLeave = () => {
    if (ref.current) ref.current.style.transform = "translate(0,0)";
  };

  const inner = (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transition: "transform 0.35s cubic-bezier(.34,1.56,.64,1)", display: "inline-flex" }}
    >
      {children}
    </div>
  );

  if (href) {
    return (
      <div className={className} style={{ ...style, display: "inline-flex" }}>
        <Link href={href} style={{ textDecoration: "none" }} onClick={onClick}>
          {inner}
        </Link>
      </div>
    );
  }

  return (
    <div className={className} style={{ ...style, display: "inline-flex", cursor: "pointer" }} onClick={onClick}>
      {inner}
    </div>
  );
}

/* ── Pill tab glide ──────────────────────────────────────────────────────── */
const NAV_LINKS = [
  { href: "/upload",  label: "Upload" },
  { href: "/history", label: "History" },
  { href: "/#features",     label: "Features" },
  { href: "/#how-it-works", label: "How It Works" },
];

function PillNav({ pathname }: { pathname: string }) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [glider, setGlider] = useState({ left: 0, width: 0 });
  const activeIdx = NAV_LINKS.findIndex(l => l.href === pathname);

  useEffect(() => {
    const idx = activeIdx >= 0 ? activeIdx : -1;
    if (idx < 0 || !tabRefs.current[idx]) return;
    const el = tabRefs.current[idx]!;
    setGlider({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeIdx]);

  return (
    <div className="pill-tabs" style={{ position: "relative" }}>
      {activeIdx >= 0 && (
        <div
          className="pill-tab-glider"
          style={{ left: glider.left, width: glider.width }}
        />
      )}
      {NAV_LINKS.map((link, i) => (
        <Link key={link.href} href={link.href} style={{ textDecoration: "none" }}>
          <button
            ref={el => { tabRefs.current[i] = el; }}
            className={`pill-tab ${pathname === link.href ? "active" : ""}`}
            onMouseEnter={() => {
              const el = tabRefs.current[i];
              if (!el) return;
              setGlider({ left: el.offsetLeft, width: el.offsetWidth });
            }}
            onMouseLeave={() => {
              const idx = activeIdx >= 0 ? activeIdx : -1;
              if (idx >= 0 && tabRefs.current[idx]) {
                const el = tabRefs.current[idx]!;
                setGlider({ left: el.offsetLeft, width: el.offsetWidth });
              } else {
                setGlider({ left: 0, width: 0 });
              }
            }}
          >
            {link.label}
          </button>
        </Link>
      ))}
    </div>
  );
}

/* ── Navbar ──────────────────────────────────────────────────────────────── */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: scrolled
          ? "rgba(9,9,11,0.90)"
          : "rgba(9,9,11,0.60)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: `1px solid ${scrolled ? "var(--color-border-bright)" : "transparent"}`,
        transition: "all 0.3s ease",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "68px",
        }}
      >
        {/* Logo */}
        <MagneticButton href="/">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36,
              borderRadius: "10px",
              background: "linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 16px rgba(99,102,241,0.35)",
            }}>
              <Activity size={18} color="#fff" strokeWidth={2.5} />
            </div>
            <div>
              <div style={{
                fontFamily: "var(--font-heading)",
                fontWeight: 400,
                fontSize: "17px",
                color: "var(--color-text-primary)",
                lineHeight: 1.2,
                letterSpacing: "0.01em",
              }}>
                MediScan<span style={{ color: "var(--color-primary)", fontStyle: "italic" }}> AI</span>
              </div>
              <div style={{ fontSize: "10px", color: "var(--color-text-muted)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Report Analyzer
              </div>
            </div>
          </div>
        </MagneticButton>

        {/* Desktop nav */}
        <div className="desktop-nav" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <PillNav pathname={pathname} />

          <MagneticButton href="/upload">
            <span className="btn-primary" style={{ padding: "10px 20px", fontSize: "13px" }}>
              <Upload size={14} strokeWidth={2.5} />
              Upload Report
            </span>
          </MagneticButton>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="mobile-menu-btn"
          style={{
            display: "none",
            background: "var(--color-surface-2)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-sm)",
            cursor: "pointer",
            padding: "7px",
            color: "var(--color-text-secondary)",
          }}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              background: "var(--color-surface)",
              borderTop: "1px solid var(--color-border)",
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                style={{
                  padding: "11px 16px",
                  borderRadius: "var(--radius-md)",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: pathname === link.href ? "var(--color-text-primary)" : "var(--color-text-secondary)",
                  textDecoration: "none",
                  background: pathname === link.href ? "var(--color-surface-3)" : "transparent",
                  transition: "all 0.15s",
                }}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/upload"
              onClick={() => setMenuOpen(false)}
              className="btn-primary"
              style={{ marginTop: 8, justifyContent: "center", padding: "12px" }}
            >
              <Upload size={14} />
              Upload Report
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </nav>
  );
}
