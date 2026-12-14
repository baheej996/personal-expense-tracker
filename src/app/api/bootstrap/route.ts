import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getBootstrapData } from "@/lib/db/repository";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    const data = await getBootstrapData(user);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load data." },
      { status: 500 }
    );
  }
}
