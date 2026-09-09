import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { ImagePlusIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Field, fieldA11y } from "@/components/field"
import { SheetUploader, MAX_SHEETS, type DraftSheet } from "@/components/admin/sheet-uploader"
import { api, ApiError } from "@/lib/api"
import { AREAS } from "@/lib/areas"
import { prepareImage } from "@/lib/image"
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image"
import type { Tutorial, UploadedFile } from "@/types"

interface FormState {
  title: string
  description: string
  area: string
  app: string
  published: boolean
}

const EMPTY: FormState = {
  title: "",
  description: "",
  area: "",
  app: "",
  published: false,
}

/**
 * Valida no cliente as mesmas regras que a API aplica. O backend continua
 * sendo a autoridade — isto e so para o autor nao perder o upload inteiro
 * por causa de um titulo curto.
 */
function validate(form: FormState, sheets: DraftSheet[]) {
  const errors: Record<string, string> = {}
  if (form.title.trim().length < 4) errors.title = "O título precisa de pelo menos 4 letras."
  if (form.title.trim().length > 120) errors.title = "O título passou de 120 letras."
  if (form.description.trim().length < 10)
    errors.description = "Escreva uma descrição de pelo menos 10 letras."
  if (form.description.trim().length > 400) errors.description = "A descrição passou de 400 letras."
  if (!form.area) errors.area = "Escolha um assunto."
  if (form.app.trim().length > 60) errors.app = "O nome do aplicativo passou de 60 letras."
  if (sheets.length === 0) errors.sheets = "Adicione pelo menos uma folha."
  if (sheets.length > MAX_SHEETS) errors.sheets = `O máximo é ${MAX_SHEETS} folhas.`
  if (sheets.some((sheet) => sheet.caption.trim().length < 3))
    errors.sheets = "Toda folha precisa de uma explicação com pelo menos 3 letras."
  return errors
}

async function uploadFiles(files: File[]): Promise<UploadedFile[]> {
  if (files.length === 0) return []
  const body = new FormData()
  for (const file of files) body.append("files", file)
  const result = await api.request<{ files: UploadedFile[] }>("/admin/uploads", {
    method: "POST",
    formData: body,
  })
  return result.files
}

export default function TutorialEditorPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === "novo"
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [form, setForm] = useState<FormState>(EMPTY)
  const [sheets, setSheets] = useState<DraftSheet[]>([])
  const [cover, setCover] = useState<{ url: string; path: string | null; file: File | null } | null>(
    null,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [progress, setProgress] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const { data: existing, isPending } = useQuery({
    queryKey: ["tutorial", id],
    queryFn: () => api.request<Tutorial>(`/admin/tutorials/${id}`),
    enabled: !isNew,
  })

  useEffect(() => {
    if (!existing) return
    setForm({
      title: existing.title,
      description: existing.description,
      area: existing.area,
      app: existing.app,
      published: existing.published,
    })
    setSheets(
      existing.sheets.map((sheet) => ({
        id: sheet.id,
        caption: sheet.caption,
        tip: sheet.tip ?? "",
        imageUrl: sheet.imageUrl,
        storagePath: sheet.storagePath,
        file: null,
      })),
    )
    setCover(
      existing.coverUrl
        ? { url: existing.coverUrl, path: existing.coverPath, file: null }
        : null,
    )
  }, [existing])

  const save = useMutation({
    mutationFn: async () => {
      // 1. Sobe o que e novo. 2. Salva o tutorial com a ordem atual das folhas.
      const pending = sheets.filter((sheet) => sheet.file)
      const toUpload = [...(cover?.file ? [cover.file] : []), ...pending.map((s) => s.file!)]

      let uploaded: UploadedFile[] = []
      if (toUpload.length > 0) {
        setProgress(`Enviando ${toUpload.length} imagem(ns)...`)
        uploaded = await uploadFiles(toUpload)
      }

      let cursor = 0
      const coverUploaded = cover?.file ? uploaded[cursor++] : null
      const uploadedBySheetId = new Map<string, UploadedFile>()
      for (const sheet of pending) uploadedBySheetId.set(sheet.id, uploaded[cursor++])

      setProgress("Salvando o tutorial...")
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        area: form.area,
        app: form.app.trim(),
        published: form.published,
        coverUrl: coverUploaded?.url ?? cover?.url ?? null,
        coverPath: coverUploaded?.path ?? cover?.path ?? null,
        sheets: sheets.map((sheet) => {
          const fresh = uploadedBySheetId.get(sheet.id)
          return {
            caption: sheet.caption.trim(),
            tip: sheet.tip.trim() || null,
            imageUrl: fresh?.url ?? sheet.imageUrl,
            storagePath: fresh?.path ?? sheet.storagePath,
          }
        }),
      }

      return isNew
        ? api.request<Tutorial>("/admin/tutorials", { method: "POST", body: payload })
        : api.request<Tutorial>(`/admin/tutorials/${id}`, { method: "PUT", body: payload })
    },
    onSuccess: (tutorial) => {
      setProgress(null)
      void queryClient.invalidateQueries({ queryKey: ["tutorials"] })
      void queryClient.invalidateQueries({ queryKey: ["tutorial", id] })
      toast.success(tutorial.published ? "Tutorial publicado." : "Rascunho salvo.")
      navigate("/admin/tutoriais")
    },
    onError: (error) => {
      setProgress(null)
      if (error instanceof ApiError) {
        setErrors(error.fields)
        toast.error(error.message)
      } else {
        toast.error("Não foi possível salvar o tutorial.")
      }
    },
  })

  async function pickCover(file: File) {
    try {
      const image = await prepareImage(file, { maxSize: 1080 })
      setCover({ url: image.previewUrl, path: null, file: image.file })
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Falha ao preparar a capa.")
    }
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const found = validate(form, sheets)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      toast.error("Revise os campos marcados.")
      return
    }
    save.mutate()
  }

  const areaOptions = useMemo(() => AREAS, [])
  const busy = save.isPending

  if (!isNew && isPending) {
    return <p className="text-lg text-muted-foreground">Carregando tutorial...</p>
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">{isNew ? "Novo tutorial" : "Editar tutorial"}</h1>
          <p className="mt-1 text-muted-foreground">
            As folhas aparecem na ordem em que estiverem aqui embaixo.
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={busy}
            onClick={() => navigate("/admin/tutoriais")}
          >
            Cancelar
          </Button>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Salvando..." : form.published ? "Publicar" : "Salvar rascunho"}
          </Button>
        </div>
      </header>

      {progress ? (
        <p aria-live="polite" className="rounded-lg border-l-4 border-primary bg-card px-4 py-3">
          {progress}
        </p>
      ) : null}

      <section className="grid gap-5 rounded-xl border-2 border-border bg-card p-6">
        <h2 className="text-xl">Sobre o tutorial</h2>

        <Field label="Título" htmlFor="title" error={errors.title}>
          <Input
            value={form.title}
            maxLength={120}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Como fazer uma chamada de vídeo"
            {...fieldA11y("title", { error: errors.title })}
          />
        </Field>

        <Field
          label="Descrição"
          htmlFor="description"
          hint="Uma frase curta explicando o que a pessoa vai conseguir fazer."
          error={errors.description}
        >
          <Textarea
            value={form.description}
            maxLength={400}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            {...fieldA11y("description", { error: errors.description })}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Assunto" htmlFor="area" error={errors.area}>
            <Select
              value={form.area}
              onValueChange={(value) => setForm({ ...form, area: value })}
            >
              <SelectTrigger id="area" className="w-full" aria-invalid={errors.area ? true : undefined}>
                <SelectValue placeholder="Escolha um assunto" />
              </SelectTrigger>
              <SelectContent>
                {areaOptions.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Aplicativo (opcional)" htmlFor="app" error={errors.app}>
            <Input
              value={form.app}
              maxLength={60}
              onChange={(event) => setForm({ ...form, app: event.target.value })}
              placeholder="WhatsApp"
              {...fieldA11y("app", { error: errors.app })}
            />
          </Field>
        </div>

        <div className="grid gap-2.5">
          <Label htmlFor="cover-input">Capa do bloco (opcional)</Label>
          <p className="text-sm text-muted-foreground">
            Sem capa, a primeira folha é usada como imagem do bloco.
          </p>
          <div className="flex items-start gap-4">
            {cover ? (
              <div className="relative">
                <img
                  src={cover.url}
                  alt=""
                  className="aspect-9/16 w-28 rounded-lg border-2 border-border object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Remover capa"
                  className="absolute -top-2 -right-2 bg-card"
                  onClick={() => setCover(null)}
                >
                  <XIcon aria-hidden />
                </Button>
              </div>
            ) : (
              <div className="flex aspect-9/16 w-28 items-center justify-center rounded-lg border-2 border-dashed border-rule">
                <ImagePlusIcon aria-hidden className="size-6 text-muted-foreground" />
              </div>
            )}
            <Button type="button" variant="outline" onClick={() => coverInputRef.current?.click()}>
              {cover ? "Trocar capa" : "Escolher capa"}
            </Button>
            <input
              id="cover-input"
              ref={coverInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void pickCover(file)
                event.target.value = ""
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border-2 border-border bg-paper px-4 py-3">
          <div>
            <Label htmlFor="published">Mostrar na tela inicial</Label>
            <p className="mt-1 text-sm text-muted-foreground">
              Rascunhos ficam só no painel, ninguém de fora vê.
            </p>
          </div>
          <Switch
            id="published"
            checked={form.published}
            onCheckedChange={(checked) => setForm({ ...form, published: checked })}
          />
        </div>
      </section>

      <section className="rounded-xl border-2 border-border bg-card p-6">
        <SheetUploader
          sheets={sheets}
          onChange={setSheets}
          error={errors.sheets}
          disabled={busy}
        />
      </section>
    </form>
  )
}
