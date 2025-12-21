"use client";

import { useMemo } from "react";

import { QuicklinkItem } from "@/components/quicklink-item";
import { SummaryPanel } from "@/components/summary-panel";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePDFStore } from "@/stores/pdf-store";
import { CATEGORIES } from "@/types/highlight";

function HighlightsContent() {
  const highlights = usePDFStore((state) => state.highlights);
  const clearAllHighlights = usePDFStore((state) => state.clearAllHighlights);

  // Group highlights by category
  const groupedHighlights = useMemo(() => {
    const groups = new Map<string, typeof highlights>();

    for (const category of CATEGORIES) {
      groups.set(category.id, []);
    }

    for (const highlight of highlights) {
      const group = groups.get(highlight.categoryId);
      if (group) {
        group.push(highlight);
      }
    }

    return groups;
  }, [highlights]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="shrink-0 border-b p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Highlights</h2>
          {highlights.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground hover:text-destructive"
              onClick={clearAllHighlights}
            >
              Clear all
            </Button>
          )}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {highlights.length} highlight{highlights.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Highlights list */}
      <ScrollArea className="flex-1">
        <div className="space-y-6 p-4">
          {highlights.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">No highlights yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Select text in the PDF to create highlights
              </p>
            </div>
          ) : (
            CATEGORIES.map((category) => {
              const categoryHighlights = groupedHighlights.get(category.id);
              if (!categoryHighlights || categoryHighlights.length === 0) {
                return null;
              }

              return (
                <div key={category.id}>
                  <div className="mb-3 flex items-center gap-2">
                    <div
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <h3
                      className="text-sm font-medium"
                      style={{ color: category.color }}
                    >
                      {category.name}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      ({categoryHighlights.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {categoryHighlights
                      .sort((a, b) => a.createdAt - b.createdAt)
                      .map((highlight) => (
                        <QuicklinkItem
                          key={highlight.id}
                          highlight={highlight}
                        />
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

export function Sidebar() {
  const pdfName = usePDFStore((state) => state.pdfName);

  if (!pdfName) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <svg
          className="h-16 w-16 text-muted-foreground/50"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <title>Quicklinks Icon</title>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
        <h3 className="mt-4 text-lg font-semibold">No PDF Loaded</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Upload a PDF to start highlighting and creating summaries
        </p>
      </div>
    );
  }

  return (
    <Tabs defaultValue="highlights" className="flex h-full flex-col">
      {/* PDF name header */}
      <div className="shrink-0 border-b px-4 pt-4 pb-2">
        <p className="truncate text-xs text-muted-foreground">{pdfName}</p>
      </div>

      {/* Tab triggers */}
      <div className="shrink-0 px-4 pt-2">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="highlights">Highlights</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
        </TabsList>
      </div>

      {/* Tab contents */}
      <TabsContent
        value="highlights"
        className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden"
      >
        <HighlightsContent />
      </TabsContent>

      <TabsContent
        value="summary"
        className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden"
      >
        <SummaryPanel />
      </TabsContent>
    </Tabs>
  );
}
