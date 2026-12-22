
import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import {
  ImportParserError,
} from "./import-parser-error";

import {
  assertImportNotAborted,
  hasXlsxSignature,
} from "./import-file-validation";

const ZIP_SIGNATURES = {
  LOCAL_FILE: 0x04034b50,

  CENTRAL_DIRECTORY: 0x02014b50,

  END_OF_CENTRAL_DIRECTORY: 0x06054b50,
} as const;

const ZIP_LIMITS = {
  MIN_EOCD_SIZE: 22,

  MAX_COMMENT_SIZE: 65535,

  CENTRAL_HEADER_SIZE: 46,

  LOCAL_HEADER_SIZE: 30,

  ZIP64_UINT32: 0xffffffff,

  ZIP64_UINT16: 0xffff,
} as const;

interface ArchiveEntry {
  name: string;

  compressedSize: number;

  uncompressedSize: number;

  compressionMethod: number;

  dataOffset: number;
}

export interface XlsxArchiveSummary {
  entryCount: number;

  compressedSize: number;

  uncompressedSize: number;

  entries: string[];
}

function invalidArchive(
  message: string
): never {
  throw new ImportParserError(
    "INVALID_ARCHIVE",
    message
  );
}

function findEndOfCentralDirectory(
  view: DataView
): number {
  const minimumOffset = Math.max(
    0,
    view.byteLength -
      ZIP_LIMITS.MIN_EOCD_SIZE -
      ZIP_LIMITS.MAX_COMMENT_SIZE
  );

  for (
    let offset =
      view.byteLength -
      ZIP_LIMITS.MIN_EOCD_SIZE;

    offset >= minimumOffset;

    offset--
  ) {
    if (
      view.getUint32(offset, true) !==
      ZIP_SIGNATURES.END_OF_CENTRAL_DIRECTORY
    ) {
      continue;
    }

    const commentLength =
      view.getUint16(offset + 20, true);

    if (
      offset +
        ZIP_LIMITS.MIN_EOCD_SIZE +
        commentLength ===
      view.byteLength
    ) {
      return offset;
    }
  }

  return invalidArchive(
    "The Excel archive directory could not be located."
  );
}

function decodeEntryName(
  buffer: ArrayBuffer,
  offset: number,
  length: number
): string {
  try {
    return new TextDecoder(
      "utf-8",
      { fatal: true }
    ).decode(
      new Uint8Array(
        buffer,
        offset,
        length
      )
    );
  } catch {
    return invalidArchive(
      "The Excel archive contains an invalid entry name."
    );
  }
}

function validateEntryName(
  name: string
): void {
  if (
    !name ||
    name.startsWith("/") ||
    name.includes("\\") ||
    name.includes(":") ||
    /[\x00-\x1F\x7F]/.test(name) ||
    name.split("/").some(
      (part) =>
        part === ".." ||
        part === "."
    )
  ) {
    invalidArchive(
      "The Excel archive contains an unsafe entry path."
    );
  }

  const lowerName = name.toLowerCase();

  if (
    lowerName.includes("vbaproject") ||
    lowerName.startsWith("xl/embeddings/") ||
    lowerName.startsWith("xl/activex/") ||
    lowerName.startsWith("xl/externallinks/")
  ) {
    invalidArchive(
      "Macros, embedded objects and external workbook links are not supported."
    );
  }
}

function inspectArchive(
  buffer: ArrayBuffer
): ArchiveEntry[] {
  if (!hasXlsxSignature(buffer)) {
    invalidArchive(
      "The selected file is not a valid XLSX archive."
    );
  }

  const view = new DataView(buffer);

  const eocd =
    findEndOfCentralDirectory(view);

  const diskNumber =
    view.getUint16(eocd + 4, true);

  const directoryDisk =
    view.getUint16(eocd + 6, true);

  const diskEntries =
    view.getUint16(eocd + 8, true);

  const entryCount =
    view.getUint16(eocd + 10, true);

  const directorySize =
    view.getUint32(eocd + 12, true);

  const directoryOffset =
    view.getUint32(eocd + 16, true);

  if (
    diskNumber !== 0 ||
    directoryDisk !== 0 ||
    diskEntries !== entryCount
  ) {
    invalidArchive(
      "Multi-volume Excel archives are not supported."
    );
  }

  if (
    entryCount === ZIP_LIMITS.ZIP64_UINT16 ||
    directorySize === ZIP_LIMITS.ZIP64_UINT32 ||
    directoryOffset === ZIP_LIMITS.ZIP64_UINT32
  ) {
    invalidArchive(
      "ZIP64 Excel archives are not supported."
    );
  }

  if (
    entryCount === 0 ||
    entryCount >
      IMPORT_PARSER_LIMITS.MAX_ARCHIVE_ENTRIES
  ) {
    throw new ImportParserError(
      "ARCHIVE_LIMIT_EXCEEDED",
      "The Excel archive contains too many entries."
    );
  }

  const directoryEnd =
    directoryOffset + directorySize;

  if (
    directoryEnd !== eocd ||
    directoryOffset >= directoryEnd
  ) {
    invalidArchive(
      "The Excel archive directory is invalid."
    );
  }

  const entries: ArchiveEntry[] = [];

  const names = new Set<string>();

  let offset = directoryOffset;

  let totalUncompressedSize = 0;

  for (
    let index = 0;
    index < entryCount;
    index++
  ) {
    if (
      offset +
        ZIP_LIMITS.CENTRAL_HEADER_SIZE >
      directoryEnd
    ) {
      invalidArchive(
        "The Excel archive contains an incomplete directory entry."
      );
    }

    if (
      view.getUint32(offset, true) !==
      ZIP_SIGNATURES.CENTRAL_DIRECTORY
    ) {
      invalidArchive(
        "Invalid Excel archive entry signature."
      );
    }

    const flags =
      view.getUint16(offset + 8, true);

    const compressionMethod =
      view.getUint16(offset + 10, true);

    const compressedSize =
      view.getUint32(offset + 20, true);

    const uncompressedSize =
      view.getUint32(offset + 24, true);

    const nameLength =
      view.getUint16(offset + 28, true);

    const extraLength =
      view.getUint16(offset + 30, true);

    const commentLength =
      view.getUint16(offset + 32, true);

    const entryDisk =
      view.getUint16(offset + 34, true);

    const localOffset =
      view.getUint32(offset + 42, true);

    const nameOffset =
      offset + ZIP_LIMITS.CENTRAL_HEADER_SIZE;

    const nextOffset =
      nameOffset +
      nameLength +
      extraLength +
      commentLength;

    if (
      nextOffset > directoryEnd ||
      nameLength === 0
    ) {
      invalidArchive(
        "Invalid Excel archive entry boundaries."
      );
    }

    if (
      (flags & 0x0001) !== 0 ||
      (flags & 0x0040) !== 0
    ) {
      invalidArchive(
        "Encrypted Excel workbooks are not supported."
      );
    }

    if (
      compressionMethod !== 0 &&
      compressionMethod !== 8
    ) {
      invalidArchive(
        "Unsupported Excel archive compression method."
      );
    }

    if (
      entryDisk !== 0 ||
      compressedSize === ZIP_LIMITS.ZIP64_UINT32 ||
      uncompressedSize === ZIP_LIMITS.ZIP64_UINT32 ||
      localOffset === ZIP_LIMITS.ZIP64_UINT32
    ) {
      invalidArchive(
        "Unsupported Excel archive entry format."
      );
    }

    const name = decodeEntryName(
      buffer,
      nameOffset,
      nameLength
    );

    validateEntryName(name);

    const matchingName = name.toLowerCase();

    if (names.has(matchingName)) {
      invalidArchive(
        "The Excel archive contains duplicate entries."
      );
    }

    names.add(matchingName);

    if (
      localOffset +
        ZIP_LIMITS.LOCAL_HEADER_SIZE >
      directoryOffset ||
      view.getUint32(localOffset, true) !==
        ZIP_SIGNATURES.LOCAL_FILE
    ) {
      invalidArchive(
        "Invalid local Excel archive entry."
      );
    }

    const localFlags =
      view.getUint16(localOffset + 6, true);

    const localMethod =
      view.getUint16(localOffset + 8, true);

    const localNameLength =
      view.getUint16(localOffset + 26, true);

    const localExtraLength =
      view.getUint16(localOffset + 28, true);

    const localNameOffset =
      localOffset +
      ZIP_LIMITS.LOCAL_HEADER_SIZE;

    const dataOffset =
      localNameOffset +
      localNameLength +
      localExtraLength;

    if (
      dataOffset > directoryOffset ||
      dataOffset + compressedSize >
        directoryOffset ||
      localFlags !== flags ||
      localMethod !== compressionMethod
    ) {
      invalidArchive(
        "The Excel archive contains inconsistent entry information."
      );
    }

    const localName = decodeEntryName(
      buffer,
      localNameOffset,
      localNameLength
    );

    if (localName !== name) {
      invalidArchive(
        "The Excel archive contains inconsistent entry names."
      );
    }

    totalUncompressedSize +=
      uncompressedSize;

    if (
      totalUncompressedSize >
      IMPORT_PARSER_LIMITS
        .MAX_UNCOMPRESSED_FILE_SIZE
    ) {
      throw new ImportParserError(
        "ARCHIVE_LIMIT_EXCEEDED",
        "The expanded Excel workbook exceeds the supported size."
      );
    }

    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      compressionMethod,
      dataOffset,
    });

    offset = nextOffset;
  }

  if (offset !== directoryEnd) {
    invalidArchive(
      "The Excel archive directory contains unexpected data."
    );
  }

  const requiredEntries = [
    "[content_types].xml",
    "_rels/.rels",
    "xl/workbook.xml",
  ];

  for (const name of requiredEntries) {
    if (!names.has(name)) {
      invalidArchive(
        "The archive is missing required Excel workbook resources."
      );
    }
  }

  return entries;
}

async function verifyExpandedEntrySize(
  buffer: ArrayBuffer,
  entry: ArchiveEntry,
  signal?: AbortSignal
): Promise<number> {
  assertImportNotAborted(signal);

  if (entry.compressionMethod === 0) {
    if (
      entry.compressedSize !==
      entry.uncompressedSize
    ) {
      invalidArchive(
        "The Excel archive contains inconsistent file sizes."
      );
    }

    return entry.compressedSize;
  }

  let decompressor: DecompressionStream;

  try {
    decompressor =
      new DecompressionStream("deflate-raw");
  } catch {
    throw new ImportParserError(
      "INVALID_ARCHIVE",
      "This browser does not support secure Excel decompression. Use an updated Chrome or Edge browser."
    );
  }

  const compressedData = new Uint8Array(
    buffer,
    entry.dataOffset,
    entry.compressedSize
  );

  const stream = new Blob([
    compressedData,
  ])
    .stream()
    .pipeThrough(decompressor);

  const reader = stream.getReader();

  let actualSize = 0;

  try {
    while (true) {
      assertImportNotAborted(signal);

      const { done, value } =
        await reader.read();

      if (done) break;

      actualSize += value.byteLength;

      if (
        actualSize >
          entry.uncompressedSize ||
        actualSize >
          IMPORT_PARSER_LIMITS
            .MAX_UNCOMPRESSED_FILE_SIZE
      ) {
        throw new ImportParserError(
          "ARCHIVE_LIMIT_EXCEEDED",
          "The Excel archive expands beyond its declared size."
        );
      }
    }
  } catch (error) {
    await reader.cancel().catch(() => {});

    if (
      error instanceof ImportParserError ||
      (
        error instanceof DOMException &&
        error.name === "AbortError"
      )
    ) {
      throw error;
    }

    invalidArchive(
      "An Excel archive entry could not be decompressed."
    );
  } finally {
    reader.releaseLock();
  }

  if (
    actualSize !== entry.uncompressedSize
  ) {
    invalidArchive(
      "The expanded Excel archive size is inconsistent."
    );
  }

  return actualSize;
}

export async function validateXlsxArchive(
  buffer: ArrayBuffer,
  signal?: AbortSignal
): Promise<XlsxArchiveSummary> {
  assertImportNotAborted(signal);

  const entries = inspectArchive(buffer);

  let actualUncompressedSize = 0;

  for (const entry of entries) {
    actualUncompressedSize +=
      await verifyExpandedEntrySize(
        buffer,
        entry,
        signal
      );

    if (
      actualUncompressedSize >
      IMPORT_PARSER_LIMITS
        .MAX_UNCOMPRESSED_FILE_SIZE
    ) {
      throw new ImportParserError(
        "ARCHIVE_LIMIT_EXCEEDED",
        "The expanded Excel workbook is too large."
      );
    }
  }

  return {
    entryCount: entries.length,

    compressedSize: buffer.byteLength,

    uncompressedSize:
      actualUncompressedSize,

    entries: entries.map(
      (entry) => entry.name
    ),
  };
}
