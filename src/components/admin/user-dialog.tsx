import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Field, fieldA11y } from "@/components/field"
import { api, ApiError } from "@/lib/api"
import type { Role, User } from "@/types"

interface UserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Nulo cria um usuario novo. */
  user: User | null
}

interface FormState {
  user: string
  email: string
  role: Role
  password: string
  passwordConfirmation: string
}

const EMPTY: FormState = {
  user: "",
  email: "",
  role: "user",
  password: "",
  passwordConfirmation: "",
}

function validate(form: FormState, isNew: boolean) {
  const errors: Record<string, string> = {}
  if (!/^[a-z0-9._-]{3,32}$/i.test(form.user.trim()))
    errors.user = "De 3 a 32 caracteres, sem espaços. Letras, números, ponto, hífen ou traço."
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Informe um e-mail válido."
  if (isNew) {
    if (form.password.length < 8) errors.password = "A senha precisa de pelo menos 8 caracteres."
    if (form.password !== form.passwordConfirmation)
      errors.passwordConfirmation = "As duas senhas não são iguais."
  }
  return errors
}

export function UserDialog({ open, onOpenChange, user }: UserDialogProps) {
  const queryClient = useQueryClient()
  const isNew = !user
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(
      user
        ? { user: user.user, email: user.email, role: user.role, password: "", passwordConfirmation: "" }
        : EMPTY,
    )
  }, [open, user])

  const save = useMutation({
    mutationFn: () => {
      const base = { user: form.user.trim(), email: form.email.trim(), role: form.role }
      return isNew
        ? api.request<User>("/admin/users", {
            method: "POST",
            body: { ...base, password: form.password },
          })
        : api.request<User>(`/admin/users/${user.id}`, { method: "PATCH", body: base })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["users"] })
      toast.success(isNew ? "Usuário criado." : "Usuário atualizado.")
      onOpenChange(false)
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrors(error.fields)
        toast.error(error.message)
      } else {
        toast.error("Não foi possível salvar o usuário.")
      }
    },
  })

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const found = validate(form, isNew)
    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form noValidate onSubmit={onSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{isNew ? "Novo usuário" : "Editar usuário"}</DialogTitle>
            <DialogDescription>
              {isNew
                ? "A pessoa entra no painel com o usuário ou o e-mail e a senha definida aqui."
                : "Para trocar a senha desta pessoa, use “Alterar senha” no menu de ações."}
            </DialogDescription>
          </DialogHeader>

          <Field label="Usuário" htmlFor="user-name" error={errors.user}>
            <Input
              value={form.user}
              onChange={(event) => setForm({ ...form, user: event.target.value })}
              autoComplete="off"
              {...fieldA11y("user-name", { error: errors.user })}
            />
          </Field>

          <Field label="E-mail" htmlFor="user-email" error={errors.email}>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              autoComplete="off"
              {...fieldA11y("user-email", { error: errors.email })}
            />
          </Field>

          <Field label="Cargo" htmlFor="user-role" error={errors.role}>
            <Select
              value={form.role}
              onValueChange={(value) => setForm({ ...form, role: value as Role })}
            >
              <SelectTrigger id="user-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Usuário — só envia tutoriais</SelectItem>
                <SelectItem value="admin">Administrador — acesso a tudo</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          {isNew ? (
            <>
              <Field
                label="Senha"
                htmlFor="user-password"
                hint="Pelo menos 8 caracteres."
                error={errors.password}
              >
                <PasswordInput
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  autoComplete="new-password"
                  {...fieldA11y("user-password", { error: errors.password })}
                />
              </Field>

              <Field
                label="Repita a senha"
                htmlFor="user-password-confirmation"
                error={errors.passwordConfirmation}
              >
                <PasswordInput
                  value={form.passwordConfirmation}
                  onChange={(event) =>
                    setForm({ ...form, passwordConfirmation: event.target.value })
                  }
                  autoComplete="new-password"
                  {...fieldA11y("user-password-confirmation", {
                    error: errors.passwordConfirmation,
                  })}
                />
              </Field>
            </>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Salvando..." : isNew ? "Criar usuário" : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
