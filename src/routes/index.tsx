import { createFileRoute } from "@tanstack/react-router";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAppUser } from "@/lib/session";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Cele.com — Baby Shower" },
      { name: "description", content: "Un espacio cariñoso para acompañar la llegada del bebé. Elige un regalito o deja un mensaje de amor." },
      { property: "og:title", content: "Bienvenidos a Cele.com" },
      { property: "og:description", content: "Comparte regalos e ideas para la llegada del bebé." },
    ],
  }),
  component: Index,
});

function Index() {
  const user = useAppUser();
  const navigate = useNavigate();
  useEffect(() => {
    if (user) navigate({ to: "/app" });
  }, [user, navigate]);

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="max-w-2xl text-center animate-fade-up">
        <div className="text-7xl mb-6 animate-float">🎀</div>
        <h1 className="text-5xl md:text-6xl font-bold text-balance mb-4" style={{ color: "var(--rose)" }}>
          Bienvenidos a Cele.com
        </h1>
        <div className="text-base md:text-lg text-balance leading-relaxed text-muted-foreground mb-10 space-y-4 text-left md:text-center">
          <p>
            ¡Hola familia! Como ya sabrán, soy una bebita que mis papis llevan soñando
            muchísimo tiempo, por lo que me han ido juntando cositas desde mucho antes de yo
            exista😅. Por eso, quisieron ayudarlos un poco con esta listita, donde hay algunas
            cosas que aún no tenemos. Pero recuerda que siempre puedes mandarles un mensajito para
            preguntar si tienes alguna duda (con lo que sea), y que lo más importante es tu
            presencia en este día tan especial, jamás va a ser necesario que llegues con un
            regalo. Y no te preocupes, no tiene que ser todo nuevo o de la mejor marca, somos fan
            de las cosas heredadas y del ahorro 🤭.
          </p>
          <p className="font-semibold" style={{ color: "var(--rose)" }}>
            NOS VEMOS PRONTO, GRACIAS POR QUERERME TANTO 💖
          </p>
        </div>
        <Link
          to="/tutorial"
          className="inline-block bg-gradient-primary text-primary-foreground font-semibold text-lg px-8 py-4 rounded-full shadow-soft hover:scale-105 transition-transform"
        >
          Comenzar tutorial →
        </Link>
        <div className="mt-12 text-sm text-muted-foreground">
          <Link to="/admin/login" className="underline opacity-60 hover:opacity-100">
            Acceso administradores
          </Link>
        </div>
      </div>
    </main>
  );
}
