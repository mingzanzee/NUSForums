// Welcome renders the introductory banner on the forum home page.
export function Welcome() {
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <p className="label"><span className="dot" /> YOUR MODULES, YOUR CONVERSATIONS</p>
        <h1 id="welcome-title">Find your<br /><em>community.</em></h1>
        <p className="welcome-description">Discuss your modules, ask questions, and learn alongside other NUS students.</p>
      </div>
      {/* Decorative artwork is hidden from screen readers because it adds no content. */}
      <div className="welcome-art" aria-hidden="true">
        <div className="orbit orbit-outer" />
        <div className="orbit orbit-inner" />
        <span>◆</span>
      </div>
    </section>
  )
}
