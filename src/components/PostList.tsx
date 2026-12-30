import { EmptyState } from './EmptyState'
import { useState } from 'react'

export interface ModuleSummary {
  id: string | number
  code?: string
  name?: string
  title?: string
}

export interface ForumPost {
  id: string | number
  moduleId: string | number
  title: string
  content?: string
  author?: string
  createdAt?: string
}

interface PostListProps {
  modules: ModuleSummary[]
  posts: ForumPost[]
  moduleId?: string | number
  search: string
  onSelectPost?: (post: ForumPost) => void
}

// Compare IDs as strings because this component accepts either strings or numbers.
const sameId = (a: string | number, b: string | number) => String(a) === String(b)

// PostList groups posts by module and renders a link or an optional selection callback for each post.
export function PostList({ modules, posts, moduleId, search, onSelectPost}: PostListProps) {
  
  // With a module ID, show only that module; otherwise keep all supplied modules.
  const visibleModules = moduleId == null
    ? modules
    : modules.filter((module) => sameId(module.id, moduleId))

  return (
    <div className="post-groups">
      {/* Render a section for each selected module; each section contains its own posts. */}
      {visibleModules.map((module) => {
        // Only show posts whose moduleId matches this module.
        const modulePosts = posts.filter((post) => sameId(post.moduleId, module.id))
        const moduleName = module.code || module.name || module.title || String(module.id)

        return (
          <section key={String(module.id)} aria-label={`Posts for ${moduleName}`}>
            {moduleId == null && (
              <div className="post-group-heading">
                <h3>{moduleName}</h3>
                <span>{modulePosts.length} {modulePosts.length === 1 ? 'post' : 'posts'}</span>
              </div>
            )}
            {/* Show the empty message until the selected module has posts. */}
            {modulePosts.length === 0 ? (
              <EmptyState title="No posts yet." description="Posts for this module will appear here." />
            ) : (
              <ul className="post-list">
                {modulePosts.filter((post) => 
                  post.title.toLowerCase().includes(search.toLowerCase()) ||
                  (post.content && post.content.toLowerCase().includes(search.toLowerCase())) ||
                  (post.author && post.author.toLowerCase().includes(search.toLowerCase()))
                ).map((post) => (
                  <li key={String(post.id)} className="post-card">
                    {/* If a parent supplied a callback, use it; otherwise link to /modules/{code}/posts/{id}. */}
                    {onSelectPost ? (
                      <button
                        type="button"
                        className="post-card-link post-card-button"
                        onClick={() => onSelectPost(post)}
                      >
                        <strong>{post.title}</strong>
                        {post.content && <span className="post-content">{post.content}</span>}
                        {post.author && <span className="post-author">{post.author}</span>}
                        {post.createdAt && (
                          <time dateTime={post.createdAt}>
                            {new Date(post.createdAt).toLocaleDateString()}
                          </time>
                        )}
                      </button>
                    ) : module.code ? (
                      <a
                        className="post-card-link"
                        href={`/modules/${encodeURIComponent(module.code)}/posts/${encodeURIComponent(String(post.id))}`}
                      >
                        <strong>{post.title}</strong>
                        {post.content && <span className="post-content">{post.content}</span>}
                        {post.author && <span className="post-author">{post.author}</span>}
                        {post.createdAt && (
                          <time dateTime={post.createdAt}>
                            {new Date(post.createdAt).toLocaleDateString()}
                          </time>
                        )}
                      </a>
                    ) : (
                      <div className="post-card-link">
                        <strong>{post.title}</strong>
                        {post.content && <span className="post-content">{post.content}</span>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
