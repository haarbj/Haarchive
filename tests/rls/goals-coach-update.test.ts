import { afterEach, describe, expect, it } from "vitest";

import { asUser, withCommittedServiceRole } from "./db-client";
import { IDS } from "./fixtures";

// goals_update_private_coach (20261231140733): the one deliberate reversal
// of goals_select_private_coach's original "read-only, a coach doesn't
// need to edit an athlete's goal on their behalf" stance -- see that
// migration's own comment for why. UPDATE only: no coach-side insert, no
// coach-side delete. goals_update_own (the athlete's own full CRUD) is
// untouched by this -- these policies are additive, Postgres ORs them.
describe("goals RLS -- coach update", () => {
  const goalId = "00000000-0000-4000-8000-0000000070a1";

  afterEach(async () => {
    await withCommittedServiceRole((c) => c.query("delete from public.goals where id = $1", [goalId]));
  });

  async function insertAthleteAGoal() {
    await withCommittedServiceRole((c) =>
      c.query(
        `insert into public.goals (id, user_id, race_name, distance_m, goal_date, goal_time_s)
         values ($1, $2, 'St. Jude Rock ''n'' Roll Nashville Marathon', 42195, '2027-04-24', 5700)`,
        [goalId, IDS.athleteA],
      ),
    );
  }

  it("Coach A (active relationship with Athlete A) can update Athlete A's goal", async () => {
    await insertAthleteAGoal();

    const rows = await asUser(IDS.coachA, (c) =>
      c
        .query(
          "update public.goals set distance_m = 21097, race_name = 'St. Jude Rock ''n'' Roll Nashville Half Marathon' where id = $1",
          [goalId],
        )
        .then(() => c.query("select distance_m, race_name from public.goals where id = $1", [goalId]))
        .then((r) => r.rows),
    );
    expect(rows).toEqual([{ distance_m: 21097, race_name: "St. Jude Rock 'n' Roll Nashville Half Marathon" }]);
  });

  it("Coach A can clear a goal time to null", async () => {
    await insertAthleteAGoal();

    const rows = await asUser(IDS.coachA, (c) =>
      c
        .query("update public.goals set goal_time_s = null where id = $1", [goalId])
        .then(() => c.query("select goal_time_s from public.goals where id = $1", [goalId]))
        .then((r) => r.rows),
    );
    expect(rows).toEqual([{ goal_time_s: null }]);
  });

  it("Coach B (no relationship with Athlete A) cannot update Athlete A's goal -- the update silently affects zero rows under RLS, same as every other coach-scoped policy in this schema", async () => {
    await insertAthleteAGoal();

    const updateResult = await asUser(IDS.coachB, (c) => c.query("update public.goals set distance_m = 21097 where id = $1", [goalId]));
    expect(updateResult.rowCount).toBe(0);

    const stillOriginal = await withCommittedServiceRole((c) =>
      c.query("select distance_m from public.goals where id = $1", [goalId]).then((r) => r.rows),
    );
    expect(stillOriginal).toEqual([{ distance_m: 42195 }]);
  });

  it("an unattached athlete (Athlete C) cannot update Athlete A's goal", async () => {
    await insertAthleteAGoal();

    const updateResult = await asUser(IDS.athleteC, (c) => c.query("update public.goals set distance_m = 21097 where id = $1", [goalId]));
    expect(updateResult.rowCount).toBe(0);
  });

  it("Coach A cannot insert a new goal for Athlete A -- UPDATE only, no coach-side insert policy exists", async () => {
    await expect(
      asUser(IDS.coachA, (c) =>
        c.query(
          "insert into public.goals (user_id, race_name, distance_m, goal_date) values ($1, 'New Goal', 10000, '2027-06-01')",
          [IDS.athleteA],
        ),
      ),
    ).rejects.toThrow();
  });

  it("Coach A cannot delete Athlete A's goal -- v1 scope has no coach-side delete policy", async () => {
    await insertAthleteAGoal();

    const deleteResult = await asUser(IDS.coachA, (c) => c.query("delete from public.goals where id = $1", [goalId]));
    expect(deleteResult.rowCount).toBe(0);

    const stillThere = await withCommittedServiceRole((c) => c.query("select 1 from public.goals where id = $1", [goalId]).then((r) => r.rows));
    expect(stillThere).toHaveLength(1);
  });

  it("Athlete A can still update their own goal directly -- goals_update_own is unaffected by the new coach policy", async () => {
    await insertAthleteAGoal();

    const rows = await asUser(IDS.athleteA, (c) =>
      c
        .query("update public.goals set race_name = 'Athlete-edited name' where id = $1", [goalId])
        .then(() => c.query("select race_name from public.goals where id = $1", [goalId]))
        .then((r) => r.rows),
    );
    expect(rows).toEqual([{ race_name: "Athlete-edited name" }]);
  });
});
