import Link from "next/link";

import { GROUP_LABEL, LADDER_ROWS } from "@/app/teams/sample-data";

// The static (non-interactive) sections of the /teams landing page, in
// page order below the hero/preview. Kept in one file, the same way
// about-page.tsx is one large static component -- there's no shared state
// or reuse between these, just page copy and layout.

export function ProblemSection() {
  return (
    <section id="problem">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">The problem</p>
          <h2>The sheet works. Until it is Tuesday.</h2>
          <p>
            The structure of a progression sheet is good. The friction is around it: keeping it current, getting
            changes seen, and reading it on a phone before a 5:30 AM practice.
          </p>
        </div>
        <div className="split">
          <ul className="pain-list">
            <li>
              <span className="n">01</span>
              <div>
                <b>Rows get moved by hand</b>
                <p>Miss a day dragging finished weeks across and athletes read last week.</p>
              </div>
            </li>
            <li>
              <span className="n">02</span>
              <div>
                <b>Changes hide in cells</b>
                <p>A heat move or new meeting point looks like every other cell. Athletes find out at the wrong parking lot.</p>
              </div>
            </li>
            <li>
              <span className="n">03</span>
              <div>
                <b>Phones get the desktop table</b>
                <p>Pinch, zoom, scroll sideways, lose your row.</p>
              </div>
            </li>
            <li>
              <span className="n">04</span>
              <div>
                <b>The why never makes it in</b>
                <p>The sheet has no room to say why Thursday is VO2 max work, so athletes guess.</p>
              </div>
            </li>
          </ul>
          <div className="sheet-card" aria-hidden="true">
            <div className="sheet-bar">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
              <span>XC Training Progression (shared sheet)</span>
            </div>
            <div className="sheet-grid">
              <div className="hd">Date</div>
              <div className="hd">Group</div>
              <div className="hd">Workout</div>
              <div className="hd">Notes</div>
              <div>Thu 9/12</div>
              <div>Red</div>
              <div>8x 1K @ VO2 max</div>
              <div>XC FLATS</div>
              <div>Thu 9/12</div>
              <div>Black</div>
              <div>7x 800m @ VO2 max</div>
              <div>XC FLATS</div>
              <div>Thu 9/12</div>
              <div>Green</div>
              <div>25min ISP hill loop</div>
              <div>6am start</div>
              <div>Fri 9/13</div>
              <div>Red/Black</div>
              <div>indoor EASY, OYO</div>
              <div>Green off</div>
            </div>
            <p className="sheet-note">
              The columns are right: <b>warmup, workout, development, notes, time, place.</b> We keep them and remove
              the upkeep.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section className="alt" id="how">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">How it works</p>
          <h2>Author in the app. Publish to one link.</h2>
          <p>Not a fancier place to paste your sheet. The goal is never needing the sheet again.</p>
        </div>
        <div className="steps">
          <article className="step">
            <div className="num">1</div>
            <h3>Build the week</h3>
            <p>
              Type straight into the Week grid, one week at a time, group by group: warmup, quality or easy workout,
              long run or recovery, strides and development, notes, time, place.
            </p>
          </article>
          <article className="step">
            <div className="num">2</div>
            <h3>Publish the board</h3>
            <p>
              One unlisted link, shared the way you share the sheet today. Drafts stay private until you publish.
              When a published practice moves, the board stamps what changed and when; announce it in your team chat
              and the link stays the source of truth. No new app for athletes to check.
            </p>
          </article>
          <article className="step">
            <div className="num">3</div>
            <h3>The team just reads</h3>
            <p>The team opens one link: Today first on a phone, Week first on a wider screen, either one tap away.</p>
          </article>
        </div>
        <p className="migration">
          <b>Coming from Sheets or Excel?</b> Bring your current sheet to pilot setup and we recreate your groups and
          current week with you, then you author in the app from there.
        </p>
      </div>
    </section>
  );
}

export function ViewsSection() {
  return (
    <section id="views" className="views-sec">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">Views</p>
          <h2>Two views, one season.</h2>
          <p>Week and Today are two views of the same published training, with the season phases above both.</p>
        </div>
        <div className="role-table">
          <div className="role-line">
            <div className="r-who">
              Head coach
              <span>Account</span>
            </div>
            <div className="r-view">Week, signed-in editor</div>
            <p>
              Signing in adds what athletes and parents never see: group settings, draft state, and the publish
              button. Authoring happens in the Week grid; Today is the same day, larger.
            </p>
          </div>
          <div className="role-line">
            <div className="r-who">
              Assistant coach
              <span>Invited account</span>
            </div>
            <div className="r-view">Today, assigned group first</div>
            <p>
              Invited by the head coach, scoped to their assigned groups. Those groups lead their Today view and are
              the only ones they can edit; the other groups stay visible, read-only.
            </p>
          </div>
          <div className="role-line">
            <div className="r-who">
              Athletes &amp; parents
              <span>Unlisted link, no account</span>
            </div>
            <div className="r-view">Same read-only board for both</div>
            <p>
              The board cannot tell an athlete from a parent, so it does not pretend to: no parent portal, no group
              highlighted. Practice times, meeting points, and meets are on the board everyone reads.
            </p>
          </div>
        </div>
        <div className="horizon-callout">
          <div>
            <h3>Detail where it is firm</h3>
            <p>
              <b>This week and next publish in full.</b> Later weeks show title and meets in the phase display until
              they are close enough to be firm, so a guess never reads as a promise.
            </p>
          </div>
          <div>
            <h3>Season phases, not a second planner</h3>
            <p>
              General, specific, competition, championship and taper: the phases mark where the team is in the
              season and carry the meets. <b>Read-only for now:</b> authoring season phases waits until pilot coaches
              show how they actually plan a season.
            </p>
          </div>
        </div>
        <p className="board-caption">
          Sample workouts above come from a real team progression sheet, Competition Phase Week 3, meeting points
          generalized, vocabulary kept as written: <b>LSLM</b> easy aerobic run &middot; <b>OYO</b> on your own
          &middot; <b>ISP hill loop</b> the team&rsquo;s named hill loop &middot; <b>XC FLATS</b> bring racing flats
          &middot; <b>Scannell Plyos</b> the team&rsquo;s named plyometric routine &middot; <b>95% volume</b> this
          week&rsquo;s load vs. peak. Your program uses its own words.
        </p>
      </div>
    </section>
  );
}

export function GroupsSection() {
  return (
    <section id="groups">
      <div className="wrap ladder-grid">
        <div>
          <p className="kicker">Groups</p>
          <h2>Every group stays visible</h2>
          <p className="lede mt-md">
            A Green runner who can see Black and Red has something to aim at. Filtering athletes to only their row
            would delete that pull, so the board never does it.
          </p>
          <ul className="check-list">
            <li>
              <b>Every group, every day, in Week and Today alike.</b> Only a signed-in assistant coach sees a group
              pinned first.
            </li>
            <li>
              <b>Groups are yours to name and reshape</b> as the season moves: add, split, or narrow to a
              championship roster.
            </li>
            <li>
              <b>Roles fit too:</b> doubles, return to run, non-racing. Not every row is a rung.
            </li>
            <li>
              <b>Prescriptions only,</b> never names, rankings, or who moved up.
            </li>
          </ul>
        </div>
        <div className="ladder-card" aria-label="Example groups for Thursday">
          <div className="lc-head">Saturday long run, all groups</div>
          {LADDER_ROWS.map((row) => (
            <div className="ladder-row" key={row.group}>
              <span className={`gdot ${row.group}`} aria-hidden="true" />
              <div>
                <b>{GROUP_LABEL[row.group]}</b>
                <span className="sub">{row.sub}</span>
              </div>
              <div className="dose">
                {row.doseLines.map((line, i) => (
                  <span key={line}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <p className="ladder-foot">
            Same morning, one glance at every group in training order. Track season works the same way: sprints,
            hurdles, distance, and field groups each get their row.
          </p>
        </div>
      </div>
    </section>
  );
}

export function EducationSection() {
  return (
    <section className="alt" id="education">
      <div className="wrap edu-grid">
        <div>
          <p className="kicker">Education</p>
          <h2>Teach the why, right on the workout</h2>
          <p className="lede mt-md">
            Each workout type can carry a short explanation: what it builds, how it should feel, the mistake to
            avoid.
          </p>
          <ul className="check-list">
            <li>
              <b>You have the final word:</b> edit, shorten, or turn explanations off.
            </li>
            <li>
              <b>Written for high schoolers,</b> plain language, honest effort cues.
            </li>
            <li>
              <b>Consistent across the season,</b> so the lesson compounds instead of resetting weekly.
            </li>
          </ul>
        </div>
        <article className="why-card" aria-label="Example workout explanation">
          <div className="why-head">
            <span className="tag">Why this workout</span>
            <span className="tag approved">Coach approved</span>
            <h3>VO2 max intervals</h3>
          </div>
          <div className="why-body">
            <div>
              <h4>What it builds</h4>
              <p>Top-end aerobic power: run fast, recover on the jog, go again.</p>
            </div>
            <div>
              <h4>How it should feel</h4>
              <p>Hard but repeatable. The last rep should look like the first.</p>
            </div>
            <div>
              <h4>The common mistake</h4>
              <p>Racing rep one. Start patient, finish even.</p>
            </div>
          </div>
          <p className="why-foot">Attached to Thursday for Red and Black. Edit once; it follows the workout all season.</p>
        </article>
      </div>
    </section>
  );
}

export function LogisticsSection() {
  return (
    <section id="logistics">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">Logistics and development</p>
          <h2>The details that decide whether practice starts on time</h2>
          <p>
            Staggered starts, heat changes, bring lists, and development work live on the board, not in a notes
            cell. When practice moves, here is how the team finds out.
          </p>
        </div>
        <div className="steps">
          <article className="step">
            <div className="num">1</div>
            <h3>Practice moves</h3>
            <p>Heat, lightning, a bus that leaves early: edit the day and publish. The board shows the new time and place right away.</p>
          </article>
          <article className="step">
            <div className="num">2</div>
            <h3>The change is stamped</h3>
            <p>
              Today carries an &ldquo;Updated Wed 8:42 PM: Thursday moved to 5:30 AM for heat&rdquo; banner, so
              nobody has to diff cells to spot what moved.
            </p>
          </article>
          <article className="step">
            <div className="num">3</div>
            <h3>You announce, link confirms</h3>
            <p>Send the heads-up in the team chat you already use. Athletes open the same link and see the current plan, not a screenshot of the old one.</p>
          </article>
        </div>
        <p className="board-caption">
          No push notifications and no athlete accounts, by design. The chat gets attention; the board is where the
          current answer lives.
        </p>
      </div>
    </section>
  );
}

export function PrivacySection() {
  return (
    <section className="alt" id="privacy">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">The public board</p>
          <h2>Unlisted means unlisted. Not secret.</h2>
          <p>
            Anyone who has the link can open it, and anyone can forward it, exactly like the sheet you share today.
            So the board is built to contain only what is safe to forward: group prescriptions and practice
            logistics. Treat times and meeting points as visible to whoever holds the link, and use general place
            labels if your school prefers.
          </p>
        </div>
        <div className="privacy-grid">
          <article className="privacy-card yes">
            <h3>What the board shows</h3>
            <ul>
              <li>Group names and each group workout</li>
              <li>Warmup, development, and notes</li>
              <li>Practice times and meeting points</li>
              <li>Published schedule changes, like a heat move</li>
              <li>The why behind the workout, when you enable it</li>
            </ul>
          </article>
          <article className="privacy-card no">
            <h3>What it never shows</h3>
            <ul>
              <li>Athlete names or rosters</li>
              <li>Who is in which group</li>
              <li>Logged runs, times, or results</li>
              <li>Health, injury, or eligibility information</li>
              <li>Anything that would need a login to protect</li>
            </ul>
          </article>
        </div>
        <p className="price-note">
          <b>Your controls:</b> the link is unlisted and marked noindex so search engines are asked not to list it,
          and you can rotate or revoke it any time if it travels further than intended.
        </p>
      </div>
    </section>
  );
}

export function PilotSection() {
  return (
    <section id="pilot">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">The pilot</p>
          <h2>One free season, set up with you.</h2>
          <p>
            For high school head coaches running groups from a sheet. The first cohort is cross country, starting
            with your next season, and stays small enough that every team is set up with its coach; when it fills,
            later teams join the waitlist. Track coaches: request a spot for your season and the same board carries
            sprint, hurdle, distance, and field groups.
          </p>
        </div>
        <div className="pilot-grid">
          <article className="pilot-card">
            <h3>What setup looks like</h3>
            <p>Bring your sheet. We set up groups, phases, and meets with you before the season; you author in the app from there.</p>
            <ul>
              <li>Your group names, phases, and columns</li>
              <li>Assistant coaches invited and scoped</li>
              <li>One link to share with the team</li>
              <li>Start by sharing your program, season start, and how your groups run today</li>
              <li>We reply personally, confirm fit, and schedule setup before your first practice</li>
            </ul>
          </article>
          <article className="pilot-card">
            <h3>What we ask</h3>
            <p>Run the season on the board, short check-ins while it is fresh, and measures agreed up front:</p>
            <ul>
              <li>Time to build and change a week</li>
              <li>Whether changes actually get seen</li>
              <li>Fewer &ldquo;where and when&rdquo; questions</li>
            </ul>
          </article>
          <article className="pilot-card">
            <h3>Terms, plainly</h3>
            <p>Free for the full season, no card, no contract.</p>
            <ul>
              <li>No obligation to continue after</li>
              <li>Rotate or revoke your link any time</li>
              <li>Post-pilot pricing per team, set with pilot coaches, shared before any charge</li>
              <li>Before the season ends, we agree in writing: keep the board, hand your data back, or delete it</li>
            </ul>
          </article>
        </div>
        <div className="intake">
          <b>What to send with your request</b> &mdash; five things, two minutes:
          <ul>
            <li>School and program</li>
            <li>Season start date</li>
            <li>How many groups, and how they split</li>
            <li>Your current sheet (link or file)</li>
            <li>Assistant coaches to invite</li>
          </ul>
        </div>
        <div className="founder">
          <p>
            <b>Built by Brody Haar,</b> a Brophy cross country alum and Vanderbilt Division I runner who coaches the
            Vanderbilt Run Club and 1-on-1 Haarchive athletes. Pilot coaches get a direct line to the coach who built
            it.{" "}
            <a href="https://brodyhaar.com" className="founder-link">
              brodyhaar.com
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

const FAQ_ITEMS: { q: string; a: React.ReactNode }[] = [
  {
    q: "Do athletes or parents need accounts?",
    a: "No. Only coaches have accounts; athletes and parents read the same board from one unlisted link.",
  },
  {
    q: "Is the unlisted link private?",
    a: (
      <>
        Unlisted, not secret: anyone with the link can open and forward it, like a shared sheet today. That is why
        the board holds only group prescriptions and logistics, never names or health information. You can rotate or
        revoke the link any time, and it is marked noindex.
      </>
    ),
  },
  {
    q: "Do I keep updating my sheet too?",
    a: "No. Pilot setup recreates your groups and current week from your sheet with you. After that you author the week in the app and publish; the sheet can retire.",
  },
  {
    q: "Whole week, or just today?",
    a: "Both. Week and Today are two views of the same published training, with the read-only season phases above them. Phones open on Today, wider screens on Week, and either is one tap away. This week and next publish in full; later weeks show title and meets until they are close.",
  },
  {
    q: "Can athletes see other groups?",
    a: "Yes, on purpose. Seeing what the groups ahead are doing is motivating. The board shows prescriptions only, never names or rankings.",
  },
  {
    q: "What does the pilot ask of me, and what happens after?",
    a: "One season on the board, short feedback check-ins, and measures we agree on up front. Setup help is included. The pilot is free with no obligation after; we agree in writing what happens to your board and data, and post-pilot per-team pricing is set with pilot coaches before anything is charged.",
  },
  {
    q: "How do athletes find out practice moved?",
    a: (
      <>
        The board stamps what changed and when, right on Today. You send the heads-up in your existing team chat;
        the link athletes open always shows the current plan. There are no push notifications, because athletes have
        no accounts to notify.
      </>
    ),
  },
  {
    q: "Does this replace our team communication app?",
    a: "No. Keep your group chat for messages. Haarchive Teams does one job: the training board, current and readable, with the why attached.",
  },
];

export function FaqSection() {
  return (
    <section className="alt" id="faq">
      <div className="wrap">
        <div className="sec-head">
          <p className="kicker">FAQ</p>
          <h2>Questions coaches ask first</h2>
        </div>
        <div className="faq">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section>
      <div className="wrap">
        <div className="cta-band">
          <h2>Run next season on one board.</h2>
          <p>
            Share your program, season start, and how you run groups today, and bring your current sheet. One free
            season, setup done with you, and a direct say in what this becomes.
          </p>
          <div className="hero-ctas">
            <Link className="btn" href="/contact">
              Request a pilot spot
            </Link>
            <a className="btn ghost" href="#board">
              Look at the board again
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
