import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { createTransferRecord } from "@/lib/db/repository";
import { validateTransferInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateTransferInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid transfer data." },
        { status: 400 }
      );
    }

    const transfer = await createTransferRecord(user.id, validation.data);
    return NextResponse.json({ transfer }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record transfer." },
      { status: 400 }
    );
  }
}
