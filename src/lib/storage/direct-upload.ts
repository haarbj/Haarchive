"use client";

import { createClient } from "@/lib/db/client";
import { resolveImageType, withResolvedContentType, type MintUploadUrlResult } from "@/lib/validation/image-upload";

// Vercel Functions (which run every Next.js Server Action) cap request
// bodies at a hard, platform-level 4.5 MB -- well under this app's own
// MAX_IMAGE_BYTES (8 MB) and the next.config.ts bodySizeLimit (9 MB) meant
// to accommodate it. A file in that gap used to clear every check this app
// controls, then get rejected by the platform before the server action's
// own code (or its try/catch) ever ran -- surfacing as a generic "Couldn't
// upload that image" with no real explanation (confirmed live via a bug
// report: a 6.2 MB avatar failing instantly).
//
// The fix is to never send the file bytes through a Server Action at all.
// `mint` is a small Server Action that only authorizes the upload and
// returns a short-lived signed Supabase Storage URL/token (see
// createAvatarUploadUrl, createArticleImageUploadUrl, and
// createMessageImageUploadUrl) -- its own request/response is tiny
// regardless of the file size. The actual bytes go straight from this
// browser to Supabase Storage via uploadToSignedUrl, which never touches
// our own Vercel function, so the 4.5 MB platform cap doesn't apply.
//
// uploadToSignedUrl has the exact same bug withResolvedContentType was
// built for on the old upload() path: it ignores its own `contentType`
// fileOption whenever the body is a Blob/File (see
// @supabase/storage-js's StorageFileApi.ts), so the file must be rewrapped
// with the resolved type before it's handed over, same as before.
export async function uploadImageDirect(
  file: Blob,
  bucket: string,
  mint: (contentType: string) => Promise<MintUploadUrlResult>,
): Promise<{ url?: string; error?: string }> {
  const resolvedType = await resolveImageType(file);
  if (!resolvedType) {
    return { error: "Unsupported image type. Use PNG, JPEG, WebP, or GIF." };
  }

  const minted = await mint(resolvedType);
  if ("error" in minted) return { error: minted.error };

  const supabase = createClient();
  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(minted.path, minted.token, withResolvedContentType(file, resolvedType), {
      contentType: resolvedType,
    });
  if (error) return { error: error.message };

  return { url: minted.publicUrl };
}
