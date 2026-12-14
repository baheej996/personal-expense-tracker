import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { restoreBackupRecords } from "@/lib/db/repository";
import type { BackupPayload } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      payload?: BackupPayload;
      mode?: "merge" | "replace";
    };

    const mode = body.mode === "replace" ? "replace" : "merge";
    if (!body.payload) {
      return NextResponse.json({ error: "Backup payload is missing." }, { status: 400 });
    }

    const result = await restoreBackupRecords(user.id, body.payload, mode);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to restore backup." },
      { status: 400 }
    );
  }
}
