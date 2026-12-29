import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { createComment } from '../services/modules'
import type { Comment } from '../types/forum'

type CreateCommentFormProps = {
  onCreated: (comment: Comment) => void
  onCancel: () => void
}

// to be fixed and completed
export function CreateCommentForm({ onCreated, onCancel }: CreateCommentFormProps) {
  // state for content
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    
    if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(content)) {
      setError('Use 1–300 letters, numbers or hyphens for the code, starting with a letter or number.')
      return
    }
    if (!content || Array.from(content).length > 200) {
      setError('Enter a comment of up to 300 characters.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      // todo
      const comment = await createComment("placeholder code", content)
      onCreated(comment)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the module. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <form className="module-form" onSubmit={handleSubmit}>
      <h3>Create a comment</h3>
      <p>filler.</p>
      {/* need to figure out the htmlFor part */}
      <label htmlFor="comment-code">Module code</label>
      <input id="comment" value={content} onChange={(event) => setContent(event.target.value)} placeholder="e.g. Take my upvote" maxLength={300} required disabled={submitting} />
      
      <div className="form-actions">
        <button className="new-comment" type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create comment'}</button>
        <button className="cancel-button" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>
      </div>
    </form>
  )
}
