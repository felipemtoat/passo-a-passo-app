/*
  Cliente HTTP da API. Concentra tres coisas que apareceriam repetidas em
  toda tela: o token na requisicao, o desembrulho de `{ data }` e a traducao
  do corpo de erro em algo que o formulario sabe mostrar.
*/

/**
 * Endereco da API, de app/.env.local (VITE_API_URL). Barra final e removida
 * porque todo caminho daqui comeca com "/".
 */
const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")

/** A mesma chave lida direto em context/auth.tsx para decidir se ha sessao. */
const TOKEN_KEY = "passoapasso.token"

/** Campo para mensagem, do jeito que a API devolve em `error.fields`. */
type FieldErrors = Record<string, string>

/**
 * Falha que veio com o corpo de erro da API (`{ error: { code, message,
 * fields } }`). As telas fazem `error instanceof ApiError` para saber se a
 * mensagem pode ir para a pessoa e se `fields` tem erro por campo.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: FieldErrors

  constructor(status: number, code: string, message: string, fields: FieldErrors = {}) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.fields = fields
  }
}

/*
  Navegador em janela privada, ou com armazenamento bloqueado, faz
  localStorage lancar. Nesse caso a sessao passa a valer so nesta aba, em
  memoria, em vez de a tela de login parar de funcionar.
*/
let memoryToken: string | null = null

function currentToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? memoryToken
  } catch {
    return memoryToken
  }
}

export function setToken(value: string | null): void {
  memoryToken = value
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Fica so em memoria; ver comentario acima.
  }
}

/*
  Quem avisa a aplicacao que a sessao caiu. O AuthProvider registra o dele na
  montagem, e assim o cliente HTTP nao precisa conhecer o React nem o router.
*/
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  /** Corpo JSON. Vira `JSON.stringify` com o Content-Type certo. */
  body?: unknown
  /**
   * Envio multipart (upload de imagem). O Content-Type nao e definido de
   * proposito: o navegador precisa montar o boundary por conta dele.
   */
  formData?: FormData
  /**
   * Nao derruba a sessao quando a resposta for 401. Vale para o login, onde
   * 401 e "senha errada" e nao "sessao vencida", e para o catalogo publico,
   * que ninguem precisa estar logado para ver.
   */
  skipAuthHandler?: boolean
}

function messageForStatus(status: number): string {
  if (status === 401) return "Entre para continuar."
  if (status === 403) return "Você não tem permissão para isso."
  if (status === 404) return "Não encontramos o que você pediu."
  if (status === 413) return "O arquivo enviado é grande demais."
  if (status === 429) return "Muitas tentativas. Espere um pouco e tente de novo."
  if (status >= 500) return "O servidor não respondeu como esperado. Tente de novo."
  return "Não foi possível concluir a ação."
}

/*
  Corpo lido como texto antes de virar JSON: um 502 do Cloud Run, ou o
  index.html devolvido por um endereco de API errado, chega como HTML. Assim
  isso vira "resposta inesperada" em vez de estourar um SyntaxError solto.
*/
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

interface ErrorBody {
  error?: { code?: string; message?: string; fields?: FieldErrors }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!BASE_URL) {
    throw new ApiError(
      0,
      "missing_api_url",
      "O endereço da API não está configurado. Defina VITE_API_URL e gere o build de novo.",
    )
  }

  const headers = new Headers()
  const token = currentToken()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  let body: BodyInit | undefined
  if (options.formData) {
    body = options.formData
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json")
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
    })
  } catch {
    // fetch so rejeita sem chegar a ter status: sem rede, DNS, servidor fora
    // do ar — ou origem barrada no CORS da API (ver passo 11 do setup).
    throw new ApiError(
      0,
      "network_error",
      "Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.",
    )
  }

  if (response.status === 401 && !options.skipAuthHandler) {
    // Token vencido, senha trocada em outro lugar, acesso inativado: em todos
    // os casos o que estava guardado nao serve mais.
    setToken(null)
    onUnauthorized?.()
  }

  const payload = response.status === 204 ? null : await readBody(response)

  if (!response.ok) {
    const fromApi = (payload as ErrorBody | null)?.error
    throw new ApiError(
      response.status,
      fromApi?.code ?? "http_error",
      fromApi?.message ?? messageForStatus(response.status),
      fromApi?.fields ?? {},
    )
  }

  // 204 e as rotas que respondem so com status caem aqui. Quem chama essas
  // usa `api.request<void>` e ignora o retorno.
  if (payload === null) return undefined as unknown as T

  return (payload as { data: T }).data
}

/**
 * Monta a query string ja com o "?" na frente, para concatenar direto no
 * caminho. Valor vazio, nulo ou indefinido nao entra — a API tem valor
 * padrao para cada filtro, e mandar `q=` vazio nao diz nada a mais.
 */
function query(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    search.set(key, String(value))
  }

  const text = search.toString()
  return text ? `?${text}` : ""
}

export const api = { request, query }
