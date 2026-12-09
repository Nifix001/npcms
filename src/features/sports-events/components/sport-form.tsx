
"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  createSportSchema,
  updateSportSchema,
  registrationFieldsSchema,
  type RegistrationField,
  type SportInput,
  type SportUpdateInput,
} from "../schemas/sports-events.schema";

import type {
  Database,
} from "@/types/database.types";

type SportRow = Database["public"]["Tables"]["sports"]["Row"];

interface SportFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSport?: SportRow | null;
  pending?: boolean;
  onSubmit: (
    values: SportInput | SportUpdateInput
  ) => Promise<void>;
}

// const emptyFields: RegistrationField[] = [];

export function SportForm({
  open,
  onOpenChange,
  initialSport,
  pending = false,
  onSubmit,
}: SportFormProps) {
  const [code, setCode] = useState(
    () => initialSport?.code ?? ""
  );

  const [name, setName] = useState(
    () => initialSport?.name ?? ""
  );

  const [description, setDescription] = useState(
    () => initialSport?.description ?? ""
  );

  const [sportFormat, setSportFormat] = useState<
    SportInput["sportFormat"]
  >(() => {
    const format = initialSport?.sport_format;

    return format === "INDIVIDUAL" ||
      format === "TEAM" ||
      format === "BOTH"
      ? format
      : "BOTH";
  });

  const [registrationFields, setRegistrationFields] =
    useState<RegistrationField[]>(() => {
      const parsed = registrationFieldsSchema.safeParse(
        initialSport?.registration_fields ?? []
      );

      return parsed.success ? parsed.data : [];
    });

  const [isActive, setIsActive] = useState(
    () => initialSport?.is_active ?? true
  );

  const [formError, setFormError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const input = {
      code,
      name,
      description,
      sportFormat,
      registrationFields,
      ...(initialSport
        ? {
            sportId: initialSport.id,
            isActive,
          }
        : {}),
    };

    const result = initialSport
      ? updateSportSchema.safeParse(input)
      : createSportSchema.safeParse(input);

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
          : "Unable to save sport."
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialSport ? "Edit sport" : "Add sport"}
          </DialogTitle>

          <DialogDescription>
            Configure the sport catalogue and its participant registration fields.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sport-code">Sport code</Label>
              <Input
                id="sport-code"
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.toUpperCase())
                }
                maxLength={40}
                required
                placeholder="ATHLETICS"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sport-name">Sport name</Label>
              <Input
                id="sport-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                minLength={2}
                required
                placeholder="Athletics"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="sport-description">Description</Label>
              <Textarea
                id="sport-description"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                maxLength={500}
                rows={3}
                placeholder="Brief description of the sport."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sport-format">Participation format</Label>
              <select
                id="sport-format"
                value={sportFormat}
                onChange={(event) =>
                  setSportFormat(
                    event.target.value as SportInput["sportFormat"]
                  )
                }
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="TEAM">Team</option>
                <option value="BOTH">Individual and team</option>
              </select>
            </div>

            {initialSport && (
              <div className="flex items-center justify-between rounded-md border px-3 py-2">
                <Label htmlFor="sport-active">Active</Label>
                <Switch
                  id="sport-active"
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

            <Button type="submit" disabled={pending}>
              {pending
                ? "Saving..."
                : initialSport
                  ? "Save changes"
                  : "Create sport"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
