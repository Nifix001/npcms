
"use client";

import {
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import type {
  RegistrationField,
} from "../schemas/sports-events.schema";

interface RegistrationFieldEditorProps {
  value: RegistrationField[];
  onChange: (fields: RegistrationField[]) => void;
  disabled?: boolean;
}

export function RegistrationFieldEditor({
  value,
  onChange,
  disabled = false,
}: RegistrationFieldEditorProps) {
  function updateField(
    index: number,
    updates: Partial<RegistrationField>
  ) {
    onChange(
      value.map((field, fieldIndex) =>
        fieldIndex === index
          ? { ...field, ...updates }
          : field
      )
    );
  }

  function updateFieldType(
    index: number,
    type: RegistrationField["type"]
  ) {
    const field = value[index];

    if (!field) return;

    const updated: RegistrationField = {
      ...field,
      type,
    };

    if (type === "select") {
      updated.options = field.options ?? [""];
    } else {
      delete updated.options;
    }

    onChange(
      value.map((item, fieldIndex) =>
        fieldIndex === index ? updated : item
      )
    );
  }

  function addField() {
    if (value.length >= 30) return;

    const nextNumber = value.length + 1;

    onChange([
      ...value,
      {
        key: `custom_field_${nextNumber}`,
        label: "New field",
        type: "text",
        required: false,
      },
    ]);
  }

  function removeField(index: number) {
    onChange(
      value.filter((_, fieldIndex) => fieldIndex !== index)
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-sm font-semibold">
            Registration fields
          </Label>

          <p className="mt-1 text-xs text-muted-foreground">
            Add sport-specific information required during participant registration.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addField}
          disabled={disabled || value.length >= 30}
        >
          <Plus className="size-4" />
          Add field
        </Button>
      </div>

      {value.length === 0 ? (
        <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
          No additional registration fields.
        </div>
      ) : (
        <div className="space-y-3">
          {value.map((field, index) => (
            <div
              key={`${field.key}-${index}`}
              className="space-y-3 rounded-lg border p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  Field {index + 1}
                </p>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeField(index)}
                  disabled={disabled}
                  aria-label={`Remove field ${index + 1}`}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Field label</Label>

                  <Input
                    value={field.label}
                    onChange={(event) =>
                      updateField(index, {
                        label: event.target.value,
                      })
                    }
                    maxLength={80}
                    disabled={disabled}
                    placeholder="e.g. Preferred distance"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Field key</Label>

                  <Input
                    value={field.key}
                    onChange={(event) =>
                      updateField(index, {
                        key: event.target.value.toLowerCase(),
                      })
                    }
                    maxLength={40}
                    disabled={disabled}
                    placeholder="e.g. preferred_distance"
                  />

                  <p className="text-xs text-muted-foreground">
                    Lowercase letters, numbers and underscores.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>Field type</Label>

                  <select
                    value={field.type}
                    onChange={(event) =>
                      updateFieldType(
                        index,
                        event.target.value as RegistrationField["type"]
                      )
                    }
                    disabled={disabled}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="select">Dropdown</option>
                    <option value="date">Date</option>
                    <option value="boolean">Yes / No</option>
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-md border px-3 py-2">
                  <Label
                    htmlFor={`required-field-${index}`}
                    className="cursor-pointer"
                  >
                    Required field
                  </Label>

                  <Switch
                    checked={field.required ?? false}
                    onCheckedChange={(checked) =>
                      updateField(index, {
                        required: checked,
                      })
                    }
                    disabled={disabled}
                    aria-label={`Make field ${index + 1} required`}
                  />
                </div>
              </div>

              {field.type === "select" && (
                <div className="space-y-1.5">
                  <Label>Dropdown options</Label>

                  <Input
                    value={(field.options ?? []).join(", ")}
                    onChange={(event) =>
                      updateField(index, {
                        options: event.target.value
                          .split(",")
                          .map((option) => option.trim())
                          .filter(Boolean),
                      })
                    }
                    disabled={disabled}
                    placeholder="e.g. 100m, 200m, 400m"
                  />

                  <p className="text-xs text-muted-foreground">
                    Separate each option with a comma. Maximum 50 options.
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Maximum 30 custom fields per sport or event.
      </p>
    </div>
  );
}
