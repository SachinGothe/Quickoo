import { fail, ok } from "@/lib/http";
import { requireAdmin } from "@/lib/admin";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return fail(403, "admin_required");
  const db = admin.db;
  const [orders, products, users, pending, revenue, stock, categories, stores] = await Promise.all([
    db.from("orders").select("id,status,placed_at,bill,payment_mode").order("placed_at", { ascending: false }).limit(12),
    db.from("products").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }).in("status", ["placed", "confirmed", "packing"]),
    db.from("orders").select("bill").eq("status", "delivered"),
    db.from("inventory").select("store_id,variant_id,price,stock,max_per_order,variants!inner(unit_label,product_id,products!inner(name))").order("stock").limit(100),
    db.from("categories").select("id,name").order("sort"),
    db.from("stores").select("id,name").order("name"),
  ]);
  const error = orders.error ?? products.error ?? users.error ?? pending.error ?? revenue.error ?? stock.error ?? categories.error ?? stores.error;
  if (error) return fail(500, "admin_data_unavailable");
  const totalRevenue = (revenue.data ?? []).reduce((sum, row) => sum + Number((row.bill as { grandTotal?: number })?.grandTotal ?? 0), 0);
  return ok({ orders: orders.data ?? [], inventory: stock.data ?? [], categories: categories.data ?? [], stores: stores.data ?? [], metrics: { orders: orders.data?.length ?? 0, products: products.count ?? 0, users: users.count ?? 0, pending: pending.count ?? 0, revenue: totalRevenue } });
}
