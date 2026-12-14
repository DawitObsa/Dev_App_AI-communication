"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function SurfaceCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card-surface ${className}`}>{children}</div>;
}

export function ActionButton({
  children,
  variant = "secondary",
  onClick,
  type = "button",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "text";
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return <button className={`${variant}-button`} onClick={onClick} type={type}>{children}</button>;
}

export function ScreenState({
  icon,
  title,
  description,
  tone = "muted",
  action,
}: {
  icon: string;
  title: string;
  description: string;
  tone?: "muted" | "planned" | "error";
  action?: ReactNode;
}) {
  return (
    <div className={`screen-state ${tone}`}>
      <div className="screen-state-icon" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div className="screen-state-action">{action}</div> : null}
    </div>
  );
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-header">
          <div>
            <p className="section-kicker">Shared language registry</p>
            <h2 id="dialog-title">{title}</h2>
            {description ? <p className="dialog-description">{description}</p> : null}
          </div>
          <button ref={closeButtonRef} className="dialog-close" onClick={onClose} type="button" aria-label="Close dialog">×</button>
        </div>
        {children}
      </section>
    </div>
  );
}
