"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  getPhotoMatchingContextAction,
} from "../actions/photo-matching.actions";

import type {
  SelectedPhoto,
} from "../types/photo-selection.types";

import type {
  MatchedPhoto,
  PhotoMatchingContextData,
  PhotoMatchingContextInput,
} from "../types/photo-matching.types";

import {
  createPhotoMatchingSummary,
  enforceUniquePhotoAssignments,
  matchParticipantPhotos,
} from "../utils/match-participant-photos";

export function usePhotoMatching() {
  const [context, setContext] =
    useState<PhotoMatchingContextData | null>(
      null
    );

  const [matches, setMatches] =
    useState<MatchedPhoto[]>([]);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const operationRef = useRef(0);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      operationRef.current += 1;
    };
  }, []);

  async function loadContext(
    input: PhotoMatchingContextInput,

    photos: SelectedPhoto[]
  ) {
    const operation =
      ++operationRef.current;

    const isCurrent = () =>
      mountedRef.current &&
      operationRef.current === operation;

    setIsLoading(true);

    setError(null);

    setContext(null);

    setMatches([]);

    try {
      const response =
        await getPhotoMatchingContextAction(
          input
        );

      if (!isCurrent()) {
        return;
      }

      if (!response.success) {
        setError(response.error);

        return;
      }

      setContext(response.data);

      setMatches(
        matchParticipantPhotos(
          photos,
          response.data
        )
      );
    } catch {
      if (isCurrent()) {
        setError(
          "Participant matching data could not be loaded."
        );
      }
    } finally {
      if (isCurrent()) {
        setIsLoading(false);
      }
    }
  }

  function assignParticipant(
    photoId: string,

    participantId: string
  ) {
    if (!context || isLoading) {
      return;
    }

    const participant =
      context.participants.find(
        (item) =>
          item.id === participantId
      );

    if (!participant) {
      return;
    }

    setMatches((previous) =>
      enforceUniquePhotoAssignments(
        previous.map((match) =>
          match.photo.id === photoId
            ? {
                ...match,

                participant,

                status: "MATCHED",

                method: "MANUAL",

                replaceExistingPhoto: false,

                message: null,
              }
            : match
        )
      )
    );
  }

  function clearAssignment(
    photoId: string
  ) {
    setMatches((previous) =>
      enforceUniquePhotoAssignments(
        previous.map((match) =>
          match.photo.id === photoId
            ? {
                ...match,

                participant: null,

                status: "UNMATCHED",

                method: null,

                replaceExistingPhoto: false,

                message:
                  "Select a participant manually.",
              }
            : match
        )
      )
    );
  }

  function confirmReplacement(
    photoId: string,

    confirmed: boolean
  ) {
    setMatches((previous) =>
      previous.map((match) =>
        match.photo.id === photoId &&
        match.participant?.hasExistingPhoto
          ? {
              ...match,

              replaceExistingPhoto:
                confirmed,
            }
          : match
      )
    );
  }

  function rerunMatching(
    photos: SelectedPhoto[]
  ) {
    if (!context || isLoading) {
      return;
    }

    setMatches(
      matchParticipantPhotos(
        photos,
        context
      )
    );
  }

  function resetMatching() {
    operationRef.current += 1;

    setContext(null);

    setMatches([]);

    setError(null);

    setIsLoading(false);
  }

  const summary = useMemo(
    () =>
      createPhotoMatchingSummary(
        matches
      ),
    [matches]
  );

  const readyMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          match.status === "MATCHED" &&
          match.participant !== null &&
          (
            !match.participant.hasExistingPhoto ||
            match.replaceExistingPhoto
          )
      ),
    [matches]
  );

  return {
    context,

    matches,

    summary,

    readyMatches,

    isLoading,

    error,

    loadContext,

    assignParticipant,

    clearAssignment,

    confirmReplacement,

    rerunMatching,

    resetMatching,
  };
}