import type { Metadata } from "next";
import { BoothApp } from "@/components/booth/BoothApp";

export const metadata: Metadata = { title: "フォトブース · HIGASHIKAWA GAME" };

export default function Booth() {
  return <BoothApp />;
}
