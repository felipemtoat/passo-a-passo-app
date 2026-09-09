export type Role = "user" | "admin"

export interface User {
  id: string
  user: string
  email: string
  role: Role
  createdAt: string
  updatedAt: string
  deactivatedAt: string | null
  deletedAt: string | null
  passwordChangedAt: string | null
}

export interface TutorialSheet {
  id: string
  imageUrl: string
  storagePath: string
  caption: string
  tip: string | null
}

export interface Tutorial {
  id: string
  title: string
  description: string
  area: string
  app: string
  coverUrl: string | null
  coverPath: string | null
  sheets: TutorialSheet[]
  published: boolean
  createdAt: string
  updatedAt: string
  createdBy: { id: string; user: string } | null
}

export interface UploadedFile {
  url: string
  path: string
  contentType: string
  size: number
}

export interface Paginated<T> {
  items: T[]
  total: number
}
