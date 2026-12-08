"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/features/auth/services/auth.service";
import { throwDatabaseError } from "@/lib/database/database-error";

export async function getStatesAction() {
  await requireAdmin();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("states")
    .select("id, code, name, is_active")
    .eq("is_active", true)
    .order("name");

  if (error) throwDatabaseError(error);

  return data;
}