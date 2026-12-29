import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createComment } from '../services/modules'
import type { Comment } from '../types/forum'

type CreateCommentFormProps = {
  postId: number
  onCreated: (comment: Comment) => void
  onCancel: () => void
}

export function CreateCommentForm({ postId, onCreated, onCancel }: CreateCommentFormProps) {
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedContent = content.trim()
    if (!trimmedContent || Array.from(trimmedContent).length > 300) {
      setError('Enter a comment between 1 and 300 characters.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const comment = await createComment(postId, trimmedContent)
      onCreated(comment)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the comment. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>Add a comment</h3>
      <label htmlFor="comment-content">Comment</label>
      <textarea id="comment-content" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Write a comment" rows={4} required disabled={submitting} autoFocus />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="new-post" type="submit" disabled={submitting}>{submitting ? 'Posting…' : 'Post comment'}</button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
