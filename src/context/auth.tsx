import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { api, setToken, setUnauthorizedHandler } from "@/lib/api"
import type { Role, User } from "@/types"

interface AuthState {
  user: User | null
  status: "loading" | "authenticated" | "anonymous"
  login: (identifier: string, password: string) => Promise<User>
  logout: () => void
  refresh: () => Promise<void>
  isAdmin: boolean
  can: (role: Role) => boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthState["status"]>("loading")

  const refresh = useCallback(async () => {
    try {
      const me = await api.request<User>("/auth/me")
      setUser(me)
      setStatus("authenticated")
    } catch {
      setToken(null)
      setUser(null)
      setStatus("anonymous")
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      setStatus("anonymous")
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    // A tela publica nao precisa de sessao; so validamos se ja existe token.
    if (!localStorage.getItem("passoapasso.token")) {
      setStatus("anonymous")
      return
    }
    void refresh()
  }, [refresh])

  const login = useCallback(async (identifier: string, password: string) => {
    const result = await api.request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { identifier, password },
      skipAuthHandler: true,
    })
    setToken(result.token)
    setUser(result.user)
    setStatus("authenticated")
    return result.user
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    setStatus("anonymous")
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      status,
      login,
      logout,
      refresh,
      isAdmin: user?.role === "admin",
      can: (role: Role) => (role === "admin" ? user?.role === "admin" : Boolean(user)),
    }),
    [user, status, login, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth precisa estar dentro de <AuthProvider>.")
  return context
}
