import { useState } from 'react'
import { Discussions } from './components/Discussions'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { ModuleList } from './components/ModuleList'
import { Sidebar } from './components/Sidebar'
import { Welcome } from './components/Welcome'
import type { ForumView } from './types/forum'
import './App.css'

export default function App() {
  const [view, setView] = useState<ForumView>('All discussions')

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
