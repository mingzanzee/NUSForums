import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createPost } from '../services/modules'
import type { Post } from '../types/forum'

type CreatePostFormProps = {
  moduleCode: string
  onCreated: (post: Post) => void
  onCancel: () => void
}

export function CreatePostForm({ moduleCode, onCreated, onCancel }: CreatePostFormProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle || Array.from(trimmedTitle).length > 200) {
      setError('Enter a title between 1 and 200 characters.')
      return
    }
    if (Array.from(content).length > 10000) {
      setError('Content must be at most 10,000 characters.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const post = await createPost(moduleCode, trimmedTitle, content)
      onCreated(post)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the post. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>New post</h3>
      <p>Start a discussion in {moduleCode}.</p>
      <label htmlFor="post-title">Title</label>
      <input id="post-title" value={title} onChange={(event) => setTitle(event.target.value)} required disabled={submitting} autoFocus />
      <label htmlFor="post-content">Content (optional)</label>
      <textarea id="post-content" value={content} onChange={(event) => setContent(event.target.value)} rows={5} disabled={submitting} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="new-post" type="submit" disabled={submitting}>{submitting ? 'Posting…' : 'Create post'}</button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
