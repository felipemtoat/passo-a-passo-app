import { Suspense, lazy } from "react"
import { Navigate, Route, Routes } from "react-router-dom"
import HomePage from "@/pages/home"
import NotFoundPage from "@/pages/not-found"

/*
  So a tela publica entra no pacote principal. Quem esta na tela inicial
  costuma estar num celular modesto e numa internet lenta, e nao deveria
  baixar o painel inteiro para ver um tutorial.
*/
const LoginPage = lazy(() => import("@/pages/admin/login"))
const AdminShell = lazy(() => import("@/pages/admin/layout"))
const AdminTutorialsPage = lazy(() => import("@/pages/admin/tutorials"))
const TutorialEditorPage = lazy(() => import("@/pages/admin/tutorial-editor"))
const AdminUsersPage = lazy(() => import("@/pages/admin/users"))
const RequireAdmin = lazy(() =>
  import("@/pages/admin/layout").then((module) => ({ default: module.RequireAdmin })),
)
const ChangePasswordPage = lazy(() => import("@/pages/admin/change-password"))

const Loading = (
  <div className="flex min-h-dvh items-center justify-center bg-paper">
    <p className="text-lg text-muted-foreground">Carregando...</p>
  </div>
)

export default function App() {
  return (
    <Suspense fallback={Loading}>
      <Routes>
        <Route path="/" element={<HomePage />} />

        {/* /admin nao tem atalho na tela inicial, mas o endereco e acessivel;
            o acesso em si depende de sessao valida e de cargo. */}
        <Route path="/admin/entrar" element={<LoginPage />} />

        <Route path="/admin" element={<AdminShell />}>
          <Route index element={<Navigate to="/admin/tutoriais" replace />} />
          <Route path="tutoriais" element={<AdminTutorialsPage />} />
          <Route path="tutoriais/novo" element={<TutorialEditorPage />} />
          <Route path="tutoriais/:id" element={<TutorialEditorPage />} />
          <Route path="senha" element={<ChangePasswordPage />} />
          <Route
            path="usuarios"
            element={
              <RequireAdmin>
                <AdminUsersPage />
              </RequireAdmin>
            }
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
