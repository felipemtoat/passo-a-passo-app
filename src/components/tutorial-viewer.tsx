import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, XIcon } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { Tutorial, TutorialSheet } from "@/types"

interface TutorialViewerProps {
  tutorial: Tutorial | null
  onClose: () => void
}

/*
  Cada folha vira dois quadros: primeiro a explicacao sobre a propria imagem
  desfocada, depois a foto limpa ocupando a tela inteira.

  A legenda embaixo da foto era o problema: texto longo empurrava a imagem
  para um canto, e no celular sobrava uma tira de foto com um bloco de texto
  cortado. Separando os dois, cada um usa a tela inteira na sua vez.

  Os dois quadros sao o mesmo passo para quem le: contam o mesmo numero no
  contador e ocupam a mesma barra de progresso, que enche pela metade no
  texto e completa na foto.
*/
interface Frame {
  sheet: TutorialSheet
  sheetIndex: number
  kind: "text" | "photo"
}

function buildFrames(sheets: TutorialSheet[]): Frame[] {
  return sheets.flatMap((sheet, sheetIndex) => {
    const photo: Frame = { sheet, sheetIndex, kind: "photo" }
    // Folha sem texto nenhum nao ganha quadro de texto: seria uma tela vazia.
    const hasText = Boolean(sheet.caption?.trim() || sheet.tip?.trim())
    if (!hasText) return [photo]
    return [{ sheet, sheetIndex, kind: "text" } as Frame, photo]
  })
}

export function TutorialViewer({ tutorial, onClose }: TutorialViewerProps) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    setStep(0)
  }, [tutorial?.id])

  const sheets = tutorial?.sheets ?? []
  const frames = useMemo(() => buildFrames(sheets), [sheets])
  const total = sheets.length
  const frame = frames[step]
  const stepNumber = frame ? frame.sheetIndex + 1 : 0

  const isFirst = step === 0
  const isLast = step >= frames.length - 1

  const goNext = useCallback(() => {
    if (isLast) onClose()
    else setStep((current) => current + 1)
  }, [isLast, onClose])

  const goPrevious = useCallback(() => {
    setStep((current) => Math.max(0, current - 1))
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

  // Carrega a imagem seguinte em segundo plano: numa internet lenta a espera
  // entre passos e o que mais desanima quem esta seguindo o tutorial.
  useEffect(() => {
    const next = frames[step + 1]
    if (!next) return
    const image = new Image()
    image.src = next.sheet.imageUrl
  }, [step, frames])

  return (
    <Dialog open={Boolean(tutorial)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-0 rounded-none bg-black p-0 text-white ring-0 sm:max-w-none"
      >
        {tutorial ? (
          <>
            {/* A tela aqui e da foto; o titulo fica so para leitor de tela. */}
            <DialogTitle className="sr-only">{tutorial.title}</DialogTitle>

            <p className="sr-only" aria-live="polite">
              Passo {stepNumber} de {total}
              {frame ? (frame.kind === "text" ? ", explicação" : ", foto") : ""}
            </p>

            {/*
              Cabecalho por cima da imagem, nao acima dela: a foto ganha a
              altura inteira da tela. O degrade escuro segura a leitura do
              contador e do X sobre qualquer imagem.
            */}
            <header className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent pt-3 pb-10">
              <div className="mx-auto w-full max-w-3xl px-4">
                <div
                  className="flex gap-1"
                  role="progressbar"
                  aria-valuemin={1}
                  aria-valuemax={total}
                  aria-valuenow={stepNumber}
                  aria-label={`Passo ${stepNumber} de ${total}`}
                >
                  {sheets.map((item, position) => {
                    const filled =
                      position < (frame?.sheetIndex ?? 0)
                        ? 100
                        : position > (frame?.sheetIndex ?? 0)
                          ? 0
                          : frame?.kind === "text"
                            ? 50
                            : 100
                    return (
                      <span
                        key={item.id}
                        className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                      >
                        <span
                          className="block h-full rounded-full bg-highlight transition-[width] duration-300"
                          style={{ width: `${filled}%` }}
                        />
                      </span>
                    )
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold tabular-nums text-white/85">
                    {stepNumber}/{total}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fechar tutorial"
                    className="pointer-events-auto grid size-11 place-items-center rounded-full bg-white/15 text-white transition-colors supports-backdrop-filter:backdrop-blur-sm hover:bg-white/28"
                  >
                    <XIcon aria-hidden className="size-5" />
                  </button>
                </div>
              </div>
            </header>

            {/*
              overflow-hidden nao e enfeite: a imagem de fundo usa scale-110 e
              sem recorte ela vaza 5% da altura para fora da caixa, por cima
              da barra de botoes — escurecendo os botoes e, pior, roubando o
              clique da metade de cima deles.
            */}
            <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
              {frame ? (
                frame.kind === "photo" ? (
                  <img
                    key={`${frame.sheet.id}-foto`}
                    src={frame.sheet.imageUrl}
                    alt={frame.sheet.caption}
                    className="absolute inset-0 size-full object-contain"
                  />
                ) : (
                  <>
                    {/*
                      A propria imagem do passo, desfocada, serve de fundo: da
                      contexto do que vem a seguir sem competir com o texto.
                      O scale evita a borda transparente que o blur cria.
                    */}
                    <img
                      aria-hidden
                      src={frame.sheet.imageUrl}
                      alt=""
                      className="absolute inset-0 size-full scale-110 object-cover blur-2xl"
                    />
                    <div className="absolute inset-0 bg-black/65" />

                    {/*
                      min-h-full no filho e o que mantem o texto centrado
                      quando ele e curto e ainda deixa rolar quando e longo.
                    */}
                    <div className="absolute inset-0 overflow-y-auto">
                      <div className="flex min-h-full items-center justify-center px-5 pt-24 pb-10 sm:px-8">
                        <div className="w-full max-w-2xl">
                          <p className="font-heading text-sm font-semibold tracking-wide text-highlight">
                            Passo {stepNumber}
                          </p>
                          {/*
                            break-words porque a legenda vem digitada: um
                            "palavrao" sem espaco nenhum nao tem onde quebrar
                            e escapa da caixa na horizontal, empurrando barra
                            de rolagem na tela inteira.
                          */}
                          <p className="mt-2 text-2xl leading-snug font-semibold break-words sm:text-3xl">
                            {frame.sheet.caption}
                          </p>
                          {frame.sheet.tip ? (
                            <div className="mt-5 rounded-xl border-l-4 border-highlight bg-white/12 px-4 py-3.5 supports-backdrop-filter:backdrop-blur-sm">
                              <p className="text-base leading-relaxed break-words text-white/90">
                                {frame.sheet.tip}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </>
                )
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center text-white/80">
                  Este tutorial ainda não tem folhas publicadas.
                </div>
              )}
            </div>

            {/*
              Fundo e z-index explicitos: a barra e sempre clicavel, entao
              nada da area da imagem pode passar na frente nem tingir os
              botoes — os dois sintomas do scale-110 sem recorte.
            */}
            <nav className="relative z-10 grid shrink-0 grid-cols-2 border-t border-white/12 bg-black">
              <button
                type="button"
                onClick={goPrevious}
                disabled={isFirst}
                className="flex h-14 items-center justify-center gap-2 text-lg font-semibold text-white/85 transition-colors hover:bg-white/8 disabled:text-white/25 disabled:hover:bg-transparent"
              >
                <ArrowLeftIcon aria-hidden className="size-5" />
                Anterior
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex h-14 items-center justify-center gap-2 border-l border-white/12 bg-primary text-lg font-semibold text-primary-foreground transition-colors hover:bg-primary/88"
              >
                {isLast ? (
                  <>
                    <CheckIcon aria-hidden className="size-5" />
                    Terminei
                  </>
                ) : (
                  <>
                    Próximo
                    <ArrowRightIcon aria-hidden className="size-5" />
                  </>
                )}
              </button>
            </nav>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
