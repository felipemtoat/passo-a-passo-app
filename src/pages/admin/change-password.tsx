import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "@/components/ui/password-input"
import { Field, fieldA11y } from "@/components/field"
import { useAuth } from "@/context/auth"
import { api, ApiError } from "@/lib/api"

interface FormState {
  currentPassword: string
  newPassword: string
  newPasswordConfirmation: string
}

const EMPTY: FormState = { currentPassword: "", newPassword: "", newPasswordConfirmation: "" }

export default function ChangePasswordPage() {
  const { logout } = useAuth()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () =>
      api.request<void>("/auth/change-password", {
        method: "POST",
        body: form,
        // O 401 aqui significa "senha atual errada", nao sessao expirada.
        skipAuthHandler: true,
      }),
    onSuccess: () => {
      setForm(EMPTY)
      toast.success("Senha alterada. Entre de novo com a senha nova.")
      // A senha nova invalida o token atual no backend; sair evita a pessoa
      // ficar clicando numa sessao que ja nao vale.
      setTimeout(logout, 1200)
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
    if (!form.currentPassword) found.currentPassword = "Informe a senha que você usa hoje."
    if (form.newPassword.length < 8)
      found.newPassword = "A nova senha precisa de pelo menos 8 caracteres."
    if (form.newPassword && form.newPassword === form.currentPassword)
      found.newPassword = "A nova senha precisa ser diferente da atual."
    if (form.newPassword !== form.newPasswordConfirmation)
      found.newPasswordConfirmation = "As duas senhas não são iguais."
    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate()
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl">Trocar senha</h1>
      <p className="mt-1 text-muted-foreground">
        Ao trocar a senha, todas as sessões abertas param de valer, inclusive esta.
      </p>

      <form
        noValidate
        onSubmit={onSubmit}
        className="mt-7 grid gap-5 rounded-xl border-2 border-border bg-card p-6"
      >
        <Field label="Senha atual" htmlFor="current-password" error={errors.currentPassword}>
          <PasswordInput
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
            {...fieldA11y("current-password", { error: errors.currentPassword })}
          />
        </Field>

        <Field
          label="Nova senha"
          htmlFor="next-password"
          hint="Pelo menos 8 caracteres."
          error={errors.newPassword}
        >
          <PasswordInput
            autoComplete="new-password"
            value={form.newPassword}
            onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
            {...fieldA11y("next-password", { error: errors.newPassword })}
          />
        </Field>

        <Field
          label="Repita a nova senha"
          htmlFor="next-password-confirmation"
          error={errors.newPasswordConfirmation}
        >
          <PasswordInput
            autoComplete="new-password"
            value={form.newPasswordConfirmation}
            onChange={(event) =>
              setForm({ ...form, newPasswordConfirmation: event.target.value })
            }
            {...fieldA11y("next-password-confirmation", {
              error: errors.newPasswordConfirmation,
            })}
          />
        </Field>

        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? "Alterando..." : "Alterar senha"}
        </Button>
      </form>
    </div>
  )
}
