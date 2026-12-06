import { useEffect, useState } from 'react'
import type { Question } from './types'

let cache: Promise<Question[]> | null = null
export function loadBank(): Promise<Question[]> {
  if (!cache) cache = fetch(`${import.meta.env.BASE_URL}bank/reading.json`).then((r) => r.json()).catch(() => ((cache = null), []))
  return cache
}

export function useBank() {
  const [bank, setBank] = useState<Question[] | null>(null)
  useEffect(() => {
    loadBank().then(setBank)
  }, [])
  return bank
}
