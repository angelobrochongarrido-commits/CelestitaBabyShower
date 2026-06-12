import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAppUser, clearSession } from "@/lib/session";

export const Route = createFileRoute("/app/settings")({
  component: Settings,
});

function Settings() {
  const user = useAppUser();
  const navigate = useNavigate();

  return (
    <main className="px-4 py-6 max-w-2xl mx-auto space-y-6">
      <section className="bg-card rounded-3xl shadow-soft p-6">
        <h2 className="font-bold text-lg mb-3" style={{ color: "var(--rose)" }}>Tu cuenta</h2>
        <p className="text-sm text-muted-foreground">Nombre de incógnito</p>
        <p className="text-xl font-bold mb-4">{user?.nickname}</p>
        <button
          onClick={() => { clearSession(); navigate({ to: "/" }); }}
          className="text-sm font-semibold text-destructive hover:underline"
        >
          Cerrar sesión
        </button>
      </section>

      <section className="bg-card rounded-3xl shadow-soft p-6">
        <h2 className="font-bold text-lg mb-2" style={{ color: "var(--rose)" }}>💬 ¿Quieres escribir a los papis?</h2>
        <p className="text-sm text-muted-foreground mb-3">
          Ahora puedes conversar con ellos en tiempo real desde el chat.
        </p>
        <Link
          to="/app/chat"
          className="inline-block bg-gradient-primary text-primary-foreground font-semibold px-6 py-2.5 rounded-full shadow-soft"
        >
          Abrir chat 💌
        </Link>
      </section>
    </main>
  );
}
