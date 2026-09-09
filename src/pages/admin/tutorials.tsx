import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { MoreVerticalIcon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { EmptyState } from "@/components/empty-state"
import { api } from "@/lib/api"
import { getArea } from "@/lib/areas"
import { formatDateTime, pluralize } from "@/lib/format"
import type { Tutorial } from "@/types"

export default function AdminTutorialsPage() {
  const queryClient = useQueryClient()
  const [pendingDelete, setPendingDelete] = useState<Tutorial | null>(null)

  const { data, isPending } = useQuery({
    queryKey: ["tutorials", "admin"],
    queryFn: () => api.request<{ items: Tutorial[] }>("/admin/tutorials"),
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["tutorials"] })
  }

  const togglePublish = useMutation({
    mutationFn: (tutorial: Tutorial) =>
      api.request<Tutorial>(`/admin/tutorials/${tutorial.id}/publish`, {
        method: "PATCH",
        body: { published: !tutorial.published },
      }),
    onSuccess: (tutorial) => {
      invalidate()
      toast.success(tutorial.published ? "Tutorial publicado." : "Tutorial voltou a rascunho.")
    },
    onError: () => toast.error("Não foi possível mudar a publicação."),
  })

  const remove = useMutation({
    mutationFn: (tutorial: Tutorial) =>
      api.request<void>(`/admin/tutorials/${tutorial.id}`, { method: "DELETE" }),
    onSuccess: () => {
      invalidate()
      setPendingDelete(null)
      toast.success("Tutorial excluído.")
    },
    onError: () => toast.error("Não foi possível excluir o tutorial."),
  })

  /*
    A copia sempre nasce rascunho, mesmo que o original esteja publicado —
    duplicar serve para editar uma variacao, e publicar duas vezes o mesmo
    conteudo por engano seria o resultado mais facil de errar aqui.
  */
  const duplicate = useMutation({
    mutationFn: (tutorial: Tutorial) =>
      api.request<Tutorial>("/admin/tutorials", {
        method: "POST",
        body: {
          title: `${tutorial.title} (Cópia)`,
          description: tutorial.description,
          area: tutorial.area,
          app: tutorial.app,
          published: false,
          coverUrl: tutorial.coverUrl,
          coverPath: tutorial.coverPath,
          sheets: tutorial.sheets.map((sheet) => ({
            caption: sheet.caption,
            tip: sheet.tip,
            imageUrl: sheet.imageUrl,
            storagePath: sheet.storagePath,
          })),
        },
      }),
    onSuccess: () => {
      invalidate()
      toast.success("Tutorial duplicado como rascunho.")
    },
    onError: () => toast.error("Não foi possível duplicar o tutorial."),
  })

  const tutorials = data?.items ?? []

  return (
    <div className="grid gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Tutoriais</h1>
          <p className="mt-1 text-muted-foreground">
            {isPending ? "Carregando..." : pluralize(tutorials.length, "tutorial", "tutoriais")}
          </p>
        </div>
        <Button asChild size="lg">
          <Link to="/admin/tutoriais/novo">
            <PlusIcon aria-hidden />
            Novo tutorial
          </Link>
        </Button>
      </header>

      {isPending ? null : tutorials.length === 0 ? (
        <EmptyState
          title="Nenhum tutorial ainda"
          description="Crie o primeiro tutorial, adicione as folhas em ordem e publique quando estiver pronto."
          action={
            <Button asChild size="lg">
              <Link to="/admin/tutoriais/novo">Criar o primeiro tutorial</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4">
          {tutorials.map((tutorial) => {
            const area = getArea(tutorial.area)
            const cover = tutorial.coverUrl ?? tutorial.sheets[0]?.imageUrl ?? null
            return (
              <li
                key={tutorial.id}
                className="flex items-start gap-4 rounded-xl border-2 border-border bg-card p-4"
              >
                <span
                  aria-hidden
                  className="w-2 shrink-0 self-stretch rounded-full"
                  style={{ backgroundColor: area.color }}
                />
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    className="aspect-9/16 w-16 shrink-0 rounded-md border border-rule object-cover"
                  />
                ) : null}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl leading-tight break-words">{tutorial.title}</h2>
                    <Badge variant={tutorial.published ? "default" : "secondary"}>
                      {tutorial.published ? "Publicado" : "Rascunho"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-base text-muted-foreground">
                    {[area.label, tutorial.app, pluralize(tutorial.sheets.length, "folha", "folhas")]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Atualizado em {formatDateTime(tutorial.updatedAt)}
                    {tutorial.createdBy ? ` por ${tutorial.createdBy.user}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button asChild variant="outline">
                    <Link to={`/admin/tutoriais/${tutorial.id}`}>Editar</Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Ações de ${tutorial.title}`}>
                        <MoreVerticalIcon aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-56">
                      <DropdownMenuItem onSelect={() => togglePublish.mutate(tutorial)}>
                        {tutorial.published ? "Voltar para rascunho" : "Publicar agora"}
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => duplicate.mutate(tutorial)}>
                        Duplicar tutorial
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setPendingDelete(tutorial)}
                      >
                        Excluir tutorial
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{pendingDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              O tutorial sai da tela inicial e do painel. O registro continua no banco, então dá
              para recuperar depois com acesso ao Firestore.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && remove.mutate(pendingDelete)}
              disabled={remove.isPending}
            >
              Excluir tutorial
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
