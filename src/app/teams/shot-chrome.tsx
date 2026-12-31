export type PreviewRole = "coach" | "public" | "assistant";

// Matches the three chrome treatments from the approved draft: signed-in
// head coach (draft state), the unlisted public board (live), and an
// assistant coach scoped to one assigned group. Purely illustrative --
// "Signed in" / "Assigned group: Black" / "No account" describe the
// preview, not live session state.
export function ShotChrome({ role }: { role: PreviewRole }) {
  if (role === "public") {
    return (
      <div className="shot-chrome public">
        <span className="chrome-pill align-start">
          <span className="live-dot" aria-hidden="true" />
          Live board
        </span>
        <div className="who">
          <b>Unlisted link</b>
          <span>No account</span>
        </div>
      </div>
    );
  }

  if (role === "assistant") {
    return (
      <div className="shot-chrome assistant">
        <span className="avatar" aria-hidden="true">
          AC
        </span>
        <div className="who">
          <b>Assistant coach</b>
          <span>Assigned group: Black</span>
        </div>
        <span className="chrome-pill">Your group first</span>
      </div>
    );
  }

  return (
    <div className="shot-chrome head">
      <span className="avatar" aria-hidden="true">
        HC
      </span>
      <div className="who">
        <b>Head coach</b>
        <span>Signed in</span>
      </div>
      <span className="chrome-pill">Draft</span>
    </div>
  );
}
