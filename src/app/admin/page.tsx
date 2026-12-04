"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AdminData = {
  metrics: { orders: number; products: number; users: number; pending: number; revenue: number };
  orders: { id: number; status: string; placed_at: string; bill: { grandTotal?: number } }[];
  inventory: { store_id: number; variant_id: number; price: number; stock: number; max_per_order: number; variants: { unit_label: string; products: { name: string } } }[];
  categories: { id: number; name: string }[];
  stores: { id: number; name: string }[];
};

const inputClass = "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm";

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [message, setMessage] = useState("");
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const response = await fetch("/api/admin");
    if (response.status === 403) { setDenied(true); return; }
    const payload = await response.json();
    if (response.ok) setData(payload);
    else setMessage("Admin data is unavailable. Check the database setup.");
  }

  useEffect(() => { void refresh(); }, []);

  async function submitProduct(form: FormData) {
    setBusy(true); setMessage("");
    const payload: Record<string, FormDataEntryValue | number> = Object.fromEntries(form.entries());
    for (const key of ["category_id", "mrp", "price", "stock", "max_per_order", "store_id"]) payload[key] = Number(payload[key]);
    const response = await fetch("/api/admin/products", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    setMessage(response.ok ? "Product created and added to the selected store." : (await response.json()).error ?? "Could not create product.");
    if (response.ok) { document.querySelector<HTMLFormElement>("#new-product")?.reset(); await refresh(); }
    setBusy(false);
  }

  async function updateInventory(form: FormData) {
    setBusy(true); setMessage("");
    const payload: Record<string, FormDataEntryValue | number> = Object.fromEntries(form.entries());
    for (const key of ["store_id", "variant_id", "price", "stock", "max_per_order"]) payload[key] = Number(payload[key]);
    const response = await fetch("/api/admin/inventory", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    setMessage(response.ok ? "Inventory updated." : "Could not update inventory.");
    if (response.ok) await refresh();
    setBusy(false);
  }

  async function updateOrder(id: number, status: string) {
    const response = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
    setMessage(response.ok ? `Order #${id} updated.` : "Could not update order.");
    if (response.ok) await refresh();
  }

  if (denied) return <section className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center"><h1 className="text-2xl font-bold">Admin access required</h1><p className="mt-2 text-sm text-zinc-600">Sign in with an administrator account to manage Quickoo.</p><Link className="mt-5 inline-block rounded-lg bg-brand px-4 py-2 font-semibold text-white" href="/login?next=/admin">Sign in</Link></section>;
  if (!data) return <p className="py-16 text-center text-sm text-zinc-500">Loading admin workspace…</p>;

  return <div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Store operations</p><h1 className="text-3xl font-bold">Admin</h1><p className="mt-1 text-sm text-zinc-500">Manage products, store inventory, and order progress.</p></header>
    {message && <p role="status" className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">{message}</p>}
    <section className="grid grid-cols-2 gap-3 md:grid-cols-5">{[["Recent orders", data.metrics.orders], ["Products", data.metrics.products], ["Customers", data.metrics.users], ["Pending", data.metrics.pending], ["Delivered revenue", `₹${data.metrics.revenue.toFixed(2)}`]].map(([label, value]) => <article key={label} className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></article>)}</section>
    <section className="grid gap-6 lg:grid-cols-2">
      <form id="new-product" action={submitProduct} className="space-y-3 rounded-2xl bg-white p-5">
        <h2 className="text-lg font-bold">Add a product</h2>
        <div className="grid grid-cols-2 gap-3"><input className={inputClass} name="name" placeholder="Product name" required/><input className={inputClass} name="brand" placeholder="Brand" required/></div>
        <div className="grid grid-cols-2 gap-3"><select className={inputClass} name="category_id" required><option value="">Category</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><select className={inputClass} name="store_id" required><option value="">Store</option>{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <input className={inputClass} name="description" placeholder="Description"/><div className="grid grid-cols-2 gap-3"><input className={inputClass} name="unit_label" placeholder="Pack size (e.g. 500 g)" required/><input className={inputClass} name="emoji" placeholder="Product icon" defaultValue="🛒"/></div>
        <div className="grid grid-cols-2 gap-3"><input className={inputClass} name="mrp" type="number" min="0.01" step="0.01" placeholder="MRP ₹" required/><input className={inputClass} name="price" type="number" min="0.01" step="0.01" placeholder="Selling price ₹" required/></div>
        <div className="grid grid-cols-2 gap-3"><input className={inputClass} name="stock" type="number" min="0" placeholder="Initial stock" required/><input className={inputClass} name="max_per_order" type="number" min="1" max="50" defaultValue="6" required/></div>
        <button disabled={busy} className="rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50">Create product</button>
      </form>
      <div className="space-y-3 rounded-2xl bg-white p-5"><h2 className="text-lg font-bold">Inventory by store</h2><div className="max-h-[34rem] space-y-3 overflow-auto">{data.inventory.map(row => <form key={`${row.store_id}:${row.variant_id}`} action={updateInventory} className="grid grid-cols-2 gap-2 rounded-lg border border-zinc-100 p-3 sm:grid-cols-5 sm:items-center"><input type="hidden" name="store_id" value={row.store_id}/><input type="hidden" name="variant_id" value={row.variant_id}/><span className="col-span-2 text-sm font-medium sm:col-span-1">{row.variants.products.name}<small className="block text-zinc-500">{row.variants.unit_label}</small></span><input aria-label="Price" className={inputClass} name="price" type="number" min="0.01" step="0.01" defaultValue={row.price}/><input aria-label="Stock" className={inputClass} name="stock" type="number" min="0" defaultValue={row.stock}/><input aria-label="Max quantity" className={inputClass} name="max_per_order" type="number" min="1" max="50" defaultValue={row.max_per_order}/><button disabled={busy} className="rounded-lg border px-3 py-2 text-sm font-semibold">Save</button></form>)}</div></div>
    </section>
    <section className="rounded-2xl bg-white p-5"><h2 className="mb-3 text-lg font-bold">Recent orders</h2><div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead className="text-xs text-zinc-500"><tr><th className="pb-2">Order</th><th>Placed</th><th>Total</th><th>Status</th><th>Update status</th></tr></thead><tbody>{data.orders.map(order => <tr key={order.id} className="border-t border-zinc-100"><td className="py-3">#{order.id}</td><td>{new Date(order.placed_at).toLocaleString()}</td><td>₹{Number(order.bill?.grandTotal ?? 0).toFixed(2)}</td><td>{order.status}</td><td><select aria-label={`Order ${order.id} status`} className={inputClass} defaultValue={order.status} onChange={e => void updateOrder(order.id, e.target.value)}><option value="placed">Placed</option><option value="confirmed">Confirmed</option><option value="packing">Preparing</option><option value="out_for_delivery">On the way</option><option value="arrived">Rider arrived</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></td></tr>)}</tbody></table></div></section>
  </div>;
}
