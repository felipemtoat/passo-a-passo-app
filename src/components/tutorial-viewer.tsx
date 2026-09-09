import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { getArea } from "@/lib/areas"
import type { Tutorial } from "@/types"
import { cn } from "cn"

interface TutorialViewerProps {
  tutorial: Tutorial | null
  onClose: () => void
}

/**
 * Uma folha por vez, sempre no mesmo lugar da tela: a imagem nao muda de
 * tamanho entre passos (proporcao fixa 9:16) para nao obrigar o leitor a
 * reencontrar o conteudo a cada toque.
 */
export function TutorialViewer({ tutorial, onClose }: TutorialViewerProps) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    setIndex(0)
  }, [tutorial?.id])

  const sheets = tutorial?.sheets ?? []
  const total = sheets.length
  const sheet = sheets[index]
  const area = useMemo(() => getArea(tutorial?.area ?? ""), [tutorial?.area])

  const isFirst = index === 0
  const isLast = index >= total - 1

  const goNext = useCallback(() => {
    if (isLast) onClose()
    else setIndex((current) => current + 1)
  }, [isLast, onClose])

  const goPrevious = useCallback(() => {
    setIndex((current) => Math.max(0, current - 1))
  }, [])

  useEffect(() => {
    if (!tutorial) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault()
        goNext()
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        goPrevious()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [tutorial, goNext, goPrevious])

  // Carrega a folha seguinte em segundo plano: numa internet lenta a espera
  // entre passos e o que mais desanima quem esta seguindo o tutorial.
  useEffect(() => {
    const next = sheets[index + 1]
    if (!next) return
    const image = new Image()
    image.src = next.imageUrl
  }, [index, sheets])

  return (
    <Dialog open={Boolean(tutorial)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-0 rounded-none bg-paper p-0 sm:max-w-none"
      >
        {tutorial ? (
          <>
            <header className="shrink-0 border-b-2 border-rule bg-card">
              <div className="mx-auto flex max-w-3xl items-start justify-between gap-4 px-4 pt-4 pb-3 sm:px-6">
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: area.color }}>
                    {tutorial.app ? `${area.label} · ${tutorial.app}` : area.label}
                  </p>
                  <DialogTitle className="mt-1 line-clamp-2 text-xl sm:text-2xl">
                    {tutorial.title}
                  </DialogTitle>
                </div>
                <Button variant="outline" onClick={onClose} className="shrink-0">
                  Fechar
                </Button>
              </div>

              <div className="mx-auto max-w-3xl px-4 pb-3 sm:px-6">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-3 flex-1 gap-1 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-valuemin={1}
                    aria-valuemax={total}
                    aria-valuenow={index + 1}
                    aria-label={`Passo ${index + 1} de ${total}`}
                  >
                    {sheets.map((item, position) => (
                      <span
                        key={item.id}
                        className={cn(
                          "h-full flex-1 rounded-full",
                          position <= index ? "bg-highlight" : "bg-muted",
                        )}
                      />
                    ))}
                  </div>
                  <p className="shrink-0 text-base font-semibold">
                    Passo {index + 1} de {total}
                  </p>
                </div>
              </div>
            </header>

            {/*
              A imagem cede altura para o texto, nao o contrario: a explicacao
              do passo tem que estar visivel junto com a foto, sem rolagem.
            */}
            <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center gap-4 px-4 py-4 sm:px-6 sm:py-6">
              {sheet ? (
                <>
                  <img
                    key={sheet.id}
                    src={sheet.imageUrl}
                    alt={sheet.caption}
                    className="min-h-0 w-auto max-w-full flex-1 rounded-xl border-2 border-rule bg-card object-contain"
                  />

                  <div className="w-full max-w-xl shrink-0 overflow-y-auto">
                    <p className="text-step font-semibold">
                      <span className="mr-2 font-heading" style={{ color: area.color }}>
                        {index + 1}.
                      </span>
                      {sheet.caption}
                    </p>
                    {sheet.tip ? (
                      <p className="mt-3 rounded-lg border-l-4 border-highlight bg-card px-4 py-3 text-base">
                        {sheet.tip}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : (
                <DialogDescription className="py-10">
                  Este tutorial ainda não tem folhas publicadas.
                </DialogDescription>
              )}
            </div>

            <footer className="shrink-0 border-t-2 border-rule bg-card">
              <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
                <Button
                  variant="outline"
                  size="xl"
                  onClick={goPrevious}
                  disabled={isFirst}
                  className="flex-1"
                >
                  <ArrowLeftIcon aria-hidden />
                  Anterior
                </Button>
                <Button size="xl" onClick={goNext} className="flex-[1.6]">
                  {isLast ? (
                    <>
                      <CheckIcon aria-hidden />
                      Terminei
                    </>
                  ) : (
                    <>
                      Próximo
                      <ArrowRightIcon aria-hidden />
                    </>
                  )}
                </Button>
              </div>
            </footer>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
