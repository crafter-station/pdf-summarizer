"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePDFStore } from "@/stores/pdf-store";
import type { Highlight } from "@/types/highlight";
import { getCategoryById } from "@/types/highlight";

interface QuicklinkItemProps {
  highlight: Highlight;
}

export function QuicklinkItem({ highlight }: QuicklinkItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(highlight.name);

  const scrollToHighlight = usePDFStore((state) => state.scrollToHighlight);
  const updateHighlightName = usePDFStore((state) => state.updateHighlightName);
  const removeHighlight = usePDFStore((state) => state.removeHighlight);

  const category = getCategoryById(highlight.categoryId);

  const handleClick = useCallback(() => {
    if (!isEditing) {
      scrollToHighlight(highlight.id);
    }
  }, [isEditing, scrollToHighlight, highlight.id]);

  const handleSave = useCallback(() => {
    if (editValue.trim()) {
      updateHighlightName(highlight.id, editValue.trim());
    } else {
      setEditValue(highlight.name);
    }
    setIsEditing(false);
  }, [editValue, highlight.id, highlight.name, updateHighlightName]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleSave();
      } else if (e.key === "Escape") {
        setEditValue(highlight.name);
        setIsEditing(false);
      }
    },
    [handleSave, highlight.name],
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      removeHighlight(highlight.id);
    },
    [removeHighlight, highlight.id],
  );

  const handleEdit = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  }, []);

  return (
    <div
      // Using div with role="button" to avoid hydration error (button inside button)
      role="button"
      tabIndex={0}
      className="group relative flex w-full max-w-full min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Category color indicator */}
      <div
        className="h-3 w-3 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
        title={category.name}
      />

      {/* Name - editable or display */}
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className="h-7 text-sm w-full"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <p className="truncate text-sm font-medium">{highlight.name}</p>
        )}

        {/* Full text preview */}
        <p className="truncate text-xs text-muted-foreground mt-0.5">
          {highlight.content.text}
        </p>
      </div>

      {/* Action buttons - Absolute positioned to ensure visibility without layout shift if space is tight */}
      <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100 bg-background/80 backdrop-blur-sm rounded-md ml-auto pl-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={handleEdit}
          title="Edit name"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <title>Edit</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-destructive hover:text-destructive"
          onClick={handleDelete}
          title="Delete highlight"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <title>Delete</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </Button>
      </div>
    </div>
  );
}
