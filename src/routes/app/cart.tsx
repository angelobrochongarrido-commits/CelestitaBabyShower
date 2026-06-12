import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listMyCart, toggleReservation } from "@/lib/products.functions";
import { useAppUser } from "@/lib/session";
import { toast } from "sonner";

export const Route = createFileRoute("/app/cart")({
  component: CartPage,
});

function CartPage() {
  const user = useAppUser();
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["cart", user?.id],
    queryFn: () => listMyCart({ data: { appUserId: user!.id } }),
    enabled: !!user,
  });
  const remove = useMutation({
    mutationFn: (productId: string) =>
      toggleReservation({ data: { productId, appUserId: user!.id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Removido del carrito");
    },
  });

  return (
    <main className="px-4 py-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6" style={{ color: "var(--rose)" }}>🛒 Tu carrito de regalitos</h1>
      {isLoading && <p className="text-muted-foreground">Cargando...</p>}
      {!isLoading && items.length === 0 && (
        <div className="text-center py-12 bg-card rounded-3xl shadow-soft">
          <p className="text-5xl mb-3">💝</p>
          <p className="text-muted-foreground">Tu carrito está vacío. ¡Vuelve al feed y elige tu regalito favorito!</p>
        </div>
      )}
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="bg-card rounded-2xl shadow-soft p-4 flex gap-4 items-center animate-fade-up">
            <div className="w-20 h-20 rounded-xl bg-gradient-soft overflow-hidden flex-shrink-0">
              {p.image_url ? (
                <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl">🎁</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold truncate">{p.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
            </div>
            <button
              onClick={() => remove.mutate(p.id)}
              disabled={remove.isPending}
              className="text-xl hover:scale-110 transition"
              title="Quitar del carrito"
            >
              💔
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
