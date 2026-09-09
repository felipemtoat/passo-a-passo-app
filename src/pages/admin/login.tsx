import { useState } from "react"
import { useNavigate, useLocation, Navigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Field, fieldA11y } from "@/components/field"
import { useAuth } from "@/context/auth"
import { ApiError } from "@/lib/api"

const schema = z.object({
  identifier: z.string().trim().min(1, "Informe seu usuário ou e-mail."),
  password: z.string().min(1, "Informe sua senha."),
})

type FormValues = z.infer<typeof schema>

export default function LoginPage() {
  const { login, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: "", password: "" },
  })

  if (status === "authenticated") {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? "/admin/tutoriais"} replace />
  }

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await login(values.identifier, values.password)
      navigate("/admin/tutoriais", { replace: true })
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Não foi possível entrar. Tente novamente.",
      )
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <p className="font-heading text-lg text-muted-foreground">Passo a passo</p>
          <h1 className="mt-1 text-3xl">Painel de tutoriais</h1>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-5 rounded-xl border-2 border-border bg-card p-6"
        >
          <Field label="Usuário ou e-mail" htmlFor="identifier" error={errors.identifier?.message}>
            <Input
              autoComplete="username"
              autoFocus
              {...fieldA11y("identifier", { error: errors.identifier?.message })}
              {...register("identifier")}
            />
          </Field>

          <Field label="Senha" htmlFor="password" error={errors.password?.message}>
            <PasswordInput
              autoComplete="current-password"
              {...fieldA11y("password", { error: errors.password?.message })}
              {...register("password")}
            />
          </Field>

          {formError ? (
            <p
              role="alert"
              className="rounded-lg border-l-4 border-destructive bg-destructive/10 px-4 py-3 font-semibold text-destructive"
            >
              {formError}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </div>
    </div>
  )
}
