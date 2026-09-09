import { useCallback, useEffect, useState } from "react"

export const TEXT_SIZES = ["normal", "grande", "maior"] as const
export type TextSize = (typeof TEXT_SIZES)[number]

const STORAGE_KEY = "passoapasso.tamanho-letra"

function read(): TextSize {
  const stored = localStorage.getItem(STORAGE_KEY)
  return TEXT_SIZES.includes(stored as TextSize) ? (stored as TextSize) : "normal"
}

/**
 * Troca o font-size da raiz do documento. Todo o app mede em rem, entao um
 * unico valor aumenta texto, botoes e espacamentos de forma proporcional.
 */
export function useTextSize() {
  const [size, setSize] = useState<TextSize>(read)

  useEffect(() => {
    document.documentElement.dataset.textSize = size
    localStorage.setItem(STORAGE_KEY, size)
  }, [size])

  const cycle = useCallback(() => {
    setSize((current) => TEXT_SIZES[(TEXT_SIZES.indexOf(current) + 1) % TEXT_SIZES.length])
  }, [])

  return { size, setSize, cycle }
}
