
import assert from "node:assert/strict";

import {
  createClient,
} from "@supabase/supabase-js";

function env(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}`
    );
  }

  return value;
}

const url = env("NEXT_PUBLIC_SUPABASE_URL");

const key = env(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
);

function newClient() {
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

const accounts = [
  {
    name: "Super Administrator",
    prefix: "TEST_SUPER",
    role: "SUPER_ADMIN",
    expectedStates: 37,
    stateCode: null,
  },
  {
    name: "National Administrator",
    prefix: "TEST_NATIONAL",
    role: "NATIONAL_ADMIN",
    expectedStates: 37,
    stateCode: null,
  },
  {
    name: "Ondo Administrator",
    prefix: "TEST_ONDO",
    role: "STATE_ADMIN",
    expectedStates: 1,
    stateCode: "ON",
  },
  {
    name: "Lagos Administrator",
    prefix: "TEST_LAGOS",
    role: "STATE_ADMIN",
    expectedStates: 1,
    stateCode: "LA",
  },
];

async function testAccount(account) {
  const client = newClient();

  console.log(`\nTesting ${account.name}`);

  const { data: auth, error: authError } =
    await client.auth.signInWithPassword({
      email: env(`${account.prefix}_EMAIL`),
      password: env(`${account.prefix}_PASSWORD`),
    });

  if (authError || !auth.user) {
    throw new Error(
      `${account.name}: Authentication failed.`
    );
  }

  try {
    const {
      data: membership,
      error: membershipError,
    } = await client
      .from("admin_memberships")
      .select("role, state_id, is_active")
      .eq("user_id", auth.user.id)
      .single();

    assert.ifError(membershipError);

    assert.equal(
      membership.role,
      account.role
    );

    assert.equal(
      membership.is_active,
      true
    );

    console.log("PASS: Correct administrator role");

    const {
      data: states,
      error: statesError,
    } = await client
      .from("states")
      .select("id, code, name");

    assert.ifError(statesError);

    assert.equal(
      states.length,
      account.expectedStates
    );

    console.log("PASS: Correct state visibility");

    if (account.stateCode) {
      assert.equal(
        states[0].code,
        account.stateCode
      );

      const otherCode =
        account.stateCode === "ON"
          ? "LA"
          : "ON";

      const {
        data: otherStates,
        error: otherStatesError,
      } = await client
        .from("states")
        .select("id, code")
        .eq("code", otherCode);

      assert.ifError(otherStatesError);

      assert.equal(otherStates.length, 0);

      console.log(
        "PASS: Cross-state records hidden"
      );

      const {
        data: memberships,
        error: allMembershipsError,
      } = await client
        .from("admin_memberships")
        .select("user_id, role");

      assert.ifError(allMembershipsError);

      assert.equal(memberships.length, 1);

      assert.equal(
        memberships[0].user_id,
        auth.user.id
      );

      console.log(
        "PASS: Other administrator memberships hidden"
      );
    }

    // Attempt a harmless same-value update.
    // Foundational tables should be read-only.
    const { error: updateError } =
      await client
        .from("admin_memberships")
        .update({
          role: account.role,
        })
        .eq("user_id", auth.user.id);

    assert.equal(
      updateError?.code,
      "42501",
      "Membership updates must be denied."
    );

    console.log(
      "PASS: Direct membership modification denied"
    );

    // Test write protection on the states table.
    const { error: stateUpdateError } =
      await client
        .from("states")
        .update({
          name: states[0].name,
        })
        .eq("id", states[0].id);

    assert.equal(
      stateUpdateError?.code,
      "42501",
      "Direct state updates must be denied."
    );

    console.log(
      "PASS: Direct state modification denied"
    );
  } finally {
    await client.auth.signOut({
      scope: "local",
    });
  }
}

async function testAnonymousAccess() {
  const client = newClient();

  const tables = [
    "states",
    "profiles",
    "admin_memberships",
    "championship_editions",
  ];

  console.log("\nTesting anonymous access");

  for (const table of tables) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .limit(1);

    assert.ok(
      error?.code === "42501" ||
      (!error && Array.isArray(data) && data.length === 0),
      `Anonymous access must be denied for ${table}`
    );

    console.log(
      `PASS: Anonymous access denied for ${table}`
    );
  }
}

async function main() {
  for (const account of accounts) {
    await testAccount(account);
  }

  await testAnonymousAccess();

  console.log(
    "\nAll database authorization tests passed."
  );
}

main().catch((error) => {
  console.error(
    "\nRBAC test failed:",
    error.message
  );

  process.exitCode = 1;
});
