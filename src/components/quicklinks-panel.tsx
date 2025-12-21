"use client";

import { useMemo } from "react";
import { QuicklinkItem } from "@/components/quicklink-item";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePDFStore } from "@/stores/pdf-store";
import { CATEGORIES } from "@/types/highlight";

export function QuicklinksPanel() {
  const highlights = usePDFStore((state) => state.highlights);
  const pdfName = usePDFStore((state) => state.pdfName);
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
          Upload a PDF to start highlighting and creating quicklinks
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="shrink-0 border-b p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Quicklinks</h2>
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
        <p className="mt-1 text-xs text-muted-foreground truncate">{pdfName}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {highlights.length} highlight{highlights.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Highlights list */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {highlights.length === 0 ? (
            <div className="text-center py-8">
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
                  <div className="flex items-center gap-2 mb-3">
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
