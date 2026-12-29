import { useEffect, useState } from 'react'
import { getComments } from '../services/modules'
import type { Comment } from '../types/forum'
import { CreateCommentForm } from './CreateCommentForm'

type CommentListProps = { postId: number }

export function CommentList({ postId }: CommentListProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getComments(postId, controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setComments(result); setError('') } })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load comments.')
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [postId, attempt])

  function handleCreated(comment: Comment) {
    setComments((current) => [...current, comment])
    setShowForm(false)
  }

  return (
    <div className="comment-list">
      <div className="comment-actions">
        <button className="new-post" type="button" onClick={() => setShowForm(true)} disabled={loading || !!error || showForm}>Add comment</button>
      </div>
      {showForm && <CreateCommentForm postId={postId} onCreated={handleCreated} onCancel={() => setShowForm(false)} />}
      {loading ? <div className="comments-placeholder" role="status">Loading comments…</div>
        : error ? <div className="comments-placeholder" role="alert"><p>Couldn't load comments: {error}</p><button className="text-button" type="button" onClick={() => { setLoading(true); setError(''); setAttempt((value) => value + 1) }}>Try again</button></div>
        : comments.length === 0 ? <div className="comments-placeholder">No comments yet.</div>
        : <ul className="comments-items">{comments.map((comment) => (
          <li key={comment.id} className="comment-item"><p>{comment.content}</p><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString()}</time></li>
        ))}</ul>}
    </div>
  )
}
