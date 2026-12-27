"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function EvalsError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        className="mb-6 -ml-2"
        render={
          <Link href="/story-demo">
            <ArrowLeft className="mr-1.5 size-4" /> Back to the chatbot
          </Link>
        }
      />
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>This run isn&apos;t available</CardTitle>
          <CardDescription>
            Couldn&apos;t load eval data — the{" "}
            <code className="rounded bg-muted px-1 text-xs">rag_demo</code>{" "}
            schema may not be added to Supabase&apos;s exposed schemas yet
            (Settings → API → Data API), or this run doesn&apos;t exist.
          </CardDescription>
        </CardHeader>
      </Card>
      <Button variant="ghost" size="sm" className="mt-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
