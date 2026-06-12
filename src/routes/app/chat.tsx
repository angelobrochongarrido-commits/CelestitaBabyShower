import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listMyChat, userSendMessage } from "@/lib/chat.functions";
import { useAppUser } from "@/lib/session";
import { toast } from "sonner";

export const Route = createFileRoute("/app/chat")({
  component: ChatPage,
});

function ChatPage() {
  const user = useAppUser();
  const qc = useQueryClient();
  const [msg, setMsg] = useState("");

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["chat", user?.id],
    queryFn: () => listMyChat({ data: { appUserId: user!.id } }),
    enabled: !!user,
    refetchInterval: 5000,
  });

  const send = useMutation({
    mutationFn: () =>
      userSendMessage({ data: { appUserId: user!.id, message: msg.trim() } }),
    onSuccess: () => {
      setMsg("");
      qc.invalidateQueries({ queryKey: ["chat", user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <main className="px-4 py-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--rose)" }}>💬 Chat con los papis</h1>
      <p className="text-sm text-muted-foreground mb-4">
        Escríbeles un mensaje de cariño, sugerencias o lo que quieras. Te van a responder por aquí mismo.
      </p>
      <div className="bg-card rounded-3xl shadow-soft p-4 min-h-[360px] flex flex-col gap-2 mb-3">
        {isLoading && <p className="text-muted-foreground text-sm">Cargando...</p>}
        {!isLoading && messages.length === 0 && (
          <p className="text-muted-foreground text-sm text-center my-auto">
            Aún no hay mensajes. ¡Sé el primero en escribir! 💌
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-3 py-2 ${
              m.from_admin
                ? "bg-secondary text-secondary-foreground self-start"
                : "bg-gradient-primary text-primary-foreground self-end"
            }`}
          >
            <p className="text-[10px] uppercase tracking-wider opacity-70 mb-0.5">
              {m.from_admin ? "Los papis" : "Tú"} · {new Date(m.created_at).toLocaleString()}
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
          maxLength={2000}
          placeholder="Escribe tu mensaje..."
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
    </main>
  );
}