"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useTheme } from "next-themes";

import { toast } from "sonner";

import {
  getAdministratorPreferencesAction,
  updateAdministratorPreferencesAction,
} from "../actions/administrator-preferences.actions";

import {
  hasPreferenceChanges,
  preparePreferenceUpdate,
  toAdministratorPreferences,
} from "../utils/administrator-preferences.utils";

import type {
  AdministratorPreferences,
  AdministratorPreferencesRecord,
} from "../types/administrator-preferences.types";

interface AdministratorPreferencesContextValue {
  record: AdministratorPreferencesRecord;

  isSaving: boolean;

  hasConflict: boolean;

  savePreferences: (
    changes: Partial<AdministratorPreferences>
  ) => Promise<boolean>;

  refreshPreferences: () => Promise<boolean>;
}

const AdministratorPreferencesContext =
  createContext<
    AdministratorPreferencesContextValue | null
  >(null);

interface AdministratorPreferencesProviderProps {
  children: ReactNode;

  initialRecord:
    AdministratorPreferencesRecord;
}

export function AdministratorPreferencesProvider({
  children,
  initialRecord,
}: AdministratorPreferencesProviderProps) {
  const { setTheme } = useTheme();

  const [record, setRecord] =
    useState(initialRecord);

  const [isSaving, setIsSaving] =
    useState(false);

  const [hasConflict, setHasConflict] =
    useState(false);

  const recordRef = useRef(initialRecord);

  const lock = useRef(false);

  const conflictRef = useRef(false);

  const pendingRequest = useRef<{
    id: string;
    payload: string;
  } | null>(null);

  useEffect(() => {
    setTheme(record.theme);
  }, [record.theme, setTheme]);

  const applyRecord = useCallback(
    (
      next: AdministratorPreferencesRecord
    ) => {
      if (
        next.userId !==
        recordRef.current.userId
      ) {
        return false;
      }

      if (
        next.version <
        recordRef.current.version
      ) {
        return false;
      }

      recordRef.current = next;

      setRecord(next);

      return true;
    },
    []
  );

  const refreshPreferences = useCallback(
    async (): Promise<boolean> => {
      if (lock.current) {
        return false;
      }

      lock.current = true;
      setIsSaving(true);

      try {
        const result =
          await getAdministratorPreferencesAction();

        if (!result.success) {
          toast.error(result.error);
          return false;
        }

        if (!applyRecord(result.data)) {
          toast.error(
            "Unable to synchronize preferences."
          );

          return false;
        }

        pendingRequest.current = null;

        conflictRef.current = false;

        setHasConflict(false);

        return true;
      } catch {
        toast.error(
          "Unable to refresh preferences."
        );

        return false;
      } finally {
        lock.current = false;

        setIsSaving(false);
      }
    },
    [applyRecord]
  );

  const savePreferences = useCallback(
    async (
      changes: Partial<AdministratorPreferences>
    ): Promise<boolean> => {
      if (
        lock.current ||
        conflictRef.current
      ) {
        return false;
      }

      const current = recordRef.current;

      const next = {
        ...toAdministratorPreferences(
          current
        ),

        ...changes,
      };

      if (
        !hasPreferenceChanges(
          current,
          next
        )
      ) {
        return true;
      }

      const payload = JSON.stringify({
        version: current.version,
        ...next,
      });

      if (
        pendingRequest.current?.payload !==
        payload
      ) {
        pendingRequest.current = {
          id: crypto.randomUUID(),
          payload,
        };
      }

      const request =
        preparePreferenceUpdate(
          current,
          next,
          pendingRequest.current.id
        );

      lock.current = true;

      setIsSaving(true);

      try {
        const result =
          await updateAdministratorPreferencesAction(
            request
          );

        if (!result.success) {
          if (
            result.code === "CONFLICT"
          ) {
            conflictRef.current = true;

            setHasConflict(true);
          }

          toast.error(result.error);

          return false;
        }

        if (!applyRecord(result.data)) {
          conflictRef.current = true;

          setHasConflict(true);

          return false;
        }

        pendingRequest.current = null;

        return true;
      } catch {
        toast.error(
          "Unable to save preferences. Refresh before retrying."
        );

        conflictRef.current = true;

        setHasConflict(true);

        return false;
      } finally {
        lock.current = false;

        setIsSaving(false);
      }
    },
    [applyRecord]
  );

  return (
    <AdministratorPreferencesContext.Provider
      value={{
        record,
        isSaving,
        hasConflict,
        savePreferences,
        refreshPreferences,
      }}
    >
      {children}
    </AdministratorPreferencesContext.Provider>
  );
}

export function useAdministratorPreferences() {
  const context = useContext(
    AdministratorPreferencesContext
  );

  if (!context) {
    throw new Error(
      "useAdministratorPreferences must be used inside AdministratorPreferencesProvider."
    );
  }

  return context;
}

export function useOptionalAdministratorPreferences() {
  return useContext(
    AdministratorPreferencesContext
  );
}