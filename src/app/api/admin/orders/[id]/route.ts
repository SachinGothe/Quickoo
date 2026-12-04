import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { fail, ok, parseBody } from "@/lib/http";

const Input = z.object({ status: z.enum(["placed", "confirmed", "packing", "out_for_delivery", "arrived", "delivered", "cancelled"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "admin_required");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return fail(400, "invalid_order_id");
  const [body, error] = await parseBody(req, Input);
  if (error) return error;
  const { data: order, error: updateError } = await admin.db.from("orders").update({ status: body.status }).eq("id", id).select("id").maybeSingle();
  if (updateError || !order) return fail(404, "order_not_found");
  await admin.db.from("order_events").insert({ order_id: id, status: body.status, note: "Updated by store admin" });
  return ok({ updated: true });
}
