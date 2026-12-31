import Link from "next/link";

export function TeamsHeader() {
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <a className="brand" href="#top" aria-label="Haarchive Teams home">
          <b>Haarchive</b>
          <span>Teams</span>
        </a>
        <nav className="nav-links" aria-label="Page sections">
          <a href="#how">How it works</a>
          <a href="#views">Views</a>
          <a href="#groups">Groups</a>
          <a href="#privacy">The public board</a>
          <a href="#pilot">Pilot</a>
          <a href="#faq">FAQ</a>
          <Link className="btn small" href="/contact">
            Request a pilot spot
          </Link>
        </nav>
      </div>
    </header>
  );
}
