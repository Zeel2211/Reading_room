import { put, del, list } from "@vercel/blob";

// Upload a buffer to Vercel Blob. Returns the public URL.
export async function uploadToBlob(
    filename: string,
    buffer: Buffer,
    opts?: { access?: "public" | "private"; contentType?: string }
) {
    const blob = await put(filename, buffer, {
        access: opts?.access ?? "public",
        contentType: opts?.contentType ?? "application/pdf",
        addRandomSuffix: true,
    });
    return blob.url;
}

// Delete a blob by URL.
export async function deleteFromBlob(url: string) {
    await del(url);
}

// List blobs with a prefix.
export async function listBlobs(prefix?: string) {
    return list({ prefix });
}

export function isBlobConfigured(): boolean {
    return !!process.env.BLOB_READ_WRITE_TOKEN;
}
