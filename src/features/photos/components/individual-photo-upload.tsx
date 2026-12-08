
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  UploadCloud,
  Loader2,
  Save,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import { useAdmin } from "@/providers/admin-provider";

import {
  processPassportPhoto,
} from "../services/image-processor";

import {
  saveParticipantPhoto,
  recordPhotoUploadJob,
} from "../services/save-participant-photo";

import {
  ParticipantPhoto,
} from "./participant-photo";

import type {
  ProcessedPhoto,
} from "../types/photo.types";

interface IndividualPhotoUploadProps {
  initialParticipantId?: string;
}

export function IndividualPhotoUpload({
  initialParticipantId = "",
}: IndividualPhotoUploadProps) {
  const { admin } = useAdmin();

  const participants = useParticipants();

  const [search, setSearch] = useState("");

  const [participantId, setParticipantId] =
    useState(initialParticipantId);

  const [photo, setPhoto] =
    useState<ProcessedPhoto | null>(null);

  const [preview, setPreview] = useState("");

  const [expectedReference, setExpectedReference] =
    useState("");

  const [processing, setProcessing] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [replace, setReplace] = useState(false);

  const participant = participants.find(
    (item) => item.id === participantId
  );

  const filtered = participants.filter(
    (item) =>
      [
        getParticipantName(item),
        item.registrationId,
        item.schoolName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  // useEffect(() => {
  //   if (!photo) return;

  //   const url = URL.createObjectURL(
  //     photo.blob
  //   );
  //   setPreview(url);

  //   return () => {
  //     URL.revokeObjectURL(url);
  //   };
  // }, [photo]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function selectParticipant(id: string) {
    setParticipantId(id);
    setPhoto(null);
    setPreview("");
    setReplace(false);
  }

  async function handleFile(file?: File) {
    if (
      !file ||
      !participant ||
      processing ||
      saving
    ) {
      return;
    }

    setPhoto(null);
    setPreview("");
    setReplace(false);
    setProcessing(true);

    try {
      const result = await processPassportPhoto(file);
      setPhoto(result);
      setPreview(URL.createObjectURL(result.blob));
      setExpectedReference(
        participant.passportPhoto
      );

      toast.success(
        "Photograph validated successfully."
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Invalid photograph."
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleSave() {
    if (!participant || !photo || saving) {
      return;
    }

    setSaving(true);

    let uploaded = false;

    try {
      await saveParticipantPhoto(
        participant.id,
        photo,
        admin,
        replace,
        expectedReference
      );

      uploaded = true;

      toast.success(
        "Passport photograph saved successfully."
      );

      setPhoto(null);
      setPreview("");
      setReplace(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save photograph."
      );
    }

    try {
      recordPhotoUploadJob(
        photo.originalFileName,
        "INDIVIDUAL",
        1,
        uploaded ? 1 : 0,
        admin
      );
    } catch {
      toast.warning(
        "Unable to record upload history."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Individual Passport Upload
          </h2>

          <p className="text-sm text-muted-foreground">
            Select a participant and upload a passport photograph.
          </p>
        </div>

        <div className="space-y-3">
          <Input
            placeholder="Search name, school or registration ID..."
            value={search}
            disabled={processing || saving}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <select
            aria-label="Select participant"
            value={participantId}
            disabled={processing || saving}
            onChange={(event) =>
              selectParticipant(event.target.value)
            }
            className="h-11 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="">
              Select Participant
            </option>

            {participant &&
              !filtered.some(
                (item) => item.id === participant.id
              ) && (
                <option value={participant.id}>
                  {getParticipantName(participant)}
                </option>
              )}

            {filtered.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {getParticipantName(item)}
                {" — "}
                {item.registrationId}
              </option>
            ))}
          </select>
        </div>

        {participant && (
          <>
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="font-semibold">
                {getParticipantName(participant)}
              </p>

              <p className="text-sm text-muted-foreground">
                {participant.registrationId}
              </p>

              <p className="text-sm text-muted-foreground">
                {participant.schoolName}
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-3">
                <p className="text-sm font-medium">
                  Current Photograph
                </p>

                <ParticipantPhoto
                  reference={participant.passportPhoto}
                  participantId={participant.id}
                  name={getParticipantName(participant)}
                  className="mx-auto aspect-3/4 w-full max-w-52"
                />
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">
                  New Photograph
                </p>

                <div className="mx-auto flex aspect-3/4 w-full max-w-52 items-center justify-center overflow-hidden rounded-lg border border-dashed bg-muted/20">
                  {photo && preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="New passport preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <UploadCloud className="size-10 text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>

            <Input
              type="file"
              aria-label="Choose passport photograph"
              accept=".jpg,.jpeg,.png,.webp"
              disabled={processing || saving}
              onChange={(event) => {
                const file = event.target.files?.[0];

                void handleFile(file);

                event.target.value = "";
              }}
            />

            <p className="text-xs text-muted-foreground">
              JPG, PNG or WebP. Maximum 5 MB.
            </p>

            {photo && (
              <div className="rounded-lg border p-3 text-sm">
                <p>{photo.originalFileName}</p>

                <p className="text-muted-foreground">
                  {photo.width} × {photo.height} pixels
                  {" · "}
                  {(photo.blob.size / 1024).toFixed(1)} KB
                </p>
              </div>
            )}

            {participant.passportPhoto && photo && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-4">
                <Checkbox
                  id="replace-photo"
                  checked={replace}
                  disabled={saving}
                  onCheckedChange={(value) =>
                    setReplace(value === true)
                  }
                />

                <label
                  htmlFor="replace-photo"
                  className="text-sm"
                >
                  Replace the existing photograph.
                  This participant will require verification again.
                </label>
              </div>
            )}

            <Button
              className="w-full"
              disabled={
                !photo ||
                processing ||
                saving ||
                (
                  !!participant.passportPhoto &&
                  !replace
                )
              }
              onClick={handleSave}
            >
              {processing || saving ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Save className="mr-2 size-4" />
              )}

              {processing
                ? "Processing Photograph..."
                : saving
                  ? "Saving Photograph..."
                  : "Save Passport Photograph"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
