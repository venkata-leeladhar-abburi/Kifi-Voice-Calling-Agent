/** Page title in the dashboard's voice: a large heading, a quiet line under it, actions on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-4">
      <div className="min-w-0">
        <h1 className="text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-foreground sm:text-[44px]">{title}</h1>
        {description ? <p className="mt-3 max-w-[70ch] text-base text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
