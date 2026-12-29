import { useState } from 'react'
import { EmptyState } from './EmptyState'

// Discussions shows the current placeholder for the all-discussions feed.
export function Discussions() {
  const [showNotice, setShowNotice] = useState(false)
  // This feed is still a placeholder; clicking its action opens a notice.
  const startDiscussion = () => setShowNotice(true)

  return (
    <section className="discussions" aria-labelledby="discussions-title">
      <div className="section-heading">
        <div>
          <p className="label"><span className="dot" /> MODULE DISCUSSIONS</p>
          <h2 id="discussions-title">All discussions <span className="count">0</span></h2>
        </div>
        <button className="new-post" type="button" onClick={startDiscussion}>
          <span aria-hidden="true">＋</span> Start a discussion
        </button>
      </div>
      <div className="feed-heading">
        <span>All posts <span className="feed-count">0</span></span>
        <span className="feed-caption">MODULE DISCUSSIONS ◆</span>
      </div>
      <EmptyState
        title="It's a little quiet in here."
        description="Maybe everyone is studying really hard?"
        action={{ label: 'Be the first to start one', onClick: startDiscussion }}
      />
      {/* This home feed is a placeholder, so its action currently shows a notice. */}
      {showNotice && (
        <p className="notice" role="status">
          Posting is coming soon. <button type="button" onClick={() => setShowNotice(false)} aria-label="Dismiss notice">×</button>
        </p>
      )}
    </section>
  )
}
