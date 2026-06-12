import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  adminListThreads,
  adminListThread,
  adminSendMessage,
} from "@/lib/chat.functions";
import { adminCheckRole } from "@/lib/products.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/chat")({
  ssr: false,
  component: AdminChat,
});

function AdminChat() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return navigate({ to: "/admin/login" });
      try {
        const { isAdmin } = await adminCheckRole();
        if (!isAdmin) return navigate({ to: "/admin/login" });
        setReady(true);
      } catch {
        navigate({ to: "/admin/login" });
      }
    })();
  }, [navigate]);

  const threads = useQuery({
    queryKey: ["admin-threads"],
    queryFn: () => adminListThreads(),
    enabled: ready,
    refetchInterval: 5000,
  });

  const thread = useQuery({
    queryKey: ["admin-thread", selected],
    queryFn: () => adminListThread({ data: { appUserId: selected! } }),
    enabled: ready && !!selected,
    refetchInterval: 5000,
  });

  const send = useMutation({
    mutationFn: () =>
      adminSendMessage({ data: { appUserId: selected!, message: msg.trim() } }),
    onSuccess: () => {
      setMsg("");
      qc.invalidateQueries({ queryKey: ["admin-thread", selected] });
      qc.invalidateQueries({ queryKey: ["admin-threads"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!ready) {
    return <main className="min-h-screen flex items-center justify-center"><p>Cargando...</p></main>;
  }

  return (
    <main className="min-h-screen px-4 py-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--rose)" }}>💬 Conversaciones</h1>
          <p className="text-xs text-muted-foreground">Responde a los mensajes de los invitados</p>
        </div>
        <div className="flex gap-2">
          <Link to="/" className="text-xs px-3 py-2 rounded-full bg-secondary">🏠 Inicio</Link>
          <Link to="/admin" className="text-xs px-3 py-2 rounded-full bg-secondary">← Panel</Link>
        </div>
      </header>

      <div className="grid md:grid-cols-[280px_1fr] gap-4">
        <aside className="bg-card rounded-3xl shadow-soft p-3 max-h-[70vh] overflow-y-auto">
          {(threads.data ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground p-3">Aún no hay conversaciones.</p>
          )}
          {(threads.data ?? []).map((t) => (
            <button
              key={t.app_user_id}
              onClick={() => setSelected(t.app_user_id)}
              className={`w-full text-left p-3 rounded-2xl transition mb-1 ${
                selected === t.app_user_id ? "bg-accent" : "hover:bg-secondary"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm truncate" style={{ color: "var(--rose)" }}>{t.nickname}</p>
                {t.unread > 0 && (
                  <span className="text-[10px] bg-primary text-primary-foreground rounded-full px-2 py-0.5 font-bold">
                    {t.unread}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1 mt-1">{t.last_message}</p>
            </button>
          ))}
        </aside>

        <section className="bg-card rounded-3xl shadow-soft p-4 flex flex-col min-h-[60vh]">
          {!selected && (
            <p className="text-muted-foreground text-sm m-auto">Selecciona una conversación</p>
          )}
          {selected && (
            <>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
                Hablando con <strong style={{ color: "var(--rose)" }}>{thread.data?.nickname}</strong>
              </p>
              <div className="flex-1 overflow-y-auto flex flex-col gap-2 mb-3">
                {(thread.data?.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] rounded-2xl px-3 py-2 ${
                      m.from_admin
                        ? "bg-gradient-primary text-primary-foreground self-end"
                        : "bg-secondary text-secondary-foreground self-start"
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wider opacity-70 mb-0.5">
                      {m.from_admin ? "Tú" : thread.data?.nickname} · {new Date(m.created_at).toLocaleString()}
                    </p>
                    <p className="text-sm whitespace-pre-wrap break-words">{m.message}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  rows={2}
                  placeholder="Escribe tu respuesta..."
                  className="flex-1 px-4 py-2 rounded-2xl border-2 border-input bg-background focus:border-primary outline-none resize-none"
                />
                <button
                  onClick={() => send.mutate()}
                  disabled={send.isPending || msg.trim().length < 1}
                  className="bg-gradient-primary text-primary-foreground font-semibold px-5 rounded-2xl shadow-soft disabled:opacity-50"
                >
                  Enviar
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}