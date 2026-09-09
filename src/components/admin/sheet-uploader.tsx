import { useId, useRef, useState } from "react"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { restrictToParentElement } from "@dnd-kit/modifiers"
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  ImagePlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ACCEPTED_IMAGE_TYPES, prepareImage } from "@/lib/image"
import { pluralize } from "@/lib/format"
import { cn } from "cn"

export interface DraftSheet {
  /** Id local, estavel durante a edicao — e a chave do drag-and-drop. */
  id: string
  caption: string
  tip: string
  /** URL de preview (blob) ou a URL definitiva de uma folha ja salva. */
  imageUrl: string
  /** Caminho no Storage; nulo enquanto o arquivo nao subiu. */
  storagePath: string | null
  /** Arquivo pendente de upload; nulo para folhas ja salvas. */
  file: File | null
}

export const MAX_SHEETS = 30

interface SheetUploaderProps {
  sheets: DraftSheet[]
  onChange: (sheets: DraftSheet[]) => void
  error?: string
  disabled?: boolean
}

export function SheetUploader({ sheets, onChange, error, disabled }: SheetUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [status, setStatus] = useState<string | null>(null)
  const dropId = useId()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    const room = MAX_SHEETS - sheets.length
    const problems: string[] = []
    if (incoming.length > room) {
      problems.push(
        `Um tutorial aceita no máximo ${MAX_SHEETS} folhas. ${incoming.length - room} arquivo(s) ficaram de fora.`,
      )
    }

    setStatus("Preparando as imagens...")
    const prepared: DraftSheet[] = []
    for (const file of incoming.slice(0, Math.max(0, room))) {
      try {
        const image = await prepareImage(file)
        prepared.push({
          id: crypto.randomUUID(),
          caption: "",
          tip: "",
          imageUrl: image.previewUrl,
          storagePath: null,
          file: image.file,
        })
      } catch (cause) {
        problems.push(cause instanceof Error ? cause.message : `Falha em "${file.name}".`)
      }
    }

    setFileErrors(problems)
    setStatus(
      prepared.length > 0
        ? `${pluralize(prepared.length, "folha adicionada", "folhas adicionadas")}.`
        : null,
    )
    if (prepared.length > 0) onChange([...sheets, ...prepared])
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= sheets.length) return
    onChange(arrayMove(sheets, from, to))
    setStatus(`Folha movida para a posição ${to + 1}.`)
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = sheets.findIndex((sheet) => sheet.id === active.id)
    const to = sheets.findIndex((sheet) => sheet.id === over.id)
    if (from < 0 || to < 0) return
    move(from, to)
  }

  function update(id: string, patch: Partial<DraftSheet>) {
    onChange(sheets.map((sheet) => (sheet.id === id ? { ...sheet, ...patch } : sheet)))
  }

  function remove(id: string) {
    const sheet = sheets.find((item) => item.id === id)
    if (sheet?.file) URL.revokeObjectURL(sheet.imageUrl)
    onChange(sheets.filter((item) => item.id !== id))
    setStatus("Folha removida.")
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Label htmlFor={dropId}>Folhas do tutorial</Label>
        <p className="text-sm text-muted-foreground">
          {sheets.length} de {MAX_SHEETS} · arraste para reordenar
        </p>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragOver(false)
          if (!disabled) void addFiles(event.dataTransfer.files)
        }}
        className={cn(
          "rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragOver ? "border-primary bg-secondary" : "border-rule bg-card",
        )}
      >
        <ImagePlusIcon aria-hidden className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 font-semibold">Arraste as imagens das folhas para cá</p>
        <p className="mt-1 text-sm text-muted-foreground">
          JPG, PNG ou WEBP, até 8 MB cada. Elas são reduzidas automaticamente antes de subir.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-5"
          disabled={disabled || sheets.length >= MAX_SHEETS}
          onClick={() => inputRef.current?.click()}
        >
          Escolher imagens
        </Button>
        <input
          id={dropId}
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void addFiles(event.target.files)
            event.target.value = ""
          }}
        />
      </div>

      <p className="sr-only" aria-live="polite">
        {status}
      </p>

      {fileErrors.length > 0 ? (
        <ul className="grid gap-1 rounded-lg border-l-4 border-destructive bg-destructive/10 px-4 py-3">
          {fileErrors.map((message) => (
            <li key={message} className="text-sm font-semibold text-destructive">
              {message}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}

      {sheets.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToParentElement]}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={sheets.map((sheet) => sheet.id)} strategy={rectSortingStrategy}>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sheets.map((sheet, position) => (
                <SortableSheet
                  key={sheet.id}
                  sheet={sheet}
                  position={position}
                  total={sheets.length}
                  disabled={disabled}
                  onMove={move}
                  onUpdate={update}
                  onRemove={remove}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : null}
    </div>
  )
}

interface SortableSheetProps {
  sheet: DraftSheet
  position: number
  total: number
  disabled?: boolean
  onMove: (from: number, to: number) => void
  onUpdate: (id: string, patch: Partial<DraftSheet>) => void
  onRemove: (id: string) => void
}

function SortableSheet({
  sheet,
  position,
  total,
  disabled,
  onMove,
  onUpdate,
  onRemove,
}: SortableSheetProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sheet.id, disabled })

  const captionId = `caption-${sheet.id}`
  const tipId = `tip-${sheet.id}`

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "rounded-xl border-2 bg-card",
        isDragging ? "z-10 border-primary shadow-lg" : "border-border",
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Arrastar folha ${position + 1}`}
            ref={setActivatorNodeRef}
            className="flex size-9 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-secondary active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVerticalIcon aria-hidden className="size-5" />
          </button>
          <span className="font-heading text-lg">Folha {position + 1}</span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Mover folha ${position + 1} para trás`}
            disabled={disabled || position === 0}
            onClick={() => onMove(position, position - 1)}
          >
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Mover folha ${position + 1} para frente`}
            disabled={disabled || position === total - 1}
            onClick={() => onMove(position, position + 1)}
          >
            <ChevronRightIcon aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remover folha ${position + 1}`}
            disabled={disabled}
            onClick={() => onRemove(sheet.id)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2Icon aria-hidden />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 p-3">
        <img
          src={sheet.imageUrl}
          alt=""
          className="mx-auto aspect-9/16 w-full max-w-[10rem] rounded-lg border border-rule bg-secondary object-contain"
        />

        <div className="grid gap-1.5">
          <Label htmlFor={captionId} className="text-sm">
            O que fazer nesta folha
          </Label>
          {/* maxLength igual ao limite da API: sem isso da para digitar
              mais e so descobrir no erro do salvamento. */}
          <Textarea
            id={captionId}
            rows={2}
            maxLength={280}
            disabled={disabled}
            value={sheet.caption}
            onChange={(event) => onUpdate(sheet.id, { caption: event.target.value })}
            placeholder="Toque no botão verde de chamada"
            className="min-h-16 text-base"
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={tipId} className="text-sm">
            Dica (opcional)
          </Label>
          <Input
            id={tipId}
            maxLength={280}
            disabled={disabled}
            value={sheet.tip}
            onChange={(event) => onUpdate(sheet.id, { tip: event.target.value })}
            placeholder="O botão fica no canto de cima"
            className="h-11"
          />
        </div>
      </div>
    </li>
  )
}
