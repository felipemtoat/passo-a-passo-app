/**
 * "1 passo", "3 passos". O numero entra no texto porque toda chamada mostra
 * os dois juntos, e assim nao sobra a chance de imprimir o plural com 1.
 */
export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

/*
  Uma instancia so, criada na carga do modulo: montar um Intl.DateTimeFormat
  e caro, e a tabela de usuarios formata uma data por linha.
*/
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
})

/**
 * Data ISO vinda da API no formato daqui (31/12/2025 14:30). Campo vazio vira
 * travessao: a tela de detalhes mostra varios campos opcionais em sequencia,
 * e "—" alinhado le melhor do que espaco em branco.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return dateTimeFormat.format(date)
}
