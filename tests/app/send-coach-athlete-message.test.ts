import { afterEach, describe, expect, it, vi } from "vitest";

// sendCoachAthleteMessage no longer receives an image's bytes directly --
// the client uploads straight to Supabase Storage via a signed URL minted
// by createMessageImageUploadUrl, then this action only ever sees the
// resulting storage path (see actions.ts's own comment on both
// functions). The one genuinely new thing this action does as a result is
// checking that a claimed `imagePath` actually belongs to THIS
// conversation's own folder (`${coachAthleteId}/...`) before accepting
// it -- otherwise a forged path could attach another conversation's
// already-uploaded image to this message. That check is what this file
// covers; the rest of the action's behavior (view-as refusal, tier gate)
// already has coverage elsewhere (view-as-mutation-refusal.test.ts).

vi.mock("@/lib/auth/session", () => ({ getAppSession: vi.fn() }));
vi.mock("@/lib/db/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/db/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/private-coaching/view-as", () => ({
  isViewingAsAthlete: vi.fn().mockResolvedValue(false),
  VIEW_AS_REFUSAL: "Viewing as an athlete is read-only. Exit view-as to do this.",
}));
vi.mock("@/lib/notifications/create-notification", () => ({ createNotification: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { createNotification } from "@/lib/notifications/create-notification";
import { sendCoachAthleteMessage } from "@/app/(app)/(protected)/coaching/messages/actions";
import { createScriptedSupabaseClient } from "./supabase-test-utils";

const COACH_ATHLETE_ID = "coach-athlete-1";
const RELATIONSHIP_ROW = { coach_id: "coach-1", athlete_id: "athlete-1", tier: "paid" };

afterEach(() => {
  vi.clearAllMocks();
});

function formDataWithImagePath(path: string): FormData {
  const formData = new FormData();
  formData.set("imagePath", path);
  return formData;
}

describe("sendCoachAthleteMessage -- image path ownership", () => {
  it("rejects an imagePath that doesn't belong to this conversation's folder, without inserting anything", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "coach-1" } as never);
    const { client, callLog } = createScriptedSupabaseClient(
      [{ table: "coach_athletes", result: { data: RELATIONSHIP_ROW, error: null } }],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await sendCoachAthleteMessage(COACH_ATHLETE_ID, {}, formDataWithImagePath("some-other-conversation/abc.jpg"));

    expect(result.error).toBe("That image wasn't uploaded for this conversation.");
    // Only the relationship lookup happened -- no insert into coach_athlete_messages.
    expect(callLog.map((c) => c.table)).toEqual(["coach_athletes"]);
    expect(createNotification).not.toHaveBeenCalled();
  });

  it("accepts an imagePath that does belong to this conversation's folder", async () => {
    vi.mocked(getAppSession).mockResolvedValue({ userId: "coach-1" } as never);
    const { client, callLog } = createScriptedSupabaseClient(
      [
        { table: "coach_athletes", result: { data: RELATIONSHIP_ROW, error: null } },
        { table: "coach_athlete_messages", result: { data: null, error: null } },
      ],
      "coach-1",
    );
    vi.mocked(createClient).mockResolvedValue(client as never);

    const result = await sendCoachAthleteMessage(COACH_ATHLETE_ID, {}, formDataWithImagePath(`${COACH_ATHLETE_ID}/real-upload.jpg`));

    expect(result.error).toBeUndefined();
    expect(callLog.map((c) => c.table)).toEqual(["coach_athletes", "coach_athlete_messages"]);
    const insertCall = callLog[1].calls.find((c) => c.method === "insert");
    expect((insertCall!.args[0] as { image_path: string }).image_path).toBe(`${COACH_ATHLETE_ID}/real-upload.jpg`);
  });
});
