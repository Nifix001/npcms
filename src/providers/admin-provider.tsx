// "use client";

// import {
//   createContext,
//   useContext,
//   type ReactNode,
// } from "react";

// import { useEffect } from "react";
// import { useNPCMSStore } from "@/stores/npcms-store";

// import type { AdminProfile } from "@/types/auth.types";

// interface AdminContextValue {
//   admin: AdminProfile;
//   isNationalAdmin: boolean;
//   isStateAdmin: boolean;
//   isSuperAdmin: boolean;
// }

// const AdminContext =
//   createContext<AdminContextValue | null>(null);

// interface AdminProviderProps {
//   children: ReactNode;
//   admin: AdminProfile;
// }

// export function AdminProvider({
//   children,
//   admin,
// }: AdminProviderProps) {
  
//   useEffect(() => {
//   void useNPCMSStore.persist.rehydrate();
// }, []);

//   return (
//     <AdminContext.Provider
//       value={{
//         admin,
//         isNationalAdmin:
//           admin.role === "NATIONAL_ADMIN" ||
//           admin.role === "SUPER_ADMIN",

//         isStateAdmin:
//           admin.role === "STATE_ADMIN",

//         isSuperAdmin:
//           admin.role === "SUPER_ADMIN",
//       }}
//     >
//       {children}
//     </AdminContext.Provider>
//   );
// }

// export function useAdmin() {
//   const context = useContext(AdminContext);

//   if (!context) {
//     throw new Error(
//       "useAdmin must be used within an AdminProvider"
//     );
//   }

//   return context;
// }



"use client";

import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from "react";

import type {
  AdminProfile,
} from "@/types/auth.types";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

interface AdminContextValue {
  admin: AdminProfile;

  isSuperAdmin: boolean;
  isNationalAdmin: boolean;
  isStateAdmin: boolean;
}

const AdminContext =
  createContext<AdminContextValue | null>(
    null
  );

interface AdminProviderProps {
  admin: AdminProfile;
  children: ReactNode;
}

export function AdminProvider({
  admin,
  children,
}: AdminProviderProps) {
  useEffect(() => {
    if (
      process.env.NODE_ENV ===
      "development"
    ) {
      void useNPCMSStore.persist.rehydrate();
    }
  }, []);

  const isSuperAdmin =
    admin.role === "SUPER_ADMIN";

  const isNationalAdmin =
    admin.role === "NATIONAL_ADMIN" ||
    isSuperAdmin;

  const isStateAdmin =
    admin.role === "STATE_ADMIN";

  return (
    <AdminContext.Provider
      value={{
        admin,
        isSuperAdmin,
        isNationalAdmin,
        isStateAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);

  if (!context) {
    throw new Error(
      "useAdmin must be used within AdminProvider."
    );
  }

  return context;
}
