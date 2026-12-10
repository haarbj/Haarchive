// Data-driven in-app feature announcements, backed by announcement_dismissals
// (see that migration's own header for the schema reasoning). One record
// per launch, hardcoded here -- there's no admin UI or table for these, the
// same "hand-authored TS data, not free-form rows" split already used for
// release-notes.ts, mental-training/routines.ts, etc.
//
// A future announcement is just a new entry in this array plus a call to
// AccountAnnouncementBell with its key -- nothing else in the mechanism
// (the table, the actions, the bell component) needs to change per launch.
// Build only what the current launch needs, though: no scheduling, no
// expiry, no per-announcement targeting -- every signed-in account gets
// every entry here until they dismiss it.
export type Announcement = {
  key: string;
  notificationText: string;
  releaseHref: string;
};

export const announcements: Announcement[] = [
  {
    key: "mental-training-launch",
    notificationText: "New: Mental Training is live. Nine skills, short guided practices, built into your training week. See what's new.",
    releaseHref: "/updates/mental-training",
  },
];
