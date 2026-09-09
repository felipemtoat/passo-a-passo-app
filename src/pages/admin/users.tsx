import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  MoreVerticalIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { UserDialog } from "@/components/admin/user-dialog"
import { UserDetailDialog } from "@/components/admin/user-detail-dialog"
import { SetPasswordDialog } from "@/components/admin/set-password-dialog"
import { EmptyState } from "@/components/empty-state"
import { useAuth } from "@/context/auth"
import { api } from "@/lib/api"
import { formatDateTime, pluralize } from "@/lib/format"
import type { User } from "@/types"
import { cn } from "cn"

type SortOrder = "desc" | "asc"

export default function AdminUsersPage() {
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuth()

  const [search, setSearch] = useState("")
  const [order, setOrder] = useState<SortOrder>("desc")
  const [includeDeleted, setIncludeDeleted] = useState(false)

  const [editing, setEditing] = useState<User | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [detail, setDetail] = useState<User | null>(null)
  const [passwordFor, setPasswordFor] = useState<User | null>(null)
  const [pendingDelete, setPendingDelete] = useState<User | null>(null)

  const { data, isPending } = useQuery({
    queryKey: ["users", { search, order, includeDeleted }],
    queryFn: () =>
      api.request<{ items: User[]; total: number }>(
        `/admin/users${api.query({ q: search.trim(), sort: "createdAt", order, includeDeleted })}`,
      ),
    // Mantem a lista anterior visivel enquanto a busca nova carrega, para a
    // tabela nao piscar a cada letra digitada.
    placeholderData: (previous) => previous,
  })

  const users = data?.items ?? []
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["users"] })

  const toggleActive = useMutation({
    mutationFn: (user: User) =>
      api.request<User>(
        `/admin/users/${user.id}/${user.deactivatedAt ? "activate" : "deactivate"}`,
        { method: "POST" },
      ),
    onSuccess: (user) => {
      void invalidate()
      toast.success(user.deactivatedAt ? "Usuário inativado." : "Usuário reativado.")
    },
    onError: () => toast.error("Não foi possível mudar a situação do usuário."),
  })

  const remove = useMutation({
    mutationFn: (user: User) => api.request<void>(`/admin/users/${user.id}`, { method: "DELETE" }),
    onSuccess: () => {
      void invalidate()
      setPendingDelete(null)
      toast.success("Usuário excluído.")
    },
    onError: () => toast.error("Não foi possível excluir o usuário."),
  })

  const summary = useMemo(() => {
    if (isPending) return "Carregando..."
    return pluralize(data?.total ?? users.length, "usuário", "usuários")
  }, [isPending, data?.total, users.length])

  function openEditor(user: User | null) {
    setEditing(user)
    setEditorOpen(true)
  }

  return (
    <div className="grid gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Usuários</h1>
          <p className="mt-1 text-muted-foreground">{summary}</p>
        </div>
        <Button size="lg" onClick={() => openEditor(null)}>
          <PlusIcon aria-hidden />
          Novo usuário
        </Button>
      </header>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="grid w-full max-w-md gap-2">
          <Label htmlFor="user-search">Buscar por usuário ou e-mail</Label>
          <div className="relative">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="user-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="maria, maria@exemplo.com"
              className="pl-11"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pb-3">
          <Switch
            id="include-deleted"
            checked={includeDeleted}
            onCheckedChange={setIncludeDeleted}
          />
          <Label htmlFor="include-deleted">Mostrar excluídos</Label>
        </div>
      </div>

      {!isPending && users.length === 0 ? (
        <EmptyState
          title={search ? "Nenhum usuário encontrado" : "Nenhum usuário cadastrado"}
          description={
            search
              ? "Tente outro nome ou e-mail, ou limpe a busca para ver a lista inteira."
              : "Crie o primeiro acesso ao painel."
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearch("")}>
                Limpar busca
              </Button>
            ) : (
              <Button onClick={() => openEditor(null)}>Criar usuário</Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border-2 border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => setOrder(order === "desc" ? "asc" : "desc")}
                    aria-label={`Ordenar por data de criação, ${
                      order === "desc" ? "mais antigos primeiro" : "mais recentes primeiro"
                    }`}
                    className="inline-flex items-center gap-1.5 rounded-md font-semibold hover:text-primary"
                  >
                    Criado em
                    {order === "desc" ? (
                      <ArrowDownIcon aria-hidden className="size-4" />
                    ) : (
                      <ArrowUpIcon aria-hidden className="size-4" />
                    )}
                  </button>
                </TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const inactive = Boolean(user.deactivatedAt || user.deletedAt)
                const isSelf = user.id === currentUser?.id
                return (
                  <TableRow
                    key={user.id}
                    onClick={() => setDetail(user)}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        setDetail(user)
                      }
                    }}
                    aria-label={`Ver dados de ${user.user}`}
                    className={cn(
                      "cursor-pointer",
                      // Inativos e excluidos saem de foco visual, mas seguem
                      // legiveis: o texto vira muted, nao transparente.
                      inactive && "bg-muted/40 text-muted-foreground",
                    )}
                  >
                    <TableCell className="font-semibold">
                      {user.user}
                      {isSelf ? (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          (você)
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          inactive ? "outline" : user.role === "admin" ? "default" : "secondary"
                        }
                      >
                        {user.role === "admin" ? "Administrador" : "Usuário"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(user.createdAt)}
                    </TableCell>
                    <TableCell>
                      {user.deletedAt ? (
                        <Badge variant="destructive">Excluído</Badge>
                      ) : user.deactivatedAt ? (
                        <Badge variant="outline">Inativo</Badge>
                      ) : (
                        <span className="inline-flex items-center gap-2 font-semibold text-success">
                          <span aria-hidden className="size-2.5 rounded-full bg-success" />
                          Ativo
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Ações de ${user.user}`}
                            disabled={Boolean(user.deletedAt)}
                          >
                            <MoreVerticalIcon aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-60">
                          <DropdownMenuItem onSelect={() => openEditor(user)}>
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setPasswordFor(user)}>
                            Alterar senha
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            disabled={isSelf}
                            onSelect={() => toggleActive.mutate(user)}
                          >
                            {user.deactivatedAt ? "Reativar" : "Inativar"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            disabled={isSelf}
                            onSelect={() => setPendingDelete(user)}
                          >
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <UserDialog open={editorOpen} onOpenChange={setEditorOpen} user={editing} />
      <UserDetailDialog
        user={detail}
        onOpenChange={(open) => !open && setDetail(null)}
        onEdit={openEditor}
      />
      <SetPasswordDialog
        user={passwordFor}
        onOpenChange={(open) => !open && setPasswordFor(null)}
      />

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {pendingDelete?.user}?</AlertDialogTitle>
            <AlertDialogDescription>
              A pessoa perde o acesso ao painel na hora. O registro fica guardado com a data de
              exclusão, e o usuário e o e-mail continuam reservados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && remove.mutate(pendingDelete)}
              disabled={remove.isPending}
            >
              Excluir usuário
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
