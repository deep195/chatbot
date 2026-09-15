"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BYOK_MODEL_OPTIONS } from "@/lib/openrouter/models";

export function ByokPanel({
  apiKey,
  model,
  useOwnKey,
  onSave,
  onClear,
}: {
  apiKey: string;
  model: string;
  useOwnKey: boolean;
  onSave: (apiKey: string, model: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftModel, setDraftModel] = useState(model);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setDraftKey(apiKey);
          setDraftModel(model);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant={useOwnKey ? "secondary" : "outline"}
            size="sm"
            className="gap-1.5"
          >
            <KeyRound className="size-3.5" />
            {useOwnKey ? "Using your key" : "Use your own API key"}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bring your own OpenRouter key</DialogTitle>
          <DialogDescription>
            Stored only in this browser tab and sent directly to OpenRouter —
            it never touches our server. Leave it empty to keep using the
            free default model.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="byok-key">OpenRouter API key</Label>
            <Input
              id="byok-key"
              type="password"
              autoComplete="off"
              placeholder="sk-or-v1-..."
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="byok-model">Model</Label>
            <Select
              value={draftModel}
              onValueChange={(v) => v && setDraftModel(v)}
            >
              <SelectTrigger id="byok-model" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BYOK_MODEL_OPTIONS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClear();
              setDraftKey("");
              setOpen(false);
            }}
          >
            Clear &amp; use free model
          </Button>
          <Button
            size="sm"
            disabled={!draftKey.trim()}
            onClick={() => {
              onSave(draftKey.trim(), draftModel);
              setOpen(false);
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
