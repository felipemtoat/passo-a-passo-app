export interface Area {
  id: string
  label: string
  /**
   * Cor da regua na lateral do bloco e do rotulo sobre a capa. Precisa de
   * pelo menos 4.5:1 de contraste com o branco, porque a mesma cor e usada
   * como fundo de texto branco e como cor de texto sobre o card branco.
   */
  color: string
}

/*
  Os assuntos do catalogo, na ordem em que aparecem nos filtros da tela
  inicial e no seletor do editor.

  Os ids sao os mesmos de api/src/lib/areas.ts e tem que continuar batendo:
  a API recusa qualquer `area` fora da lista dela. Assunto novo entra nos
  dois arquivos.

  O aplicativo (WhatsApp, Pix, Gov.br...) nao e assunto: e campo livre em
  cada tutorial, porque a lista de aplicativos muda muito mais rapido.
*/
export const AREAS: readonly Area[] = [
  { id: "conversas", label: "Conversas", color: "#1b7a46" },
  { id: "fotos", label: "Fotos", color: "#9b2c6b" },
  { id: "dinheiro", label: "Dinheiro", color: "#b45309" },
  { id: "saude", label: "Saúde", color: "#14568c" },
  { id: "documentos", label: "Documentos", color: "#4c1d95" },
  { id: "celular", label: "Celular", color: "#155e63" },
]

/*
  Tutorial gravado com um assunto que saiu da lista continua no banco. Cai
  aqui em vez de quebrar a tela — cinza e sem nome de assunto inventado.
*/
const UNKNOWN: Area = { id: "outros", label: "Outros", color: "#4a5a68" }

/** Nunca devolve undefined: a tela sempre tem uma cor e um rotulo para usar. */
export function getArea(id: string): Area {
  return AREAS.find((area) => area.id === id) ?? UNKNOWN
}
