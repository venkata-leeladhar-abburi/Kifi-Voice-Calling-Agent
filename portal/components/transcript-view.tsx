import { cn } from "@/lib/utils";

const CALLER = /^(user|caller|customer|human|patient)$/i;

/** Shows "role: text" lines (as stored by the rasen-webhook function) as a conversation. */
export function TranscriptView({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const turns = lines.map((l) => {
    const m = l.match(/^\s*([A-Za-z_ ]{1,20}):\s?(.*)$/);
    return m ? { who: CALLER.test(m[1].trim()) ? "caller" : "asha", text: m[2] } : null;
  });
  if (turns.some((t) => t === null) || turns.length === 0) {
    return <pre className="text-base whitespace-pre-wrap text-foreground/80">{text}</pre>;
  }
  const list = turns as { who: "caller" | "asha"; text: string }[];
  return (
    <ol className="grid gap-3" aria-label="Call transcript">
      {list.map((t, i) => {
        const caller = t.who === "caller";
        const firstOfRun = i === 0 || list[i - 1].who !== t.who;
        return (
          <li key={i} className={cn("flex flex-col", caller ? "items-end" : "items-start", firstOfRun && i > 0 && "mt-2")}>
            {firstOfRun ? (
              <span className={cn("mb-1 px-1 text-xs font-semibold", caller ? "text-foreground/70" : "text-[var(--sage-deep)]")}>
                {caller ? "Caller" : "Asha"}
              </span>
            ) : null}
            <div
              className={cn(
                "max-w-[82%] rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed",
                caller ? "rounded-tr-md bg-[var(--forest)] text-white" : "rounded-tl-md bg-white text-foreground shadow-[0_1px_2px_rgb(20_21_19/0.06)]",
              )}
            >
              <span className="sr-only">{caller ? "Caller: " : "Asha: "}</span>
              {t.text}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
