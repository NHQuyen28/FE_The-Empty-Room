export type NewsCategory = 'all' | 'patch' | 'devlog'

export interface NewsPost {
  id: string
  title: string
  category: Exclude<NewsCategory, 'all'>
  author: string
  authorRole: string
  summary: string
  bodyText?: string
  imageUrl?: string
  status?: 'published' | 'draft' | string
  pinned?: boolean
  viewsCount?: number
  createdAt?: string
  updatedAt?: string | null
}
