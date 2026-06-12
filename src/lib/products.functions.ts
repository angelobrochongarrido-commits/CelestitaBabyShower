import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type Product = {
  id: string;
  title: string;
  description: string;
  image_url: string;
  store_link: string | null;
  reserved_by: string | null; // nickname or null
  reserved_by_id: string | null;
  likes_count: number;
  liked_by_me: boolean;
};

// Public: list all products with reservation info
export const listProducts = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ appUserId: z.string().uuid().nullable().optional() }).parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [
      { data: products, error: pErr },
      { data: reservations, error: rErr },
      { data: likes, error: lErr },
    ] = await Promise.all([
      supabaseAdmin.from("products").select("*").order("title", { ascending: true }),
      supabaseAdmin
        .from("cart_reservations")
        .select("product_id, app_user_id, app_users(nickname)"),
      supabaseAdmin.from("product_likes").select("product_id, app_user_id"),
    ]);
    if (pErr) throw new Error(pErr.message);
    if (rErr) throw new Error(rErr.message);
    if (lErr) throw new Error(lErr.message);

    const map = new Map<string, { nickname: string; user_id: string }>();
    for (const r of reservations ?? []) {
      const nick = (r as { app_users: { nickname: string } | null }).app_users?.nickname ?? "alguien";
      map.set(r.product_id, { nickname: nick, user_id: r.app_user_id });
    }
    const likeCount = new Map<string, number>();
    const myLikes = new Set<string>();
    const me = data?.appUserId ?? null;
    for (const l of likes ?? []) {
      likeCount.set(l.product_id, (likeCount.get(l.product_id) ?? 0) + 1);
      if (me && l.app_user_id === me) myLikes.add(l.product_id);
    }
    return (products ?? []).map((p) => ({
      ...p,
      reserved_by: map.get(p.id)?.nickname ?? null,
      reserved_by_id: map.get(p.id)?.user_id ?? null,
      likes_count: likeCount.get(p.id) ?? 0,
      liked_by_me: myLikes.has(p.id),
    })) as Product[];
  });

// User: toggle reservation for a product (global). Requires app_user_id.
export const toggleReservation = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ productId: z.string().uuid(), appUserId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // verify app user exists
    const { data: user } = await supabaseAdmin
      .from("app_users")
      .select("id")
      .eq("id", data.appUserId)
      .maybeSingle();
    if (!user) throw new Error("Usuario no encontrado");

    const { data: existing } = await supabaseAdmin
      .from("cart_reservations")
      .select("id, app_user_id")
      .eq("product_id", data.productId)
      .maybeSingle();

    if (existing) {
      if (existing.app_user_id !== data.appUserId) {
        throw new Error("Este producto ya fue reservado por otro usuario.");
      }
      const { error } = await supabaseAdmin
        .from("cart_reservations")
        .delete()
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      // Also remove their like
      await supabaseAdmin
        .from("product_likes")
        .delete()
        .eq("product_id", data.productId)
        .eq("app_user_id", data.appUserId);
      return { reserved: false };
    }
    const { error } = await supabaseAdmin
      .from("cart_reservations")
      .insert({ product_id: data.productId, app_user_id: data.appUserId });
    if (error) throw new Error(error.message);
    // Also add their like (ignore conflict if already liked)
    await supabaseAdmin
      .from("product_likes")
      .upsert(
        { product_id: data.productId, app_user_id: data.appUserId },
        { onConflict: "product_id,app_user_id" },
      );
    return { reserved: true };
  });

// User: toggle a heart (like) on a product. Independent of reservation.
export const toggleLike = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ productId: z.string().uuid(), appUserId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("product_likes")
      .select("id")
      .eq("product_id", data.productId)
      .eq("app_user_id", data.appUserId)
      .maybeSingle();
    if (existing) {
      const { error } = await supabaseAdmin
        .from("product_likes")
        .delete()
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
      return { liked: false };
    }
    const { error } = await supabaseAdmin
      .from("product_likes")
      .insert({ product_id: data.productId, app_user_id: data.appUserId });
    if (error) throw new Error(error.message);
    return { liked: true };
  });

// User: list my reserved products
export const listMyCart = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ appUserId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("cart_reservations")
      .select("products(*)")
      .eq("app_user_id", data.appUserId);
    if (error) throw new Error(error.message);
    return (rows ?? [])
      .map((r) => (r as unknown as { products: Product | null }).products)
      .filter(Boolean) as Product[];
  });

// User: send suggestion
export const sendSuggestion = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        appUserId: z.string().uuid().nullable(),
        nickname: z.string().nullable(),
        message: z.string().min(2).max(2000),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("suggestions").insert({
      app_user_id: data.appUserId,
      nickname: data.nickname,
      message: data.message,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Admin: create product
const productInput = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).default(""),
  image_url: z.string().max(2000).default(""),
});

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("No autorizado: solo administradores");
}

export const adminCreateProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => productInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("products")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const adminUpdateProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    productInput.extend({ id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { error } = await supabaseAdmin.from("products").update(rest).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [users, products, reservations, suggestions] = await Promise.all([
      supabaseAdmin.from("app_users").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("products").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("cart_reservations").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("suggestions")
        .select("id, nickname, message, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    return {
      userCount: users.count ?? 0,
      productCount: products.count ?? 0,
      reservedCount: reservations.count ?? 0,
      suggestions: suggestions.data ?? [],
    };
  });

export const adminCheckRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: !!data };
  });

// Self-promote admin: only the authorized email can claim admin role.
const ALLOWED_ADMIN_EMAIL = "angelobrochon00@gmail.com";

export const claimFirstAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = (context.claims.email as string | undefined)?.toLowerCase();
    if (email !== ALLOWED_ADMIN_EMAIL) {
      throw new Error("Este correo no está autorizado como administrador.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: context.userId, role: "admin" },
        { onConflict: "user_id,role" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });
