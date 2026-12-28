"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  Save,
  Loader2,
  UserPen,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Label,
} from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  updateMyAdministratorProfileAction,
} from "../actions/profile.actions";

import {
  updateAdministratorProfileSchema,
} from "../schemas/profile.schema";

import {
  PROFILE_LIMITS,
  PROFILE_MESSAGES,
} from "../constants/profile.constants";


interface Props {
  fullName: string;
}


export function EditProfileForm({
  fullName,
}: Props) {

  const router =
    useRouter();

  const [name, setName] =
    useState(fullName);

  const [submitting, setSubmitting] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const requestRef =
    useRef<string | null>(null);

  const busyRef =
    useRef(false);


  const changed =
    name.trim() !== fullName;


  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (
      busyRef.current ||
      !changed ||
      saved
    ) {
      return;
    }

    const requestId =
      requestRef.current ??
      crypto.randomUUID();

    requestRef.current =
      requestId;

    const parsed =
      updateAdministratorProfileSchema
        .safeParse({

          requestId,

          fullName: name,

          expectedFullName: fullName,

        });

    if (!parsed.success) {

      setError(
        parsed.error.issues[0]?.message ??
        "Invalid profile information."
      );

      return;
    }

    busyRef.current = true;

    setSubmitting(true);

    setError(null);

    try {

      const result =
        await updateMyAdministratorProfileAction(
          parsed.data
        );

      if (!result.success) {

        setError(result.error);

        toast.error(result.error);

        return;
      }

      setSaved(true);

      toast.success(

        result.data.changed

          ? PROFILE_MESSAGES.UPDATED

          : PROFILE_MESSAGES.UNCHANGED

      );

      router.refresh();

    } catch {

      setError(
        "Unable to confirm the profile update. Please retry."
      );

    } finally {

      busyRef.current = false;

      setSubmitting(false);

    }
  }


  return (

    <Card>

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          <UserPen className="size-5" />

          Personal information

        </CardTitle>

        <CardDescription>

          Update the name displayed throughout NPCMS.

        </CardDescription>

      </CardHeader>


      <CardContent>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          <div className="space-y-2">

            <Label htmlFor="profile-full-name">

              Full name

            </Label>

            <Input

              id="profile-full-name"

              value={name}

              autoComplete="name"

              maxLength={
                PROFILE_LIMITS.MAX_FULL_NAME_LENGTH
              }

              disabled={
                submitting || saved
              }

              onChange={(event) => {

                requestRef.current = null;

                setName(event.target.value);

                setError(null);

              }}

            />

            <p className="text-xs text-muted-foreground">

              Use your official administrative name.

            </p>

          </div>


          {error && (

            <p
              role="alert"
              className="text-sm text-destructive"
            >

              {error}

            </p>

          )}


          <div className="flex flex-wrap gap-3">

            <Button

              type="submit"

              disabled={
                !changed ||
                submitting ||
                saved
              }

            >

              {submitting ? (

                <Loader2 className="mr-2 size-4 animate-spin" />

              ) : (

                <Save className="mr-2 size-4" />

              )}

              {
                submitting
                  ? "Saving..."
                  : "Save changes"
              }

            </Button>


            <Button

              type="button"

              variant="outline"

              disabled={
                submitting || saved
              }

              onClick={() => {

                requestRef.current = null;

                setName(fullName);

                setError(null);

              }}

            >

              Reset

            </Button>

          </div>

        </form>

      </CardContent>

    </Card>

  );
}