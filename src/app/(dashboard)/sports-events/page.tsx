
import type { Metadata } from "next";

import {
  SportsEventsPage,
} from "@/features/sports-events/components/sports-events-page";

export const metadata: Metadata = {
  title: "Sports & Events",
};

export default function Page() {
  return <SportsEventsPage />;
}
