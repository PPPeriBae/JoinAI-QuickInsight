import { redirect } from "next/navigation";

export default function PPTServicePage() {
  redirect("/projects/new");
  return null;
}
