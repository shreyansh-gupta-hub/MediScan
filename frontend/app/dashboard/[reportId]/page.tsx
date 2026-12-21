"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {   motion,   AnimatePresence,   useMotionValue,   useSpring,   useTransform,   type Variants } from "framer-motion";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";
import {
  Activity, AlertCircle, Brain, Salad, Dumbbell, HeartPulse,
  Printer, Upload, ArrowLeft, Loader2, Info, ChevronRight
} from "lucide-react";
import axios from "axios";
import Navbar from "@/components/Navbar";
import StatusBadge from "@/components/StatusBadge";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface Biomarker {
  marker_id?: number;
  marker_name: string;
  extracted_value: number | null;
  unit: string;
  risk_category: string;
  ai_explanation: string;
  ref_low?: number | null;
  ref_high?: number | null;
}

interface AnalysisResult {
  report_id: number;
  health_score: number;
  biomarkers: Biomarker[];
  ai_summary: string;
  recommendations: string[];
}

const REFERENCE_RANGES: Record<string, { low: number | null; high: number | null; unit: string }> = {
  "hemoglobin":        { low: 12.0, high: 17.5, unit: "g/dL" },
  "ldl cholesterol":   { low: null, high: 130.0, unit: "mg/dL" },
  "hdl cholesterol":   { low: 40.0, high: null,  unit: "mg/dL" },
  "total cholesterol": { low: null, high: 200.0, unit: "mg/dL" },
  "blood sugar (fasting)": { low: 70.0, high: 100.0, unit: "mg/dL" },
  "hba1c (avg blood sugar)": { low: null, high: 5.7, unit: "%" },
  "triglycerides":     { low: null, high: 150.0, unit: "mg/dL" },
  "creatinine":        { low: 0.6, high: 1.2, unit: "mg/dL" },
  "urea":              { low: 7.0, high: 20.0, unit: "mg/dL" },
  "uric acid":         { low: 2.4, high: 7.0, unit: "mg/dL" },
  "white blood cells (wbc)": { low: 4.0, high: 11.0, unit: "×10³/µL" },
  "red blood cells (rbc)":   { low: 4.2, high: 5.9, unit: "×10⁶/µL" },
  "platelet count":    { low: 150.0, high: 400.0, unit: "×10³/µL" },
  "sodium":            { low: 136.0, high: 145.0, unit: "mEq/L" },
  "potassium":         { low: 3.5, high: 5.1, unit: "mEq/L" },
  "calcium":           { low: 8.6, high: 10.3, unit: "mg/dL" },
  "tsh (thyroid)":     { low: 0.4, high: 4.0, unit: "µIU/mL" },
  "vitamin d":         { low: 30.0, high: 100.0, unit: "ng/mL" },
  "vitamin b12":       { low: 200.0, high: 900.0, unit: "pg/mL" },
  "ferritin":          { low: 12.0, high: 300.0, unit: "ng/mL" },
  "iron":              { low: 60.0, high: 170.0, unit: "µg/dL" },
  "bilirubin":         { low: null, high: 1.2, unit: "mg/dL" },
  "alt (liver enzyme)": { low: null, high: 40.0, unit: "U/L" },
  "ast (liver enzyme)": { low: null, high: 40.0, unit: "U/L" },
  "alkaline phosphatase": { low: null, high: 120.0, unit: "U/L" },
};

function getIdealRange(b: Biomarker) {
  if (b.ref_low != null || b.ref_high != null) return { low: b.ref_low ?? null, high: b.ref_high ?? null, unit: b.unit };
  const key = b.marker_name.toLowerCase().trim();
  for (const [rk, rv] of Object.entries(REFERENCE_RANGES)) {
    if (key.includes(rk) || rk.includes(key)) return rv;
  }
  return null;
}

function formatRange(r: { low: number | null; high: number | null; unit: string }): string {
  if (r.low != null && r.high != null) return `${r.low} – ${r.high} ${r.unit}`;
  if (r.low != null) return `\u2265 ${r.low} ${r.unit}`;
  if (r.high != null) return `\u2264 ${r.high} ${r.unit}`;
  return "—";
}

/* ── Velocity-tilt card ──────────────────────────────────────────────────── */
function TiltCard({ children, style, onClick }: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const sx = useSpring(rawX, { stiffness: 200, damping: 22 });
  const sy = useSpring(rawY, { stiffness: 200, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [5, -5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-5, 5]);

  return (
    <motion.div
      ref={ref}
      style={{ ...style, rotateX, rotateY, transformStyle: "preserve-3d", transformPerspective: 700 }}
      onMouseMove={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        rawX.set((e.clientX - rect.left) / rect.width - 0.5);
        rawY.set((e.clientY - rect.top) / rect.height - 0.5);
      }}
      onMouseLeave={() => { rawX.set(0); rawY.set(0); }}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}

/* ── Pill tab glide (filter) ─────────────────────────────────────────────── */
type Filter = "All" | "Critical" | "Moderate" | "Normal";
const FILTERS: Filter[] = ["All", "Critical", "Moderate", "Normal"];

function FilterTabs({ active, onChange, counts }: {
  active: Filter;
  onChange: (f: Filter) => void;
  counts: Record<Filter, number>;
}) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [glider, setGlider] = useState({ left: 4, width: 60 });

  useEffect(() => {
    const idx = FILTERS.indexOf(active);
    const el = tabRefs.current[idx];
    if (el) setGlider({ left: el.offsetLeft, width: el.offsetWidth });
  }, [active]);

  return (
    <div className="pill-tabs">
      <div className="pill-tab-glider" style={{ left: glider.left, width: glider.width }} />
      {FILTERS.map((f, i) => (
        <button
          key={f}
          ref={el => { tabRefs.current[i] = el; }}
          className={`pill-tab ${active === f ? "active" : ""}`}
          onClick={() => onChange(f)}
          onMouseEnter={() => {
            const el = tabRefs.current[i];
            if (el) setGlider({ left: el.offsetLeft, width: el.offsetWidth });
          }}
          onMouseLeave={() => {
            const idx = FILTERS.indexOf(active);
            const el = tabRefs.current[idx];
            if (el) setGlider({ left: el.offsetLeft, width: el.offsetWidth });
          }}
        >
          {f}
          <span style={{
            marginLeft: 5,
            background: active === f ? "rgba(255,255,255,0.15)" : "var(--color-surface-4)",
            color: active === f ? "var(--color-text-primary)" : "var(--color-text-muted)",
            borderRadius: "var(--radius-full)",
            padding: "1px 6px",
            fontSize: "10px",
            fontWeight: 600,
          }}>
            {counts[f]}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ── Biomarker detail modal ───────────────────────────────────────────────── */
function BiomarkerModal({ marker, onClose }: { marker: Biomarker | null; onClose: () => void }) {
  if (!marker) return null;
  const riskColor = marker.risk_category === "Critical" ? "var(--color-danger)"
    : marker.risk_category === "Moderate" ? "var(--color-warning)"
    : "var(--color-success)";
  const idealRange = getIdealRange(marker);

  return (
    <AnimatePresence>
      {marker && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,0.65)",
            zIndex: 200,
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20,
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border-bright)",
              borderRadius: "var(--radius-xl)",
              padding: "32px",
              width: "min(500px, 90vw)",
              boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "22px", fontWeight: 400, marginBottom: 8, letterSpacing: "-0.01em" }}>
                  {marker.marker_name}
                </h3>
                <StatusBadge risk={marker.risk_category} />
              </div>
              <button onClick={onClose} style={{
                background: "var(--color-surface-3)",
                border: "1px solid var(--color-border)",
                color: "var(--color-text-secondary)",
                borderRadius: "50%", width: 34, height: 34,
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "16px",
              }}>
                ✕
              </button>
            </div>

            {/* Value */}
            <div style={{
              background: "var(--color-surface-2)",
              border: `1px solid ${riskColor}22`,
              borderLeft: `3px solid ${riskColor}`,
              borderRadius: "var(--radius-md)",
              padding: "16px 20px", marginBottom: 16,
            }}>
              <div style={{ fontSize: "11px", color: "var(--color-text-muted)", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 6 }}>
                Measured Value
              </div>
              <div style={{ fontFamily: "var(--font-heading)", fontStyle: "italic", fontSize: "36px", color: riskColor, lineHeight: 1 }}>
                {marker.extracted_value ?? "—"}
                <span style={{ fontSize: "16px", fontWeight: 400, color: "var(--color-text-muted)", marginLeft: 8 }}>
                  {marker.unit}
                </span>
              </div>
              {idealRange && (
                <div style={{ marginTop: 8, fontSize: "12px", color: "var(--color-text-muted)" }}>
                  Ideal: {formatRange(idealRange)}
                </div>
              )}
            </div>

            {/* AI explanation */}
            <div style={{
              background: "rgba(99,102,241,0.07)",
              border: "1px solid rgba(99,102,241,0.15)",
              borderRadius: "var(--radius-md)",
              padding: "16px 20px", marginBottom: 16,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
                <Brain size={15} color="var(--color-primary)" strokeWidth={1.5} />
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-primary)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  AI Explanation
                </span>
              </div>
              <p style={{ fontSize: "14px", color: "var(--color-text-secondary)", lineHeight: 1.75, fontWeight: 300 }}>
                {marker.ai_explanation || "No explanation available."}
              </p>
            </div>

            <p style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "flex", alignItems: "center", gap: 5 }}>
              <Info size={11} strokeWidth={2} />
              AI-generated guidance. Always consult your doctor for medical decisions.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Health gauge ─────────────────────────────────────────────────────────── */
function HealthGauge({ score }: { score: number }) {
  const color = score >= 70 ? "var(--color-success)" : score >= 40 ? "var(--color-warning)" : "var(--color-danger)";
  const label = score >= 70 ? "Good" : score >= 40 ? "Moderate" : "At Risk";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ position: "relative", width: 150, height: 150 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%" cy="50%"
            innerRadius="70%" outerRadius="88%"
            startAngle={220} endAngle={-40}
            data={[{ value: score, fill: color }]}
            barSize={10}
          >
            <RadialBar dataKey="value" cornerRadius={5} background={{ fill: "rgba(255,255,255,0.05)" }} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ fontFamily: "var(--font-heading)", fontStyle: "italic", fontSize: "34px", color, letterSpacing: "-0.02em" }}>
            {score}
          </div>
          <div style={{ fontSize: "10px", fontWeight: 600, color, textTransform: "uppercase", letterSpacing: "0.1em" }}>
            {label}
          </div>
        </div>
      </div>
      <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.4)", marginTop: 6 }}>out of 100</div>
    </div>
  );
}

/* ── Skeleton dashboard ──────────────────────────────────────────────────── */
function DashboardSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="skeleton" style={{ height: 180, borderRadius: "var(--radius-xl)" }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} className="skeleton" style={{ height: 120, borderRadius: "var(--radius-lg)" }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 160, borderRadius: "var(--radius-xl)" }} />
    </div>
  );
}

const SECTION: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
  },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.48,
      delay: i * 0.09,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

const REC_ICONS = [<Salad size={20} strokeWidth={1.5} />, <Dumbbell size={20} strokeWidth={1.5} />, <HeartPulse size={20} strokeWidth={1.5} />];
const REC_COLORS = ["var(--color-success)", "var(--color-primary)", "var(--color-danger)"];

/* ── Main page ─────────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const params = useParams();
  const router = useRouter();
  const reportId = params?.reportId;

  const [data, setData] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [selectedMarker, setSelectedMarker] = useState<Biomarker | null>(null);
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    if (!reportId) return;
    axios.get(`${API_URL}/api/report/${reportId}`)
      .then((r) => setData(r.data))
      .catch((e) => setErr(e?.response?.data?.detail ?? "Failed to load report."))
      .finally(() => setLoading(false));
  }, [reportId]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
        <Navbar />
        <div className="container" style={{ paddingTop: 56, paddingBottom: 80 }}>
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (err || !data) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
        <Navbar />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 20 }}>
          <AlertCircle size={44} color="var(--color-danger)" strokeWidth={1.5} />
          <h2 style={{ fontFamily: "var(--font-heading)", fontWeight: 400 }}>Report Not Found</h2>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "14px" }}>{err}</p>
          <button onClick={() => router.push("/upload")} className="btn-primary">
            <Upload size={15} strokeWidth={2.5} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const critical = data.biomarkers.filter(b => b.risk_category === "Critical");
  const moderate = data.biomarkers.filter(b => b.risk_category === "Moderate");
  const normal   = data.biomarkers.filter(b => b.risk_category === "Normal");

  const counts: Record<Filter, number> = {
    All: data.biomarkers.length,
    Critical: critical.length,
    Moderate: moderate.length,
    Normal: normal.length,
  };

  const displayMarkers = filter === "All"      ? [...critical, ...moderate, ...normal]
    : filter === "Critical" ? critical
    : filter === "Moderate" ? moderate
    : normal;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      <Navbar />
      <BiomarkerModal marker={selectedMarker} onClose={() => setSelectedMarker(null)} />

      <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
        {/* Nav bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28, flexWrap: "wrap", gap: 10 }}>
          <button
            onClick={() => router.push("/upload")}
            className="btn-secondary"
            style={{ padding: "8px 16px", fontSize: "13px" }}
          >
            <ArrowLeft size={14} strokeWidth={2} />
            New Report
          </button>
          <button
            onClick={() => window.print()}
            className="btn-secondary"
            style={{ padding: "8px 16px", fontSize: "13px" }}
          >
            <Printer size={14} strokeWidth={2} />
            Print Summary
          </button>
        </div>

        {/* ── Summary header ── */}
        <motion.div
          variants={SECTION} initial="hidden" animate="visible" custom={0}
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border-bright)",
            borderRadius: "var(--radius-xl)",
            padding: "32px 36px",
            marginBottom: 20,
            display: "flex", alignItems: "center", gap: 36,
            flexWrap: "wrap",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Background glow */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
            background: "radial-gradient(ellipse at top left, rgba(99,102,241,0.08) 0%, transparent 60%)",
            pointerEvents: "none",
          }} />

          <div style={{ flex: 1, minWidth: 220, position: "relative" }}>
            <div style={{
              fontSize: "11px", color: "var(--color-text-muted)",
              letterSpacing: "0.08em", textTransform: "uppercase",
              marginBottom: 8, display: "flex", alignItems: "center", gap: 6,
            }}>
              <Activity size={11} strokeWidth={2.5} />
              Report #{data.report_id} Analysis
            </div>
            <h1 style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(24px, 3vw, 36px)",
              fontWeight: 400,
              letterSpacing: "-0.02em",
              marginBottom: 20,
            }}>
              Health Analysis Dashboard
            </h1>
            <div className="stat-pills" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[
                { label: "Total Markers", value: data.biomarkers.length, color: "var(--color-text-secondary)" },
                { label: "Critical", value: critical.length, color: "var(--color-danger)" },
                { label: "Moderate", value: moderate.length, color: "var(--color-warning)" },
                { label: "Normal", value: normal.length, color: "var(--color-success)" },
              ].map((s) => (
                <div key={s.label} style={{
                  background: "var(--color-surface-3)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  padding: "10px 14px",
                }}>
                  <div style={{ fontSize: "10px", color: "var(--color-text-muted)", letterSpacing: "0.07em", textTransform: "uppercase" }}>
                    {s.label}
                  </div>
                  <div style={{ fontFamily: "var(--font-heading)", fontStyle: "italic", fontSize: "24px", color: s.color, letterSpacing: "-0.02em" }}>
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <HealthGauge score={data.health_score} />
        </motion.div>

        {/* ── Biomarkers ── */}
        {data.biomarkers.length > 0 && (
          <motion.div variants={SECTION} initial="hidden" animate="visible" custom={1} style={{ marginBottom: 20 }}>
            <div style={{
              display: "flex", alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16, flexWrap: "wrap", gap: 10,
            }}>
              <div>
                <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "22px", fontWeight: 400, letterSpacing: "-0.01em" }}>
                  Biomarker Results
                </h2>
                <p style={{ color: "var(--color-text-muted)", fontSize: "12px", marginTop: 3 }}>
                  Select any card for the AI explanation
                </p>
              </div>
              <FilterTabs active={filter} onChange={setFilter} counts={counts} />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={filter}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid-3"
              >
                {displayMarkers.map((b, i) => {
                  const riskBorderClass =
                    b.risk_category === "Critical" ? "risk-border-critical"
                    : b.risk_category === "Moderate" ? "risk-border-moderate"
                    : "risk-border-normal";
                  const idealRange = getIdealRange(b);
                  const riskColor = b.risk_category === "Critical" ? "var(--color-danger)"
                    : b.risk_category === "Moderate" ? "var(--color-warning)"
                    : "var(--color-success)";

                  return (
                    <TiltCard
                      key={b.marker_id ?? i}
                      style={{ cursor: "pointer", height: "100%" }}
                      onClick={() => setSelectedMarker(b)}
                    >
                      <div
                        className={`card card-hover ${riskBorderClass}`}
                        style={{ height: "100%", cursor: "pointer" }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                          <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-text-primary)", flex: 1, lineHeight: 1.4 }}>
                            {b.marker_name}
                          </div>
                          <StatusBadge risk={b.risk_category} size="sm" />
                        </div>

                        <div style={{ display: "flex", alignItems: "stretch", gap: 0 }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontFamily: "var(--font-heading)",
                              fontStyle: "italic",
                              fontSize: "30px",
                              color: riskColor,
                              letterSpacing: "-0.02em",
                              lineHeight: 1,
                              marginBottom: 4,
                            }}>
                              {b.extracted_value ?? "—"}
                              <span style={{ fontSize: "14px", fontWeight: 400, color: "var(--color-text-muted)", marginLeft: 5 }}>
                                {b.unit}
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--color-text-muted)", fontSize: "11px" }}>
                              <Info size={10} strokeWidth={2} />
                              View explanation
                              <ChevronRight size={10} strokeWidth={2} />
                            </div>
                          </div>

                          {idealRange && (
                            <>
                              <div style={{
                                width: 1,
                                background: "linear-gradient(180deg, transparent, var(--color-border) 30%, var(--color-border) 70%, transparent)",
                                margin: "0 14px",
                                flexShrink: 0,
                              }} />
                              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 90, maxWidth: 120, flexShrink: 0 }}>
                                <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 }}>
                                  Ideal
                                </div>
                                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", lineHeight: 1.4 }}>
                                  {formatRange(idealRange)}
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}

        {data.biomarkers.length === 0 && (
          <motion.div variants={SECTION} initial="hidden" animate="visible" custom={1}
            style={{
              textAlign: "center", padding: "48px",
              background: "var(--color-warning-dim)",
              border: "1px solid rgba(251,191,36,0.2)",
              borderRadius: "var(--radius-xl)", marginBottom: 20,
            }}
          >
            <AlertCircle size={36} color="var(--color-warning)" strokeWidth={1.5} style={{ marginBottom: 12 }} />
            <h3 style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: "20px", marginBottom: 8 }}>
              No biomarkers detected
            </h3>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", fontWeight: 300 }}>
              The OCR engine could not extract recognizable medical values. Try uploading a clearer image or text-based PDF.
            </p>
          </motion.div>
        )}

        {/* ── AI Summary ── */}
        <motion.div variants={SECTION} initial="hidden" animate="visible" custom={2} style={{ marginBottom: 20 }}>
          <div style={{
            background: "var(--color-surface)",
            borderRadius: "var(--radius-xl)",
            border: "1px solid var(--color-border)",
            overflow: "hidden",
          }}>
            <div style={{
              padding: "18px 24px",
              borderBottom: "1px solid var(--color-border)",
              background: "rgba(99,102,241,0.06)",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <Brain size={17} color="var(--color-primary)" strokeWidth={1.5} />
              <span style={{
                fontFamily: "var(--font-body)",
                fontWeight: 600, fontSize: "13px",
                color: "var(--color-primary)",
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}>
                AI Health Summary
              </span>
            </div>
            <div style={{ padding: "24px 28px" }}>
              <p style={{
                fontSize: "15px", lineHeight: 1.85,
                color: "var(--color-text-secondary)",
                fontStyle: "italic",
                fontFamily: "var(--font-heading)",
                fontWeight: 400,
                letterSpacing: "-0.005em",
              }}>
                &ldquo;{data.ai_summary}&rdquo;
              </p>
            </div>
          </div>
        </motion.div>

        {/* ── Recommendations ── */}
        <motion.div variants={SECTION} initial="hidden" animate="visible" custom={3}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "22px", fontWeight: 400, marginBottom: 16, letterSpacing: "-0.01em" }}>
            Personalized Recommendations
          </h2>
          <div className="recs-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
            {data.recommendations.map((rec, i) => (
              <TiltCard key={i}>
                <div style={{
                  background: "var(--color-surface)",
                  border: `1px solid ${REC_COLORS[i % 3]}1a`,
                  borderRadius: "var(--radius-lg)",
                  padding: "22px",
                  height: "100%",
                }}>
                  <div style={{
                    width: 40, height: 40,
                    borderRadius: "var(--radius-sm)",
                    background: `${REC_COLORS[i % 3]}15`,
                    color: REC_COLORS[i % 3],
                    display: "flex", alignItems: "center", justifyContent: "center",
                    marginBottom: 14,
                  }}>
                    {REC_ICONS[i % 3]}
                  </div>
                  <p style={{ fontSize: "13px", lineHeight: 1.75, color: "var(--color-text-secondary)", fontWeight: 300 }}>
                    {rec}
                  </p>
                </div>
              </TiltCard>
            ))}
          </div>
        </motion.div>

        {/* Disclaimer */}
        <motion.div variants={SECTION} initial="hidden" animate="visible" custom={4}
          style={{
            marginTop: 36,
            padding: "14px 18px",
            background: "var(--color-warning-dim)",
            border: "1px solid rgba(251,191,36,0.15)",
            borderRadius: "var(--radius-md)",
            fontSize: "12px",
            color: "var(--color-warning)",
            display: "flex", alignItems: "flex-start", gap: 8,
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} strokeWidth={2} />
          <span>
            <strong>Medical Disclaimer:</strong> This analysis is AI-generated for informational purposes only.
            It is not a diagnosis. Always consult a qualified healthcare professional for medical advice.
          </span>
        </motion.div>

        <style>{`
          @media(max-width:640px) {
            .recs-grid { grid-template-columns: 1fr !important; }
          }
        `}</style>
      </div>
    </div>
  );
}
