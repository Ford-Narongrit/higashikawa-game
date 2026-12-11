import type { Metadata } from "next";
import { MemoryApp } from "@/components/memory/MemoryApp";

export const metadata: Metadata = { title: "みんなの おもいで · HIGASHIKAWA GAME" };

export default function Board() {
  return <MemoryApp />;
}
