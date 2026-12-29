import { useEffect, useState } from 'react'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { CommentList } from '../components/CommentList'
import { getModulePosts } from '../services/modules'
import type { Module, Post } from '../types/forum'

type PostPageProps = { code: string; postId: string }

// PostPage finds a post from the URL and displays it together with its comments.
export function PostPage({ code, postId }: PostPageProps) {
  const [data, setData] = useState<{ module: Module; post: Post } | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  // Load the module posts and select the post identified by the URL.
  // The cleanup function cancels the request when its inputs change.
  useEffect(() => {
    const controller = new AbortController()
    getModulePosts(code, controller.signal)
      .then(({ module, posts }) => {
        // Confirm that this post belongs to the module in the URL.
        const post = posts.find((item) => String(item.id) === postId)
        if (!post) throw new Error('Post not found in this module.')
        setData({ module, post })
        setError('')
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load this post.')
      })
    return () => controller.abort()
  }, [code, postId, attempt])

  return (
    <div className="app-shell">
      <Header />
      <main className="main module-page">
        <div className="content">
          {/* The first link returns home; the module-code link returns to /modules/{code}. */}
          <p className="breadcrumb">
            <a href="/">NUSFORUMS</a> <span>/</span>{' '}
            <a href={`/modules/${encodeURIComponent(code)}`}>{code.toUpperCase()}</a> <span>/</span> POST
          </p>
          {/* Show an error, loading state, or the post once its request completes. */}
          {error ? (
            <div className="module-page-error" role="alert">
              <p>Couldn't load this post: {error}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => { setError(''); setAttempt((value) => value + 1) }}
              >Try again</button>
            </div>
          ) : !data ? <div className="module-page-error" role="status">Loading post…</div> : (
            <>
              <article className="post-detail">
                <p className="label">{data.module.code} · {data.module.name}</p>
                <h1>{data.post.title}</h1>
                {data.post.content && <p className="post-detail-content">{data.post.content}</p>}
                <time dateTime={data.post.createdAt}>{new Date(data.post.createdAt).toLocaleDateString()}</time>
              </article>
              <section className="discussions" aria-labelledby="comments-title">
                <div className="section-heading"><h2 id="comments-title">Comments</h2></div>
                {/* Give the comment list this post ID so it loads and creates comments for this post. */}
                <CommentList postId={data.post.id} />
              </section>
            </>
          )}
          <Footer />
        </div>
      </main>
    </div>
  )
}
