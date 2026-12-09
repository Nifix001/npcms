import { describe, expect, it } from "vitest";

import {
  createSupabaseDocumentReference,
  getSupabaseDocumentId,
} from "./document-reference";

const DOCUMENT_ID =
  "00000000-0000-4000-8000-000000000001";

describe("Supabase document references", () => {
  it("creates a Supabase document reference", () => {
    expect(
      createSupabaseDocumentReference(DOCUMENT_ID)
    ).toBe(`supabase-document:${DOCUMENT_ID}`);
  });

  it("extracts the document ID from a Supabase reference", () => {
    expect(
      getSupabaseDocumentId(
        `supabase-document:${DOCUMENT_ID}`
      )
    ).toBe(DOCUMENT_ID);
  });

  it("does not interpret IndexedDB references as Supabase references", () => {
    expect(
      getSupabaseDocumentId("indexeddb-document:legacy-id")
    ).toBeNull();
  });

  it("returns null for an empty Supabase reference", () => {
    expect(
      getSupabaseDocumentId("supabase-document:")
    ).toBeNull();
  });

  it("returns null for an unrelated reference", () => {
    expect(
      getSupabaseDocumentId("some-other-reference")
    ).toBeNull();
  });
});
