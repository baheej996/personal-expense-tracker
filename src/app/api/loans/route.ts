import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { createLoanRecord } from "@/lib/db/repository";
import { validateLoanInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateLoanInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || "Invalid debt data." },
        { status: 400 }
      );
    }

    const loan = await createLoanRecord(user.id, validation.data);
    return NextResponse.json({ loan }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record debt." },
      { status: 400 }
    );
  }
}
