
"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { RegistrationFieldEditor } from "./registration-field-editor";

import {
  createEventSchema,
  updateEventSchema,
  registrationFieldsSchema,
  type RegistrationField,
  type EventInput,
  type EventUpdateInput,
} from "../schemas/sports-events.schema";

import type {
  Database,
} from "@/types/database.types";

type EventRow =
  Database["public"]["Tables"]["championship_events"]["Row"];

type SportRow =
  Database["public"]["Tables"]["sports"]["Row"];

// type EditionRow =
//   Database["public"]["Tables"]["championship_editions"]["Row"];
type EditionRow = Pick<
  Database["public"]["Tables"]["championship_editions"]["Row"],
  "id" | "name" | "year" | "is_current" | "status"
>;

interface EventFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEvent?: EventRow | null;
  sports: SportRow[];
  editions: EditionRow[];
  pending?: boolean;
  onSubmit: (
    values: EventInput | EventUpdateInput
  ) => Promise<void>;
}

export function EventForm({
  open,
  onOpenChange,
  initialEvent,
  sports,
  editions,
  pending = false,
  onSubmit,
}: EventFormProps) {
    const [editionId, setEditionId] = useState(
        () =>
            initialEvent?.edition_id ??
            editions.find((edition) => edition.is_current)?.id ??
            editions[0]?.id ??
            ""
        );

        const [sportId, setSportId] = useState(
        () =>
            initialEvent?.sport_id ??
            sports.find((sport) => sport.is_active)?.id ??
            ""
        );

        const [eventCode, setEventCode] = useState(
        () => initialEvent?.event_code ?? ""
        );

        const [name, setName] = useState(
        () => initialEvent?.name ?? ""
        );

        const [discipline, setDiscipline] = useState(
        () => initialEvent?.discipline ?? ""
        );

        const [ageCategory, setAgeCategory] = useState(
        () => initialEvent?.age_category ?? ""
        );

        const [genderCategory, setGenderCategory] =
        useState<EventInput["genderCategory"]>(() => {
            const gender = initialEvent?.gender_category;

            return gender === "MALE" ||
            gender === "FEMALE" ||
            gender === "MIXED"
            ? gender
            : "MIXED";
        });

        const [registrationFields, setRegistrationFields] =
        useState<RegistrationField[]>(() => {
            const parsed = registrationFieldsSchema.safeParse(
            initialEvent?.registration_fields ?? []
            );

            return parsed.success ? parsed.data : [];
        });

        const [isActive, setIsActive] = useState(
        () => initialEvent?.is_active ?? true
        );

        const [formError, setFormError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const input = {
      editionId,
      sportId,
      eventCode,
      name,
      discipline,
      ageCategory,
      genderCategory,
      registrationFields,
      ...(initialEvent
        ? {
            eventId: initialEvent.id,
            isActive,
          }
        : {}),
    };

    const result = initialEvent
      ? updateEventSchema.safeParse(input)
      : createEventSchema.safeParse(input);

    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? "Check the form values.");
      return;
    }

    try {
      await onSubmit(result.data);
      onOpenChange(false);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save championship event."
      );
    }
  }

  const currentSport = sports.find(
    (sport) => sport.id === sportId
  );

  const currentEdition = editions.find(
    (edition) => edition.id === editionId
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialEvent
              ? "Edit championship event"
              : "Add championship event"}
          </DialogTitle>

          <DialogDescription>
            Configure an event within a sport and championship edition.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {initialEvent ? (
            <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Championship edition</p>
                <p className="mt-1 font-medium">
                  {currentEdition?.name ?? initialEvent.edition_id}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Sport</p>
                <p className="mt-1 font-medium">
                  {currentSport?.name ?? initialEvent.sport_id}
                </p>
              </div>

              <p className="text-xs text-muted-foreground sm:col-span-2">
                The sport and championship edition cannot be changed after creation.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="event-edition">Championship edition</Label>
                <select
                  id="event-edition"
                  value={editionId}
                  onChange={(event) => setEditionId(event.target.value)}
                  required
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Select an edition</option>
                  {editions.map((edition) => (
                    <option key={edition.id} value={edition.id}>
                      {edition.name} ({edition.year})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-sport">Sport</Label>
                <select
                  id="event-sport"
                  value={sportId}
                  onChange={(event) => setSportId(event.target.value)}
                  required
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Select a sport</option>
                  {sports
                    .filter((sport) => sport.is_active)
                    .map((sport) => (
                      <option key={sport.id} value={sport.id}>
                        {sport.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="event-code">Event code</Label>
              <Input
                id="event-code"
                value={eventCode}
                onChange={(event) =>
                  setEventCode(event.target.value.toUpperCase())
                }
                maxLength={40}
                required
                placeholder="100M_MALE"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-name">Event name</Label>
              <Input
                id="event-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={150}
                minLength={2}
                required
                placeholder="100 Metres"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-discipline">Discipline</Label>
              <Input
                id="event-discipline"
                value={discipline}
                onChange={(event) =>
                  setDiscipline(event.target.value)
                }
                maxLength={100}
                placeholder="e.g. Sprint"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-age">Age category</Label>
              <Input
                id="event-age"
                value={ageCategory}
                onChange={(event) =>
                  setAgeCategory(event.target.value)
                }
                maxLength={80}
                placeholder="e.g. U-17"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-gender">Gender category</Label>
              <select
                id="event-gender"
                value={genderCategory}
                onChange={(event) =>
                  setGenderCategory(
                    event.target.value as EventInput["genderCategory"]
                  )
                }
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="MIXED">Mixed</option>
              </select>
            </div>

            {initialEvent && (
              <div className="flex items-center justify-between rounded-md border px-3 py-2">
                <Label htmlFor="event-active">Active</Label>
                <Switch
                  id="event-active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>
            )}
          </div>

          <RegistrationFieldEditor
            value={registrationFields}
            onChange={setRegistrationFields}
          />

          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                pending ||
                (!initialEvent && (!editionId || !sportId))
              }
            >
              {pending
                ? "Saving..."
                : initialEvent
                  ? "Save changes"
                  : "Create event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
