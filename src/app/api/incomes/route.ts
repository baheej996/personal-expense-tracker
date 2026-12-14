import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { createIncomeRecord } from "@/lib/db/repository";
import { validateIncomeInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateIncomeInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid income data." },
        { status: 400 }
      );
    }

    const income = await createIncomeRecord(user.id, validation.data);
    return NextResponse.json({ income }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add income." },
      { status: 400 }
    );
  }
}
