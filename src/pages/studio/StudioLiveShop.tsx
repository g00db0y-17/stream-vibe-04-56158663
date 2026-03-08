import { useState, useEffect } from "react";
import { ShoppingBag, Plus, Package, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const StudioLiveShop = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "10" });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [{ data: p }, { data: o }] = await Promise.all([
        supabase.from("live_products").select("*").eq("creator_id", user.id).order("created_at", { ascending: false }),
        supabase.from("live_orders").select("*, live_products(name)").eq("creator_id", user.id).order("created_at", { ascending: false }).limit(20),
      ]);
      setProducts(p || []);
      setOrders(o || []);
      setLoading(false);
    };
    load();

    const channel = supabase.channel("live-orders-studio").on("postgres_changes", { event: "INSERT", schema: "public", table: "live_orders", filter: `creator_id=eq.${user.id}` }, (payload) => {
      setOrders((prev) => [payload.new as any, ...prev].slice(0, 20));
      toast.success("New order received!");
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const addProduct = async () => {
    if (!user || !form.name || !form.price) return toast.error("Fill name and price");
    const { error } = await supabase.from("live_products").insert({
      creator_id: user.id, name: form.name, description: form.description,
      price: parseFloat(form.price), stock: parseInt(form.stock),
    });
    if (error) return toast.error("Failed");
    toast.success("Product added!");
    setShowAdd(false);
    setForm({ name: "", description: "", price: "", stock: "10" });
    const { data } = await supabase.from("live_products").select("*").eq("creator_id", user.id).order("created_at", { ascending: false });
    setProducts(data || []);
  };

  const deleteProduct = async (id: string) => {
    await supabase.from("live_products").delete().eq("id", id);
    setProducts((p) => p.filter((x) => x.id !== id));
    toast.success("Product removed");
  };

  const updateOrderStatus = async (id: string, status: string) => {
    await supabase.from("live_orders").update({ status }).eq("id", id);
    setOrders((o) => o.map((x) => (x.id === id ? { ...x, status } : x)));
    toast.success(`Order ${status}`);
  };

  const totalRevenue = orders.filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.total_amount), 0);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><ShoppingBag className="h-6 w-6 text-primary" /> Live Stream Shopping</h1>
          <p className="text-sm text-muted-foreground mt-1">Sell products during your live streams</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Products", value: products.length },
          { label: "Total Orders", value: orders.length },
          { label: "Revenue", value: `$${totalRevenue.toFixed(0)}` },
          { label: "Pending", value: orders.filter((o) => o.status === "pending").length },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <p className="text-xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product Name" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price ($)" type="number" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <input value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="Stock" type="number" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          </div>
          <button onClick={addProduct} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Add Product</button>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Your Products</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground text-sm">{p.name}</p>
                <p className="text-xs text-muted-foreground">${p.price} • {p.stock} in stock</p>
              </div>
              <button onClick={() => deleteProduct(p.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          {products.length === 0 && <p className="text-sm text-muted-foreground col-span-full">No products yet</p>}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Recent Orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet</p>
        ) : (
          <div className="space-y-2">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{o.live_products?.name || "Product"}</p>
                  <p className="text-xs text-muted-foreground">Qty: {o.quantity} • ${o.total_amount}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${o.status === "completed" ? "bg-emerald-500/10 text-emerald-500" : o.status === "pending" ? "bg-amber-500/10 text-amber-500" : "bg-muted text-muted-foreground"}`}>{o.status}</span>
                  {o.status === "pending" && (
                    <button onClick={() => updateOrderStatus(o.id, "completed")} className="text-xs text-primary hover:underline">Complete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioLiveShop;
