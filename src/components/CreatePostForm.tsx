import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createPost } from '../services/modules'
import type { Post } from '../types/forum'

type CreatePostFormProps = {
  moduleCode: string
  onCreated: (post: Post) => void
  onCancel: () => void
}

// CreatePostForm collects a title and optional content for the supplied module.
export function CreatePostForm({ moduleCode, onCreated, onCancel }: CreatePostFormProps) {
  // State keeps input values and request status in sync with what the user sees.
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Validate the inputs, send the post to the API, and return the saved post to the parent.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Prevent the browser from navigating away when the form is submitted.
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
    // Disable repeated submissions while the request is in flight.
    setError('')
    setSubmitting(true)
    try {
      const post = await createPost(moduleCode, trimmedTitle, content)
      // The parent owns the displayed list, so pass the saved result back to it.
      onCreated(post)
    } catch (err) {
      // Keep the form open and display the API or network error.
      setError(err instanceof Error ? err.message : 'Could not create the post. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>New post</h3>
      <p>Start a discussion in {moduleCode}.</p>
      {/* These controlled inputs read from state and update it as the user types. */}
      <label htmlFor="post-title">Title</label>
      <input
        id="post-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        required
        disabled={submitting}
        autoFocus
      />
      <label htmlFor="post-content">Content (optional)</label>
      <textarea
        id="post-content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={5}
        disabled={submitting}
      />
      {/* Display validation or request errors while keeping the form open. */}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {/* A submit button runs handleSubmit through the form’s onSubmit prop. */}
        <button className="new-post" type="submit" disabled={submitting}>
          {submitting ? 'Posting…' : 'Create post'}
        </button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
