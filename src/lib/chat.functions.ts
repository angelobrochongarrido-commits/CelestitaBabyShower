import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ChatMessage = {
  id: string;
  app_user_id: string;
  from_admin: boolean;
  message: string;
  read_by_recipient: boolean;
  created_at: string;
};

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("No autorizado");
}

// User: list their own messages
export const listMyChat = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ appUserId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("chat_messages")
      .select("*")
      .eq("app_user_id", data.appUserId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    // Mark admin messages as read by user
    await supabaseAdmin
      .from("chat_messages")
      .update({ read_by_recipient: true })
      .eq("app_user_id", data.appUserId)
      .eq("from_admin", true)
      .eq("read_by_recipient", false);
    return (rows ?? []) as ChatMessage[];
  });

// User: send message
export const userSendMessage = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({ appUserId: z.string().uuid(), message: z.string().min(1).max(2000) })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("chat_messages").insert({
      app_user_id: data.appUserId,
      from_admin: false,
      message: data.message,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Admin: list threads (one per user with latest message + unread count)
export const adminListThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: messages, error } = await supabaseAdmin
      .from("chat_messages")
      .select("id, app_user_id, from_admin, message, read_by_recipient, created_at, app_users(nickname)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const threads = new Map<
      string,
      { app_user_id: string; nickname: string; last_message: string; last_at: string; unread: number }
    >();
    for (const m of messages ?? []) {
      const uid = m.app_user_id as string;
      const nick =
        (m as { app_users: { nickname: string } | null }).app_users?.nickname ?? "alguien";
      if (!threads.has(uid)) {
        threads.set(uid, {
          app_user_id: uid,
          nickname: nick,
          last_message: m.message,
          last_at: m.created_at,
          unread: 0,
        });
      }
      const t = threads.get(uid)!;
      if (!m.from_admin && !m.read_by_recipient) t.unread += 1;
    }
    return Array.from(threads.values()).sort((a, b) =>
      b.last_at.localeCompare(a.last_at),
    );
  });

// Admin: list messages of a single thread
export const adminListThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ appUserId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("chat_messages")
      .select("*")
      .eq("app_user_id", data.appUserId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    // Mark user messages as read by admin
    await supabaseAdmin
      .from("chat_messages")
      .update({ read_by_recipient: true })
      .eq("app_user_id", data.appUserId)
      .eq("from_admin", false)
      .eq("read_by_recipient", false);
    const { data: appUser } = await supabaseAdmin
      .from("app_users")
      .select("nickname")
      .eq("id", data.appUserId)
      .maybeSingle();
    return { messages: (rows ?? []) as ChatMessage[], nickname: appUser?.nickname ?? "" };
  });

// Admin: send reply
export const adminSendMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({ appUserId: z.string().uuid(), message: z.string().min(1).max(2000) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("chat_messages").insert({
      app_user_id: data.appUserId,
      from_admin: true,
      message: data.message,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });