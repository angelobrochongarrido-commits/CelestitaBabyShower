import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { claimFirstAdmin, adminCheckRole } from "@/lib/products.functions";

export const Route = createFileRoute("/admin/login")({
  ssr: false,
  component: AdminLogin,
});

const ADMIN_EMAIL = "angelobrochon00@gmail.com";

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin" });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL) {
      toast.error("Este correo no está autorizado como administrador.");
      return;
    }
    setLoading(true);
    try {
      // Try login first
      let { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      // If user doesn't exist yet, sign them up (one-time bootstrap)
      if (signInError && /invalid login credentials/i.test(signInError.message)) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (signUpError) throw signUpError;
        // Ensure session is active
        const retry = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        signInError = retry.error;
      }
      if (signInError) throw signInError;

      // Verify / claim admin role
      const { isAdmin } = await adminCheckRole();
      if (!isAdmin) {
        try {
          await claimFirstAdmin();
          toast.success("¡Acceso de administrador concedido!");
        } catch (e) {
          await supabase.auth.signOut();
          toast.error((e as Error).message || "Sin permisos de administrador.");
          setLoading(false);
          return;
        }
      }
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-card rounded-3xl shadow-soft p-8 space-y-4 animate-fade-up">
        <div className="text-center mb-4">
          <div className="text-5xl mb-2">🔐</div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--rose)" }}>Acceso administradores</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Solo el correo autorizado puede ingresar.
          </p>
        </div>
        <input
          type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="Email" autoComplete="email"
          className="w-full px-4 py-3 rounded-2xl border-2 border-input bg-background focus:border-primary outline-none"
        />
        <input
          type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña" autoComplete="current-password"
          className="w-full px-4 py-3 rounded-2xl border-2 border-input bg-background focus:border-primary outline-none"
        />
        <button
          type="submit" disabled={loading}
          className="w-full bg-gradient-primary text-primary-foreground font-semibold py-3 rounded-full shadow-soft disabled:opacity-50"
        >
          {loading ? "..." : "Entrar"}
        </button>
        <div className="text-center">
          <Link to="/" className="text-xs text-muted-foreground hover:text-primary">← Volver al inicio</Link>
        </div>
      </form>
    </main>
  );
}
