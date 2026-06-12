import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const rutSchema = z.string().regex(/^\d{7,8}[0-9kK]$/, "RUT inválido");

// Look up an existing user by RUT. Returns null if not registered.
export const lookupUserByRut = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ rut: rutSchema }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("app_users")
      .select("id, nickname, rut, tutorial_seen")
      .eq("rut", data.rut.toUpperCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row ?? null;
  });

// Check if a nickname is available (not taken).
export const checkNicknameAvailable = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ nickname: z.string().min(3).max(40) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("app_users")
      .select("id")
      .eq("nickname", data.nickname)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { available: !row };
  });

// Register a new user: { rut, nickname } -> returns the created user.
export const registerUser = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({ rut: rutSchema, nickname: z.string().min(3).max(40) })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rut = data.rut.toUpperCase();
    // If user already exists with this RUT, return them (login fallback).
    const { data: existing } = await supabaseAdmin
      .from("app_users")
      .select("id, nickname, rut, tutorial_seen")
      .eq("rut", rut)
      .maybeSingle();
    if (existing) return existing;

    const { data: created, error } = await supabaseAdmin
      .from("app_users")
      .insert({ rut, nickname: data.nickname })
      .select("id, nickname, rut, tutorial_seen")
      .single();
    if (error) {
      if (error.message.includes("nickname")) {
        throw new Error("Ese nombre ya fue elegido por otro usuario. Elige otro.");
      }
      throw new Error(error.message);
    }
    return created;
  });

// Mark a user as having seen the tutorial.
export const markTutorialSeen = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ appUserId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("app_users")
      .update({ tutorial_seen: true })
      .eq("id", data.appUserId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
