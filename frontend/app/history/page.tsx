"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  History, Upload, Activity, Clock, ArrowRight,
  AlertCircle, CheckCircle2, AlertTriangle,
  FileText, RefreshCw, ChevronRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface ReportSummary {
  report_id: number;
  upload_timestamp: string;
  document_url: string;
  overall_health_score: number | null;
  analyzed: boolean;
}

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
/* ── Skeleton row ──────────────────────────────────────────────────────────── */
function SkeletonRow() {
  return (
    <div style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "var(--radius-lg)",
      padding: "20px 24px",
      display: "flex", alignItems: "center", gap: 20,
    }}>
      <div className="skeleton" style={{ width: 52, height: 52, borderRadius: "50%", flexShrink: 0 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="skeleton" style={{ width: "40%", height: 16 }} />
        <div className="skeleton" style={{ width: "25%", height: 12 }} />
      </div>
      <div className="skeleton" style={{ width: 100, height: 36, borderRadius: "var(--radius-full)" }} />
    </div>
  );
}

/* ── Score ring ────────────────────────────────────────────────────────────── */
function ScoreRing({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <div style={{
        width: 52, height: 52, borderRadius: "50%",
        background: "var(--color-surface-3)",
        border: "1px solid var(--color-border)",
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}>
        <Clock size={18} color="var(--color-text-muted)" strokeWidth={1.5} />
      </div>
    );
  }

  const color = score >= 70 ? "var(--color-success)" : score >= 40 ? "var(--color-warning)" : "var(--color-danger)";
  const label = score >= 70 ? "Good" : score >= 40 ? "Fair" : "Risk";

  return (
    <div style={{
      width: 52, height: 52, borderRadius: "50%",
      background: `${color}14`,
      border: `2px solid ${color}`,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      flexShrink: 0,
    }}>
      <span style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: "14px", color, lineHeight: 1, fontStyle: "italic" }}>
        {score}
      </span>
      <span style={{ fontSize: "8px", fontWeight: 600, color, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        {label}
      </span>
    </div>
  );
}

function formatDate(ts: string) {
  if (!ts) return "—";
  try {
    const d = new Date(ts.includes("T") ? ts : ts + "Z");
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch { return ts; }
}

function getFilename(url: string) {
  return url?.split("/").pop() ?? url;
}

/* ── Page ─────────────────────────────────────────────────────────────────── */
export default function HistoryPage() {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await axios.get(`${API_URL}/api/reports`);
      setReports(res.data.reports ?? []);
      setError("");
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "Failed to load report history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchReports(); }, []);

  const analyzedReports = reports.filter((r) => r.analyzed);
  const avgScore = analyzedReports.length > 0
    ? Math.round(analyzedReports.reduce((s, r) => s + (r.overall_health_score ?? 0), 0) / analyzedReports.length)
    : null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      <Navbar />

      {/* ── Page header ── */}
      <section style={{
        borderBottom: "1px solid var(--color-border)",
        padding: "60px 0 52px",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: "-120px", right: "-80px",
          width: 400, height: 400, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div className="container" style={{ position: "relative" }}>
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              background: "rgba(99,102,241,0.1)",
              color: "#a5b4fc",
              border: "1px solid rgba(99,102,241,0.2)",
              borderRadius: "var(--radius-full)",
              padding: "4px 13px",
              fontSize: "11px", fontWeight: 600,
              letterSpacing: "0.06em", textTransform: "uppercase",
              marginBottom: 20,
            }}>
              <History size={11} strokeWidth={2.5} />
              Report History
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp} initial="hidden" animate="visible" custom={1}
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(32px, 5vw, 56px)",
              fontWeight: 400,
              letterSpacing: "-0.025em",
              marginBottom: 12,
            }}
          >
            Your analysis{" "}
            <span className="gradient-text" style={{ fontStyle: "italic" }}>history</span>
          </motion.h1>
          <motion.p
            variants={fadeUp} initial="hidden" animate="visible" custom={2}
            style={{ color: "var(--color-text-secondary)", fontSize: "15px", maxWidth: 480, fontWeight: 300 }}
          >
            All past uploads and AI analyses — click any card to revisit the full dashboard.
          </motion.p>

          {/* Quick stats */}
          {!loading && reports.length > 0 && (
            <motion.div
              variants={fadeUp} initial="hidden" animate="visible" custom={3}
              style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}
            >
              {[
                { label: "Total Uploads",    value: reports.length,   color: "var(--color-primary)" },
                { label: "Analyzed",          value: analyzedReports.length, color: "var(--color-success)" },
                { label: "Avg Health Score", value: avgScore !== null ? `${avgScore}` : "—", color: "var(--color-accent)" },
              ].map((s) => (
                <div key={s.label} style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  padding: "12px 20px",
                }}>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase" }}>
                    {s.label}
                  </div>
                  <div style={{
                    fontFamily: "var(--font-heading)",
                    fontStyle: "italic",
                    fontSize: "26px",
                    color: s.color,
                    marginTop: 2,
                    letterSpacing: "-0.02em",
                  }}>
                    {s.value}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* ── Content ── */}
      <div className="container" style={{ paddingTop: 36, paddingBottom: 80 }}>

        {/* Action bar */}
        <div style={{
          display: "flex", justifyContent: "space-between",
          alignItems: "center", marginBottom: 24,
          flexWrap: "wrap", gap: 12,
        }}>
          <div style={{
            fontFamily: "var(--font-body)",
            fontSize: "13px",
            color: "var(--color-text-muted)",
            letterSpacing: "0.03em",
          }}>
            {loading ? "Loading..." : reports.length === 0 ? "No reports yet" : `${reports.length} report${reports.length !== 1 ? "s" : ""}`}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => fetchReports(true)}
              disabled={refreshing}
              className="btn-secondary"
              style={{ padding: "8px 16px", fontSize: "13px", opacity: refreshing ? 0.5 : 1 }}
            >
              <RefreshCw size={13} style={{ animation: refreshing ? "spin 1s linear infinite" : "none" }} strokeWidth={2} />
              Refresh
            </button>
            <Link href="/upload" className="btn-primary" style={{ padding: "8px 16px", fontSize: "13px" }}>
              <Upload size={13} strokeWidth={2.5} />
              New Upload
            </Link>
          </div>
        </div>

        {/* Skeleton loading */}
        {loading && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[0, 1, 2, 3].map((i) => <SkeletonRow key={i} />)}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <motion.div variants={fadeUp} initial="hidden" animate="visible"
            style={{
              display: "flex", alignItems: "flex-start", gap: 12,
              background: "var(--color-danger-dim)",
              border: "1px solid rgba(248,113,113,0.2)",
              borderRadius: "var(--radius-lg)", padding: "20px 24px",
              color: "var(--color-danger)",
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} strokeWidth={1.5} />
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4, fontSize: "14px" }}>Failed to load history</div>
              <div style={{ fontSize: "13px", opacity: 0.8 }}>{error}</div>
            </div>
          </motion.div>
        )}

        {/* Empty state */}
        {!loading && !error && reports.length === 0 && (
          <motion.div
            variants={fadeUp} initial="hidden" animate="visible"
            style={{
              textAlign: "center", padding: "72px 40px",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-xl)",
            }}
          >
            <div style={{
              width: 72, height: 72, borderRadius: "var(--radius-lg)",
              background: "var(--color-primary-dim)",
              border: "1px solid rgba(99,102,241,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px",
            }}>
              <History size={30} color="var(--color-primary)" strokeWidth={1.5} />
            </div>
            <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "24px", fontWeight: 400, marginBottom: 10 }}>
              No reports yet
            </h3>
            <p style={{ color: "var(--color-text-secondary)", marginBottom: 28, maxWidth: 340, margin: "0 auto 28px", fontWeight: 300, fontSize: "14px" }}>
              Upload your first medical report to receive AI-powered insights.
            </p>
            <Link href="/upload" className="btn-primary" style={{ fontSize: "14px" }}>
              <Upload size={15} strokeWidth={2.5} />
              Upload Your First Report
              <ArrowRight size={14} strokeWidth={2.5} />
            </Link>
          </motion.div>
        )}

        {/* Reports list */}
        {!loading && !error && reports.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {reports.map((r, i) => {
              const score = r.overall_health_score;
              const riskColor = !r.analyzed
                ? "var(--color-text-muted)"
                : score !== null && score >= 70 ? "var(--color-success)"
                : score !== null && score >= 40 ? "var(--color-warning)"
                : "var(--color-danger)";

              const riskLabel = !r.analyzed ? "Pending"
                : score !== null && score >= 70 ? "Good Health"
                : score !== null && score >= 40 ? "Needs Attention"
                : "At Risk";

              const RiskIcon = !r.analyzed ? Clock
                : score !== null && score >= 70 ? CheckCircle2
                : score !== null && score >= 40 ? AlertTriangle
                : AlertCircle;

              return (
                <motion.div
                  key={r.report_id}
                  variants={fadeUp} initial="hidden" animate="visible" custom={i * 0.5}
                  whileHover={{ y: -2 }}
                  style={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "var(--radius-lg)",
                    padding: "18px 22px",
                    display: "flex", alignItems: "center", gap: 18,
                    transition: "border-color 0.2s, box-shadow 0.2s",
                    flexWrap: "wrap",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border-bright)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 32px rgba(0,0,0,0.4)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "none";
                  }}
                >
                  <ScoreRing score={r.analyzed ? score : null} />

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, flexWrap: "wrap" }}>
                      <span style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: "15px" }}>
                        Report #{r.report_id}
                      </span>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 4,
                        background: `${riskColor}14`,
                        color: riskColor,
                        border: `1px solid ${riskColor}22`,
                        borderRadius: "var(--radius-full)",
                        padding: "2px 9px",
                        fontSize: "11px", fontWeight: 600, letterSpacing: "0.03em",
                      }}>
                        <RiskIcon size={11} strokeWidth={2.5} />
                        {riskLabel}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--color-text-muted)", fontSize: "12px", marginBottom: 4 }}>
                      <Clock size={11} strokeWidth={2} />
                      {formatDate(r.upload_timestamp)}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--color-text-muted)", fontSize: "12px" }}>
                      <FileText size={11} strokeWidth={2} />
                      <span style={{ fontFamily: "monospace", opacity: 0.6, fontSize: "11px" }}>
                        {getFilename(r.document_url)}
                      </span>
                    </div>
                  </div>

                  {r.analyzed && score !== null && (
                    <div style={{ textAlign: "right", minWidth: 56 }}>
                      <div style={{
                        fontFamily: "var(--font-heading)",
                        fontStyle: "italic",
                        fontSize: "30px",
                        color: riskColor,
                        lineHeight: 1,
                        letterSpacing: "-0.02em",
                      }}>
                        {score}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--color-text-muted)", marginTop: 2 }}>/ 100</div>
                    </div>
                  )}

                  {r.analyzed ? (
                    <Link href={`/dashboard/${r.report_id}`} className="btn-secondary" style={{ padding: "9px 16px", fontSize: "13px", flexShrink: 0 }}>
                      View Dashboard
                      <ChevronRight size={13} strokeWidth={2} />
                    </Link>
                  ) : (
                    <Link href="/upload" className="btn-secondary" style={{ padding: "9px 16px", fontSize: "13px", flexShrink: 0 }}>
                      <Activity size={13} strokeWidth={2} />
                      Analyze
                    </Link>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Bottom CTA */}
        {!loading && !error && reports.length > 0 && (
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible"
            viewport={{ once: true }}
            style={{
              marginTop: 36,
              background: "var(--color-surface)",
              border: "1px solid var(--color-border-bright)",
              borderRadius: "var(--radius-xl)",
              padding: "32px 36px",
              display: "flex", alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap", gap: 20,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div style={{
              position: "absolute", top: "50%", left: 0,
              transform: "translateY(-50%)",
              width: 300, height: 200,
              background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)",
              pointerEvents: "none",
            }} />
            <div style={{ position: "relative" }}>
              <div style={{ fontFamily: "var(--font-heading)", fontSize: "20px", fontWeight: 400, marginBottom: 5, letterSpacing: "-0.01em" }}>
                Want to track new results?
              </div>
              <div style={{ color: "var(--color-text-secondary)", fontSize: "13px", fontWeight: 300 }}>
                Upload another report and receive instant AI-powered insights.
              </div>
            </div>
            <Link href="/upload" className="btn-primary" style={{ fontSize: "14px", position: "relative" }}>
              <Upload size={14} strokeWidth={2.5} />
              Upload New Report
              <ArrowRight size={14} strokeWidth={2.5} />
            </Link>
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <footer style={{
        borderTop: "1px solid var(--color-border)",
        padding: "28px 0",
        textAlign: "center",
        fontSize: "13px",
        color: "var(--color-text-muted)",
      }}>
        <div className="container">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 8 }}>
            <Activity size={14} color="var(--color-primary)" />
            <span style={{ fontFamily: "var(--font-heading)", color: "var(--color-text-primary)" }}>MediScan AI</span>
          </div>
          <p>For demonstration purposes only. Not a substitute for professional medical advice.</p>
        </div>
      </footer>
    </div>
  );
}
