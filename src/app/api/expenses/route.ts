import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { createExpenseRecord } from "@/lib/db/repository";
import { validateExpenseInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateExpenseInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid expense data." },
        { status: 400 }
      );
    }

    const expense = await createExpenseRecord(user.id, validation.data);
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add expense." },
      { status: 400 }
    );
  }
}
