import type { ReactNode } from "react";
import type { BrandColor } from "@/types/content";
import { brand } from "./colors";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  message: string;
  /** Content file to edit; shown as a hint only during `npm run dev`. */
  file: string;
  color?: BrandColor;
  action?: ReactNode;
}

/** Shown when a section has no content yet. */
export function EmptyState({ icon, title, message, file, color = "blue", action }: EmptyStateProps) {
  const c = brand[color];
  return (
    <div data-reveal="zoom" data-spotlight style={{ "--glow": c.hex } as React.CSSProperties} className="bg-grid relative overflow-hidden rounded-3xl border border-dashed border-overlay/15 bg-card/60 px-6 py-14 text-center sm:py-20">
      <div aria-hidden="true" className={`absolute left-1/2 top-0 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${c.bg} opacity-20`} />
      <div className="relative">
        <span className={`mx-auto flex size-14 items-center justify-center rounded-2xl text-2xl ring-1 ring-line ${c.tint} ${c.text}`}>
          {icon}
        </span>
        <h3 className="mt-5 text-xl font-medium">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-ink-soft">{message}</p>
        {action && <div className="mt-6">{action}</div>}
        {process.env.NODE_ENV === "development" && (
          <p className="mt-6 font-mono text-xs text-ink-soft/70">
            Add content in <span className={c.text}>{file}</span>
          </p>
        )}
      </div>
    </div>
  );
}
