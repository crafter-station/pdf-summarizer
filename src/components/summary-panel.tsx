"use client";

import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePDFStore } from "@/stores/pdf-store";

export function SummaryPanel() {
  const {
    pdfText,
    pdfTextLoading,
    pdfTextError,
    highlights,
    summary,
    summaryLoading,
    setSummary,
    appendToSummary,
    setSummaryLoading,
    clearSummary,
  } = usePDFStore();

  const generateSummary = useCallback(async () => {
    if (!pdfText) return;

    // Clear previous summary and start loading
    clearSummary();
    setSummaryLoading(true);

    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pdfText,
          highlights: highlights.map((h) => ({
            text: h.content.text || "",
            categoryId: h.categoryId,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        appendToSummary(chunk);
      }

      setSummaryLoading(false);
    } catch (error) {
      console.error("Error generating summary:", error);
      setSummaryLoading(false);
      setSummary("Failed to generate summary. Please try again.");
    }
  }, [
    pdfText,
    highlights,
    clearSummary,
    setSummaryLoading,
    appendToSummary,
    setSummary,
  ]);

  // Show loading state while PDF text is being extracted
  if (pdfTextLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-b-2 border-muted-foreground" />
        <p className="text-sm text-foreground">Extracting PDF text...</p>
        <p className="mt-2 text-xs text-muted-foreground">
          This happens in the background while you read
        </p>
      </div>
    );
  }

  // Show error if PDF text extraction failed
  if (pdfTextError) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="mb-2 text-sm text-destructive">
          Failed to extract PDF text
        </p>
        <p className="text-xs text-muted-foreground">{pdfTextError}</p>
      </div>
    );
  }

  // Show message if no PDF text available
  if (!pdfText) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-sm text-foreground">No PDF loaded</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Upload a PDF to generate summaries
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header with generate button */}
      <div className="shrink-0 border-b p-4">
        <Button
          onClick={generateSummary}
          disabled={summaryLoading}
          className="w-full"
          variant={summary ? "outline" : "default"}
        >
          {summaryLoading ? (
            <>
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-current" />
              Generating...
            </>
          ) : summary ? (
            "Regenerate Summary"
          ) : (
            "Generate Summary"
          )}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {highlights.length} highlight{highlights.length !== 1 ? "s" : ""} will
          be included
        </p>
      </div>

      {/* Summary content */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">
          {summary ? (
            <div className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">
              {summary}
              {summaryLoading && (
                <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-foreground/50" />
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <p className="text-sm">No summary generated yet</p>
              <p className="mt-2 text-xs">
                Click the button above to generate a summary based on your
                highlights
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
