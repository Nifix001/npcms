import {
  beforeAll,
  afterAll,
  describe,
  expect,
  it,
} from "vitest";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import {
  loadEnvConfig,
} from "@next/env";

import {
  randomUUID,
} from "node:crypto";

import type {
  Database,
} from "@/types/database.types";

loadEnvConfig(process.cwd());

const enabled =
  process.env.NPCMS_RUN_EXPORT_INTEGRATION_TESTS
    === "true";

const integrationDescribe =
  enabled ? describe : describe.skip;

type TestClient =
  SupabaseClient<Database>;

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Missing test environment variable: ${name}`
    );
  }

  return value;
}

function createTestClient(): TestClient {
  return createClient<Database>(
    requiredEnv(
      "NPCMS_EXPORT_TEST_SUPABASE_URL"
    ),

    requiredEnv(
      "NPCMS_EXPORT_TEST_SUPABASE_KEY"
    ),

    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}

async function authenticate(
  client: TestClient,
  emailVariable: string,
  passwordVariable: string
) {
  const { data, error } =
    await client.auth.signInWithPassword({
      email: requiredEnv(emailVariable),

      password:
        requiredEnv(passwordVariable),
    });

  if (error || !data.user) {
    throw new Error(
      `Unable to authenticate ${emailVariable}`
    );
  }

  return data.user.id;
}

integrationDescribe(
  "Export Centre authenticated security",
  () => {
    let adminA: TestClient;
    let adminB: TestClient;
    let national: TestClient;
    let anonymous: TestClient;

    let adminAId: string;
    let adminBId: string;
    let nationalId: string;

    let stateAId: string;
    let stateBId: string;
    let editionId: string;

    let ownedJobId: string;

    const createdJobs: Array<{
      client: TestClient;
      id: string;
    }> = [];

    function createJob(
      client: TestClient,
      stateId: string | null,
      requestId = randomUUID()
    ) {
      return client.rpc(
        "create_export_job",
        {
          p_request_id: requestId,
          p_edition_id: editionId,
          p_state_id: stateId as string,
          p_report_type: "PARTICIPANTS",
          p_file_format: "XLSX",
          p_filters: {},
        }
      );
    }

    beforeAll(async () => {
      adminA = createTestClient();
      adminB = createTestClient();
      national = createTestClient();
      anonymous = createTestClient();

      stateAId = requiredEnv(
        "NPCMS_EXPORT_TEST_STATE_A_ID"
      );

      stateBId = requiredEnv(
        "NPCMS_EXPORT_TEST_STATE_B_ID"
      );

      editionId = requiredEnv(
        "NPCMS_EXPORT_TEST_EDITION_ID"
      );

      expect(stateAId).not.toBe(stateBId);

      [
        adminAId,
        adminBId,
        nationalId,
      ] = await Promise.all([
        authenticate(
          adminA,
          "NPCMS_EXPORT_TEST_ADMIN_A_EMAIL",
          "NPCMS_EXPORT_TEST_ADMIN_A_PASSWORD"
        ),

        authenticate(
          adminB,
          "NPCMS_EXPORT_TEST_ADMIN_B_EMAIL",
          "NPCMS_EXPORT_TEST_ADMIN_B_PASSWORD"
        ),

        authenticate(
          national,
          "NPCMS_EXPORT_TEST_NATIONAL_EMAIL",
          "NPCMS_EXPORT_TEST_NATIONAL_PASSWORD"
        ),
      ]);

      expect(
        new Set([
          adminAId,
          adminBId,
          nationalId,
        ]).size
      ).toBe(3);

      const { data, error } =
        await createJob(
          adminA,
          stateAId
        );

      if (data?.id) {
        createdJobs.push({
          client: adminA,
          id: data.id,
        });
      }

      expect(error).toBeNull();
      expect(data?.id).toBeTruthy();

      ownedJobId = data!.id;
    }, 60000);

    afterAll(async () => {
      for (const job of createdJobs) {
        const { error } =
          await job.client.rpc(
            "cancel_export_job",
            {
              p_job_id: job.id,
            }
          );

        if (error) {
          console.warn(
            `Test job cleanup requires review: ${job.id}`
          );
        }
      }

      await Promise.allSettled(
        [
          adminA,
          adminB,
          national,
        ]
          .filter(Boolean)
          .map((client) =>
            client.auth.signOut()
          )
      );
    }, 60000);

    it("allows an administrator to view their own export job", async () => {
      const { data, error } =
        await adminA
          .from("export_jobs")
          .select("id, created_by, state_id")
          .eq("id", ownedJobId)
          .single();

      expect(error).toBeNull();

      expect(data?.created_by)
        .toBe(adminAId);

      expect(data?.state_id)
        .toBe(stateAId);
    });

    it("prevents another state administrator from viewing the job", async () => {
      const { data, error } =
        await adminB
          .from("export_jobs")
          .select("id")
          .eq("id", ownedJobId);

      expect(error).toBeNull();
      expect(data).toEqual([]);
    });

    it("prevents national administrators from viewing another administrator's private export job", async () => {
      const { data, error } =
        await national
          .from("export_jobs")
          .select("id")
          .eq("id", ownedJobId);

      expect(error).toBeNull();
      expect(data).toEqual([]);
    });

    it("prevents anonymous export job access", async () => {
      const { data, error } =
        await anonymous
          .from("export_jobs")
          .select("id")
          .eq("id", ownedJobId);

      expect(
        Boolean(error) ||
        (data?.length ?? 0) === 0
      ).toBe(true);
    });

    it("prevents cross-state export creation", async () => {
      const { data, error } =
        await createJob(
          adminA,
          stateBId
        );

      if (data?.id) {
        createdJobs.push({
          client: adminA,
          id: data.id,
        });
      }

      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });

    it("prevents state administrators from creating national exports", async () => {
      const { data, error } =
        await createJob(
          adminA,
          null
        );

      if (data?.id) {
        createdJobs.push({
          client: adminA,
          id: data.id,
        });
      }

      expect(error).not.toBeNull();
      expect(data).toBeNull();
    });

    it("allows national administrators to create nationally scoped jobs", async () => {
      const { data, error } =
        await createJob(
          national,
          null
        );

      if (data?.id) {
        createdJobs.push({
          client: national,
          id: data.id,
        });
      }

      expect(error).toBeNull();
      expect(data?.state_id).toBeNull();

      expect(data?.created_by)
        .toBe(nationalId);
    });

    it("prevents unauthorized job cancellation", async () => {
      const { error } =
        await adminB.rpc(
          "cancel_export_job",
          {
            p_job_id: ownedJobId,
          }
        );

      expect(error).not.toBeNull();
    });

    it("prevents direct job status manipulation", async () => {
      const { error } =
        await adminA
          .from("export_jobs")
          .update({
            status: "COMPLETED",
          })
          .eq("id", ownedJobId);

      expect(error).not.toBeNull();
    });

    it("prevents direct job deletion", async () => {
      const { error } =
        await adminA
          .from("export_jobs")
          .delete()
          .eq("id", ownedJobId);

      expect(error).not.toBeNull();
    });

    it("prevents authenticated clients from claiming jobs directly", async () => {
      const { error } =
        await adminA.rpc(
          "claim_export_job",
          {
            p_job_id: ownedJobId,
            p_actor_id: adminAId,
            p_options: {},
          }
        );

      expect(error).not.toBeNull();
    });

    it("prevents authenticated clients from completing jobs directly", async () => {
      const { error } =
        await adminA.rpc(
          "complete_export_job",
          {
            p_job_id: ownedJobId,
            p_actor_id: adminAId,
            p_generation_token: randomUUID(),
            p_file_name: "test.xlsx",

            p_storage_path:
              `${adminAId}/${ownedJobId}/report.xlsx`,

            p_file_size: 100,
            p_total_records: 1,
          }
        );

      expect(error).not.toBeNull();
    });

    it("prevents authenticated clients from failing jobs directly", async () => {
      const { error } =
        await adminA.rpc(
          "fail_export_job",
          {
            p_job_id: ownedJobId,
            p_actor_id: adminAId,
            p_generation_token: randomUUID(),
          }
        );

      expect(error).not.toBeNull();
    });

    it("prevents authenticated clients from expiring jobs globally", async () => {
      const { error } =
        await adminA.rpc(
          "expire_export_jobs"
        );

      expect(error).not.toBeNull();
    });

    it("prevents direct download event manipulation", async () => {
      const { error } =
        await adminA.rpc(
          "record_export_download",
          {
            p_job_id: ownedJobId,
            p_actor_id: adminAId,
          }
        );

      expect(error).not.toBeNull();
    });

    it("returns the same job for duplicate request identifiers", async () => {
      const requestId = randomUUID();

      const results =
        await Promise.all([
          createJob(
            adminA,
            stateAId,
            requestId
          ),

          createJob(
            adminA,
            stateAId,
            requestId
          ),
        ]);

      for (const result of results) {
        if (
          result.data?.id &&
          !createdJobs.some(
            (job) =>
              job.id === result.data.id
          )
        ) {
          createdJobs.push({
            client: adminA,
            id: result.data.id,
          });
        }
      }

      expect(results[0].error).toBeNull();
      expect(results[1].error).toBeNull();

      expect(results[0].data?.id)
        .toBeTruthy();

      expect(results[0].data?.id)
        .toBe(results[1].data?.id);
    });

    it("rejects unsupported database filter fields", async () => {
      const { data, error } =
        await adminA.rpc(
          "create_export_job",
          {
            p_request_id: randomUUID(),
            p_edition_id: editionId,
            p_state_id: stateAId,
            p_report_type: "PARTICIPANTS",
            p_file_format: "XLSX",

            p_filters: {
              includeFullNin: true,
            },
          }
        );

      if (data?.id) {
        createdJobs.push({
          client: adminA,
          id: data.id,
        });
      }

      expect(error).not.toBeNull();
    });

    it("allows an owner to cancel their pending export", async () => {
      const { data, error } =
        await adminA.rpc(
          "cancel_export_job",
          {
            p_job_id: ownedJobId,
          }
        );

      expect(error).toBeNull();

      expect(data?.status)
        .toBe("CANCELLED");
    });
  }
);