"use client";

import {
  formatIdCardDate,
  formatIdCardValidUntil,
  formatIdCardVersion,
} from "../utils/id-card-formatters";

import type {
  IdCardRenderData,
} from "../types/id-card-render.types";

import {
  DEFAULT_BRANDING_SETTINGS,
} from "@/features/settings/types/branding-settings.types";

interface IdCardBackProps {
  data: IdCardRenderData;
}

const CARD_CONDITIONS = [
  "This card is issued to the registered participant only.",
  "This card is non-transferable.",
  "Present this card when requested by authorized officials.",
  "Scan the QR code to confirm current card validity.",
  "Report lost or damaged cards to the state administrator.",
];

export function IdCardBack({
  data,
}: IdCardBackProps) {
  const branding =
    data.branding ?? DEFAULT_BRANDING_SETTINGS;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 856 539.8"
      className="block h-auto w-full"
      role="img"
      aria-label="Back of official NPCMS participant ID card"
      fontFamily="Arial, Helvetica, sans-serif"
    >
      {/* Background */}
      <rect
        width="856"
        height="539.8"
        fill="#ffffff"
      />

      {/* Header */}
      <rect
        width="856"
        height="96"
        fill={branding.primaryColor}
      />

      <text
        x="428"
        y="39"
        textAnchor="middle"
        fontSize="27"
        fontWeight="700"
        fill="#ffffff"
      >
       {branding.cardHeading}
      </text>

      <text
        x="428"
        y="69"
        textAnchor="middle"
        fontSize="18"
        fill="#dcfce7"
      >
        OFFICIAL PARTICIPANT IDENTITY CARD
      </text>

      {/* Conditions */}
      <text
        x="40"
        y="143"
        fontSize="24"
        fontWeight="700"
        fill={branding.primaryColor}
      >
        CONDITIONS OF USE
      </text>

      {CARD_CONDITIONS.map(
        (condition, index) => (
          <g key={condition}>
            <circle
              cx="46"
              cy={180 + index * 38}
              r="4"
              fill={branding.secondaryColor}
            />

            <text
              x="65"
              y={186 + index * 38}
              fontSize="19"
              fill="#334155"
            >
              {condition}
            </text>
          </g>
        )
      )}

      {/* Card metadata divider */}
      <line
        x1="40"
        y1="365"
        x2="816"
        y2="365"
        stroke="#cbd5e1"
        strokeWidth="2"
      />

      <text
        x="40"
        y="391"
        fontSize="15"
        fill="#64748b"
      >
        CARD NUMBER
      </text>

      <text
        x="40"
        y="416"
        fontSize="22"
        fontWeight="700"
        fill="#0f172a"
      >
        {data.cardNumber}
      </text>

      <text
        x="816"
        y="391"
        textAnchor="end"
        fontSize="15"
        fill="#64748b"
      >
        VERSION
      </text>

      <text
        x="816"
        y="416"
        textAnchor="end"
        fontSize="22"
        fontWeight="700"
        fill="#0f172a"
      >
        {formatIdCardVersion(
          data.version
        )}
      </text>

      <text
        x="40"
        y="450"
        fontSize="16"
        fill="#334155"
      >
        Issued:{" "}
        {formatIdCardDate(data.issuedAt)}
      </text>

      <text
        x="816"
        y="450"
        textAnchor="end"
        fontSize="16"
        fill="#334155"
      >
        Valid until:{" "}
        {formatIdCardValidUntil(
          data.expiresAt
        )}
      </text>

      {/* Footer */}
      <rect
        y="478"
        width="856"
        height="61.8"
        fill={branding.primaryColor}
      />

      <text
        x="428"
        y="503"
        textAnchor="middle"
        fontSize="18"
        fontWeight="600"
        fill="#ffffff"
      >
        {branding.cardFooter}
      </text>

      <text
        x="428"
        y="525"
        textAnchor="middle"
        fontSize="15"
        fill="#dcfce7"
      >
        {data.editionYear} CHAMPIONSHIP
      </text>
    </svg>
  );
}