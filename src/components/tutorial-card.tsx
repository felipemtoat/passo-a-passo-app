import { getArea } from "@/lib/areas"
import { pluralize } from "@/lib/format"
import type { Tutorial } from "@/types"

interface TutorialCardProps {
  tutorial: Tutorial
  onOpen: (tutorial: Tutorial) => void
}

/**
 * Bloco 9:16 no estilo de um destaque: a capa ocupa a parte de cima e o
 * rodape branco carrega o titulo em tinta escura. Texto sobre foto seria
 * mais bonito e menos legivel — aqui a legibilidade ganha.
 */
export function TutorialCard({ tutorial, onOpen }: TutorialCardProps) {
  const area = getArea(tutorial.area)
  const cover = tutorial.coverUrl ?? tutorial.sheets[0]?.imageUrl ?? null

  return (
    <button
      type="button"
      onClick={() => onOpen(tutorial)}
      className="group/tile relative block aspect-9/16 w-full overflow-hidden rounded-xl border-2 border-border bg-card text-left shadow-[0_1px_0_0_var(--rule)] transition-colors hover:border-primary focus-visible:border-primary"
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 z-10 w-2.5"
        style={{ backgroundColor: area.color }}
      />

      <div className="relative h-[64%] overflow-hidden bg-secondary">
        {cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center px-6 text-center font-heading text-xl break-words text-muted-foreground">
            {tutorial.app || tutorial.title}
          </div>
        )}
        <span
          className="absolute top-3 left-5 rounded-md px-2.5 py-1 text-sm font-semibold text-white"
          style={{ backgroundColor: area.color }}
        >
          {area.label}
        </span>
      </div>

      <div className="flex h-[36%] flex-col justify-between gap-2 py-4 pr-4 pl-6">
        <div>
          {tutorial.app ? (
            <p className="text-sm font-semibold tracking-wide break-words text-muted-foreground">
              {tutorial.app}
            </p>
          ) : null}
          <h3 className="mt-1 line-clamp-3 font-heading text-lg leading-tight break-words sm:text-xl">
            {tutorial.title}
          </h3>
        </div>
        <p className="text-sm font-semibold text-primary">
          {pluralize(tutorial.sheets.length, "passo", "passos")}
        </p>
      </div>
    </button>
  )
}
