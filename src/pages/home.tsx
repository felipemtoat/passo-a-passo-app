import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { SearchIcon } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { SiteHeader } from "@/components/site-header"
import { TutorialCard } from "@/components/tutorial-card"
import { TutorialViewer } from "@/components/tutorial-viewer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { AREAS } from "@/lib/areas"
import { pluralize } from "@/lib/format"
import type { Tutorial } from "@/types"
import { cn } from "cn"

export default function HomePage() {
  const [area, setArea] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [openTutorial, setOpenTutorial] = useState<Tutorial | null>(null)

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tutorials", "public"],
    queryFn: () =>
      api.request<{ items: Tutorial[] }>("/tutorials", { skipAuthHandler: true }),
    staleTime: 60_000,
  })

  const tutorials = data?.items ?? []

  // Filtro no cliente: o catalogo e pequeno e assim os botoes de area
  // respondem na hora, sem uma volta na rede a cada toque.
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return tutorials.filter((tutorial) => {
      if (area && tutorial.area !== area) return false
      if (!term) return true
      return (
        tutorial.title.toLowerCase().includes(term) ||
        tutorial.app.toLowerCase().includes(term) ||
        tutorial.description.toLowerCase().includes(term)
      )
    })
  }, [tutorials, area, search])

  const availableAreas = useMemo(() => {
    const used = new Set(tutorials.map((tutorial) => tutorial.area))
    return AREAS.filter((item) => used.has(item.id))
  }, [tutorials])

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pt-8 pb-20">
        <section className="max-w-[52ch]">
          <h1 className="text-4xl leading-[1.1] sm:text-5xl">Aprenda no seu ritmo</h1>
          <p className="mt-4 text-step text-muted-foreground">
            Tutoriais em fotos, um passo por vez. Escolha um assunto abaixo e vá tocando em
            "Próximo" para seguir.
          </p>
        </section>

        <section className="mt-9 grid gap-6">
          <div className="grid gap-2.5">
            <Label htmlFor="busca">Procurar um tutorial</Label>
            <div className="relative max-w-md">
              <SearchIcon
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="busca"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="WhatsApp, Pix, farmácia..."
                className="pl-11"
              />
            </div>
          </div>

          {availableAreas.length > 0 ? (
            <div>
              <p className="mb-2.5 text-base font-semibold">Assuntos</p>
              <div className="flex flex-wrap gap-2.5">
                <AreaChip active={area === null} onClick={() => setArea(null)}>
                  Todos
                </AreaChip>
                {availableAreas.map((item) => (
                  <AreaChip
                    key={item.id}
                    active={area === item.id}
                    color={item.color}
                    onClick={() => setArea(area === item.id ? null : item.id)}
                  >
                    {item.label}
                  </AreaChip>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="mt-10" aria-live="polite">
          {isPending ? (
            <ul className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, position) => (
                <li key={position}>
                  <Skeleton className="aspect-9/16 w-full rounded-xl" />
                </li>
              ))}
            </ul>
          ) : isError ? (
            <EmptyState
              title="Não conseguimos carregar os tutoriais"
              description="A conexão com o servidor falhou. Verifique sua internet e tente de novo."
              action={
                <Button size="lg" onClick={() => void refetch()}>
                  Tentar de novo
                </Button>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState
              title={tutorials.length === 0 ? "Nenhum tutorial publicado ainda" : "Nada encontrado"}
              description={
                tutorials.length === 0
                  ? "Assim que o primeiro tutorial for publicado, ele aparece aqui."
                  : "Tente outra palavra ou toque em “Todos” para ver o catálogo inteiro."
              }
              action={
                tutorials.length > 0 ? (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => {
                      setSearch("")
                      setArea(null)
                    }}
                  >
                    Ver todos os tutoriais
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-4 text-base text-muted-foreground">
                {pluralize(visible.length, "tutorial", "tutoriais")}
              </p>
              <ul className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {visible.map((tutorial) => (
                  <li key={tutorial.id}>
                    <TutorialCard tutorial={tutorial} onOpen={setOpenTutorial} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>

      <TutorialViewer tutorial={openTutorial} onClose={() => setOpenTutorial(null)} />
    </div>
  )
}

function AreaChip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean
  color?: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-13 items-center gap-2.5 rounded-lg border-2 px-4 text-base font-semibold transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card hover:border-foreground/40",
      )}
    >
      {color ? (
        <span
          aria-hidden
          className="size-3.5 shrink-0 rounded-full"
          style={{ backgroundColor: active ? "var(--highlight)" : color }}
        />
      ) : null}
      {children}
    </button>
  )
}
