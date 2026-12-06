
"use client";

import { Trophy, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";

import { useAdmin } from "@/providers/admin-provider";

export function WelcomeBanner() {
  const { admin, isNationalAdmin } = useAdmin();

  return (
    <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-[#064E3B] to-[#00843D] p-6 text-white sm:p-8">

      <div className="pointer-events-none absolute -right-20 -top-40 size-96 rounded-full border border-white/10" />

      <div className="pointer-events-none absolute -bottom-40 right-20 size-80 rounded-full border border-white/10" />

      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 flex items-center justify-between gap-5"
      >
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs">
            <ShieldCheck className="size-3.5" />

            {isNationalAdmin
              ? "National Administration"
              : `${admin.stateName} Administration`}
          </div>

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {admin.fullName}
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-100/80">
            {isNationalAdmin
              ? "Monitor school athlete registration, biometric enrolment and verification across all 36 states and the Federal Capital Territory."
              : `Manage participant registration, school records and eligibility verification within ${admin.stateName}.`}
          </p>

          <p className="mt-5 text-xs font-medium uppercase tracking-widest text-emerald-200">
            National Principal Cup · 2027
          </p>
        </div>

        <div className="hidden size-28 shrink-0 items-center justify-center rounded-3xl border border-white/15 bg-white/10 md:flex">
          <Trophy className="size-16 text-[#D4AF37]" />
        </div>
      </motion.div>
    </div>
  );
}
