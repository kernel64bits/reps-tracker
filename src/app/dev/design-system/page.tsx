import type { Metadata } from "next";
import { Showcase } from "./showcase";
import "./showcase.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Design system · Reps tracker",
};
export default function DesignSystemPage() {
  return <Showcase />;
}
