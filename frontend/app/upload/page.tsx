"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, FileText, X, CheckCircle, AlertCircle, ArrowRight
} from "lucide-react";
import Navbar from "@/components/Navbar";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type UploadState = "idle" | "uploading" | "analyzing" | "done" | "error";

const STEPS = [
  { key: "upload",   label: "Upload" },
  { key: "ocr",      label: "OCR Extract" },
  { key: "ai",       label: "AI Analyze" },
  { key: "dashboard",label: "Dashboard" },
];

const STEP_PROGRESS: Record<UploadState, number> = {
  idle:      0,
  uploading: 20,
  analyzing: 65,
  done:      100,
  error:     0,
};

/* ── Animated progress button ─────────────────────────────────────────────── */
function ProgressButton({
  state,
  onClick,
}: {
  state: UploadState;
  onClick: () => void;
}) {
  const isProcessing = state === "uploading" || state === "analyzing";
  const progress = STEP_PROGRESS[state];

  const label =
    state === "idle"      ? "Analyze Report" :
    state === "uploading" ? "Uploading..." :
    state === "analyzing" ? "Analyzing with AI..." :
    state === "done"      ? "Complete" : "Retry";

  return (
    <button
      onClick={onClick}
      disabled={isProcessing || state === "done"}
      style={{
        position: "relative",
        width: "100%",
        padding: "15px",
        borderRadius: "var(--radius-full)",
        border: "none",
        cursor: isProcessing || state === "done" ? "default" : "pointer",
        overflow: "hidden",
        background: state === "done" ? "var(--color-success)" : "var(--color-primary)",
        color: "#fff",
        fontFamily: "var(--font-body)",
        fontWeight: 600,
        fontSize: "15px",
        letterSpacing: "0.01em",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        transition: "background 0.4s ease",
        boxShadow: isProcessing
          ? "none"
          : "0 0 20px rgba(99,102,241,0.35)",
      }}
    >
      {/* Progress fill layer */}
      <motion.div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.25)",
          transformOrigin: "left center",
        }}
        animate={{ scaleX: isProcessing ? 1 - progress / 100 : 0 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
      {/* Progress glow sweep */}
      {isProcessing && (
        <motion.div
          style={{
            position: "absolute",
            left: 0, top: 0, bottom: 0,
            background: "rgba(255,255,255,0.08)",
            borderRadius: "inherit",
          }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      )}

      {/* Label */}
      <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 8 }}>
        {state === "done" ? (
          <><CheckCircle size={16} strokeWidth={2.5} />Analysis Complete</>
        ) : isProcessing ? (
          <><span className="spinner" />{ label }</>
        ) : (
          <><ArrowRight size={16} strokeWidth={2.5} />{ label }</>
        )}
      </span>
    </button>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */
export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [state, setState] = useState<UploadState>("idle");
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const ALLOWED = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

  const handleFile = useCallback((f: File) => {
    if (!ALLOWED.includes(f.type)) {
      setError("Only PDF, JPG, or PNG files are supported.");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError("File is too large. Max size is 20 MB.");
      return;
    }
    setError("");
    setFile(f);
    if (f.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(f));
    } else {
      setPreview(null);
    }
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleAnalyze = async () => {
    if (!file) return;
    setState("uploading");
    setStatusMsg("Uploading report...");
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const uploadRes = await axios.post(`${API_URL}/api/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const { report_id } = uploadRes.data;

      setState("analyzing");
      setStatusMsg("Running AI analysis — extracting biomarkers...");
      await axios.post(`${API_URL}/api/analyze/${report_id}`);

      setState("done");
      setStatusMsg("Analysis complete!");
      setTimeout(() => router.push(`/dashboard/${report_id}`), 900);
    } catch (err: any) {
      setState("error");
      setError(err?.response?.data?.detail ?? err?.message ?? "Something went wrong.");
    }
  };

  const reset = () => {
    setFile(null); setPreview(null);
    setState("idle"); setError(""); setStatusMsg("");
  };

  const isProcessing = state === "uploading" || state === "analyzing";
  const currentStepIdx = state === "uploading" ? 0 : state === "analyzing" ? 2 : state === "done" ? 3 : -1;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      <Navbar />

      <div className="container" style={{ paddingTop: 64, paddingBottom: 96 }}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{ textAlign: "center", marginBottom: 52 }}
        >
          <h1 style={{
            fontFamily: "var(--font-heading)",
            fontSize: "clamp(32px, 5vw, 56px)",
            fontWeight: 400,
            letterSpacing: "-0.025em",
            marginBottom: 12,
          }}>
            Upload your{" "}
            <span className="gradient-text" style={{ fontStyle: "italic" }}>medical report</span>
          </h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "15px", fontWeight: 300 }}>
            Supports PDF, JPG, and PNG &middot; Max 20 MB &middot; Results in under 15 seconds
          </p>
        </motion.div>

        <div style={{ maxWidth: 580, margin: "0 auto" }}>
          {/* Dropzone */}
          <motion.div
            initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              onClick={() => !file && !isProcessing && inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              style={{
                background: dragOver
                  ? "rgba(99,102,241,0.07)"
                  : "var(--color-surface)",
                border: `1.5px dashed ${
                  dragOver ? "var(--color-primary)"
                  : file   ? "var(--color-success)"
                  : "var(--color-border-bright)"
                }`,
                borderRadius: "var(--radius-xl)",
                padding: file ? "28px" : "60px 32px",
                textAlign: "center",
                cursor: file || isProcessing ? "default" : "pointer",
                transition: "all 0.25s ease",
                position: "relative",
                minHeight: 200,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
                style={{ display: "none" }}
              />

              <AnimatePresence mode="wait">
                {/* Empty state */}
                {!file && !isProcessing && (
                  <motion.div key="empty"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{ width: "100%" }}
                  >
                    <motion.div
                      animate={dragOver ? { scale: 1.08, y: -4 } : { scale: 1, y: 0 }}
                      style={{
                        width: 60, height: 60,
                        borderRadius: "var(--radius-md)",
                        background: "var(--color-surface-3)",
                        border: "1px solid var(--color-border)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        margin: "0 auto 18px",
                      }}
                    >
                      <Upload size={26} color={dragOver ? "var(--color-primary)" : "var(--color-text-muted)"} strokeWidth={1.5} />
                    </motion.div>
                    <div style={{
                      fontFamily: "var(--font-heading)",
                      fontSize: "20px",
                      fontWeight: 400,
                      marginBottom: 8,
                      color: dragOver ? "var(--color-primary)" : "var(--color-text-primary)",
                      letterSpacing: "-0.01em",
                    }}>
                      {dragOver ? "Drop your file here" : "Drag & drop your report"}
                    </div>
                    <p style={{ color: "var(--color-text-muted)", fontSize: "13px", marginBottom: 18 }}>
                      or click to browse — PDF, JPG, PNG up to 20 MB
                    </p>
                    <span style={{
                      display: "inline-block",
                      background: "var(--color-surface-3)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text-muted)",
                      borderRadius: "var(--radius-full)",
                      padding: "4px 14px",
                      fontSize: "12px",
                    }}>
                      Click or drag to upload
                    </span>
                  </motion.div>
                )}

                {/* File ready */}
                {file && !isProcessing && state !== "done" && (
                  <motion.div key="preview"
                    initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                    style={{ width: "100%" }}
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); reset(); }}
                      style={{
                        position: "absolute", top: 14, right: 14,
                        background: "var(--color-danger-dim)",
                        border: "1px solid rgba(248,113,113,0.2)",
                        borderRadius: "50%",
                        width: 30, height: 30, cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <X size={14} color="var(--color-danger)" />
                    </button>

                    <div style={{ display: "flex", alignItems: "center", gap: 16, textAlign: "left" }}>
                      {preview ? (
                        <img src={preview} alt="preview" style={{
                          width: 72, height: 72, objectFit: "cover",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--color-border)",
                        }} />
                      ) : (
                        <div style={{
                          width: 72, height: 72,
                          borderRadius: "var(--radius-md)",
                          background: "var(--color-primary-dim)",
                          border: "1px solid rgba(99,102,241,0.2)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          flexShrink: 0,
                        }}>
                          <FileText size={30} color="var(--color-primary)" strokeWidth={1.5} />
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontFamily: "var(--font-body)",
                          fontWeight: 600, fontSize: "14px",
                          color: "var(--color-text-primary)",
                          marginBottom: 4,
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                        }}>
                          {file.name}
                        </div>
                        <div style={{ color: "var(--color-text-muted)", fontSize: "12px", marginBottom: 8 }}>
                          {(file.size / 1024 / 1024).toFixed(2)} MB &middot; {file.type}
                        </div>
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: 5,
                          background: "var(--color-success-dim)",
                          border: "1px solid rgba(52,211,153,0.2)",
                          color: "var(--color-success)",
                          borderRadius: "var(--radius-full)",
                          padding: "2px 10px",
                          fontSize: "11px", fontWeight: 600,
                        }}>
                          <CheckCircle size={11} strokeWidth={2.5} />
                          Ready to analyze
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Processing */}
                {isProcessing && (
                  <motion.div key="processing"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    style={{ width: "100%", textAlign: "center" }}
                  >
                    <div style={{
                      fontFamily: "var(--font-heading)",
                      fontSize: "20px", fontWeight: 400,
                      marginBottom: 10, color: "var(--color-text-primary)",
                      letterSpacing: "-0.01em",
                    }}>
                      {state === "uploading" ? "Uploading report..." : "Analyzing with AI..."}
                    </div>
                    <p className="animate-pulse-slow" style={{ color: "var(--color-text-muted)", fontSize: "13px", marginBottom: 24 }}>
                      {statusMsg}
                    </p>

                    {/* Step indicators */}
                    <div style={{ display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}>
                      {STEPS.map((s, i) => {
                        const isActive = i === currentStepIdx || (state === "analyzing" && i === 1);
                        const isDone = (state === "analyzing" && i === 0);
                        return (
                          <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div style={{
                              width: isDone ? 8 : isActive ? 10 : 6,
                              height: isDone ? 8 : isActive ? 10 : 6,
                              borderRadius: "50%",
                              background: isDone
                                ? "var(--color-success)"
                                : isActive
                                ? "var(--color-primary)"
                                : "var(--color-surface-4)",
                              transition: "all 0.3s",
                              boxShadow: isActive ? "0 0 8px var(--color-primary)" : "none",
                            }} />
                            <span style={{
                              fontSize: "11px",
                              color: isActive ? "var(--color-text-secondary)" : "var(--color-text-muted)",
                              transition: "color 0.3s",
                            }}>
                              {s.label}
                            </span>
                            {i < STEPS.length - 1 && (
                              <span style={{ color: "var(--color-text-muted)", fontSize: "11px", marginLeft: 2 }}>→</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* Done */}
                {state === "done" && (
                  <motion.div key="done"
                    initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    style={{ textAlign: "center" }}
                  >
                    <motion.div
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    >
                      <CheckCircle size={52} color="var(--color-success)" strokeWidth={1.5} />
                    </motion.div>
                    <div style={{
                      fontFamily: "var(--font-heading)",
                      fontSize: "22px", fontWeight: 400,
                      color: "var(--color-success)",
                      marginTop: 14, letterSpacing: "-0.01em",
                    }}>
                      Analysis complete
                    </div>
                    <p style={{ color: "var(--color-text-muted)", fontSize: "13px", marginTop: 6 }}>
                      Redirecting to your dashboard...
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                style={{
                  display: "flex", alignItems: "flex-start", gap: 10,
                  background: "var(--color-danger-dim)",
                  border: "1px solid rgba(248,113,113,0.2)",
                  borderRadius: "var(--radius-md)",
                  padding: "12px 16px", marginTop: 14,
                  color: "var(--color-danger)", fontSize: "13px",
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} strokeWidth={2} />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* CTA button */}
          {file && state !== "done" && (
            <motion.div
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              style={{ marginTop: 20 }}
            >
              <ProgressButton state={state} onClick={handleAnalyze} />
            </motion.div>
          )}

          {/* Tips */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
            style={{
              marginTop: 36,
              padding: "20px 24px",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-lg)",
            }}
          >
            <div style={{
              fontFamily: "var(--font-body)",
              fontWeight: 600, fontSize: "13px",
              color: "var(--color-text-secondary)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              marginBottom: 14,
            }}>
              Tips for best results
            </div>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 9 }}>
              {[
                "Use clear, well-lit photos of physical reports",
                "Ensure the entire page is visible without cropping",
                "Text-based PDFs give the most accurate extraction",
                "Lab reports with tabular data work best",
              ].map((tip) => (
                <li key={tip} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "13px", color: "var(--color-text-muted)" }}>
                  <span style={{ color: "var(--color-primary)", fontWeight: 700, flexShrink: 0 }}>—</span>
                  {tip}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
