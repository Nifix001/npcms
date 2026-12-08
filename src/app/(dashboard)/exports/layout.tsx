// import type { ReactNode } from "react";

// import { notFound } from "next/navigation";

// import { PERMISSIONS } from
//   "@/features/authorization/constants/permissions";

// import { requirePermission } from
//   "@/features/authorization/services/authorization.service";

// export default async function ExportsLayout({
//   children,
// }: {
//   children: ReactNode;
// }) {
//   await requirePermission(PERMISSIONS.EXPORTS_VIEW);

//   // Temporary guard until exports are database-backed.
//   if (
//     process.env.NODE_ENV !== "development" ||
//     process.env.NPCMS_ENABLE_DEMO_DATA !== "true"
//   ) {
//     notFound();
//   }

//   return children;
// }