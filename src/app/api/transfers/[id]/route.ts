import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { deleteTransferRecord, updateTransferRecord } from "@/lib/db/repository";
import { validateTransferInput } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const validation = validateTransferInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid transfer data." },
        { status: 400 }
      );
    }

    const transfer = await updateTransferRecord(user.id, id, validation.data);
    return NextResponse.json({ transfer });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update transfer." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await deleteTransferRecord(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete transfer." },
      { status: 400 }
    );
  }
}
