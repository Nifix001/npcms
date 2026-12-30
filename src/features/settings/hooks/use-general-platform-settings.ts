"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { toast } from "sonner";

import {
  generalSettingsFormSchema,
} from "../schemas/general-settings-form.schema";

import {
  getGeneralPlatformSettingsAction,
  updateGeneralPlatformSettingsAction,
} from "../actions/platform-settings.actions";

import {
  prepareGeneralSettingsUpdate,
  toGeneralSettingsFormValues,
} from "../utils/general-settings-form.utils";

import {
  PLATFORM_SETTINGS_MESSAGES,
} from "../constants/platform-settings.constants";

import type {
  GeneralPlatformSettingsRecord,
} from "../types/platform-settings.types";

import type {
  GeneralSettingsFormValues,
  PendingGeneralSettingsUpdate,
} from "../types/general-settings-form.types";

export function useGeneralPlatformSettings(
  initialRecord: GeneralPlatformSettingsRecord
) {
  const router = useRouter();

  const [record, setRecord] = useState(initialRecord);

  const [isEditing, setIsEditing] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [hasConflict, setHasConflict] = useState(false);

  const [saveError, setSaveError] = useState<string | null>(
    null
  );

  const [pendingUpdate, setPendingUpdate] =
    useState<PendingGeneralSettingsUpdate | null>(null);

  const operationLock = useRef(false);

  const form = useForm<GeneralSettingsFormValues>({
    resolver: zodResolver(generalSettingsFormSchema),

    defaultValues: toGeneralSettingsFormValues(
      initialRecord.settings
    ),

    mode: "onBlur",
  });

  const {
    reset,
    formState: { isDirty },
  } = form;

  const hasUnsavedChanges = isEditing && isDirty;

  const applyRecord = useCallback(
    (nextRecord: GeneralPlatformSettingsRecord) => {
      setRecord(nextRecord);

      reset(
        toGeneralSettingsFormValues(nextRecord.settings)
      );
    },
    [reset]
  );

  // Warn before closing or refreshing the browser
  // when unsaved changes exist.

  useEffect(() => {
    if (!hasUnsavedChanges && !isSaving) {
      return;
    }

    function handleBeforeUnload(
      event: BeforeUnloadEvent
    ) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };
  }, [hasUnsavedChanges, isSaving]);

  function startEditing() {
    if (!record.canManage || operationLock.current) {
      return;
    }

    setSaveError(null);
    setHasConflict(false);
    setIsEditing(true);
  }

  function resetChanges() {
    if (operationLock.current) {
      return;
    }

    reset(
      toGeneralSettingsFormValues(record.settings)
    );

    setPendingUpdate(null);
    setSaveError(null);
  }

  function cancelEditing() {
    if (operationLock.current) {
      return;
    }

    if (
      hasUnsavedChanges &&
      !window.confirm(
        "Discard your unsaved platform settings changes?"
      )
    ) {
      return;
    }

    resetChanges();

    setHasConflict(false);
    setIsEditing(false);
  }

  function requestSave(
    values: GeneralSettingsFormValues
  ) {
    if (
      !record.canManage ||
      !isEditing ||
      hasConflict ||
      operationLock.current
    ) {
      return;
    }

    try {
      const update = prepareGeneralSettingsUpdate(
        record,
        values,
        crypto.randomUUID()
      );

      if (!update) {
        toast.info(
          PLATFORM_SETTINGS_MESSAGES.NO_CHANGES
        );

        resetChanges();
        return;
      }

      setSaveError(null);
      setPendingUpdate(update);
    } catch {
      toast.error(
        PLATFORM_SETTINGS_MESSAGES.INVALID_SETTINGS
      );
    }
  }

  function cancelConfirmation() {
    if (operationLock.current) {
      return;
    }

    setPendingUpdate(null);
    setSaveError(null);
  }

  async function confirmSave() {
    if (
      !pendingUpdate ||
      !record.canManage ||
      hasConflict ||
      operationLock.current
    ) {
      return;
    }

    operationLock.current = true;

    setIsSaving(true);
    setSaveError(null);

    try {
      const result =
        await updateGeneralPlatformSettingsAction({
          requestId: pendingUpdate.requestId,

          expectedVersion:
            pendingUpdate.expectedVersion,

          settings: pendingUpdate.settings,
        });

      if (!result.success) {
        if (result.code === "CONFLICT") {
          setHasConflict(true);
          setPendingUpdate(null);
        }

        setSaveError(result.error);

        toast.error(result.error);

        return;
      }

      applyRecord(result.data);

      setPendingUpdate(null);
      setHasConflict(false);
      setIsEditing(false);

      if (result.data.changed) {
        toast.success(
          PLATFORM_SETTINGS_MESSAGES.UPDATE_SUCCESS
        );
      } else {
        toast.info(
          PLATFORM_SETTINGS_MESSAGES.NO_CHANGES
        );
      }

      router.refresh();
    } catch {
      const message =
        "Unable to confirm the settings update. Retry the same request.";

      setSaveError(message);

      toast.error(message);

      // Preserve pendingUpdate and its request ID.
      // Retrying will reuse the original request.

    } finally {
      operationLock.current = false;
      setIsSaving(false);
    }
  }

  async function reloadSettings() {
    if (operationLock.current) {
      return;
    }

    if (
      hasUnsavedChanges &&
      !window.confirm(
        "Reloading settings will discard your unsaved changes. Continue?"
      )
    ) {
      return;
    }

    operationLock.current = true;

    setIsRefreshing(true);

    try {
      const result =
        await getGeneralPlatformSettingsAction();

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      applyRecord(result.data);

      setHasConflict(false);
      setSaveError(null);
      setPendingUpdate(null);
      setIsEditing(false);

      toast.success(
        "Latest platform settings loaded."
      );

      router.refresh();
    } catch {
      toast.error(
        PLATFORM_SETTINGS_MESSAGES.LOAD_FAILED
      );
    } finally {
      operationLock.current = false;
      setIsRefreshing(false);
    }
  }

  return {
    record,
    form,
    isEditing,
    isSaving,
    isRefreshing,
    hasConflict,
    hasUnsavedChanges,
    pendingUpdate,
    saveError,
    startEditing,
    resetChanges,
    cancelEditing,
    requestSave,
    confirmSave,
    cancelConfirmation,
    reloadSettings,
  };
}