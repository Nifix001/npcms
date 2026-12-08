
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function env(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}`
    );
  }

  return value;
}

function newClient() {
  return createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

async function login(prefix) {
  const client = newClient();

  const { data, error } =
    await client.auth.signInWithPassword({
      email: env(`${prefix}_EMAIL`),
      password: env(`${prefix}_PASSWORD`),
    });

  assert.ifError(error);
  assert.ok(data.user);

  return {
    client,
    user: data.user,
  };
}

async function getState(client, code) {
  const { data, error } = await client
    .from("states")
    .select("id, code, name")
    .eq("code", code)
    .single();

  assert.ifError(error);

  return data;
}

function schoolInput(stateId, name) {
  return {
    state_id: stateId,
    name,
    lga: "Test LGA",
    address: "NPCMS Integration Test Address",
    school_type: "PUBLIC",
    principal_name: "Test Principal",
    contact_person: "Test Contact",
    phone: "08012345678",
    email: "test@example.com",
  };
}

async function createSchool(client, input) {
  const { data, error } = await client
    .from("schools")
    .insert(input)
    .select("*")
    .single();

  assert.ifError(error);

  return data;
}

async function archiveSchool(client, id) {
  const { data, error } = await client
    .from("schools")
    .update({
      deleted_at: new Date().toISOString(),
    })
    .eq("id", id)
    .is("deleted_at", null)
    .select("id, deleted_at, deleted_by");

  assert.ifError(error);
  assert.equal(data.length, 1);
  assert.ok(data[0].deleted_at);

  return data[0];
}

async function main() {
  const suffix = randomUUID();

  const sessions = [];
  const createdSchools = [];

  try {
    const ondo = await login("TEST_ONDO");
    sessions.push(ondo);

    const lagos = await login("TEST_LAGOS");
    sessions.push(lagos);

    const national = await login("TEST_NATIONAL");
    sessions.push(national);

    const superAdmin = await login("TEST_SUPER");
    sessions.push(superAdmin);

    const ondoState = await getState(
      national.client,
      "ON"
    );

    const lagosState = await getState(
      national.client,
      "LA"
    );

    console.log("\nTesting school registration");

    const ondoInput = schoolInput(
      ondoState.id,
      `NPCMS TEST ONDO ${suffix}`
    );

    const ondoSchool = await createSchool(
      ondo.client,
      ondoInput
    );

    createdSchools.push({
      client: ondo.client,
      id: ondoSchool.id,
      archived: false,
    });

    assert.match(
      ondoSchool.school_code,
      /^SCH-ON-\d{4,}$/
    );

    assert.equal(
      ondoSchool.created_by,
      ondo.user.id
    );

    console.log(
      "PASS: Ondo administrator registered a school"
    );

    const lagosSchool = await createSchool(
      lagos.client,
      schoolInput(
        lagosState.id,
        `NPCMS TEST LAGOS ${suffix}`
      )
    );

    createdSchools.push({
      client: lagos.client,
      id: lagosSchool.id,
      archived: false,
    });

    assert.match(
      lagosSchool.school_code,
      /^SCH-LA-\d{4,}$/
    );

    console.log(
      "PASS: Lagos administrator registered a school"
    );

    // Test national registration.

    const nationalSchool = await createSchool(
      national.client,
      schoolInput(
        ondoState.id,
        `NPCMS TEST NATIONAL ${suffix}`
      )
    );

    createdSchools.push({
      client: national.client,
      id: nationalSchool.id,
      archived: false,
    });

    assert.equal(
      nationalSchool.created_by,
      national.user.id
    );

    console.log(
      "PASS: National administrator registered a school"
    );

    // Test cross-state registration.

    const { error: crossInsertError } =
      await ondo.client
        .from("schools")
        .insert(
          schoolInput(
            lagosState.id,
            `UNAUTHORIZED SCHOOL ${suffix}`
          )
        );

    assert.equal(
      crossInsertError?.code,
      "42501"
    );

    console.log(
      "PASS: Cross-state registration denied"
    );

    // Test duplicate protection.

    const { error: duplicateError } =
      await ondo.client
        .from("schools")
        .insert({
          ...ondoInput,
          name: ondoInput.name.toLowerCase(),
        });

    assert.equal(
      duplicateError?.code,
      "23505"
    );

    console.log(
      "PASS: Case-insensitive duplicate denied"
    );

    // Test state visibility.

    const { data: ondoRows, error: ondoError } =
      await ondo.client
        .from("schools")
        .select("id, state_id")
        .in("id", [
          ondoSchool.id,
          lagosSchool.id,
        ]);

    assert.ifError(ondoError);
    assert.equal(ondoRows.length, 1);

    assert.equal(
      ondoRows[0].id,
      ondoSchool.id
    );

    console.log(
      "PASS: Ondo administrator cannot view Lagos school"
    );

    const { data: lagosRows, error: lagosError } =
      await lagos.client
        .from("schools")
        .select("id, state_id")
        .in("id", [
          ondoSchool.id,
          lagosSchool.id,
        ]);

    assert.ifError(lagosError);
    assert.equal(lagosRows.length, 1);

    assert.equal(
      lagosRows[0].id,
      lagosSchool.id
    );

    console.log(
      "PASS: Lagos administrator cannot view Ondo school"
    );

    // Test nationwide visibility.

    for (const session of [
      national,
      superAdmin,
    ]) {
      const { data, error } =
        await session.client
          .from("schools")
          .select("id")
          .in("id", [
            ondoSchool.id,
            lagosSchool.id,
            nationalSchool.id,
          ]);

      assert.ifError(error);
      assert.equal(data.length, 3);
    }

    console.log(
      "PASS: National and super administrators have nationwide visibility"
    );

    // Test authorized updates.

    const {
      data: updatedSchool,
      error: updateError,
    } = await ondo.client
      .from("schools")
      .update({
        address: "Updated Test Address",
      })
      .eq("id", ondoSchool.id)
      .select("*")
      .single();

    assert.ifError(updateError);

    assert.equal(
      updatedSchool.address,
      "Updated Test Address"
    );

    assert.equal(
      updatedSchool.updated_by,
      ondo.user.id
    );

    console.log(
      "PASS: Authorized school update succeeded"
    );

    // Test unauthorized updates.

    const {
      data: crossUpdateRows,
      error: crossUpdateError,
    } = await ondo.client
      .from("schools")
      .update({
        address: "Unauthorized Modification",
      })
      .eq("id", lagosSchool.id)
      .select("id");

    assert.ok(
      crossUpdateError?.code === "42501" ||
      (
        !crossUpdateError &&
        crossUpdateRows.length === 0
      )
    );

    const {
      data: unchangedSchool,
      error: unchangedError,
    } = await lagos.client
      .from("schools")
      .select("address")
      .eq("id", lagosSchool.id)
      .single();

    assert.ifError(unchangedError);

    assert.equal(
      unchangedSchool.address,
      "NPCMS Integration Test Address"
    );

    console.log(
      "PASS: Cross-state modification denied"
    );

    // Test immutable jurisdiction.

    const { error: stateChangeError } =
      await national.client
        .from("schools")
        .update({
          state_id: lagosState.id,
        })
        .eq("id", ondoSchool.id);

    assert.equal(
      stateChangeError?.code,
      "42501"
    );

    console.log(
      "PASS: School jurisdiction is immutable"
    );

    // Test immutable school code.

    const { error: codeChangeError } =
      await ondo.client
        .from("schools")
        .update({
          school_code: "SCH-ON-99999999",
        })
        .eq("id", ondoSchool.id);

    assert.equal(
      codeChangeError?.code,
      "42501"
    );

    console.log(
      "PASS: School code is immutable"
    );

    // Test metadata spoofing.

    const { error: metadataError } =
      await ondo.client
        .from("schools")
        .update({
          created_by: national.user.id,
        })
        .eq("id", ondoSchool.id);

    assert.equal(
      metadataError?.code,
      "42501"
    );

    console.log(
      "PASS: Administrator metadata cannot be spoofed"
    );

    // Test permanent deletion.

    const { error: deleteError } =
      await superAdmin.client
        .from("schools")
        .delete()
        .eq("id", ondoSchool.id);

    assert.equal(
      deleteError?.code,
      "42501"
    );

    console.log(
      "PASS: Permanent deletion denied"
    );

    // Test anonymous access.

    const anonymous = newClient();

    const {
      data: anonymousRows,
      error: anonymousError,
    } = await anonymous
      .from("schools")
      .select("id")
      .limit(1);

    assert.ok(
      anonymousError?.code === "42501" ||
      (
        !anonymousError &&
        anonymousRows.length === 0
      )
    );

    console.log(
      "PASS: Anonymous access denied"
    );

    // Test soft deletion.

    const archived = await archiveSchool(
      ondo.client,
      ondoSchool.id
    );

    createdSchools.find(
      (school) => school.id === ondoSchool.id
    ).archived = true;

    assert.equal(
      archived.deleted_by,
      ondo.user.id
    );

    console.log(
      "PASS: School archived successfully"
    );

    // Test archived record protection.

    const {
      data: archivedUpdateRows,
      error: archivedUpdateError,
    } = await ondo.client
      .from("schools")
      .update({
        name: "Modified Archived School",
      })
      .eq("id", ondoSchool.id)
      .select("id");

    assert.ok(
      archivedUpdateError?.code === "42501" ||
      archivedUpdateError?.code === "55000" ||
      (
        !archivedUpdateError &&
        archivedUpdateRows.length === 0
      )
    );

    console.log(
      "PASS: Archived school modification denied"
    );

    console.log(
      "\nAll school authorization tests passed."
    );

  } finally {
    console.log("\nArchiving test fixtures...");

    for (const school of createdSchools) {
      if (school.archived) continue;

      try {
        await archiveSchool(
          school.client,
          school.id
        );
      } catch (error) {
        console.error(
          `Unable to archive fixture ${school.id}:`,
          error.message
        );

        process.exitCode = 1;
      }
    }

    for (const session of sessions) {
      await session.client.auth.signOut({
        scope: "local",
      });
    }
  }
}

main().catch((error) => {
  console.error(
    "\nSchool security test failed:",
    error.message
  );

  process.exitCode = 1;
});
