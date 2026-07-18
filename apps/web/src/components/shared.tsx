import type { ReactNode } from "react";

export function GlassPanel({ eyebrow, title, action, children, className = "" }: { eyebrow?: string; title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`glass-panel ${className}`}>{(eyebrow || title || action) && <header className="panel-header"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}{title && <h2>{title}</h2>}</div>{action}</header>}{children}</section>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
  return <header className="page-header"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{actions && <div className="page-actions">{actions}</div>}</header>;
}

export function StatusBadge({ children, tone = "online" }: { children: ReactNode; tone?: "online" | "warning" | "neutral" }) { return <span className={`status-badge ${tone}`}><i />{children}</span>; }
