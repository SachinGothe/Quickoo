import "server-only";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";

export async function requireAdmin() {
  const session = await supabaseServer();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabaseAdmin().from("profiles").select("role").eq("id", user.id).maybeSingle();
  return profile?.role === "admin" ? { user, db: supabaseAdmin() } : null;
}
