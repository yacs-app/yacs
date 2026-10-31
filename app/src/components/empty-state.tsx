import type { ReactNode } from "react";
import { cn } from "src/components/ui";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
}

export function EmptyState({ icon, title, description, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <h2 className="m-0 text-base font-semibold text-ink">{title}</h2>
      <p className="m-0 mt-1.5 max-w-xs text-sm text-muted">{description}</p>
    </div>
  );
}
