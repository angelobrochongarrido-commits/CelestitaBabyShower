import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  listProducts, adminCreateProduct, adminUpdateProduct, adminDeleteProduct,
  adminGetStats, adminCheckRole, type Product,
} from "@/lib/products.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/")({
  ssr: false,
  component: AdminDashboard,
});

type Draft = { id?: string; title: string; description: string; image_url: string };
const empty: Draft = { title: "", description: "", image_url: "" };

function AdminDashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { navigate({ to: "/admin/login" }); return; }
      try {
        const { isAdmin } = await adminCheckRole();
        if (!isAdmin) { await supabase.auth.signOut(); navigate({ to: "/admin/login" }); return; }
        setReady(true);
      } catch {
        navigate({ to: "/admin/login" });
      }
    })();
  }, [navigate]);

  const products = useQuery({
    queryKey: ["products", "admin"],
    queryFn: () => listProducts({ data: {} }),
    enabled: ready,
  });
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: () => adminGetStats(), enabled: ready });

  const save = useMutation({
    mutationFn: async () => {
      if (draft.id) {
        await adminUpdateProduct({ data: { id: draft.id, title: draft.title, description: draft.description, image_url: draft.image_url } });
      } else {
        await adminCreateProduct({ data: { title: draft.title, description: draft.description, image_url: draft.image_url } });
      }
    },
    onSuccess: () => {
      toast.success(draft.id ? "Producto actualizado" : "Producto agregado");
      setDraft(empty); setEditing(false);
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: (id: string) => adminDeleteProduct({ data: { id } }),
    onSuccess: () => {
      toast.success("Producto eliminado");
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });

  if (!ready) {
    return <main className="min-h-screen flex items-center justify-center"><p>Verificando acceso...</p></main>;
  }

  return (
    <main className="min-h-screen px-4 py-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--rose)" }}>Panel de administración</h1>
          <p className="text-xs text-muted-foreground">Cele.com</p>
        </div>
        <div className="flex gap-2">
          <Link to="/" className="text-xs px-3 py-2 rounded-full bg-secondary">🏠 Inicio</Link>
          <Link to="/app" className="text-xs px-3 py-2 rounded-full bg-secondary">Ver showroom →</Link>
          <Link to="/admin/chat" className="text-xs px-3 py-2 rounded-full bg-secondary">💬 Chat</Link>
          <button
            onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}
            className="text-xs px-3 py-2 rounded-full bg-secondary"
          >Salir</button>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Usuarios" value={stats.data?.userCount ?? 0} icon="👶" />
        <StatCard label="Productos" value={stats.data?.productCount ?? 0} icon="🎁" />
        <StatCard label="Reservados" value={stats.data?.reservedCount ?? 0} icon="💖" />
        <StatCard label="Mensajes" value={stats.data?.suggestions.length ?? 0} icon="💌" />
      </div>

      <section className="bg-card rounded-3xl shadow-soft p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">{draft.id ? "Editar producto" : "Agregar producto"}</h2>
          {editing && (
            <button onClick={() => { setDraft(empty); setEditing(false); }} className="text-xs text-muted-foreground">Cancelar</button>
          )}
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Título *" className="px-4 py-2.5 rounded-xl border-2 border-input bg-background focus:border-primary outline-none" />
          <input value={draft.image_url} onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
            placeholder="URL de imagen (opcional)" className="px-4 py-2.5 rounded-xl border-2 border-input bg-background focus:border-primary outline-none" />
          <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            placeholder="Descripción" rows={3}
            className="px-4 py-2.5 rounded-xl border-2 border-input bg-background focus:border-primary outline-none md:col-span-2 resize-none" />
        </div>
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending || !draft.title}
          className="mt-4 bg-gradient-primary text-primary-foreground font-semibold px-6 py-2.5 rounded-full shadow-soft disabled:opacity-50"
        >
          {save.isPending ? "Guardando..." : draft.id ? "Actualizar" : "Agregar producto"}
        </button>
      </section>

      <section className="mb-6">
        <h2 className="font-bold text-lg mb-3">Showroom ({products.data?.length ?? 0})</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(products.data ?? []).map((p: Product) => (
            <div key={p.id} className="bg-card rounded-2xl shadow-soft overflow-hidden">
              <div className="aspect-video bg-gradient-soft">
                {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />}
              </div>
              <div className="p-3">
                <h3 className="font-bold truncate">{p.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2rem]">{p.description}</p>
                {p.reserved_by && (
                  <p className="text-[10px] mt-1 text-primary font-semibold">💖 Reservado por {p.reserved_by}</p>
                )}
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => { setDraft({ id: p.id, title: p.title, description: p.description, image_url: p.image_url }); setEditing(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    className="flex-1 text-xs py-1.5 rounded-full bg-secondary hover:bg-accent"
                  >Editar</button>
                  <button
                    onClick={() => { if (confirm("¿Eliminar este producto?")) del.mutate(p.id); }}
                    className="flex-1 text-xs py-1.5 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20"
                  >Eliminar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-card rounded-3xl shadow-soft p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-lg">💌 Sugerencias antiguas</h2>
          <Link to="/admin/chat" className="text-xs font-semibold text-primary hover:underline">
            Abrir chat completo →
          </Link>
        </div>
        {(stats.data?.suggestions ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Aún no hay mensajes.</p>
        )}
        <ul className="space-y-3">
          {(stats.data?.suggestions ?? []).map((s) => (
            <li key={s.id} className="border-l-4 border-primary pl-3 py-1">
              <p className="text-xs font-semibold" style={{ color: "var(--rose)" }}>
                {s.nickname ?? "Anónimo"} · <span className="text-muted-foreground font-normal">{new Date(s.created_at).toLocaleString()}</span>
              </p>
              <p className="text-sm whitespace-pre-wrap">{s.message}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="bg-card rounded-2xl shadow-soft p-4 text-center">
      <div className="text-3xl mb-1">{icon}</div>
      <p className="text-2xl font-bold" style={{ color: "var(--rose)" }}>{value}</p>
      <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
    </div>
  );
}
