export type ForumView = 'All discussions' | 'Modules'

export type Module = {
  id: number
  code: string
  name: string
  createdAt: string
}

export type Post = {
  id: number
  moduleId: number
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export type ModulePosts = {
  module: Module
  posts: Post[]
}
