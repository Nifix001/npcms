
import assert from "node:assert/strict";
import {
  randomUUID,
  randomInt,
} from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function env(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing ${name}`);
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

  const { error } =
    await client.auth.signInWithPassword({
      email: env(`${prefix}_EMAIL`),
      password: env(`${prefix}_PASSWORD`),
    });

  assert.ifError(error);

  return client;
}

async function getState(client, code) {
  const { data, error } = await client
    .from("states")
    .select("id, code")
    .eq("code", code)
    .single();

  assert.ifError(error);

  return data;
}

function personalInput() {
  return {
        nin: String(
      randomInt(10_000_000_000, 99_999_999_999)
    ),
    surname: "Test Participant",
    firstName: "Daniel",
    otherNames: "",
    nickname: "",
    dateOfBirth: "2011-05-15",
    gender: "MALE",
    nationality: "Nigerian",
    placeOfBirth: "Nigeria",
    email: "",
    phone: "",
    admissionNumber: randomUUID(),
    yearAdmitted: "2023",
    hobbies: "Football",
  };
}

const sportsInput = {
  height: "165",
  weight: "55",
  shoeSize: "42",
  shirtSize: "M",
  position: "MIDFIELDER",
  jerseyNumber: "10",
};

async function main() {
  const sessions = [];
  const fixtures = [];
  const schools = [];

  try {
    const ondo = await login("TEST_ONDO");
    sessions.push(ondo);

    const lagos = await login("TEST_LAGOS");
    sessions.push(lagos);

    const national = await login("TEST_NATIONAL");
    sessions.push(national);

    const superAdmin = await login("TEST_SUPER");
    sessions.push(superAdmin);

    const ondoState = await getState(national, "ON");
    const lagosState = await getState(national, "LA");

    const { data: edition, error: editionError } =
      await national
        .from("championship_editions")
        .select("id, year")
        .eq("is_current", true)
        .single();

    assert.ifError(editionError);

    async function createSchool(stateId) {
      const { data, error } = await national.rpc(
        "register_school",
        {
          p_state_id: stateId,
          p_name: `NPCMS TEST ${randomUUID()}`,
          p_lga: "Test LGA",
          p_address: "Test school address",
          p_school_type: "PUBLIC",
        }
      );

      assert.ifError(error);

      schools.push(data.id);

      return data;
    }

    const ondoSchool =
      await createSchool(ondoState.id);

    const lagosSchool =
      await createSchool(lagosState.id);

    function registrationInput(stateId, schoolId) {
      return {
        p_edition_id: edition.id,
        p_state_id: stateId,
        p_school_id: schoolId,
        p_personal: personalInput(),
        p_sports: sportsInput,
      };
    }

    async function register(client, input) {
      const { data, error } = await client.rpc(
        "register_participant",
        input
      );

      assert.ifError(error);

      fixtures.push(data.id);

      return data;
    }

    const ondoInput = registrationInput(
      ondoState.id,
      ondoSchool.id
    );

    const participant = await register(
      ondo,
      ondoInput
    );

    assert.match(
      participant.registration_id,
      new RegExp(
        `^NPC-${edition.year}-ON-\\d{6,}$`
      )
    );

    assert.equal(
      participant.verification_status,
      "PENDING"
    );

    console.log("PASS: Participant registration");

    const { data: sports, error: sportsError } =
      await ondo
        .from("participant_sports")
        .select("*")
        .eq("participant_id", participant.id)
        .single();

    assert.ifError(sportsError);
    assert.equal(sports.jersey_number, 10);

    console.log("PASS: Sports record created");

    const lagosParticipant = await register(
      lagos,
      registrationInput(
        lagosState.id,
        lagosSchool.id
      )
    );

    // Unauthorized cross-state registration.

    const { error: crossInsertError } =
      await ondo.rpc(
        "register_participant",
        registrationInput(
          lagosState.id,
          lagosSchool.id
        )
      );

    assert.equal(crossInsertError?.code, "42501");

    console.log("PASS: Cross-state registration denied");

    // Mismatched school and state.

    const { error: mismatchError } =
      await national.rpc(
        "register_participant",
        registrationInput(
          ondoState.id,
          lagosSchool.id
        )
      );

    assert.equal(mismatchError?.code, "22023");

    console.log("PASS: School/state mismatch denied");

    // Duplicate admission number.

    const { error: duplicateError } =
      await ondo.rpc(
        "register_participant",
        ondoInput
      );

    assert.equal(duplicateError?.code, "23505");

    console.log("PASS: Duplicate registration denied");

    // Verify cross-state visibility.

    const { data: visible, error: visibleError } =
      await ondo
        .from("participants")
        .select("id")
        .in("id", [
          participant.id,
          lagosParticipant.id,
        ]);

    assert.ifError(visibleError);
    assert.equal(visible.length, 1);
    assert.equal(visible[0].id, participant.id);

    console.log("PASS: State-level record isolation");

    // National and super administrators can read both.

    for (const client of [national, superAdmin]) {
      const { data, error } = await client
        .from("participants")
        .select("id")
        .in("id", [
          participant.id,
          lagosParticipant.id,
        ]);

      assert.ifError(error);
      assert.equal(data.length, 2);
    }

    console.log("PASS: Nationwide authorized access");

    // Direct verification manipulation.

    for (const client of [
      ondo,
      national,
      superAdmin,
    ]) {
      const { error } = await client
        .from("participants")
        .update({
          verification_status: "VERIFIED",
        })
        .eq("id", participant.id);

      assert.equal(error?.code, "42501");
    }

    console.log("PASS: Direct verification denied");

    // Unauthorized sports record access.

    const { data: hiddenSports, error: hiddenError } =
      await ondo
        .from("participant_sports")
        .select("*")
        .eq("participant_id", lagosParticipant.id);

    assert.ifError(hiddenError);
    assert.equal(hiddenSports.length, 0);

    console.log("PASS: Sports record isolation");

    // Cross-state editing.

    const { error: crossUpdateError } =
      await lagos.rpc("update_participant", {
        p_participant_id: participant.id,
        p_school_id: ondoSchool.id,
        p_personal: ondoInput.p_personal,
        p_sports: sportsInput,
      });

    assert.equal(crossUpdateError?.code, "42501");

    console.log("PASS: Cross-state editing denied");

    // Authorized editing.

    const { data: updated, error: updateError } =
      await ondo.rpc("update_participant", {
        p_participant_id: participant.id,
        p_school_id: ondoSchool.id,
        p_personal: {
          ...ondoInput.p_personal,
          nickname: "Updated",
        },
        p_sports: sportsInput,
      });

    assert.ifError(updateError);
    assert.equal(updated.nickname, "Updated");
    assert.equal(
      updated.registration_id,
      participant.registration_id
    );

    console.log("PASS: Authorized editing");

    // Transaction rollback when sports data is invalid.

    const invalidInput = registrationInput(
      ondoState.id,
      ondoSchool.id
    );

    invalidInput.p_sports = {
      ...sportsInput,
      jerseyNumber: "500",
    };

    const { error: invalidError } =
      await ondo.rpc(
        "register_participant",
        invalidInput
      );

    assert.equal(invalidError?.code, "23514");

    const { data: invalidRows, error: lookupError } =
      await national
        .from("participants")
        .select("id")
        .eq("school_id", ondoSchool.id)
        .eq(
          "admission_number",
          invalidInput.p_personal.admissionNumber
        );

    assert.ifError(lookupError);
    assert.equal(invalidRows.length, 0);

    console.log("PASS: Transaction rollback");

    // Concurrent registration ID generation.

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        register(
          ondo,
          registrationInput(
            ondoState.id,
            ondoSchool.id
          )
        )
      )
    );

    assert.ok(
      results.every(
        result => result.status === "fulfilled"
      )
    );

    const ids = results.map(
      result => result.value.registration_id
    );

    assert.equal(new Set(ids).size, 10);

    console.log("PASS: Atomic concurrent registration IDs");

    // School with active participants cannot be archived.

    const { error: schoolArchiveError } =
      await national
        .from("schools")
        .update({
          deleted_at: new Date().toISOString(),
        })
        .eq("id", ondoSchool.id);

    assert.equal(schoolArchiveError?.code, "55000");

    console.log("PASS: School archive protection");

    // Unauthorized participant archiving.

    const { error: crossArchiveError } =
      await lagos.rpc("archive_participant", {
        p_participant_id: participant.id,
      });

    assert.equal(crossArchiveError?.code, "42501");

    console.log("PASS: Cross-state archive denied");

    // Authorized archiving.

    const { error: archiveError } =
      await ondo.rpc("archive_participant", {
        p_participant_id: participant.id,
      });

    assert.ifError(archiveError);

    fixtures.splice(
      fixtures.indexOf(participant.id),
      1
    );

    const { data: archived, error: archivedError } =
      await ondo
        .from("participants")
        .select("deleted_at")
        .eq("id", participant.id)
        .single();

    assert.ifError(archivedError);
    assert.ok(archived.deleted_at);

    console.log("PASS: Participant archived");

    // Anonymous access.

    const anonymous = newClient();

    const { data: anonymousRows, error: anonError } =
      await anonymous
        .from("participants")
        .select("id")
        .limit(1);

    assert.ok(
      anonError?.code === "42501" ||
      (!anonError && anonymousRows.length === 0)
    );

    console.log("PASS: Anonymous access denied");

    console.log("\nAll participant security tests passed.");

  } finally {
    const national = sessions[2];

    if (national) {
      for (const id of fixtures) {
        const { error } = await national.rpc(
          "archive_participant",
          {
            p_participant_id: id,
          }
        );

        if (error) {
          console.error("Fixture cleanup failed:", error.code);
          process.exitCode = 1;
        }
      }

      for (const id of schools) {
        const { error } = await national
          .from("schools")
          .update({
            deleted_at: new Date().toISOString(),
          })
          .eq("id", id)
          .is("deleted_at", null);

        if (error) {
          console.error("School cleanup failed:", error.code);
          process.exitCode = 1;
        }
      }
    }

    for (const client of sessions) {
      await client.auth.signOut({
        scope: "local",
      });
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
