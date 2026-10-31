"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export function OnboardingForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);

  async function submit(formData: FormData) {
    setSubmitting(true);
    const response = await fetch("/api/intake-reports", {
      method: "POST",
      body: formData,
    });
    setSubmitting(false);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Upload failed");
      return false;
    }

    toast.success("Added to your health record");
    router.refresh();
    return true;
  }

  async function handleFileSubmit(
    event: React.FormEvent<HTMLFormElement>,
    kind: "image" | "voice",
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("kind", kind);
    if (await submit(formData)) form.reset();
  }

  async function handleTextSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("kind", "text");
    if (await submit(formData)) form.reset();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add to your record</CardTitle>
        <CardDescription>
          Upload report photos, a voice note about your history, or write it
          out.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="image">
          <TabsList>
            <TabsTrigger value="image">Report photo</TabsTrigger>
            <TabsTrigger value="voice">Voice note</TabsTrigger>
            <TabsTrigger value="text">Write it</TabsTrigger>
          </TabsList>

          <TabsContent value="image">
            <form
              onSubmit={(event) => handleFileSubmit(event, "image")}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="image-file">Report image</Label>
                <Input
                  id="image-file"
                  name="file"
                  type="file"
                  accept="image/*"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Photos of past diagnostic reports, prescriptions, or lab
                  results. Max 10MB.
                </p>
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Uploading..." : "Upload photo"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="voice">
            <form
              onSubmit={(event) => handleFileSubmit(event, "voice")}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="voice-file">Voice note</Label>
                <Input
                  id="voice-file"
                  name="file"
                  type="file"
                  accept="audio/*"
                  capture
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Record or attach a voice note describing your past
                  diagnostics. Max 10MB.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="voice-transcript">
                  Short written summary (optional)
                </Label>
                <Textarea
                  id="voice-transcript"
                  name="transcript"
                  placeholder="Optional: summarize what the note covers"
                  rows={2}
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Uploading..." : "Upload voice note"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="text">
            <form onSubmit={handleTextSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="text-transcript">Your health history</Label>
                <Textarea
                  id="text-transcript"
                  name="transcript"
                  required
                  rows={6}
                  placeholder="Past diagnoses, medications, treatments, allergies, hospitalizations..."
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save history"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
