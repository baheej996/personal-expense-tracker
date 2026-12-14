import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { upsertFinanceSettingsRecord } from "@/lib/db/repository";
import { validateFinanceSettingsInput } from "@/lib/validation";

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateFinanceSettingsInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid settings data." },
        { status: 400 }
      );
    }

    const financeSettings = await upsertFinanceSettingsRecord(user.id, validation.data);
    return NextResponse.json({ financeSettings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save financial settings." },
      { status: 400 }
    );
  }
}
