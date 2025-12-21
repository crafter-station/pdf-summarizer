"use client";

import { Pencil } from "lucide-react";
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
      console.log(
        "[QuicklinkItem] Clicked, scrolling to highlight:",
        highlight.id,
      );
      console.log("[QuicklinkItem] Highlight data:", highlight);
      scrollToHighlight(highlight.id);
    }
  }, [isEditing, scrollToHighlight, highlight.id, highlight]);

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
      role="button"
      tabIndex={0}
      className="group flex w-full items-center gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={handleClick}
      onKeyDown={(e) => {
        if (!isEditing && (e.key === "Enter" || e.key === " ")) {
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
            className="h-7 text-sm"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="flex items-center gap-2 group/title">
            <p className="truncate text-sm font-medium">{highlight.name}</p>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 opacity-0 group-hover/title:opacity-100 transition-opacity"
              onClick={handleEdit}
              title="Edit name"
            >
              <Pencil className="h-3 w-3" />
            </Button>
          </div>
        )}

        {/* Full text preview */}
        <p className="text-xs text-muted-foreground mt-0.5 break-words">
          {highlight.content.text}
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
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
