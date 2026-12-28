import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  getAdministratorManagementAccess,
} from "./administrator-management-authorization.service";

import {
  administratorDirectoryFiltersSchema,
  administratorDirectoryResponseSchema,
} from "../schemas/administrator-directory.schema";

import type {
  AdministratorDirectoryPageData,
} from "../types/administrator-directory.types";


export async function getAdministratorDirectory(
  input: unknown
): Promise<AdministratorDirectoryPageData> {

  const filters =
    administratorDirectoryFiltersSchema
      .parse(input);

  const access =
    await getAdministratorManagementAccess();

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(

    "get_administrator_directory",

    {
      p_search:
        filters.search,

      p_role:
        filters.role,

      p_state:
        filters.state,

      p_status:
        filters.status,

      p_page:
        filters.page,

      p_page_size:
        filters.pageSize,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorDirectoryResponseSchema
      .safeParse(data);

  if (!parsed.success) {

    throw new BulkManagementError(

      "Unable to validate the administrator directory response.",

      "INTERNAL_ERROR"
    );
  }

  const directory =
    parsed.data;


  // Defense in depth:
  // reject unexpected cross-state data.

  if (!access.canViewNationally) {

    const invalidAdministrator =
      directory.administrators.some(

        (administrator) =>

          administrator.role !==
            "STATE_ADMIN"

          ||

          administrator.stateId !==
            access.stateId

          ||

          administrator.canManage
      );

    const invalidState =
      directory.states.some(

        (state) =>
          state.id !== access.stateId
      );

    if (
      invalidAdministrator ||

      invalidState ||

      directory.summary.superAdmins !== 0 ||

      directory.summary.nationalAdmins !== 0
    ) {

      throw new AuthorizationError(
        "Administrator directory scope mismatch."
      );
    }

  }


  // Validate returned management capabilities.

  for (
    const administrator
    of directory.administrators
  ) {

    const expectedCanManage =

      administrator.userId !==
        access.actorId

      &&

      (

        (

          administrator.role ===
            "STATE_ADMIN"

          &&

          access.canManageStateAdministrators

        )

        ||

        (

          administrator.role ===
            "NATIONAL_ADMIN"

          &&

          access.canManageNationalAdministrators

        )

      );

    if (
      administrator.canManage !==
        expectedCanManage
    ) {

      throw new AuthorizationError(
        "Administrator management capability mismatch."
      );
    }

  }


  if (
    directory.pagination.pageSize !==
      filters.pageSize
  ) {

    throw new BulkManagementError(

      "Unexpected directory pagination.",

      "INTERNAL_ERROR"
    );
  }


  return {

    ...directory,

    access,

    filters: {

      ...filters,

      page:
        directory.pagination.page,

    },

  };

}