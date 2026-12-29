import { EmptyState } from './EmptyState'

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
  onSelectPost?: (post: ForumPost) => void
}

const sameId = (a: string | number, b: string | number) => String(a) === String(b)

export function PostList({ modules, posts, moduleId, onSelectPost }: PostListProps) {
  const visibleModules = moduleId == null
    ? modules
    : modules.filter((module) => sameId(module.id, moduleId))

  return (
    <div className="post-groups">
      {visibleModules.map((module) => {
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
            {modulePosts.length === 0 ? (
              <EmptyState title="No posts yet." description="Posts for this module will appear here." />
            ) : (
              <ul className="post-list">
                {modulePosts.map((post) => (
                  <li key={String(post.id)} className="post-card">
                    {onSelectPost ? (
                      <button type="button" className="post-card-link post-card-button" onClick={() => onSelectPost(post)}>
                        <strong>{post.title}</strong>
                        {post.content && <span className="post-content">{post.content}</span>}
                        {post.author && <span className="post-author">{post.author}</span>}
                        {post.createdAt && <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString()}</time>}
                      </button>
                    ) : module.code ? (
                      <a className="post-card-link" href={`/modules/${encodeURIComponent(module.code)}/posts/${encodeURIComponent(String(post.id))}`}>
                        <strong>{post.title}</strong>
                        {post.content && <span className="post-content">{post.content}</span>}
                        {post.author && <span className="post-author">{post.author}</span>}
                        {post.createdAt && <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString()}</time>}
                      </a>
                    ) : (
                      <div className="post-card-link"><strong>{post.title}</strong>{post.content && <span className="post-content">{post.content}</span>}</div>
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
