import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { fail, ok, parseBody } from "@/lib/http";

const Input = z.object({ store_id: z.number().int().positive(), variant_id: z.number().int().positive(), price: z.number().positive(), stock: z.number().int().min(0), max_per_order: z.number().int().min(1).max(50) });

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "admin_required");
  const [body, error] = await parseBody(req, Input);
  if (error) return error;
  const { error: updateError } = await admin.db.from("inventory").update({ price: body.price, stock: body.stock, max_per_order: body.max_per_order }).eq("store_id", body.store_id).eq("variant_id", body.variant_id);
  if (updateError) return fail(400, "inventory_update_failed");
  return ok({ updated: true });
}
