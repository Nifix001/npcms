"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

import {
  schoolDatabaseSchema,
} from "../schemas/school-database.schema";

const schoolFiltersSchema = z.object({
  stateId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]).default("all"),

  schoolType: z.enum([
    "all",
    "PUBLIC",
    "PRIVATE",
  ]).default("all"),

  search: z.string().trim().max(100).default(""),

  page: z.number().int().min(1).default(1),

  pageSize: z.number().int().min(1).max(100).default(10),
});

export async function getSchoolsAction(input: unknown) {
  await requireAdmin();

  const filters = schoolFiltersSchema.parse(input);
  const supabase = await createClient();

  let query = supabase
    .from("schools")
    .select("*", { count: "exact" })
    .is("deleted_at", null);

  if (filters.stateId !== "all") {
    await requireStateAccess(filters.stateId);

    query = query.eq("state_id", filters.stateId);
  }

  if (filters.schoolType !== "all") {
    query = query.eq(
      "school_type",
      filters.schoolType
    );
  }

  if (filters.search) {
    const search = filters.search.replace(
      /[\\%_]/g,
      "\\$&"
    );

    query = query.ilike("name", `%${search}%`);
  }

  const from =
    (filters.page - 1) * filters.pageSize;

  const to = from + filters.pageSize - 1;

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) throwDatabaseError(error);

  return {
    data: data ?? [],
    total: count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil(
      (count ?? 0) / filters.pageSize
    ),
  };
}

export async function getSchoolAction(id: string) {
  await requireAdmin();

  const schoolId = z.string().uuid().parse(id);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("schools")
    .select("*")
    .eq("id", schoolId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  return data;
}

export async function createSchoolAction(input: unknown) {
  await requireAdmin();

  const values = schoolDatabaseSchema.parse(input);

  await requireStateAccess(values.stateId);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "register_school",
    {
      p_state_id: values.stateId,
      p_name: values.name,
      p_lga: values.lga,
      p_address: values.address,
      p_school_type: values.schoolType,
      p_principal_name: values.principalName,
      p_contact_person: values.contactPerson,
      p_phone: values.phone,
      p_email: values.email,
    }
  );

  if (error) throwDatabaseError(error);

  revalidatePath("/schools");
  revalidatePath("/states");
  revalidatePath("/dashboard");

  return data;
}

export async function updateSchoolAction(
  id: string,
  input: unknown
) {
  await requireAdmin();

  const schoolId = z.string().uuid().parse(id);
  const values = schoolDatabaseSchema.parse(input);

  const school = await getSchoolAction(schoolId);

  if (!school) {
    throw new Error("School unavailable.");
  }

  await requireStateAccess(school.state_id);

  if (values.stateId !== school.state_id) {
    throw new Error(
      "School jurisdiction cannot be changed."
    );
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("schools")
    .update({
      name: values.name,
      lga: values.lga,
      address: values.address,
      school_type: values.schoolType,
      principal_name: values.principalName,
      contact_person: values.contactPerson,
      phone: values.phone,
      email: values.email,
    })
    .eq("id", schoolId)
    .is("deleted_at", null)
    .select("*")
    .single();

  if (error) throwDatabaseError(error);

  revalidatePath("/schools");
  revalidatePath(`/schools/${schoolId}`);
  revalidatePath("/dashboard");

  return data;
}

export async function archiveSchoolAction(id: string) {
  await requireAdmin();

  const schoolId = z.string().uuid().parse(id);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("schools")
    .update({
      deleted_at: new Date().toISOString(),
    })
    .eq("id", schoolId)
    .is("deleted_at", null)
    .select("id")
    .single();

  if (error) throwDatabaseError(error);

  revalidatePath("/schools");
  revalidatePath("/states");
  revalidatePath("/dashboard");

  return data;
}