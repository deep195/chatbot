import Link from "next/link";
import { BookOpen, FlaskConical } from "lucide-react";
import { HospitalDemo } from "@/components/hospital/HospitalDemo";

export const metadata = {
  title: "Who gets to see the patient file? An AI access-control demo",
  description:
    "One made-up patient, three people asking an AI about her, and tests that run with the access check on and off.",
};

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
      <HospitalDemo />
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Made-up patient. The AI is a free open model, answering live.</span>
        <nav className="flex gap-3">
          <Link href="/story-demo" className="inline-flex items-center gap-1 hover:text-foreground">
            <BookOpen className="size-3.5" /> Story chatbot demo
          </Link>
          <Link href="/evals" className="inline-flex items-center gap-1 hover:text-foreground">
            <FlaskConical className="size-3.5" /> Story chatbot test results
          </Link>
        </nav>
      </footer>
    </div>
  );
}
