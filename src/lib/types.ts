export type QType = 'tfng' | 'ynng' | 'mcq' | 'headings' | 'completion' | 'short'

export interface Question {
  id: string
  type: QType
  title: string
  passage: string
  instructions: string
  prompt: string
  options: string[] | null
  answer: string[]
  wordLimit: number | null
  explanation: string
  evidence: string
  difficulty: 1 | 2 | 3
}

export interface Profile {
  module: 'academic' | 'general'
  level: number
  targetBand: number
  examDate: string | null
  dailyMinutes: number
  theme: 'light' | 'dark' | 'system'
}

export interface User {
  id: string
  email: string
  name: string
  google: boolean
  createdAt: string
  profile: Profile | null
}

export interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
  images?: { mime: string; data: string }[]
}

export interface AnswerRecord {
  answer: string
  correct: boolean
  at: number
  tries: number
}

export interface Attempt {
  skill: 'reading' | 'writing' | 'listening' | 'speaking'
  band: number
  at: number
  label: string
}

export interface Progress {
  answers: Record<string, AnswerRecord>
  saved: string[]
  days: string[] // ISO dates with activity
  attempts: Attempt[]
  chat: ChatMsg[]
  minutes: Record<string, number> // date -> minutes practised
}
