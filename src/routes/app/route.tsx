import { createFileRoute, Outlet, useNavigate, Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAppUser, clearSession } from "@/lib/session";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  const user = useAppUser();
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdminViewer, setIsAdminViewer] = useState(false);
  const [checkedAdmin, setCheckedAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAdminViewer(!!data.session);
      setCheckedAdmin(true);
    });
  }, []);

  useEffect(() => {
    if (user === null && checkedAdmin && !isAdminViewer) {
      // wait a tick for localStorage hydration
      const t = setTimeout(() => {
        const stored = localStorage.getItem("cele:appUser");
        if (!stored) navigate({ to: "/tutorial" });
      }, 100);
      return () => clearTimeout(t);
    }
  }, [user, navigate, checkedAdmin, isAdminViewer]);

  if (!user && !isAdminViewer) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Cargando...</p>
      </main>
    );
  }

  const path = location.pathname;
  const navItem = (to: string, icon: string, label: string, active: boolean) => (
    <Link
      to={to}
      className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition ${
        active ? "text-primary scale-110" : "text-muted-foreground hover:text-primary"
      }`}
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
    </Link>
  );

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <header className="sticky top-0 z-30 bg-card/85 backdrop-blur border-b border-border px-4 py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 min-w-0 hover:opacity-80 transition" title="Inicio">
          <span className="text-2xl">🎀</span>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Conectado como</p>
            <p className="font-bold truncate" style={{ color: "var(--rose)" }}>
              {user?.nickname ?? "👀 Vista admin"}
            </p>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xs text-muted-foreground hover:text-primary">🏠 Inicio</Link>
          {isAdminViewer ? (
            <Link to="/admin" className="text-xs text-muted-foreground hover:text-primary">
              ← Panel admin
            </Link>
          ) : (
            <button
              onClick={() => { clearSession(); navigate({ to: "/" }); }}
              className="text-xs text-muted-foreground hover:text-primary"
            >
              Salir
            </button>
          )}
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      {user && (
        <nav className="fixed bottom-0 left-0 right-0 z-30 bg-card/95 backdrop-blur border-t border-border flex items-center justify-around py-1">
          {navItem("/app", "🎁", "Feed", path === "/app")}
          {navItem("/app/cart", "🛒", "Carrito", path === "/app/cart")}
          {navItem("/app/chat", "💬", "Chat", path === "/app/chat")}
          {navItem("/app/settings", "⚙️", "Ajustes", path === "/app/settings")}
        </nav>
      )}
    </div>
  );
}
