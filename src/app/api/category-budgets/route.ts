import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { upsertCategoryBudgetsRecord } from "@/lib/db/repository";
import { validateCategoryBudgetsInput } from "@/lib/validation";

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateCategoryBudgetsInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid category budget data." },
        { status: 400 }
      );
    }

    const categoryBudgets = await upsertCategoryBudgetsRecord(user.id, validation.data);
    return NextResponse.json({ categoryBudgets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save category budgets." },
      { status: 400 }
    );
  }
}
