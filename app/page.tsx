import Link from "next/link";
import { HospitalDemo } from "@/components/hospital/HospitalDemo";

export const metadata = {
  title: "Who gets to see the patient file? A simple AI privacy demo",
  description:
    "One made-up patient, three hospital staff asking an AI about her, and the tests that check it keeps secrets.",
};

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-5 py-8 sm:px-8">
      <HospitalDemo />
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
        <span>The patient is made up. The AI is a free open model answering live.</span>
        <Link href="/story-demo" className="hover:text-foreground">
          Also see the story chatbot demo
        </Link>
      </footer>
    </div>
  );
}
