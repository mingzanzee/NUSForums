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

export default function App() {
  const [view, setView] = useState<ForumView>('All discussions')
  const postMatch = window.location.pathname.match(/^\/modules\/([A-Za-z0-9-]+)\/posts\/([1-9][0-9]*)\/?$/)
  const moduleMatch = window.location.pathname.match(/^\/modules\/([A-Za-z0-9-]+)\/?$/)

  if (postMatch) return <PostPage code={postMatch[1]} postId={postMatch[2]} />
  if (moduleMatch) return <ModulePage code={moduleMatch[1]} />

  return (
    <div className="app-shell">
      <Header />
      <div className="layout">
        <Sidebar view={view} onViewChange={setView} />
        <main className="main">
          <div className="content">
            <p className="breadcrumb">NUSFORUMS <span>/</span> {view.toUpperCase()}</p>
            <Welcome />
            {view === 'All discussions' ? <Discussions /> : <ModuleList />}
            <Footer />
          </div>
        </main>
      </div>
    </div>
  )
}
