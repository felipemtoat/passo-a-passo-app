import { Label } from "@/components/ui/label"
import { cn } from "cn"

interface FieldProps {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  className?: string
  children: React.ReactNode
}

/**
 * Rotulo sempre visivel acima do campo (placeholder sozinho desaparece na hora
 * de digitar) e a mensagem de erro logo abaixo, ligada por aria-describedby.
 */
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
  const hintId = `${htmlFor}-hint`
  const errorId = `${htmlFor}-error`

  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Atributos a espalhar no input para amarrar dica e erro ao campo. */
export function fieldA11y(id: string, { hint, error }: { hint?: string; error?: string }) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ")
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  }
}
