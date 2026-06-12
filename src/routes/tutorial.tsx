import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { lookupUserByRut, registerUser, checkNicknameAvailable, markTutorialSeen } from "@/lib/app-user.functions";
import { isValidRut, cleanRut, formatRut } from "@/lib/rut";
import { randomNickname } from "@/lib/nicknames";
import { saveSession, readSession } from "@/lib/session";
import { toast } from "sonner";

export const Route = createFileRoute("/tutorial")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Tutorial — Cele.com" },
      { name: "description", content: "Crea tu nombre de incógnito y entra a Cele.com" },
    ],
  }),
  component: Tutorial,
});

type Step =
  | "intro"
  | "rut"
  | "rutIntro"
  | "nicknameIntro"
  | "nickname"
  | "heartIntro"
  | "cartIntro"
  | "chatIntro"
  | "closing";

function BabyAvatar({ speaking }: { speaking?: boolean }) {
  return (
    <div className={`text-6xl ${speaking ? "animate-float" : ""}`} aria-hidden>
      👶🏻
    </div>
  );
}

function HeartDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <button
      onClick={() => setLiked((v) => !v)}
      className="mx-auto flex items-center justify-center w-20 h-20 rounded-full bg-white/70 shadow-soft hover:scale-110 transition"
      aria-label="Probar corazón"
    >
      <span
        className={`text-5xl transition-transform duration-300 ${liked ? "animate-pop" : ""}`}
        style={{ filter: liked ? "none" : "grayscale(0.4)" }}
      >
        {liked ? "💖" : "🤍"}
      </span>
    </button>
  );
}

function Tutorial() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("intro");
  const [rutInput, setRutInput] = useState("");
  const [nickname, setNickname] = useState(randomNickname());
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [isReturning, setIsReturning] = useState(false);

  // If session already exists & tutorial seen, skip straight to /app
  useEffect(() => {
    const s = readSession();
    if (s && s.tutorial_seen) navigate({ to: "/app" });
  }, [navigate]);

  const lookup = useMutation({ mutationFn: (rut: string) => lookupUserByRut({ data: { rut } }) });
  const check = useMutation({ mutationFn: (n: string) => checkNicknameAvailable({ data: { nickname: n } }) });
  const register = useMutation({
    mutationFn: (vars: { rut: string; nickname: string }) => registerUser({ data: vars }),
  });

  async function handleRutSubmit() {
    const clean = cleanRut(rutInput);
    if (!isValidRut(clean)) {
      toast.error("RUT inválido. Verifica el dígito verificador.");
      return;
    }
    const existing = await lookup.mutateAsync(clean);
    if (existing) {
      saveSession(existing);
      if (existing.tutorial_seen) {
        // Segunda vez en adelante: entra directo
        toast.success(`¡Bienvenida de vuelta, ${existing.nickname}!`);
        navigate({ to: "/app" });
      } else {
        // Tiene usuario pero no terminó el tutorial: lo retomamos
        setNickname(existing.nickname);
        setPendingUserId(existing.id);
        setIsReturning(true);
        setStep("heartIntro");
      }
    } else {
      // Primera vez: continúa al paso de nickname
      setStep("nicknameIntro");
    }
  }

  async function generateNew() {
    let tries = 0;
    while (tries < 10) {
      const candidate = randomNickname();
      const res = await check.mutateAsync(candidate);
      if (res.available) {
        setNickname(candidate);
        return;
      }
      tries++;
    }
    toast.error("No pude generar un nombre libre, intenta de nuevo");
  }

  async function acceptNickname() {
    const res = await check.mutateAsync(nickname);
    if (!res.available) {
      toast.error("Ese nombre se acaba de tomar, generemos otro");
      await generateNew();
      return;
    }
    const user = await register.mutateAsync({ rut: cleanRut(rutInput), nickname });
    saveSession(user);
    setPendingUserId(user.id);
    setStep("heartIntro");
  }

  async function finishTutorial() {
    if (pendingUserId) {
      try {
        await markTutorialSeen({ data: { appUserId: pendingUserId } });
        const current = readSession();
        if (current) saveSession({ ...current, tutorial_seen: true });
      } catch {
        /* non-blocking */
      }
    }
    navigate({ to: "/app" });
  }

  const NextButton = ({ onClick, label = "Siguiente →" }: { onClick: () => void; label?: string }) => (
    <button
      onClick={onClick}
      className="w-full bg-gradient-primary text-primary-foreground font-semibold py-3 rounded-full shadow-soft hover:scale-[1.02] transition"
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-card rounded-3xl shadow-soft p-8 animate-fade-up">
        <div className="flex flex-col items-center gap-3 mb-6">
          <BabyAvatar speaking />
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Tu guía bebé</span>
        </div>

        {step === "intro" && (
          <div className="space-y-5 text-center">
            <h1 className="text-2xl font-bold" style={{ color: "var(--rose)" }}>
              ¡Hola! 🍼
            </h1>
            <p className="text-muted-foreground leading-relaxed text-left">
              Ahora te contaré un poco cómo funciona la página que mi papi creó especialmente para
              mí. Son unos pasitos súper rápidos, ¿vamos?
            </p>
            <NextButton onClick={() => setStep("rutIntro")} label="¡Empecemos! ✨" />
          </div>
        )}

        {step === "rutIntro" && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-center" style={{ color: "var(--rose)" }}>
              1. Tu RUT 🔒
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Para mantener tu privacidad y el misterio de quién está interesado por cada cosa, mi
              papi creó un sistema para generar nombres de usuario aleatorios. Primero debes
              ingresar tu RUT — solamente los números, sin puntos ni nada.
            </p>
            <NextButton onClick={() => setStep("rut")} label="Ingresar RUT" />
          </div>
        )}

        {step === "rut" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-center">Ingresa tu RUT</h2>
            <p className="text-sm text-muted-foreground text-center">
              Escribe solo los números — el guión y los puntos se agregan solos ✨
            </p>
            <input
              value={formatRut(rutInput)}
              onChange={(e) => setRutInput(cleanRut(e.target.value))}
              placeholder="12.345.678-9"
              className="w-full px-4 py-3 rounded-2xl border-2 border-input bg-background text-center text-lg font-mono focus:border-primary outline-none"
              maxLength={14}
              inputMode="text"
            />
            <button
              disabled={lookup.isPending}
              onClick={handleRutSubmit}
              className="w-full bg-gradient-primary text-primary-foreground font-semibold py-3 rounded-full shadow-soft disabled:opacity-50"
            >
              {lookup.isPending ? "Validando..." : "Siguiente →"}
            </button>
          </div>
        )}

        {step === "nicknameIntro" && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-center" style={{ color: "var(--rose)" }}>
              2. Tu nombre de usuario 🎭
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Ahora puedes elegir tu nombre de usuario y puedes intentar la cantidad de veces que
              quieras hasta que te guste alguno 😅.
            </p>
            <NextButton onClick={() => setStep("nickname")} label="Elegir nombre de usuario" />
          </div>
        )}

        {step === "nickname" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-center">¡Tu nombre de incógnito!</h2>
            <p className="text-sm text-muted-foreground text-center">
              Si no te gusta, genera otro hasta encontrar el perfecto ✨
            </p>
            <div className="bg-gradient-soft rounded-2xl p-6 text-center animate-pop">
              <p className="text-2xl font-bold" style={{ color: "var(--rose)" }}>
                {nickname}
              </p>
            </div>
            <button
              onClick={generateNew}
              disabled={check.isPending}
              className="w-full bg-secondary text-secondary-foreground font-semibold py-3 rounded-full hover:bg-accent transition disabled:opacity-50"
            >
              🎲 Generar otro
            </button>
            <button
              onClick={acceptNickname}
              disabled={register.isPending || check.isPending}
              className="w-full bg-gradient-primary text-primary-foreground font-semibold py-3 rounded-full shadow-soft disabled:opacity-50"
            >
              {register.isPending ? "Guardando..." : "💖 ¡Me gusta, siguiente!"}
            </button>
          </div>
        )}

        {step === "heartIntro" && (
          <div className="space-y-5 text-center">
            <h2 className="text-xl font-bold" style={{ color: "var(--rose)" }}>
              3. La vitrina 💖
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed text-left">
              Ahora viene la vitrina donde hay hartas cositas y le puedes dar me gusta con el
              corazoncito a toooooodo lo que te guste, pueden ser muchos, porque todo es muy
              lindo 💖.
            </p>
            <p className="text-xs text-muted-foreground">Pruébalo aquí 👇</p>
            <HeartDemo />
            <NextButton onClick={() => setStep("cartIntro")} />
          </div>
        )}

        {step === "cartIntro" && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-center" style={{ color: "var(--rose)" }}>
              4. El carrito 🛒
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Cuando veas algo que realmente quieres traer al baby shower, puedes agregarlo al
              carrito y automáticamente se irá a tu carrito personal y se inhabilitará para que
              otros no puedan reservarlo (pero todos pueden seguir viéndolo). Si te arrepientes,
              no te preocupes, puedes simplemente sacarlo del carrito y así vuelve a estar
              disponible.
            </p>
            <NextButton onClick={() => setStep("chatIntro")} />
          </div>
        )}

        {step === "chatIntro" && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-center" style={{ color: "var(--rose)" }}>
              5. El chat 💬
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Obvio también puedes escribirle a mis papis directamente (e incógnito) en el chat
              que está habilitado. Solamente ellos podrán verlo y ayudarte. Puedes sugerir,
              consultar o saludar todas las veces que lo desees ✨.
            </p>
            <NextButton onClick={() => setStep("closing")} />
          </div>
        )}

        {step === "closing" && (
          <div className="space-y-5 text-center">
            <h2 className="text-xl font-bold" style={{ color: "var(--rose)" }}>
              Un mensajito antes de empezar 💕
            </h2>
            <div className="bg-gradient-soft rounded-2xl p-5 text-left animate-pop">
              <p className="text-sm leading-relaxed text-foreground">
                Recuerda que estas son solo ideas, y lo que más nos importa es tu presencia, y lo
                que sea que desees traer estoy segura que nos encantará demasiado 💖.
              </p>
              <p className="text-sm font-semibold mt-3" style={{ color: "var(--rose)" }}>
                Con amor, Cele 🎀
              </p>
            </div>
            <button
              onClick={finishTutorial}
              className="w-full bg-gradient-primary text-primary-foreground font-semibold py-3 rounded-full shadow-soft hover:scale-[1.02] transition"
            >
              ¡Vamos! 🎁
            </button>
            {isReturning && (
              <p className="text-xs text-muted-foreground">
                (La próxima vez que entres con tu RUT te llevaremos directo al showroom ✨)
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
