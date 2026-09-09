import { TextSizeControl } from "@/components/text-size-control"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-rule bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <a
          href="/"
          className="font-heading text-2xl leading-none tracking-tight text-foreground sm:text-3xl"
        >
          Passo a passo
        </a>
        <TextSizeControl />
      </div>
    </header>
  )
}
