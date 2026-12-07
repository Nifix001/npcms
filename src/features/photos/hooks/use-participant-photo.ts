
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getPhoto,
  getPhotoId,
} from "../services/photo-storage";

interface PhotoState {
  reference: string;
  participantId: string;
  url: string | null;
  loading: boolean;
  error: string | null;
}

export function useParticipantPhoto(
  reference: string,
  participantId: string
) {
  const [state, setState] = useState<PhotoState>({
    reference: "",
    participantId: "",
    url: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    let active = true;

    let objectUrl: string | null = null;

    const photoId = getPhotoId(reference);

    if (!photoId) {
      return;
    }

    async function loadPhoto() {
      try {
        const photo = await getPhoto(photoId!);

        if (!active) return;

        if (
          !photo ||
          photo.participantId !== participantId
        ) {
          throw new Error(
            "Photograph is unavailable."
          );
        }

        objectUrl = URL.createObjectURL(
          photo.blob
        );

        setState({
          reference,
          participantId,
          url: objectUrl,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!active) return;

        setState({
          reference,
          participantId,
          url: null,
          loading: false,

          error:
            error instanceof Error
              ? error.message
              : "Unable to load photograph.",
        });
      }
    }

    void loadPhoto();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [reference, participantId]);

  if (!getPhotoId(reference)) {
    return {
      url: null,
      loading: false,
      error: null,
    };
  }

  if (
    state.reference !== reference ||
    state.participantId !== participantId
  ) {
    return {
      url: null,
      loading: true,
      error: null,
    };
  }

  return state;
}
