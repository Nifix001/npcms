"use client";

import { useId } from "react";

import {
  formatIdCardSports,
  formatIdCardValidUntil,
  getIdCardNameFontSize,
  getIdCardSchoolFontSize,
} from "../utils/id-card-formatters";

import type {
  IdCardRenderData,
} from "../types/id-card-render.types";

import {
  DEFAULT_BRANDING_SETTINGS,
} from "@/features/settings/types/branding-settings.types";

interface IdCardFrontProps {
  data: IdCardRenderData;
}

export function IdCardFront({
  data,
}: IdCardFrontProps) {
  const clipId = useId();

  const sports =
    formatIdCardSports(data.sports);

  const nameFontSize =
    getIdCardNameFontSize(
      data.participantName
    );

  const schoolFontSize =
    getIdCardSchoolFontSize(
      data.schoolName
    );

  const branding =
    data.branding ?? DEFAULT_BRANDING_SETTINGS;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 856 539.8"
      className="block h-auto w-full"
      role="img"
      aria-label={`Official NPCMS ID card for ${data.participantName}`}
      fontFamily="Arial, Helvetica, sans-serif"
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x="30"
            y="146"
            width="204"
            height="252"
            rx="8"
          />
        </clipPath>
      </defs>

      {/* Card background */}
      <rect
        width="856"
        height="539.8"
        fill="#ffffff"
      />

      {/* Championship header */}
      <rect
        width="856"
        height="118"
        fill="#14532d"
      />

      <path
        d="M630 0 H856 V118 H560 Z"
        fill="#166534"
      />

      {/* Temporary championship monogram */}
      <circle
        cx="58"
        cy="58"
        r="34"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
      />

      <text
        x="58"
        y="64"
        textAnchor="middle"
        fontSize="17"
        fontWeight="700"
        fill="#ffffff"
      >
        NPC
      </text>

      <text
        x="108"
        y="48"
        fontSize="28"
        fontWeight="700"
        fill="#ffffff"
      >
        NATIONAL PRINCIPAL CUP
      </text>

      <text
        x="108"
        y="78"
        fontSize="17"
        letterSpacing="0.7"
        fill="#dcfce7"
      >
        OFFICIAL PARTICIPANT IDENTIFICATION
      </text>

      <text
        x="824"
        y="49"
        textAnchor="end"
        fontSize="34"
        fontWeight="700"
        fill="#ffffff"
      >
        {data.editionYear}
      </text>

      {/* Passport photograph */}
      <rect
        x="30"
        y="146"
        width="204"
        height="252"
        rx="8"
        fill="#f1f5f9"
        stroke="#cbd5e1"
        strokeWidth="2"
      />

      <image
        href={data.passportDataUrl}
        x="30"
        y="146"
        width="204"
        height="252"
        preserveAspectRatio="xMidYMid meet"
        clipPath={`url(#${clipId})`}
      />

      {/* Participant name */}
      <text
        x="260"
        y="166"
        fontSize="16"
        fill="#64748b"
      >
        PARTICIPANT NAME
      </text>

      <foreignObject
        x="260"
        y="178"
        width="560"
        height="62"
      >
        <div
          style={{
            fontSize: nameFontSize * 2,
            lineHeight: 1.1,
            fontWeight: 700,
            color: "#0f172a",
            overflowWrap: "anywhere",
            overflow: "hidden",
            maxHeight: "62px",
          }}
        >
          {data.participantName}
        </div>
      </foreignObject>

      {/* Registration number */}
      <text
        x="260"
        y="255"
        fontSize="16"
        fill="#64748b"
      >
        REGISTRATION ID
      </text>

      <foreignObject
        x="260"
        y="265"
        width="390"
        height="44"
      >
        <div
          style={{
            fontSize: 21,
            lineHeight: 1.05,
            fontWeight: 700,
            color: "#0f172a",
            overflowWrap: "anywhere",
            overflow: "hidden",
            maxHeight: "44px",
          }}
        >
          {data.registrationId}
        </div>
      </foreignObject>

      {/* School */}
      <text
        x="260"
        y="325"
        fontSize="16"
        fill="#64748b"
      >
        SCHOOL
      </text>

      <foreignObject
        x="260"
        y="337"
        width="390"
        height="54"
      >
        <div
          style={{
            fontSize: schoolFontSize * 2,
            lineHeight: 1.1,
            color: "#0f172a",
            overflowWrap: "anywhere",
            overflow: "hidden",
            maxHeight: "54px",
          }}
        >
          {data.schoolName}
        </div>
      </foreignObject>

      {/* State */}
      <text
        x="260"
        y="405"
        fontSize="15"
        fill="#64748b"
      >
        STATE
      </text>

      <text
        x="260"
        y="429"
        fontSize="21"
        fontWeight="600"
        fill="#0f172a"
      >
        {data.stateName}
      </text>

      {/* Secure QR code */}
      <rect
        x="664"
        y="244"
        width="162"
        height="162"
        rx="4"
        fill="#ffffff"
      />

      <image
        href={data.qrCodeDataUrl}
        x="664"
        y="244"
        width="162"
        height="162"
        preserveAspectRatio="xMidYMid meet"
      />

      <text
        x="745"
        y="426"
        textAnchor="middle"
        fontSize="13"
        fill="#475569"
      >
        SCAN TO VERIFY
      </text>

      {/* Verification badge */}
      <rect
        x="30"
        y="414"
        width="204"
        height="36"
        rx="6"
        fill="#dcfce7"
      />

      <text
        x="132"
        y="438"
        textAnchor="middle"
        fontSize="17"
        fontWeight="700"
        fill="#166534"
      >
        VERIFIED
      </text>

      {/* Sports */}
      <foreignObject
        x="260"
        y="441"
        width="560"
        height="30"
      >
        <div
          style={{
            fontSize: 16,
            lineHeight: 1.1,
            color: "#334155",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {sports}
        </div>
      </foreignObject>

      {/* Footer */}
      <rect
        y="478"
        width="856"
        height="61.8"
        fill="#14532d"
      />

      <text
        x="30"
        y="502"
        fontSize="16"
        fontWeight="600"
        fill="#ffffff"
      >
        {data.cardNumber}
      </text>

      <text
        x="30"
        y="524"
        fontSize="15"
        fill="#dcfce7"
      >
        Valid until{" "}
        {formatIdCardValidUntil(
          data.expiresAt
        )}
      </text>

      <text
        x="826"
        y="512"
        textAnchor="end"
        fontSize="16"
        fill="#ffffff"
      >
        NPCMS
      </text>
    </svg>
  );
}