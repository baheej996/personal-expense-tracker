import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { upsertBudgetRecord } from "@/lib/db/repository";
import { validateBudgetInput } from "@/lib/validation";

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateBudgetInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid budget data." },
        { status: 400 }
      );
    }

    const budgets = await upsertBudgetRecord(user.id, validation.data);
    return NextResponse.json({ budgets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save budget." },
      { status: 400 }
    );
  }
}
