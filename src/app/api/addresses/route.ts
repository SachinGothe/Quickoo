import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/http";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET() {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail(401, "needs_login");
  const { data } = await sb.from("addresses").select("*").order("created_at", { ascending: false });
  return ok({ addresses: data ?? [] });
}

export async function POST(req: Request) {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail(401, "needs_login");
  const [body, err] = await parseBody(
    req,
    z.object({
      label: z.string().min(1).max(30), line1: z.string().min(3).max(200), area: z.string().max(100).default(""),
      lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
      address_type: z.enum(["home", "office", "apartment", "other"]).default("home"),
      building: z.string().max(100).default(""), landmark: z.string().max(100).default(""), is_default: z.boolean().default(false),
    }),
  );
  if (err) return err;
  if (body.is_default) await sb.from("addresses").update({ is_default: false }).eq("user_id", auth.user.id);
  const { data, error } = await sb.from("addresses").insert({ ...body, user_id: auth.user.id }).select("*").single();
  if (error) return fail(400, error.message);
  return ok({ address: data });
}

export async function PATCH(req: Request) {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return fail(401, "needs_login");
  const [body, err] = await parseBody(req, z.object({ id: z.number().int().positive(), label: z.string().min(1).max(30).optional(), line1: z.string().min(3).max(200).optional(), area: z.string().max(100).optional(), address_type: z.enum(["home", "office", "apartment", "other"]).optional(), building: z.string().max(100).optional(), landmark: z.string().max(100).optional(), is_default: z.boolean().optional() }).refine((fields) => Object.keys(fields).some((key) => key !== "id"), "At least one field is required"));
  if (err) return err;
  const { id, ...fields } = body;
  if (fields.is_default) await sb.from("addresses").update({ is_default: false }).eq("user_id", auth.user.id);
  const { data, error } = await sb.from("addresses").update(fields).eq("id", id).eq("user_id", auth.user.id).select("*").maybeSingle();
  if (error) return fail(400, "address_update_failed");
  if (!data) return fail(404, "address_not_found");
  return ok({ address: data });
}

export async function DELETE(req: Request) {
  const sb = await supabaseServer();
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return fail(400, "id is required");
  const { error } = await sb.from("addresses").delete().eq("id", id);
  if (error) return fail(400, error.message);
  return ok({ deleted: id });
}
