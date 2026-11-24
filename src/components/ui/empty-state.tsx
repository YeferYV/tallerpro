import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon ? (
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-surface-container-low text-on-surface-variant">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-semibold text-on-surface">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-on-surface-variant">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
