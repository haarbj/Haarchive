import { GroupChip } from "@/app/teams/group-chip";
import { WEEK_DAYS, WEEK_TABLE, type Group } from "@/app/teams/sample-data";
import type { PreviewRole } from "@/app/teams/shot-chrome";

type WeekTableProps = {
  role: PreviewRole;
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

// Same published week, three ways: the coach's draft editor, the public
// read-only board, and an assistant coach whose own group leads the table
// (everyone else's group stays visible, read-only -- no group is ever
// hidden from anyone, see the Groups section's "every group stays
// visible" rule).
export function WeekTable({ role, collapsed, onToggleCollapsed }: WeekTableProps) {
  const ownGroup: Group | null = role === "assistant" ? "black" : null;
  const orderedGroups = ownGroup
    ? [...WEEK_TABLE].sort((a, b) => (a.group === ownGroup ? -1 : b.group === ownGroup ? 1 : 0))
    : WEEK_TABLE;

  return (
    <>
      <button type="button" className="week-toggle" aria-expanded={!collapsed} onClick={onToggleCollapsed}>
        {collapsed ? "Show full week" : "Collapse week to today"}
      </button>
      <table
        className={`week-table${collapsed ? " collapsed" : ""}`}
        aria-label="Example week, Monday September 9 to Sunday September 15, all groups"
      >
        <thead>
          <tr>
            <th scope="col">Group</th>
            {WEEK_DAYS.map((day) => (
              <th key={day.key} scope="col" className={day.isToday ? "today-col" : undefined}>
                {day.short}
                <span className="th-date">{day.date}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orderedGroups.map((groupWeek) => (
            <tr key={groupWeek.group}>
              <td className="group-cell">
                <GroupChip group={groupWeek.group} />
                {ownGroup &&
                  (groupWeek.group === ownGroup ? (
                    <span className="own-tag">{"Your group · can edit"}</span>
                  ) : (
                    <span className="readonly-tag">Read-only</span>
                  ))}
              </td>
              {WEEK_DAYS.map((day) => {
                const workout = groupWeek.days[day.key];
                return (
                  <td
                    key={day.key}
                    className={day.isToday ? "today-col" : undefined}
                    data-day={`${day.short} · ${day.date}`}
                  >
                    {workout.warm && <span className="w-warm">{workout.warm}</span>}
                    <span className="w-main">{workout.main}</span>
                    {workout.cue && <span className="w-cue">{workout.cue}</span>}
                    {workout.dev && <span className="w-dev">{workout.dev}</span>}
                    {workout.notes && <span className="w-notes">{workout.notes}</span>}
                    {workout.time && <span className="w-time">{workout.time}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
