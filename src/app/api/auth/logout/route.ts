import { NextResponse } from "next/server";
import { clearSqliteSessionCookie } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } else {
    await clearSqliteSessionCookie();
  }
  return NextResponse.json({ ok: true });
}
