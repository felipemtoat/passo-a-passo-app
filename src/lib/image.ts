/*
  Preparo da imagem no navegador, antes de subir.

  Foto de tela de celular chega com 4 a 6 MB, e a folha de um tutorial nao
  precisa disso. Redimensionar e recomprimir aqui deixa o upload folgado
  dentro do limite da funcao, poupa a API de processar imagem e faz o
  catalogo carregar bem mais rapido numa internet lenta.
*/

/** Os mesmos tipos que a API aceita. SVG fica fora: pode carregar script. */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]

/** Maior lado da imagem final, em pixels. A capa do bloco usa 1080. */
const DEFAULT_MAX_SIZE = 1440

/** 0.82 em WebP: sem artefato visivel em foto de tela, com arquivo pequeno. */
const QUALITY = 0.82

/*
  Teto do arquivo escolhido: acima disso a decodificacao no navegador de
  celular antigo trava a aba. O limite que importa de verdade e o da API (8
  MB por arquivo), mas depois da recompressao nenhuma foto de tela chega
  perto dele.
*/
const MAX_INPUT_BYTES = 25 * 1024 * 1024

export interface PreparedImage {
  /** Arquivo redimensionado e recomprimido, pronto para o upload. */
  file: File
  /** URL blob: para mostrar a folha na tela antes de ela subir. */
  previewUrl: string
}

export interface PrepareImageOptions {
  /** Maior lado da imagem final. Imagem menor que isso nao e ampliada. */
  maxSize?: number
}

function decodeWithImgTag(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Não conseguimos abrir "${file.name}". Tente outra imagem.`))
    }

    image.src = url
  })
}

/*
  `createImageBitmap` com `imageOrientation: "from-image"` aplica a rotacao
  do EXIF na decodificacao. Sem isso, foto tirada com o celular de lado sobe
  virada — o dado de rotacao se perde ao desenhar no canvas.
*/
async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" })
    } catch {
      try {
        return await createImageBitmap(file)
      } catch {
        // Navegador sem suporte ao formato: tenta a tag <img>.
      }
    }
  }

  return decodeWithImgTag(file)
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, QUALITY)
  })
}

function renameFor(name: string, blobType: string): string {
  const extension = blobType === "image/webp" ? "webp" : "jpg"
  const base = name.replace(/\.[^.]+$/, "") || "imagem"
  return `${base}.${extension}`
}

export async function prepareImage(
  file: File,
  options: PrepareImageOptions = {},
): Promise<PreparedImage> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`"${file.name}" não é JPG, PNG ou WEBP.`)
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`"${file.name}" é grande demais. O limite é 25 MB por imagem.`)
  }

  const maxSize = options.maxSize ?? DEFAULT_MAX_SIZE
  const source = await decode(file)

  const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width
  const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height

  if (width === 0 || height === 0) {
    throw new Error(`Não conseguimos ler as medidas de "${file.name}".`)
  }

  // Nunca amplia: imagem menor que o limite so e recomprimida.
  const scale = Math.min(1, maxSize / Math.max(width, height))

  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))

  const context = canvas.getContext("2d")
  if (!context) throw new Error("Este navegador não conseguiu preparar a imagem.")

  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  // ImageBitmap segura memoria fora do heap do JS ate ser fechado.
  if (source instanceof ImageBitmap) source.close()

  // WebP primeiro; JPG e a saida para navegador que nao exporta WebP.
  const blob = (await toBlob(canvas, "image/webp")) ?? (await toBlob(canvas, "image/jpeg"))
  if (!blob) throw new Error("Este navegador não conseguiu comprimir a imagem.")

  const prepared = new File([blob], renameFor(file.name, blob.type), {
    type: blob.type,
    lastModified: Date.now(),
  })

  return { file: prepared, previewUrl: URL.createObjectURL(blob) }
}
