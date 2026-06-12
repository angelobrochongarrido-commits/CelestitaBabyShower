import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listProducts, toggleReservation, toggleLike, type Product } from "@/lib/products.functions";
import { useAppUser } from "@/lib/session";
import { toast } from "sonner";

export const Route = createFileRoute("/app/")({
  component: Feed,
});

function Feed() {
  const user = useAppUser();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", user?.id ?? null],
    queryFn: () => listProducts({ data: { appUserId: user?.id ?? null } }),
  });

  const toggle = useMutation({
    mutationFn: (productId: string) =>
      toggleReservation({ data: { productId, appUserId: user!.id } }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["cart"] });
      toast.success(res.reserved ? "💖 ¡Agregado al carrito!" : "Removido del carrito");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const like = useMutation({
    mutationFn: (productId: string) =>
      toggleLike({ data: { productId, appUserId: user!.id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const tokens = norm(q).split(/\s+/).filter(Boolean);
    const list = products.filter((p) => {
      if (tokens.length === 0) return true;
      const haystack = norm(`${p.title} ${p.description}`);
      return tokens.every((t) => haystack.includes(t));
    });
    // sort: available first (alphabetical), then reserved (alphabetical)
    return list.sort((a, b) => {
      const ar = a.reserved_by ? 1 : 0;
      const br = b.reserved_by ? 1 : 0;
      if (ar !== br) return ar - br;
      return a.title.localeCompare(b.title);
    });
  }, [products, q]);

  return (
    <main className="px-4 py-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="🔍 Buscar regalitos..."
          className="w-full px-5 py-3 rounded-full border-2 border-input bg-card focus:border-primary outline-none"
        />
      </div>
      {isLoading && <p className="text-center text-muted-foreground">Cargando regalitos...</p>}
      {!isLoading && products.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-5xl mb-3">🎁</p>
          <p>Aún no hay productos. ¡Vuelve pronto!</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            currentUserId={user?.id ?? null}
            onReserve={() => toggle.mutate(p.id)}
            onLike={() => like.mutate(p.id)}
            disabled={toggle.isPending || like.isPending}
          />
        ))}
      </div>
    </main>
  );
}

function ProductCard({
  product, currentUserId, onReserve, onLike, disabled,
}: { product: Product; currentUserId: string | null; onReserve: () => void; onLike: () => void; disabled: boolean }) {
  const isReserved = !!product.reserved_by;
  const isMine = product.reserved_by_id === currentUserId;
  const canReserve = !!currentUserId && (!isReserved || isMine);
  return (
    <article
      className={`bg-card rounded-3xl overflow-hidden shadow-soft transition animate-fade-up ${
        isReserved && !isMine ? "grayscale opacity-60" : ""
      }`}
    >
      <div className="aspect-square bg-gradient-soft flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />
        ) : (
          <span className="text-6xl">🎁</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold truncate flex-1" style={{ color: "var(--rose)" }}>{product.title}</h3>
          <span className="text-[11px] font-semibold flex items-center gap-1 text-muted-foreground whitespace-nowrap" title="Personas que le dieron corazón">
            💖 {product.likes_count}
          </span>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-1 min-h-[2rem]">{product.description}</p>
        {isReserved && (
          <p className="text-[10px] uppercase tracking-wider mt-2 font-semibold text-muted-foreground">
            {isMine ? "💖 En tu carrito" : `Reservado por ${product.reserved_by}`}
          </p>
        )}
        <div className="flex items-center gap-2 mt-3">
          {currentUserId && (
            <button
              onClick={onLike}
              disabled={disabled}
              title={product.liked_by_me ? "Quitar mi corazón" : "Dar corazón"}
              className={`flex-1 text-xs font-semibold py-2 rounded-full transition ${
                product.liked_by_me ? "bg-rose text-white" : "bg-secondary hover:bg-accent"
              }`}
            >
              {product.liked_by_me ? "💖 Te encanta" : "🤍 Dar corazón"}
            </button>
          )}
          {currentUserId && canReserve && (
            <button
              onClick={onReserve}
              disabled={disabled}
              title={isMine ? "Quitar de mi carrito" : "Reservarlo para mí"}
              className={`w-10 h-10 rounded-full flex items-center justify-center text-xl transition ${
                isMine ? "bg-rose text-white animate-heartbeat" : "bg-secondary hover:bg-accent"
              }`}
            >
              {isMine ? "🛒" : "➕"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
