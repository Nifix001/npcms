import Link from "next/link";

import {
  UserPlus,
} from "lucide-react";

import {
  getAdministratorManagementAccess,
} from "@/features/administrators/services/administrator-management-authorization.service";


const page = async () => {
  const access =
  await getAdministratorManagementAccess();

  return (
    <>
      {access.canManageStateAdministrators && (
        <Link
          href="/administrators/invite"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <UserPlus className="size-4" />

          Invite Administrator
        </Link>
      )}
    </>
  );
};

export default page