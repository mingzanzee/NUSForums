import type { Module } from '../types/forum'

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status}). Please try again.`
    try {
      const body: unknown = await response.json()
      if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
        message = body.error
      }
    } catch {
      // The server or development proxy may return a non-JSON error page.
    }
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

export async function getModules(signal?: AbortSignal): Promise<Module[]> {
  const response = await fetch('/api/modules', { signal })
  return readResponse<Module[]>(response)
}

export async function createModule(code: string, name: string): Promise<Module> {
  const response = await fetch('/api/modules', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name }),
  })
  return readResponse<Module>(response)
}
