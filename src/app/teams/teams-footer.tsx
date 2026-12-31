import Link from "next/link";

export function TeamsFooter() {
  return (
    <footer>
      <div className="wrap foot-in">
        <div>
          <a className="brand" href="#top" aria-label="Back to top">
            <b>Haarchive</b>
            <span>Teams</span>
          </a>
          <p className="foot-tagline">The team training board for cross country and track programs.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#how">How it works</a>
          <a href="#views">Views</a>
          <a href="#groups">Groups</a>
          <a href="#education">Education</a>
          <a href="#privacy">The public board</a>
          <a href="#pilot">Pilot</a>
          <a href="#faq">FAQ</a>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
