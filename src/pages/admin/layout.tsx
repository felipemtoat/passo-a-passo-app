import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom"
import { KeyRoundIcon, LayersIcon, LogOutIcon, UsersIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/context/auth"
import type { Role } from "@/types"
import { cn } from "cn"

const NAV: { to: string; label: string; icon: typeof LayersIcon; role: Role }[] = [
  { to: "/admin/tutoriais", label: "Tutoriais", icon: LayersIcon, role: "user" },
  { to: "/admin/usuarios", label: "Usuários", icon: UsersIcon, role: "admin" },
  { to: "/admin/senha", label: "Trocar senha", icon: KeyRoundIcon, role: "user" },
]

/**
 * Guarda de cargo para telas de administrador. A checagem que vale e a do
 * backend; isto aqui so evita mostrar uma tela que a API vai recusar.
 */
export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/admin/tutoriais" replace />
  return <>{children}</>
}

/** Casca do painel: exige sessao valida e desenha a navegacao por cargo. */
export default function AdminShell() {
  const { user, status, logout, isAdmin } = useAuth()
  const location = useLocation()

  if (status === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <p className="text-lg text-muted-foreground">Carregando...</p>
      </div>
    )
  }

  if (status === "anonymous") {
    return <Navigate to="/admin/entrar" replace state={{ from: location.pathname }} />
  }

  const items = NAV.filter((item) => (item.role === "admin" ? isAdmin : true))

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b-2 border-rule bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-baseline gap-3">
            <span className="font-heading text-2xl leading-none">Passo a passo</span>
            <span className="text-base text-muted-foreground">painel</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="leading-tight font-semibold">{user?.user}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
            <Badge variant={isAdmin ? "default" : "secondary"}>
              {isAdmin ? "Administrador" : "Usuário"}
            </Badge>
            <Button variant="outline" onClick={logout}>
              <LogOutIcon aria-hidden />
              Sair
            </Button>
          </div>
        </div>

        <nav aria-label="Seções do painel" className="mx-auto max-w-6xl px-5">
          <ul className="flex flex-wrap gap-1">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex h-13 items-center gap-2.5 border-b-4 px-4 text-base font-semibold transition-colors",
                      isActive
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )
                  }
                >
                  <item.icon aria-hidden className="size-5" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 pb-20">
        <Outlet />
      </main>
    </div>
  )
}
