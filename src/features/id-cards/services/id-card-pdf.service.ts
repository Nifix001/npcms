import "server-only";

import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFPage,
  type PDFFont,
  type PDFImage,
  type RGB,
} from "pdf-lib";

import {
  ID_CARD_PRINT_COLORS,
} from "../constants/id-card-print.constants";

import {
  CARD_WIDTH,
  CARD_HEIGHT,
  A4_WIDTH,
  A4_HEIGHT,
  getA4CardPositions,
  mmToPoints,
} from "../utils/id-card-print-layout";

import {
  formatIdCardDate,
  formatIdCardValidUntil,
  formatIdCardSports,
  formatIdCardVersion,
} from "../utils/id-card-formatters";

import type {
  IdCardRenderData,
} from "../types/id-card-render.types";

import type {
  IdCardPrintFormat,
  IdCardPrintPosition,
} from "../types/id-card-print.types";

import {
  DEFAULT_BRANDING_SETTINGS,
} from "@/features/settings/types/branding-settings.types";

interface CardAssets {
  regular: PDFFont;

  bold: PDFFont;

  passport: PDFImage;

  qrCode: PDFImage;
}

interface CardCanvas {
  page: PDFPage;

  position: IdCardPrintPosition;
}

function hexColor(hex: string): RGB {
  const value = hex.replace("#", "");

  return rgb(
    parseInt(value.slice(0, 2), 16) / 255,

    parseInt(value.slice(2, 4), 16) / 255,

    parseInt(value.slice(4, 6), 16) / 255
  );
}

const COLORS = {
  primary: hexColor(
    ID_CARD_PRINT_COLORS.PRIMARY
  ),

  secondary: hexColor(
    ID_CARD_PRINT_COLORS.SECONDARY
  ),

  text: hexColor(
    ID_CARD_PRINT_COLORS.TEXT
  ),

  muted: hexColor(
    ID_CARD_PRINT_COLORS.MUTED
  ),

  white: rgb(1, 1, 1),

  border: hexColor(
    ID_CARD_PRINT_COLORS.BORDER
  ),

  verifiedBackground: hexColor(
    ID_CARD_PRINT_COLORS.VERIFIED_BACKGROUND
  ),
};

function drawRectangle(
  canvas: CardCanvas,

  x: number,

  top: number,

  width: number,

  height: number,

  color: RGB
) {
  canvas.page.drawRectangle({
    x: canvas.position.x + x,

    y:
      canvas.position.y +
      canvas.position.height -
      top -
      height,

    width,

    height,

    color,
  });
}

function drawText(
  canvas: CardCanvas,

  value: string,

  x: number,

  top: number,

  font: PDFFont,

  size: number,

  color: RGB
) {
  canvas.page.drawText(value, {
    x: canvas.position.x + x,

    y:
      canvas.position.y +
      canvas.position.height -
      top -
      size,

    font,

    size,

    color,
  });
}

function drawCenteredText(
  canvas: CardCanvas,

  value: string,

  centerX: number,

  top: number,

  font: PDFFont,

  size: number,

  color: RGB
) {
  const width =
    font.widthOfTextAtSize(
      value,
      size
    );

  drawText(
    canvas,

    value,

    centerX - width / 2,

    top,

    font,

    size,

    color
  );
}

function drawFittedText(
  canvas: CardCanvas,

  value: string,

  x: number,

  top: number,

  maxWidth: number,

  font: PDFFont,

  preferredSize: number,

  minimumSize: number,

  color: RGB
) {
  let size = preferredSize;

  while (
    font.widthOfTextAtSize(
      value,
      size
    ) > maxWidth &&
    size > minimumSize
  ) {
    size = Math.max(
      minimumSize,
      size - 0.25
    );
  }

  if (
    font.widthOfTextAtSize(
      value,
      size
    ) > maxWidth
  ) {
    throw new Error(
      "Card text exceeds the available print area."
    );
  }

  drawText(
    canvas,

    value,

    x,

    top,

    font,

    size,

    color
  );
}

function wrapText(
  value: string,

  font: PDFFont,

  size: number,

  maxWidth: number
): string[] {
  const words = value
    .trim()
    .split(/\s+/);

  const lines: string[] = [];

  let current = "";

  for (const word of words) {
    if (
      font.widthOfTextAtSize(
        word,
        size
      ) > maxWidth
    ) {
      return [];
    }

    const candidate = current
      ? `${current} ${word}`
      : word;

    if (
      font.widthOfTextAtSize(
        candidate,
        size
      ) <= maxWidth
    ) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }

      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function drawWrappedText(
  canvas: CardCanvas,

  value: string,

  x: number,

  top: number,

  maxWidth: number,

  maxLines: number,

  font: PDFFont,

  preferredSize: number,

  minimumSize: number,

  color: RGB
) {
  let size = preferredSize;

  while (size >= minimumSize) {
    const lines = wrapText(
      value,

      font,

      size,

      maxWidth
    );

    if (
      lines.length > 0 &&
      lines.length <= maxLines
    ) {
      lines.forEach((line, index) => {
        drawText(
          canvas,

          line,

          x,

          top + index * (size + 1),

          font,

          size,

          color
        );
      });

      return;
    }

    size -= 0.25;
  }

  // Do not silently omit important
  // participant identity information.
  throw new Error(
    "Participant details exceed the printable card layout."
  );
}

function drawImage(
  canvas: CardCanvas,

  image: PDFImage,

  x: number,

  top: number,

  width: number,

  height: number
) {
  canvas.page.drawImage(image, {
    x: canvas.position.x + x,

    y:
      canvas.position.y +
      canvas.position.height -
      top -
      height,

    width,

    height,
  });
}

function drawFront(
  canvas: CardCanvas,

  data: IdCardRenderData,

  assets: CardAssets
) {
  const branding =
    data.branding ?? DEFAULT_BRANDING_SETTINGS;

  const primaryColor =
    hexColor(branding.primaryColor);

  const secondaryColor =
    hexColor(branding.secondaryColor);
  const {
    regular,
    bold,
    passport,
    qrCode,
  } = assets;

  const width = canvas.position.width;

  const height = canvas.position.height;

  drawRectangle(
    canvas,
    0,
    0,
    width,
    height,
    COLORS.white
  );

  // Header.

  drawRectangle(
    canvas,
    0,
    0,
    width,
    33,
    primaryColor
  );

  drawText(
    canvas,
    "NPC",
    9,
    11,
    bold,
    9,
    COLORS.white
  );

  drawText(
    canvas,
    branding.cardHeading,
    34,
    8,
    bold,
    8,
    COLORS.white
  );

  drawText(
    canvas,
    "OFFICIAL PARTICIPANT IDENTIFICATION",
    34,
    20,
    regular,
    4.8,
    COLORS.white
  );

  drawText(
    canvas,
    String(data.editionYear),
    width - 30,
    10,
    bold,
    9,
    COLORS.white
  );

  // Passport photograph.

  drawRectangle(
    canvas,
    8,
    40,
    58,
    72,
    COLORS.border
  );

  drawImage(
    canvas,
    passport,
    8.5,
    40.5,
    57,
    71
  );

  // Participant name.

  drawText(
    canvas,
    "PARTICIPANT NAME",
    73,
    40,
    regular,
    4.5,
    COLORS.muted
  );

  drawWrappedText(
    canvas,
    data.participantName,
    73,
    47,
    width - 82,
    2,
    bold,
    8,
    5,
    COLORS.text
  );

  // Registration ID.

  drawText(
    canvas,
    "REGISTRATION ID",
    73,
    68,
    regular,
    4.5,
    COLORS.muted
  );

  drawFittedText(
    canvas,
    data.registrationId,
    73,
    75,
    109,
    bold,
    6.5,
    4,
    COLORS.text
  );

  // School.

  drawText(
    canvas,
    "SCHOOL",
    73,
    85,
    regular,
    4.5,
    COLORS.muted
  );

  drawWrappedText(
    canvas,
    data.schoolName,
    73,
    92,
    109,
    2,
    regular,
    6.5,
    4.5,
    COLORS.text
  );

  // State.

  drawFittedText(
    canvas,
    data.stateName,
    73,
    110,
    109,
    bold,
    6.5,
    4.5,
    COLORS.text
  );

  // QR code, including quiet zone.

  const qrSize = 49;

  drawImage(
    canvas,
    qrCode,
    width - qrSize - 8,
    68,
    qrSize,
    qrSize
  );

  drawCenteredText(
    canvas,
    "SCAN TO VERIFY",
    width - qrSize / 2 - 8,
    118,
    regular,
    4,
    COLORS.muted
  );

  // Verified badge.

  drawRectangle(
    canvas,
    8,
    117,
    58,
    10,
    COLORS.verifiedBackground
  );

  drawCenteredText(
    canvas,
    "VERIFIED",
    37,
    119,
    bold,
    6,
    secondaryColor
  );

  // Sports registration.

  const sports =
    formatIdCardSports(data.sports);

  drawFittedText(
    canvas,
    sports,
    73,
    123,
    width - 82,
    regular,
    5.5,
    4,
    COLORS.text
  );

  // Footer.

  drawRectangle(
    canvas,
    0,
    height - 18,
    width,
    18,
    primaryColor
  );

  drawFittedText(
    canvas,
    data.cardNumber,
    8,
    height - 16,
    width - 16,
    bold,
    5.5,
    4,
    COLORS.white
  );

  drawText(
    canvas,
    `Valid until ${formatIdCardValidUntil(
      data.expiresAt
    )}`,
    8,
    height - 8,
    regular,
    4.5,
    COLORS.white
  );
}

function drawBack(
  canvas: CardCanvas,

  data: IdCardRenderData,

  assets: CardAssets
) {
  const branding =
    data.branding ?? DEFAULT_BRANDING_SETTINGS;

  const primaryColor =
    hexColor(branding.primaryColor);

  const secondaryColor =
    hexColor(branding.secondaryColor);

  const { regular, bold } = assets;

  const width = canvas.position.width;

  const height = canvas.position.height;

  drawRectangle(
    canvas,
    0,
    0,
    width,
    height,
    COLORS.white
  );

  drawRectangle(
    canvas,
    0,
    0,
    width,
    27,
    primaryColor
  );

  drawCenteredText(
    canvas,
    branding.cardHeading,
    width / 2,
    6,
    bold,
    8,
    COLORS.white
  );

  drawCenteredText(
    canvas,
    "OFFICIAL PARTICIPANT IDENTITY CARD",
    width / 2,
    17,
    regular,
    5,
    COLORS.white
  );

  drawText(
    canvas,
    "CONDITIONS OF USE",
    11,
    36,
    bold,
    7,
    primaryColor
  );

  const conditions = [
    "This card is for the registered participant only.",

    "This card is non-transferable.",

    "Present to authorized championship officials.",

    "Scan the QR code to verify current card validity.",

    "Report lost cards to the state administrator.",
  ];

  conditions.forEach(
    (condition, index) => {
      drawText(
        canvas,

        "-",

        11,

        48 + index * 10,

        bold,

        5.5,

        secondaryColor
      );

      drawFittedText(
        canvas,

        condition,

        17,

        48 + index * 10,

        width - 28,

        regular,

        5.5,

        4.5,

        COLORS.text
      );
    }
  );

  drawRectangle(
    canvas,
    11,
    100,
    width - 22,
    0.5,
    COLORS.border
  );

  drawText(
    canvas,
    "CARD NUMBER",
    11,
    105,
    regular,
    4.5,
    COLORS.muted
  );

  drawFittedText(
    canvas,
    data.cardNumber,
    11,
    112,
    width - 60,
    bold,
    6.5,
    4,
    COLORS.text
  );

  drawText(
    canvas,
    `V${formatIdCardVersion(
      data.version
    )}`,
    width - 30,
    112,
    bold,
    7,
    COLORS.text
  );

  drawText(
    canvas,
    `Issued: ${formatIdCardDate(
      data.issuedAt
    )}`,
    11,
    124,
    regular,
    5,
    COLORS.text
  );

  drawRectangle(
    canvas,
    0,
    height - 18,
    width,
    18,
    primaryColor
  );

  drawCenteredText(
    canvas,
    branding.cardFooter,
    width / 2,
    height - 15,
    bold,
    5,
    COLORS.white
  );

  drawCenteredText(
    canvas,
    `${data.editionYear} CHAMPIONSHIP`,
    width / 2,
    height - 7,
    regular,
    4.5,
    COLORS.white
  );
}

function drawCuttingGuides(
  page: PDFPage,

  position: IdCardPrintPosition
) {
  const {
    x,
    y,
    width,
    height,
  } = position;

  const gap = mmToPoints(1);

  const length = mmToPoints(3);

  const corners = [
    {
      x,
      y,
      dx: -1,
      dy: -1,
    },

    {
      x: x + width,
      y,
      dx: 1,
      dy: -1,
    },

    {
      x,
      y: y + height,
      dx: -1,
      dy: 1,
    },

    {
      x: x + width,
      y: y + height,
      dx: 1,
      dy: 1,
    },
  ];

  for (const corner of corners) {
    page.drawLine({
      start: {
        x:
          corner.x +
          corner.dx * gap,

        y: corner.y,
      },

      end: {
        x:
          corner.x +
          corner.dx *
          (gap + length),

        y: corner.y,
      },

      thickness: 0.5,

      color: COLORS.muted,
    });

    page.drawLine({
      start: {
        x: corner.x,

        y:
          corner.y +
          corner.dy * gap,
      },

      end: {
        x: corner.x,

        y:
          corner.y +
          corner.dy *
          (gap + length),
      },

      thickness: 0.5,

      color: COLORS.muted,
    });
  }
}

export async function generateIdCardPdf(
  data: IdCardRenderData,

  format: IdCardPrintFormat
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  pdf.setTitle("NPCMS Participant ID Card");

  pdf.setAuthor("NPCMS");

  pdf.setSubject(
    "Official championship participant identification"
  );

  const regular = await pdf.embedFont(
    StandardFonts.Helvetica
  );

  const bold = await pdf.embedFont(
    StandardFonts.HelveticaBold
  );

  const passport = await pdf.embedJpg(
    data.passportDataUrl
  );

  const qrCode = await pdf.embedPng(
    data.qrCodeDataUrl
  );

  const assets: CardAssets = {
    regular,
    bold,
    passport,
    qrCode,
  };

  if (format === "CR80") {
    const frontPage = pdf.addPage([
      CARD_WIDTH,
      CARD_HEIGHT,
    ]);

    const backPage = pdf.addPage([
      CARD_WIDTH,
      CARD_HEIGHT,
    ]);

    const position = {
      x: 0,

      y: 0,

      width: CARD_WIDTH,

      height: CARD_HEIGHT,
    };

    drawFront(
      {
        page: frontPage,
        position,
      },
      data,
      assets
    );

    drawBack(
      {
        page: backPage,
        position,
      },
      data,
      assets
    );
  } else {
    const page = pdf.addPage([
      A4_WIDTH,
      A4_HEIGHT,
    ]);

    const positions =
      getA4CardPositions();

    page.drawText(
      "NPCMS PARTICIPANT ID CARD",
      {
        x: mmToPoints(20),

        y:
          A4_HEIGHT -
          mmToPoints(20),

        font: bold,

        size: 14,

        color: COLORS.primary,
      }
    );

    page.drawText(
      "Print at actual size (100%). Do not fit to page.",
      {
        x: mmToPoints(20),

        y:
          A4_HEIGHT -
          mmToPoints(28),

        font: regular,

        size: 10,

        color: COLORS.text,
      }
    );

    page.drawText("FRONT", {
      x: positions.front.x,

      y:
        positions.front.y +
        CARD_HEIGHT +
        12,

      font: bold,

      size: 9,

      color: COLORS.text,
    });

    page.drawText("BACK", {
      x: positions.back.x,

      y:
        positions.back.y +
        CARD_HEIGHT +
        12,

      font: bold,

      size: 9,

      color: COLORS.text,
    });

    drawFront(
      {
        page,
        position: positions.front,
      },
      data,
      assets
    );

    drawBack(
      {
        page,
        position: positions.back,
      },
      data,
      assets
    );

    drawCuttingGuides(
      page,
      positions.front
    );

    drawCuttingGuides(
      page,
      positions.back
    );

    page.drawText(
      "Cut along the guides. Verify card validity before use.",
      {
        x: mmToPoints(20),

        y: mmToPoints(90),

        font: regular,

        size: 9,

        color: COLORS.muted,
      }
    );
  }

  return pdf.save();
}