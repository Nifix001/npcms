import type { Metadata } from "next";

import {
  ParticipantsPage,
} from "@/features/participants/components/participants-page";

export const metadata: Metadata = {
  title: "Participants",
};

export default function Page() {
  return <ParticipantsPage />;
}