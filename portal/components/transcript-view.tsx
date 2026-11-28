import { cn } from "@/lib/utils";

const CALLER = /^(user|caller|customer|human|patient)$/i;

/** Shows "role: text" lines (as stored by the rasen-webhook function) as chat bubbles. */
export function TranscriptView({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const turns = lines.map((l) => {
    const m = l.match(/^\s*([A-Za-z_ ]{1,20}):\s?(.*)$/);
    return m ? { who: CALLER.test(m[1].trim()) ? "caller" : "asha", text: m[2] } : null;
  });
  if (turns.some((t) => t === null) || turns.length === 0) {
    return <pre className="text-sm whitespace-pre-wrap text-muted-foreground">{text}</pre>;
  }
  return (
    <ol className="grid gap-2" aria-label="Call transcript">
      {(turns as { who: string; text: string }[]).map((t, i) => (
        <li key={i} className={cn("flex", t.who === "caller" ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
              t.who === "caller" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-secondary text-foreground",
            )}
          >
            <span className="sr-only">{t.who === "caller" ? "Caller: " : "Asha: "}</span>
            {t.text}
          </div>
        </li>
      ))}
    </ol>
  );
}
