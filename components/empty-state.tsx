import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-card flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="bg-secondary text-primary mb-4 grid size-14 place-items-center rounded-2xl">
        <Icon className="size-7" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {body && <p className="text-muted-foreground mt-1 max-w-md text-sm">{body}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
