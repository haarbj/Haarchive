"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { createNotification } from "@/lib/notifications/create-notification";
import { isViewingAsAthlete, VIEW_AS_REFUSAL } from "@/lib/private-coaching/view-as";
import { ALLOWED_IMAGE_TYPES, extensionForImageType, type MintUploadUrlResult } from "@/lib/validation/image-upload";

export type SendMessageState = { error?: string };

// Participant + tier checks shared by createMessageImageUploadUrl (before
// minting an upload URL) and sendCoachAthleteMessage (before accepting an
// already-uploaded image's path) -- both need the exact same "is this
// caller's conversation, and does its tier allow messaging" gate.
async function loadSendableRelationship(
  supabase: Awaited<ReturnType<typeof createClient>>,
  coachAthleteId: string,
  userId: string,
): Promise<{ error: string } | { coachId: string; athleteId: string }> {
  const { data: relationship } = await supabase
    .from("coach_athletes")
    .select("coach_id, athlete_id, tier")
    .eq("id", coachAthleteId)
    .maybeSingle<{ coach_id: string; athlete_id: string; tier: "free" | "paid" }>();
  if (!relationship || (relationship.coach_id !== userId && relationship.athlete_id !== userId)) {
    return { error: "That conversation isn't yours." };
  }
  // Free-tier barrier, the real enforcement point: the UI hides the
  // composer for a free-tier relationship (see messages/page.tsx and
  // [coachAthleteId]/page.tsx), but this is the write path itself, so it
  // is checked here too rather than trusted to have been checked upstream.
  if (relationship.tier === "free") {
    return { error: "Messaging isn't included in the free Club Plan." };
  }
  return { coachId: relationship.coach_id, athleteId: relationship.athlete_id };
}

// Mints a short-lived signed Storage upload URL/token for a message
// attachment -- never receives the file's bytes itself. See
// lib/storage/direct-upload.ts's own comment for why every image upload on
// this site now works this way: Vercel Functions cap a Server Action's
// request body at a hard, platform-level 4.5 MB, well under what this
// app's own (now-removed) MAX_IMAGE_BYTES check assumed was safe.
//
// Still service-role-mediated (the message-images bucket has no
// storage.objects INSERT policy for `authenticated`, matching
// createAvatarUploadUrl's own precedent) -- the participant+tier check
// above is what actually authorizes it, run BEFORE minting the URL so a
// bad coachAthleteId can't be used to get a signed URL into an arbitrary
// folder. Reads stay real RLS, not app-layer (see
// message_images_select_participant in the migration) -- this doesn't
// touch that side at all.
export async function createMessageImageUploadUrl(
  coachAthleteId: string,
  contentType: string,
): Promise<MintUploadUrlResult> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in first." };

  const supabase = await createClient();
  if (await isViewingAsAthlete(supabase, session.userId)) return { error: VIEW_AS_REFUSAL };

  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    return { error: "Unsupported image type. Use PNG, JPEG, WebP, or GIF." };
  }

  const relationship = await loadSendableRelationship(supabase, coachAthleteId, session.userId);
  if ("error" in relationship) return relationship;

  const extension = extensionForImageType(contentType);
  const path = `${coachAthleteId}/${crypto.randomUUID()}.${extension}`;
  const admin = createServiceRoleClient();
  const { data: signed, error } = await admin.storage.from("message-images").createSignedUploadUrl(path);
  if (error) return { error: error.message };

  return { path: signed.path, token: signed.token };
}

// coach_athlete_messages_insert_participant RLS already requires
// sender_id = auth.uid() AND the caller be one of the two people on
// coach_athlete_id -- this action's own checks are redundant with that,
// but kept explicit so a bad coachAthleteId fails with a real message
// instead of a bare RLS-denied insert error.
export async function sendCoachAthleteMessage(
  coachAthleteId: string,
  _prevState: SendMessageState,
  formData: FormData,
): Promise<SendMessageState> {
  const session = await getAppSession();
  if (!session) return { error: "Sign in first." };

  const supabase = await createClient();
  if (await isViewingAsAthlete(supabase, session.userId)) return { error: VIEW_AS_REFUSAL };

  const body = String(formData.get("body") ?? "").trim();
  const imagePathEntry = formData.get("imagePath");
  const imagePath = typeof imagePathEntry === "string" && imagePathEntry.trim() ? imagePathEntry.trim() : null;
  if (!body && !imagePath) return { error: "Write something or attach an image first." };

  const relationship = await loadSendableRelationship(supabase, coachAthleteId, session.userId);
  if ("error" in relationship) return relationship;

  // The image is already uploaded by the time this runs (see
  // createMessageImageUploadUrl) -- this just checks the path the client
  // claims was uploaded actually belongs to this conversation's own
  // folder, so a forged path can't attach another conversation's image to
  // this message.
  if (imagePath && !imagePath.startsWith(`${coachAthleteId}/`)) {
    return { error: "That image wasn't uploaded for this conversation." };
  }

  const { error } = await supabase.from("coach_athlete_messages").insert({
    coach_athlete_id: coachAthleteId,
    sender_id: session.userId,
    body: body || null,
    image_path: imagePath,
  });
  if (error) return { error: error.message };

  const recipientId = session.userId === relationship.coachId ? relationship.athleteId : relationship.coachId;
  await createNotification({
    userId: recipientId,
    type: "message_received",
    content: body ? (body.length > 80 ? `${body.slice(0, 80)}…` : body) : "Sent a photo",
    relatedEntityId: coachAthleteId,
  });

  revalidatePath(`/coaching/messages/${coachAthleteId}`);
  return {};
}

// Marks every message sent TO the caller (not by them) in this thread as
// read -- coach_athlete_messages_update_recipient RLS already enforces
// "not the sender," this just scopes the update to the unread ones.
export async function markThreadRead(coachAthleteId: string): Promise<void> {
  const session = await getAppSession();
  if (!session) return;

  const supabase = await createClient();
  await supabase
    .from("coach_athlete_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("coach_athlete_id", coachAthleteId)
    .is("read_at", null)
    .neq("sender_id", session.userId);
}
