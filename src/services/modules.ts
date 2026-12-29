import type { Comment, Module, ModulePosts, Post } from '../types/forum'

// Check that unknown API data is an object before reading its properties.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Check that a response has the fields the frontend needs for a module.
function isModule(value: unknown): value is Module {
  return isRecord(value) && Number.isSafeInteger(value.id) && (value.id as number) > 0 &&
    typeof value.code === 'string' && typeof value.name === 'string' && typeof value.createdAt === 'string'
}

// Check that a response has the expected post fields and a valid creation date.
function isPost(value: unknown): value is Post {
  return isRecord(value) && Number.isSafeInteger(value.id) && (value.id as number) > 0 &&
    Number.isSafeInteger(value.moduleId) && (value.moduleId as number) > 0 &&
    typeof value.title === 'string' && typeof value.content === 'string' &&
    typeof value.createdAt === 'string' && !Number.isNaN(Date.parse(value.createdAt)) &&
    typeof value.updatedAt === 'string'
}

// Check that the response contains a module and posts belonging to that module.
function isModulePosts(value: unknown): value is ModulePosts {
  return isRecord(value) && isModule(value.module) && Array.isArray(value.posts) &&
    value.posts.every(isPost) && value.posts.every((post: Post) => post.moduleId === (value.module as Module).id)
}

// Send an HTTP request, turn failures into errors, and validate the JSON response before returning it.
async function request<T>(url: string, options: RequestInit, validate: (data: unknown) => data is T): Promise<T> {
  // fetch rejects for network failures; HTTP errors such as 404 are handled below.
  let response: Response
  try {
    response = await fetch(url, options)
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new Error('Could not connect to the server. Check that the backend is running and try again.')
  }

  // Prefer the Go API error message, but tolerate non-JSON proxy error pages.
  if (!response.ok) {
    let message = `Request failed (${response.status}). Please try again.`
    try {
      const body: unknown = await response.json()
      if (isRecord(body) && typeof body.error === 'string') message = body.error
    } catch {
      if (options.signal?.aborted) throw new DOMException('Request aborted', 'AbortError')
      // The server or development proxy may return a non-JSON error page.
    }
    throw new Error(message)
  }

  // JSON from the network is unknown until a validation function checks its shape.
  let body: unknown
  try {
    body = await response.json()
  } catch {
    if (options.signal?.aborted) throw new DOMException('Request aborted', 'AbortError')
    throw new Error('The server returned an invalid response. Please try again.')
  }
  if (!validate(body)) throw new Error('The server returned an unexpected response. Please try again.')
  return body
}

// Request the module list; the optional signal lets React cancel an outdated request.
export async function getModules(signal?: AbortSignal): Promise<Module[]> {
  return request('/api/modules', { signal }, (data): data is Module[] => Array.isArray(data) && data.every(isModule))
}

// Send a module code and name to the Go API and return the saved module.
export async function createModule(code: string, name: string): Promise<Module> {
  return request('/api/modules', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name }),
  }, isModule)
}

// Request one module and the posts belonging to it.
export async function getModulePosts(code: string, signal?: AbortSignal): Promise<ModulePosts> {
  return request(`/api/modules/${encodeURIComponent(code)}/posts`, { signal }, isModulePosts)
}

// Send a new post to the selected module and return the saved post.
export async function createPost(code: string, title: string, content: string): Promise<Post> {
  return request(`/api/modules/${encodeURIComponent(code)}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content }),
  }, isPost)
}

// Check that a response has the fields and creation date needed for a comment.
function isComment(value: unknown): value is Comment {
  return isRecord(value) && Number.isSafeInteger(value.id) && (value.id as number) > 0 &&
    Number.isSafeInteger(value.postId) && (value.postId as number) > 0 &&
    typeof value.content === 'string' && typeof value.createdAt === 'string' &&
    !Number.isNaN(Date.parse(value.createdAt))
}

// Request comments for a post and check that every returned comment belongs to it.
export async function getComments(postId: number, signal?: AbortSignal): Promise<Comment[]> {
  return request(`/api/posts/${postId}/comments`, { signal },
    (data): data is Comment[] =>
      Array.isArray(data) && data.every(isComment) && data.every((comment) => comment.postId === postId),
  )
}

// Send comment text and a post ID to the Go API and return the saved comment.
export async function createComment(postId: number, content: string): Promise<Comment> {
  return request(`/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  }, (data): data is Comment => isComment(data) && data.postId === postId)
}
