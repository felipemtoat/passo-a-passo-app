import { useEffect, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "@/components/ui/password-input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, fieldA11y } from "@/components/field"
import { api, ApiError } from "@/lib/api"
import type { User } from "@/types"

interface SetPasswordDialogProps {
  user: User | null
  onOpenChange: (open: boolean) => void
}

/**
 * Administrador definindo a senha de outra pessoa: nao pedimos a senha atual
 * (o admin nao a conhece), mas ainda exigimos dupla confirmacao. No backend
 * isso derruba as sessoes antigas daquele usuario.
 */
export function SetPasswordDialog({ user, onOpenChange }: SetPasswordDialogProps) {
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!user) return
    setPassword("")
    setConfirmation("")
    setErrors({})
  }, [user])

  const save = useMutation({
    mutationFn: () =>
      api.request<void>(`/admin/users/${user!.id}/password`, {
        method: "POST",
        body: { password, passwordConfirmation: confirmation },
      }),
    onSuccess: () => {
      toast.success("Senha alterada. A pessoa precisa entrar de novo.")
      onOpenChange(false)
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrors(error.fields)
        toast.error(error.message)
      } else {
        toast.error("Não foi possível alterar a senha.")
      }
    },
  })

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (password.length < 8) found.password = "A senha precisa de pelo menos 8 caracteres."
    if (password !== confirmation) found.passwordConfirmation = "As duas senhas não são iguais."
    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate()
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent>
        <form noValidate onSubmit={onSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Alterar senha de {user?.user}</DialogTitle>
            <DialogDescription>
              As sessões abertas dessa pessoa deixam de funcionar assim que a senha muda.
            </DialogDescription>
          </DialogHeader>

          <Field
            label="Nova senha"
            htmlFor="new-password"
            hint="Pelo menos 8 caracteres."
            error={errors.password}
          >
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              {...fieldA11y("new-password", { error: errors.password })}
            />
          </Field>

          <Field
            label="Repita a nova senha"
            htmlFor="new-password-confirmation"
            error={errors.passwordConfirmation}
          >
            <PasswordInput
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              {...fieldA11y("new-password-confirmation", {
                error: errors.passwordConfirmation,
              })}
            />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Alterando..." : "Alterar senha"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
