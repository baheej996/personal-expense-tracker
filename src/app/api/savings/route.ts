import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { upsertSavingsGoalRecord } from "@/lib/db/repository";
import { validateSavingsGoalInput } from "@/lib/validation";

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateSavingsGoalInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid savings target data." },
        { status: 400 }
      );
    }

    const savingsGoals = await upsertSavingsGoalRecord(user.id, validation.data);
    return NextResponse.json({ savingsGoals });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save savings target." },
      { status: 400 }
    );
  }
}
