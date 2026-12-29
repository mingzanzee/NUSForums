import type { ForumView } from '../types/forum'

const views: { name: ForumView; icon: string }[] = [
  { name: 'All discussions', icon: '◫' },
  { name: 'Modules', icon: '▤' },
]

type SidebarProps = {
  view: ForumView
  onViewChange: (view: ForumView) => void
}

// Sidebar receives the selected view and tells its parent when the user selects another one.
export function Sidebar({ view, onViewChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <p className="label sidebar-label">YOUR SPACE</p>
      <nav className="navigation" aria-label="Forum navigation">
        {/* Create a button for each view; clicking it updates the parent App state. */}
        {views.map(({ name, icon }) => (
          <button
            key={name}
            className={view === name ? 'nav-item active' : 'nav-item'}
            type="button"
            aria-pressed={view === name}
            onClick={() => onViewChange(name)}
          >
            <span className="nav-icon" aria-hidden="true">{icon}</span>
            {name}
            {view === name && <span className="nav-arrow" aria-hidden="true">↗</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-card">
        <span aria-hidden="true">◆</span>
        <p>A place for NUS students to discuss their modules.</p>
        <small>LEARN TOGETHER.</small>
      </div>
    </aside>
  )
}
