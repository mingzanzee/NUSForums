import { useEffect, useState } from 'react'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { CommentList } from '../components/CommentList'
import { getModulePosts } from '../services/modules'
import type { Module, Post } from '../types/forum'

type PostPageProps = { code: string; postId: string }

export function PostPage({ code, postId }: PostPageProps) {
  const [data, setData] = useState<{ module: Module; post: Post } | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getModulePosts(code, controller.signal)
      .then(({ module, posts }) => {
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
          <p className="breadcrumb"><a href="/">NUSFORUMS</a> <span>/</span> <a href={`/modules/${encodeURIComponent(code)}`}>{code.toUpperCase()}</a> <span>/</span> POST</p>
          {error ? (
            <div className="module-page-error" role="alert">
              <p>Couldn't load this post: {error}</p>
              <button className="text-button" type="button" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Try again</button>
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
