// Header displays the shared forum name and a link back to the home page.
export function Header() {
  return (
    <header className="header">
      {/* This link navigates to /, the forum home page. */}
      <a className="brand" href="/" aria-label="NUSForums home">
        <span className="brand-icon">n<span>.</span></span>
        <span>NUS<span className="brand-light">Forums</span></span>
      </a>
      <span className="header-caption">THE MODULE FORUM</span>
      <span className="header-note"><span className="dot" /> MADE FOR NUS STUDENTS</span>
    </header>
  )
}
