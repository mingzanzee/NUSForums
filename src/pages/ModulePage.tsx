import { useEffect, useState } from 'react'
import { CreatePostForm } from '../components/CreatePostForm'
import { PostList } from '../components/PostList'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { getModulePosts } from '../services/modules'
import type { ModulePosts, Post } from '../types/forum'

// ModulePage loads one module and its posts, and controls the post creation form.
export function ModulePage({ code }: { code: string }) {
  const [data, setData] = useState<ModulePosts | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [showPostForm, setShowPostForm] = useState(false)

  const [search, setSearch] = useState('')

  // Load the module whenever its code or the retry count changes.
  // Cleanup aborts an in-flight request when the page changes or unmounts.
  useEffect(() => {
    const controller = new AbortController()
    getModulePosts(code, controller.signal)
      .then((result) => { setData(result); setError('') })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load module posts.')
      })
    return () => controller.abort()
  }, [code, attempt])

  // Insert the saved post into the current list so React displays it immediately.
  function handlePostCreated(post: Post) {
    // Use the previous state to avoid losing updates that happened while the request ran.
    setData((current) => current && current.module.id === post.moduleId
      ? { ...current, posts: [post, ...current.posts] }
      : current)
    setShowPostForm(false)
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="main module-page">
        <div className="content">
          {/* The NUSFORUMS link navigates back to the home page at /. */}
          <p className="breadcrumb">
            <a href="/">NUSFORUMS</a> <span>/</span> MODULES <span>/</span> {code.toUpperCase()}
          </p>
          {/* Render an error or loading message until the module data is available. */}
          {error ? (
            <div className="module-page-error" role="alert">
              <p>Couldn't load this module: {error}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => { setError(''); setAttempt((value) => value + 1) }}
              >Try again</button>
            </div>
          ) : !data ? <div className="module-page-error" role="status">Loading module…</div> : (
            <>
              <section className="module-banner" aria-labelledby="module-title">
                <p className="label">MODULE COMMUNITY</p>
                <h1 id="module-title">{data.module.code}</h1>
                <p>{data.module.name}</p>
              </section>
              <section className="discussions" aria-labelledby="posts-title">
                <div className="section-heading">
                  <div>
                    <p className="label"><span className="dot" /> MODULE DISCUSSIONS</p>
                    <h2 id="posts-title">Posts <span className="count">{data.posts.length}</span></h2>
                  </div>
                  <div><button
                    className="add-post-button"
                    type="button"
                    onClick={() => setShowPostForm(true)}
                    disabled={showPostForm}
                  >Add Post</button></div>
                </div>
                {/* Once opened, the form sends the saved post back through handlePostCreated. */}
                {showPostForm && <CreatePostForm
                  moduleCode={data.module.code}
                  onCreated={handlePostCreated}
                  onCancel={() => setShowPostForm(false)}
                />}
                <div className="feed-heading">
                  <span>All posts <span className="feed-count">{data.posts.length}</span></span>
                  <span><input type="search" placeholder="Search for a post..." value={search} onChange={(e) => setSearch(e.target.value)}></input></span>
                </div>
                {/* Pass this module and its posts to the list; its links open individual post pages. */}
                <PostList modules={[data.module]} posts={data.posts} moduleId={data.module.id} search={search}/>
              </section>
            </>
          )}
          <Footer />
        </div>
      </main>
    </div>
  )
}
