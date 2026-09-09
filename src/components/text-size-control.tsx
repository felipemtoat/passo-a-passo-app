import { useTextSize, TEXT_SIZES, type TextSize } from "@/hooks/use-text-size"
import { cn } from "cn"

const OPTIONS: { value: TextSize; sample: string; className: string; label: string }[] = [
  { value: "normal", sample: "A", className: "text-base", label: "Letra normal" },
  { value: "grande", sample: "A", className: "text-xl", label: "Letra grande" },
  { value: "maior", sample: "A", className: "text-3xl", label: "Letra maior" },
]

export function TextSizeControl() {
  const { size, setSize } = useTextSize()

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">
        Tamanho da letra
      </span>
      <div
        role="group"
        aria-label="Tamanho da letra"
        className="flex items-end gap-1 rounded-lg border-2 border-border bg-card p-1"
      >
        {OPTIONS.map((option) => {
          const active = size === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              aria-pressed={active}
              onClick={() => setSize(option.value)}
              className={cn(
                "flex h-11 min-w-11 items-end justify-center rounded-md px-2 pb-1 font-heading leading-none transition-colors",
                option.className,
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {option.sample}
            </button>
          )
        })}
      </div>
      <span className="sr-only" aria-live="polite">
        {`Tamanho ${size}, opção ${TEXT_SIZES.indexOf(size) + 1} de ${TEXT_SIZES.length}`}
      </span>
    </div>
  )
}
