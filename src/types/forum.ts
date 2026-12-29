// Shared TypeScript shapes describe the data used by components and API responses.
export type ForumView = 'All discussions' | 'Modules'

export type Module = {
  id: number
  code: string
  name: string
  createdAt: string
}

// The content is allowed to be empty. Refer to the sql backend migration file.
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

export type Comment = {
  id: number
  postId: number
  content: string
  createdAt: string
}
