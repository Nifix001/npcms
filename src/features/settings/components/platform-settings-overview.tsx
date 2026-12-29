import {

  Settings2,

  ShieldCheck,

  LockKeyhole,

  Globe,

  Building2,

  Mail,

  Phone,

  History,

} from "lucide-react";

import {

  formatPlatformSettingsTimestamp,

} from "../utils/platform-settings.utils";

import type {

  GeneralPlatformSettingsRecord,

} from "../types/platform-settings.types";


interface PlatformSettingsOverviewProps {

  record: GeneralPlatformSettingsRecord;

}


export function PlatformSettingsOverview({

  record,

}: PlatformSettingsOverviewProps) {

  const { settings } = record;

  const fields = [

    {

      label: "Platform name",

      value: settings.platformName,

      icon: Settings2,

    },

    {

      label: "Platform abbreviation",

      value: settings.platformShortName,

      icon: Settings2,

    },

    {

      label: "Organization name",

      value: settings.organizationName,

      icon: Building2,

    },

    {

      label: "Support email",

      value: settings.supportEmail,

      icon: Mail,

    },

    {

      label: "Support phone number",

      value: settings.supportPhone,

      icon: Phone,

    },

    {

      label: "Platform timezone",

      value: settings.timezone,

      icon: Globe,

    },

    {

      label: "Platform locale",

      value: settings.locale === "en-NG"

        ? "English (Nigeria)"

        : settings.locale,

      icon: Globe,

    },

  ];


  return (

    <section className="space-y-6 rounded-xl border bg-card p-5 sm:p-6">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex items-start gap-3">

          <div className="rounded-lg bg-primary/10 p-3 text-primary">

            <Settings2 className="size-5" />

          </div>

          <div>

            <h2 className="text-lg font-semibold">

              General configuration

            </h2>

            <p className="mt-1 text-sm text-muted-foreground">

              Platform identity, contact information
              and regional settings.

            </p>

          </div>

        </div>

        <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium">

          Version {record.version}

        </span>

      </div>


      <dl className="grid gap-4 md:grid-cols-2">

        {fields.map((field) => {

          const Icon = field.icon;

          return (

            <div

              key={field.label}

              className="space-y-2 rounded-lg border p-4"

            >

              <dt className="flex items-center gap-2 text-sm text-muted-foreground">

                <Icon className="size-4 shrink-0" />

                {field.label}

              </dt>

              <dd className="wrap-break-word text-sm font-medium">

                {field.value ?? "Not configured"}

              </dd>

            </div>

          );

        })}

      </dl>


      <div className="flex items-center gap-2 text-xs text-muted-foreground">

        <History className="size-4 shrink-0" />

        Last updated:{" "}

        {formatPlatformSettingsTimestamp(
          record.updatedAt
        )} WAT

      </div>


      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">

        {record.canManage ? (

          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

        ) : (

          <LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted-foreground" />

        )}

        <div className="space-y-1">

          <p className="text-sm font-medium">

            {record.canManage

              ? "Platform management access"

              : "Read-only access"}

          </p>

          <p className="text-xs leading-relaxed text-muted-foreground">

            {record.canManage

              ? "Your account is authorized to manage platform-wide configuration. The editable settings form will be available in the next implementation."

              : "You can view the current platform configuration. Only super administrators can modify platform-wide settings."}

          </p>

        </div>

      </div>

    </section>

  );

}