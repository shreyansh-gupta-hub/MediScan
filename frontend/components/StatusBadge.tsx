interface StatusBadgeProps {
  risk: "Normal" | "Moderate" | "Critical" | string;
  size?: "sm" | "md";
}

const RISK_CONFIG: Record<string, { label: string; dotColor: string; className: string }> = {
  Normal:   { label: "Normal",   dotColor: "var(--color-success)", className: "badge badge-normal" },
  Moderate: { label: "Moderate", dotColor: "var(--color-warning)", className: "badge badge-moderate" },
  Critical: { label: "Critical", dotColor: "var(--color-danger)",  className: "badge badge-critical" },
};

export default function StatusBadge({ risk, size = "md" }: StatusBadgeProps) {
  const config = RISK_CONFIG[risk] ?? RISK_CONFIG["Normal"];
  return (
    <span
      className={config.className}
      style={{
        fontSize: size === "sm" ? "10px" : "11px",
        padding: size === "sm" ? "2px 8px" : "3px 10px",
      }}
    >
      <span
        className="glow-dot"
        style={{ color: config.dotColor, background: config.dotColor, width: 5, height: 5 }}
      />
      {config.label}
    </span>
  );
}
