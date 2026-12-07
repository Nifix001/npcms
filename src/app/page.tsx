
// import { redirect } from "next/navigation";

// export default function HomePage() {
//   redirect("/login");
// }


import {
  redirect,
} from "next/navigation";

import {
  getCurrentAdmin,
} from "@/features/auth/services/auth.service";

export default async function HomePage() {
  const admin = await getCurrentAdmin();

  if (admin) {
    redirect("/dashboard");
  }

  redirect("/login");
}
