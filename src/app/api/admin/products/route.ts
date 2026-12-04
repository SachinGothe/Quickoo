import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { fail, ok, parseBody } from "@/lib/http";

const ProductInput = z.object({
  name: z.string().min(2).max(120), brand: z.string().min(1).max(80), category_id: z.number().int().positive(),
  description: z.string().max(1000).default(""), emoji: z.string().max(16).default("🛒"),
  unit_label: z.string().min(1).max(40), mrp: z.number().positive(), price: z.number().positive(),
  stock: z.number().int().min(0), max_per_order: z.number().int().min(1).max(50).default(6), store_id: z.number().int().positive(),
});

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "admin_required");
  const [body, error] = await parseBody(req, ProductInput);
  if (error) return error;
  if (body.price > body.mrp) return fail(400, "price_cannot_exceed_mrp");
  const { data: product, error: productError } = await admin.db.from("products").insert({
    name: body.name, brand: body.brand, category_id: body.category_id, description: body.description, emoji: body.emoji,
  }).select("id").single();
  if (productError) return fail(400, "product_create_failed");
  const { data: variant, error: variantError } = await admin.db.from("variants").insert({ product_id: product.id, unit_label: body.unit_label, mrp: body.mrp }).select("id").single();
  if (variantError) {
    await admin.db.from("products").delete().eq("id", product.id);
    return fail(400, "variant_create_failed");
  }
  const { error: inventoryError } = await admin.db.from("inventory").insert({ store_id: body.store_id, variant_id: variant.id, price: body.price, stock: body.stock, max_per_order: body.max_per_order });
  if (inventoryError) {
    await admin.db.from("products").delete().eq("id", product.id);
    return fail(400, "inventory_create_failed");
  }
  return ok({ id: product.id }, { status: 201 });
}
