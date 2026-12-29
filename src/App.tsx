import { useState } from 'react'
import { Discussions } from './components/Discussions'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { ModulePage } from './pages/ModulePage'
import { PostPage } from './pages/PostPage'
import { ModuleList } from './components/ModuleList'
import { Sidebar } from './components/Sidebar'
import { Welcome } from './components/Welcome'
import type { ForumView } from './types/forum'
import './App.css'

// App is the entry component: it chooses a page from the URL and composes the main forum layout.
export default function App() {
  const [view, setView] = useState<ForumView>('All discussions')
  // Match the browser URL so a direct link opens the appropriate page.
  const postMatch = window.location.pathname.match(/^\/modules\/([A-Za-z0-9-]+)\/posts\/([1-9][0-9]*)\/?$/)
  const moduleMatch = window.location.pathname.match(/^\/modules\/([A-Za-z0-9-]+)\/?$/)

  if (postMatch) return <PostPage code={postMatch[1]} postId={postMatch[2]} />
  if (moduleMatch) return <ModulePage code={moduleMatch[1]} />

  return (
    <div className="app-shell">
      {/* The header appears on every page and links back to the forum home. */}
      <Header />
      <div className="layout">
        {/* Sidebar calls setView through onViewChange when a navigation button is clicked. */}
        <Sidebar view={view} onViewChange={setView} />
        <main className="main">
          <div className="content">
            <p className="breadcrumb">NUSFORUMS <span>/</span> {view.toUpperCase()}</p>
            <Welcome />
            {/* The selected view determines which component React renders here. */}
            {view === 'All discussions' ? <Discussions /> : <ModuleList />}
            <Footer />
          </div>
        </main>
      </div>
    </div>
  )
}
