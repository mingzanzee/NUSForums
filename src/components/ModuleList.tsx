import { EmptyState } from './EmptyState'

export function ModuleList() {
  return (
    <section className="discussions" aria-labelledby="modules-title">
      <div className="section-heading">
        <div>
          <p className="label"><span className="dot" /> COURSE COMMUNITIES</p>
          <h2 id="modules-title">Modules <span className="count">0</span></h2>
        </div>
      </div>
      <div className="feed-heading"><span>All modules <span className="feed-count">0</span></span></div>
      <EmptyState title="No modules yet." description="Module communities will appear here once they are available." />
    </section>
  )
}
