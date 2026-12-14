import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { applyMonthlyRolloverRecord } from "@/lib/db/repository";
import { validateRolloverInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateRolloverInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid rollover data." },
        { status: 400 }
      );
    }

    const result = await applyMonthlyRolloverRecord(user.id, validation.data);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to apply monthly rollover." },
      { status: 400 }
    );
  }
}
