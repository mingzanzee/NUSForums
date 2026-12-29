import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createComment } from '../services/modules'
import type { Comment } from '../types/forum'

type CreateCommentFormProps = {
  postId: number
  onCreated: (comment: Comment) => void
  onCancel: () => void
}

// CreateCommentForm collects a comment for the post ID passed down by CommentList.
export function CreateCommentForm({ postId, onCreated, onCancel }: CreateCommentFormProps) {
  // State keeps input values and request status in sync with what the user sees.
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Validate the text and submit it to the API for the selected post.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Prevent the browser from navigating away when the form is submitted.
    event.preventDefault()
    const trimmedContent = content.trim()
    if (!trimmedContent || Array.from(trimmedContent).length > 300) {
      setError('Enter a comment between 1 and 300 characters.')
      return
    }
    // Disable repeated submissions while the request is in flight.
    setError('')
    setSubmitting(true)
    try {
      const comment = await createComment(postId, trimmedContent)
      // The parent owns the displayed list, so pass the saved result back to it.
      onCreated(comment)
    } catch (err) {
      // Keep the form open and display the API or network error.
      setError(err instanceof Error ? err.message : 'Could not create the comment. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>Add a comment</h3>
      {/* htmlFor connects this label to the textarea id; onChange updates content state. */}
      <label htmlFor="comment-content">Comment</label>
      <textarea
        id="comment-content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Write a comment"
        rows={4}
        required
        disabled={submitting}
        autoFocus
      />
      {/* Render this message only when validation or the request sets an error. */}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {/* Submit runs handleSubmit; Cancel asks the parent to hide the form. */}
        <button className="new-post" type="submit" disabled={submitting}>
          {submitting ? 'Posting…' : 'Post comment'}
        </button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
