"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { motion, type Variants } from "framer-motion";
import {
  Upload, Zap, ShieldCheck, Brain, ArrowRight, FileText,
  Activity, TrendingUp, CheckCircle2
} from "lucide-react";
import Navbar from "@/components/Navbar";

/* ── Variants ──────────────────────────────────────────────────────────────── */
const fadeUp: Variants = {

  hidden: {

    opacity: 0,

    y: 24,

  },

  visible: (i = 0) => ({

    opacity: 1,

    y: 0,

    transition: {

      duration: 0.48,

      delay: i * 0.09,

      ease: [0.22, 1, 0.36, 1] as const,

    },

  }),

};

/* ── Velocity-tilt card ──────────────────────────────────────────────────── */
function TiltCard({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 200, damping: 22 });
  const springY = useSpring(rawY, { stiffness: 200, damping: 22 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-6, 6]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => { rawX.set(0); rawY.set(0); };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        ...style,
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        transformPerspective: 800,
      }}
    >
      {children}
    </motion.div>
  );
}

/* ── Magnetic button ─────────────────────────────────────────────────────── */
function MagneticLink({ href, children, className, style }: {
  href: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  const handleMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.3;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.3;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const handleLeave = () => {
    if (ref.current) ref.current.style.transform = "translate(0,0)";
  };

  return (
    <Link href={href} className={className} style={style} onMouseMove={handleMove} onMouseLeave={handleLeave}>
      <span ref={ref} style={{ display: "inline-flex", alignItems: "center", gap: 8, transition: "transform 0.35s cubic-bezier(.34,1.56,.64,1)" }}>
        {children}
      </span>
    </Link>
  );
}

/* ── Data ────────────────────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: <FileText size={22} strokeWidth={1.5} />,
    title: "Smart OCR Extraction",
    desc: "Dual-engine OCR (PaddleOCR + Tesseract) accurately extracts text from any PDF or photo — including scanned documents.",
    accent: "#818cf8",
  },
  {
    icon: <Brain size={22} strokeWidth={1.5} />,
    title: "AI Interpretation",
    desc: "Groq-powered LLM converts dense medical jargon into plain-English insights anyone can understand.",
    accent: "#22d3ee",
  },
  {
    icon: <Activity size={22} strokeWidth={1.5} />,
    title: "Risk Dashboard",
    desc: "Instantly see your health score, color-coded risk indicators, and which biomarkers need immediate attention.",
    accent: "#34d399",
  },
  {
    icon: <ShieldCheck size={22} strokeWidth={1.5} />,
    title: "Rule-Based Validation",
    desc: "AI explanations are grounded by a clinical reference-ranges engine — reducing hallucinations for safer insights.",
    accent: "#fbbf24",
  },
  {
    icon: <Zap size={22} strokeWidth={1.5} />,
    title: "Results in Seconds",
    desc: "From upload to full analysis dashboard in under 15 seconds — optimized for speed without sacrificing accuracy.",
    accent: "#a78bfa",
  },
  {
    icon: <TrendingUp size={22} strokeWidth={1.5} />,
    title: "30+ Biomarkers",
    desc: "Hemoglobin, LDL, Blood Sugar, TSH, Vitamin D, Creatinine and more — all automatically detected and assessed.",
    accent: "#fb7185",
  },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Upload Your Report", desc: "Drag and drop or select a PDF or image of your medical report." },
  { step: "02", title: "OCR Extracts Data",  desc: "Our AI reads and extracts all biomarkers and numerical values." },
  { step: "03", title: "Risk is Classified", desc: "Each marker is compared against clinical normal ranges." },
  { step: "04", title: "AI Explains Results", desc: "An LLM generates plain-English explanations and recommendations." },
];

const STATS = [
  { value: "30+",  label: "Biomarkers Tracked" },
  { value: "<15s", label: "Analysis Time" },
  { value: "99%",  label: "Format Support" },
  { value: "Free", label: "Open Demo" },
];

/* ── Page ────────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div style={{ background: "var(--color-bg)", minHeight: "100vh" }}>
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", padding: "112px 0 128px" }}>
        {/* Background radial glows */}
        <div style={{
          position: "absolute", top: "-200px", right: "-200px",
          width: 700, height: 700, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 65%)",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", bottom: "-120px", left: "-120px",
          width: 500, height: 500, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(34,211,238,0.08) 0%, transparent 65%)",
          pointerEvents: "none",
        }} />
        {/* Grid texture */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          pointerEvents: "none",
        }} />

        <div className="container" style={{ textAlign: "center", position: "relative" }}>
          {/* Badge */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              background: "rgba(99,102,241,0.1)",
              color: "#a5b4fc",
              border: "1px solid rgba(99,102,241,0.25)",
              borderRadius: "var(--radius-full)", padding: "5px 14px",
              fontSize: "12px", fontWeight: 600, letterSpacing: "0.04em",
              textTransform: "uppercase", marginBottom: 28,
            }}>
              <span className="glow-dot" style={{ color: "#818cf8", background: "#818cf8" }} />
              AI-Powered Medical Analysis
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp} initial="hidden" animate="visible" custom={1}
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(44px, 7vw, 88px)",
              fontWeight: 400,
              lineHeight: 1.05,
              color: "var(--color-text-primary)",
              maxWidth: 900,
              margin: "0 auto 20px",
              letterSpacing: "-0.02em",
            }}
          >
            Understand your reports{" "}
            <span className="gradient-text" style={{ fontStyle: "italic" }}>instantly</span>
          </motion.h1>

          <motion.p
            variants={fadeUp} initial="hidden" animate="visible" custom={2}
            style={{
              fontSize: "clamp(15px, 2vw, 18px)",
              color: "var(--color-text-secondary)",
              maxWidth: 540,
              margin: "0 auto 44px",
              lineHeight: 1.75,
              fontWeight: 300,
            }}
          >
            Upload a blood test or health report and receive AI-powered insights in seconds.
            No medical degree required — just clarity.
          </motion.p>

          <motion.div
            variants={fadeUp} initial="hidden" animate="visible" custom={3}
            style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}
          >
            <MagneticLink href="/upload" className="btn-primary" style={{ fontSize: "15px", padding: "15px 30px" }}>
              <Upload size={16} strokeWidth={2.5} />
              Analyze My Report
              <ArrowRight size={15} strokeWidth={2.5} />
            </MagneticLink>
            <a href="#how-it-works" className="btn-secondary" style={{ fontSize: "15px", padding: "15px 28px" }}>
              See How It Works
            </a>
          </motion.div>

          {/* Trust ticks */}
          <motion.div
            variants={fadeUp} initial="hidden" animate="visible" custom={4}
            style={{
              marginTop: 44,
              display: "flex", justifyContent: "center",
              gap: 28, flexWrap: "wrap",
            }}
          >
            {["PDF & Image Support", "30+ Biomarkers", "No Sign-up Required", "Results in under 15s"].map((item) => (
              <span key={item} style={{
                display: "flex", alignItems: "center", gap: 7,
                fontSize: "13px", color: "var(--color-text-muted)",
              }}>
                <CheckCircle2 size={13} color="var(--color-success)" />
                {item}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <section style={{ borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
        <div className="container">
          <div
            className="stats-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 0,
            }}
          >
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                variants={fadeUp} initial="hidden" whileInView="visible"
                viewport={{ once: true }} custom={i * 0.5}
                style={{
                  textAlign: "center",
                  padding: "36px 24px",
                  borderRight: i < STATS.length - 1 ? "1px solid var(--color-border)" : "none",
                }}
              >
                <div style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: "clamp(32px, 4vw, 48px)",
                  color: "var(--color-text-primary)",
                  letterSpacing: "-0.03em",
                  fontStyle: "italic",
                }}>
                  {s.value}
                </div>
                <div style={{ fontSize: "13px", color: "var(--color-text-muted)", marginTop: 6, letterSpacing: "0.03em" }}>
                  {s.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <section id="features" className="section">
        <div className="container">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible"
            viewport={{ once: true }} style={{ textAlign: "center", marginBottom: 56 }}
          >
            <div style={{
              display: "inline-block",
              color: "var(--color-text-muted)",
              fontSize: "12px", fontWeight: 600,
              letterSpacing: "0.1em", textTransform: "uppercase",
              marginBottom: 16,
            }}>
              Capabilities
            </div>
            <h2 style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(32px, 4vw, 52px)",
              letterSpacing: "-0.02em",
              marginBottom: 14,
            }}>
              Everything you need to{" "}
              <span className="gradient-text" style={{ fontStyle: "italic" }}>understand your health</span>
            </h2>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "16px", maxWidth: 500, margin: "0 auto", fontWeight: 300 }}>
              From raw medical PDF to a clear health dashboard — all in one place.
            </p>
          </motion.div>

          <div className="grid-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                variants={fadeUp} initial="hidden" whileInView="visible"
                viewport={{ once: true }} custom={i % 3 * 0.1}
              >
                <TiltCard style={{ height: "100%" }}>
                  <div
                    className="card card-hover"
                    style={{ height: "100%", cursor: "default" }}
                  >
                    <div style={{
                      width: 44, height: 44, borderRadius: "10px",
                      background: `${f.accent}18`,
                      color: f.accent,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      marginBottom: 20,
                      border: `1px solid ${f.accent}22`,
                    }}>
                      {f.icon}
                    </div>
                    <h3 style={{
                      fontFamily: "var(--font-heading)",
                      fontSize: "19px",
                      fontWeight: 400,
                      marginBottom: 10,
                      letterSpacing: "-0.01em",
                    }}>
                      {f.title}
                    </h3>
                    <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", lineHeight: 1.75, fontWeight: 300 }}>
                      {f.desc}
                    </p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────────────── */}
      <section id="how-it-works" style={{
        borderTop: "1px solid var(--color-border)",
        borderBottom: "1px solid var(--color-border)",
        background: "var(--color-surface)",
        padding: "var(--spacing-section) 0",
      }}>
        <div className="container">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible"
            viewport={{ once: true }} style={{ textAlign: "center", marginBottom: 60 }}
          >
            <h2 style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(32px, 4vw, 52px)",
              letterSpacing: "-0.02em",
              marginBottom: 14,
            }}>
              How it <span className="gradient-text" style={{ fontStyle: "italic" }}>works</span>
            </h2>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "16px", fontWeight: 300 }}>
              Four steps from report to insight.
            </p>
          </motion.div>

          <div className="how-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24 }}>
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                variants={fadeUp} initial="hidden" whileInView="visible"
                viewport={{ once: true }} custom={i * 0.1}
                style={{ textAlign: "center", position: "relative" }}
              >
                {i < HOW_IT_WORKS.length - 1 && (
                  <div style={{
                    position: "absolute", top: 22, left: "58%", right: "-38%",
                    height: 1,
                    background: "linear-gradient(90deg, var(--color-border-bright), transparent)",
                  }} />
                )}
                <div style={{
                  width: 48, height: 48, borderRadius: "50%",
                  background: "var(--color-surface-3)",
                  border: "1px solid var(--color-border-bright)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 20px",
                  fontFamily: "var(--font-heading)",
                  fontStyle: "italic",
                  fontSize: "15px",
                  color: "var(--color-primary)",
                  position: "relative", zIndex: 1,
                }}>
                  {step.step}
                </div>
                <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "16px", fontWeight: 400, marginBottom: 8, letterSpacing: "-0.01em" }}>
                  {step.title}
                </h3>
                <p style={{ color: "var(--color-text-muted)", fontSize: "13px", lineHeight: 1.7, fontWeight: 300 }}>
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible"
            viewport={{ once: true }}
            style={{
              position: "relative",
              overflow: "hidden",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border-bright)",
              borderRadius: "var(--radius-2xl)",
              padding: "72px 48px",
              textAlign: "center",
            }}
          >
            {/* Glow behind */}
            <div style={{
              position: "absolute", top: "50%", left: "50%",
              transform: "translate(-50%,-50%)",
              width: 500, height: 300, borderRadius: "50%",
              background: "radial-gradient(ellipse, rgba(99,102,241,0.14) 0%, transparent 70%)",
              pointerEvents: "none",
            }} />
            {/* Grid */}
            <div style={{
              position: "absolute", inset: 0, borderRadius: "inherit",
              backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                                linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
              backgroundSize: "40px 40px",
              pointerEvents: "none",
            }} />

            <div style={{ position: "relative" }}>
              <h2 style={{
                fontFamily: "var(--font-heading)",
                fontSize: "clamp(30px, 4vw, 52px)",
                fontWeight: 400,
                letterSpacing: "-0.02em",
                marginBottom: 14,
              }}>
                Ready to understand{" "}
                <span className="gradient-text" style={{ fontStyle: "italic" }}>your health?</span>
              </h2>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "16px", marginBottom: 36, fontWeight: 300 }}>
                Upload your medical report — free, instant, no sign-up required.
              </p>
              <MagneticLink
                href="/upload"
                className="btn-primary"
                style={{ fontSize: "15px", padding: "15px 32px", display: "inline-flex" }}
              >
                <Upload size={16} strokeWidth={2.5} />
                Analyze My Report
                <ArrowRight size={15} strokeWidth={2.5} />
              </MagneticLink>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: "1px solid var(--color-border)",
        padding: "32px 0",
        textAlign: "center",
        fontSize: "13px",
        color: "var(--color-text-muted)",
      }}>
        <div className="container">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 10 }}>
            <Activity size={15} color="var(--color-primary)" />
            <span style={{ fontFamily: "var(--font-heading)", color: "var(--color-text-primary)", letterSpacing: "0.01em" }}>
              MediScan AI
            </span>
          </div>
          <p>Smart Medical Report Analyzer — By Shreyansh, Ishika, Arnav & Mokshita</p>
          <p style={{ marginTop: 6, fontSize: "12px", color: "var(--color-text-muted)" }}>
            For demonstration purposes only. Not a substitute for professional medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
