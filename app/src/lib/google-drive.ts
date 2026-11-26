import { google } from "googleapis";

export function isGoogleDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_DRIVE_OAUTH_CLIENT_ID &&
      process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET &&
      process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN
  );
}

async function ensureFolder(
  drive: ReturnType<typeof google.drive>,
  name: string,
  parentId: string
): Promise<string> {
  const safeName = name.replace(/'/g, "\\'");
  const search = await drive.files.list({
    q: `name='${safeName}' and mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`,
    fields: "files(id, name)",
    pageSize: 1,
  });
  if (search.data.files?.[0]?.id) {
    return search.data.files[0].id;
  }
  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id",
  });
  return created.data.id ?? parentId;
}

export async function syncReceiptToDrive(input: {
  username: string;
  sessionId: string;
  fileName: string;
  mimeType: string;
  contentBuffer: Buffer;
}): Promise<{ synced: boolean; fileId?: string; reason?: string }> {
  if (!isGoogleDriveConfigured()) {
    return { synced: false, reason: "Google Drive OAuth credentials are not configured." };
  }

  try {
    const oauth2 = new google.auth.OAuth2(
      process.env.GOOGLE_DRIVE_OAUTH_CLIENT_ID,
      process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET
    );
    oauth2.setCredentials({
      refresh_token: process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN,
    });

    const drive = google.drive({ version: "v3", auth: oauth2 });
    const configuredRoot = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
    const geminiRootId = configuredRoot || (await ensureFolder(drive, "Gemini", "root"));
    const userFolderId = await ensureFolder(drive, input.username || "Member", geminiRootId);
    const sessionFolderId = await ensureFolder(
      drive,
      `session-${input.sessionId.slice(0, 8)}`,
      userFolderId
    );

    const { Readable } = await import("node:stream");

    const fileRes = await drive.files.create({
      requestBody: {
        name: input.fileName,
        parents: [sessionFolderId],
      },
      media: {
        mimeType: input.mimeType,
        body: Readable.from(input.contentBuffer),
      },
      fields: "id",
    });

    return { synced: true, fileId: fileRes.data.id ?? undefined };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : "Drive upload failed",
    };
  }
}
