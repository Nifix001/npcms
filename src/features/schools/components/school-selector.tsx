
"use client";

import { useState } from "react";

import {
  Check,
  ChevronsUpDown,
  School as SchoolIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { cn } from "@/lib/utils";

import { useSchools } from "../hooks/use-schools";
import type { School } from "../types/school.types";

interface SchoolSelectorProps {
  stateId: string;
  value: string;
  onChange: (school: School) => void;
}

export function SchoolSelector({
  stateId,
  value,
  onChange,
}: SchoolSelectorProps) {
  const [open, setOpen] = useState(false);

  const schools = useSchools().filter(
    (school) => school.stateId === stateId
  );

  const selected = schools.find(
    (school) => school.id === value
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-label="Select registered school"
            aria-expanded={open}
            disabled={!stateId}
            className="w-full justify-between font-normal"
          />
        }
      >
        <span className="truncate">
          {selected?.name ??
            (
              stateId
                ? "Select registered school"
                : "Select state first"
            )}
        </span>

        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
      >
        <Command>
          <CommandInput placeholder="Search schools..." />

          <CommandList>
            <CommandEmpty>
              No registered schools found.
            </CommandEmpty>

            <CommandGroup>
              {schools.map((school) => (
                <CommandItem
                  key={school.id}
                  value={`${school.name} ${school.schoolCode} ${school.lga}`}
                  onSelect={() => {
                    onChange(school);
                    setOpen(false);
                  }}
                >
                  <SchoolIcon className="mr-2 size-4 text-muted-foreground" />

                  <div className="flex-1">
                    <p>{school.name}</p>

                    <p className="text-xs text-muted-foreground">
                      {school.schoolCode} · {school.lga}
                    </p>
                  </div>

                  <Check
                    className={cn(
                      "ml-2 size-4",
                      value === school.id
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
