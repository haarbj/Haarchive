"use server";

import { createClient } from "@/lib/db/server";
import { createServiceRoleClient } from "@/lib/db/service-role";
import { ALLOWED_IMAGE_TYPES, extensionForImageType, type MintUploadUrlResult } from "@/lib/validation/image-upload";

// Shared by the contributor profile form and the community (runner)
// profile form -- both edit the same profiles.avatar_url column, and any
// signed-in user should be able to set their own avatar regardless of
// contributor status, unlike createArticleImageUploadUrl which requires
// content_contributor/admin.
//
// This only mints a short-lived signed Storage upload URL/token -- it
// never receives the file's bytes. The actual upload goes straight from
// the browser to Supabase Storage (see lib/storage/direct-upload.ts's own
// comment for why: Vercel Functions cap request bodies at 4.5 MB, well
// under what a real phone photo needs, and that's a platform limit no
// app-level MAX_IMAGE_BYTES/bodySizeLimit setting can raise). The public
// avatars bucket has no object policies at all (see its own migration),
// so createSignedUploadUrl has to run on the service-role client; the
// auth check itself is still just "is there a session."
export async function createAvatarUploadUrl(contentType: string): Promise<MintUploadUrlResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Your session expired. Sign in again." };

  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    return { error: "Unsupported image type. Use PNG, JPEG, WebP, or GIF." };
  }

  const extension = extensionForImageType(contentType);
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;

  // Defense in depth -- see createArticleImageUploadUrl's own comment on
  // this same try/catch shape.
  try {
    const admin = createServiceRoleClient();
    const { data: signed, error } = await admin.storage.from("avatars").createSignedUploadUrl(path);
    if (error) return { error: error.message };

    const { data: publicUrlData } = admin.storage.from("avatars").getPublicUrl(path);
    return { path: signed.path, token: signed.token, publicUrl: publicUrlData.publicUrl };
  } catch {
    return { error: "Couldn't start that upload. Try again." };
  }
}
