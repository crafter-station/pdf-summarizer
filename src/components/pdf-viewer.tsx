"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Content, ScaledPosition } from "react-pdf-highlighter";
import {
  AreaHighlight,
  Highlight as HighlightComponent,
  PdfHighlighter,
  PdfLoader,
} from "react-pdf-highlighter";
import { usePDFStore } from "@/stores/pdf-store";
import type { CategoryId, Highlight } from "@/types/highlight";
import { CATEGORIES, getCategoryById } from "@/types/highlight";
import "react-pdf-highlighter/dist/style.css";

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

interface HighlightPopupProps {
  highlight: Highlight;
}

function HighlightPopup({ highlight }: HighlightPopupProps) {
  const category = getCategoryById(highlight.categoryId);

  return (
    <div
      className="rounded-md px-3 py-2 text-sm text-white shadow-lg"
      style={{ backgroundColor: category.color }}
    >
      <strong>{category.name}</strong>
      <p className="mt-1">{highlight.name}</p>
    </div>
  );
}

export function PDFViewer() {
  const pdfUrl = usePDFStore((state) => state.pdfUrl);
  const highlights = usePDFStore((state) => state.highlights);
  const selectedCategory = usePDFStore((state) => state.selectedCategory);
  const addHighlight = usePDFStore((state) => state.addHighlight);
  const scrollToHighlightId = usePDFStore((state) => state.scrollToHighlightId);
  const clearScrollTarget = usePDFStore((state) => state.clearScrollTarget);

  const scrollToRef = useRef<((highlight: any) => void) | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Handle scroll to highlight
  // Handle scroll to highlight
  useEffect(() => {
    if (scrollToHighlightId && isReady && scrollToRef.current) {
      const highlight = highlights.find((h) => h.id === scrollToHighlightId);
      if (highlight) {
        scrollToRef.current(highlight);
        clearScrollTarget();
      }
    }
  }, [scrollToHighlightId, isReady, highlights, clearScrollTarget]);

  const handleSelectionFinished = useCallback(
    (
      position: ScaledPosition,
      content: Content,
      hideTipAndSelection: () => void,
    ) => {
      const newHighlight: Omit<Highlight, "name" | "createdAt"> = {
        id: generateId(),
        position,
        content,
        comment: { text: "", emoji: "" },
        categoryId: selectedCategory,
      };

      addHighlight(newHighlight);
      hideTipAndSelection();
    },
    [addHighlight, selectedCategory],
  );

  const highlightTransform = useCallback(
    (
      highlight: any,
      _index: number,
      setTip: any,
      hideTip: () => void,
      _viewportToScaled: any,
      _screenshot: any,
      isScrolledTo: boolean,
    ) => {
      const h = highlight as Highlight;
      const category = getCategoryById(h.categoryId);
      const isTextHighlight = !h.content?.image;

      const component = isTextHighlight ? (
        <HighlightComponent
          key={h.id}
          isScrolledTo={isScrolledTo}
          position={highlight.position}
          comment={h.comment}
          onClick={() => {
            setTip(highlight, () => <HighlightPopup highlight={h} />);
          }}
          onMouseOver={() => {
            setTip(highlight, () => <HighlightPopup highlight={h} />);
          }}
          onMouseOut={hideTip}
        />
      ) : (
        <AreaHighlight
          key={h.id}
          isScrolledTo={isScrolledTo}
          highlight={highlight}
          onChange={() => { }}
        />
      );

      return (
        <div
          key={h.id}
          style={
            { "--highlight-color": category.bgColor } as React.CSSProperties
          }
        >
          {component}
        </div>
      );
    },
    [],
  );

  if (!pdfUrl) {
    return null;
  }

  return (
    <div className="relative h-full w-full">
      {/* Category selector */}
      <div className="absolute left-4 top-4 z-10 flex gap-2 rounded-lg bg-white/90 p-2 shadow-md backdrop-blur-sm">
        {CATEGORIES.map((cat) => (
          <CategoryButton
            key={cat.id}
            category={cat}
            isSelected={selectedCategory === cat.id}
          />
        ))}
      </div>

      <PdfLoader url={pdfUrl} beforeLoad={<LoadingSpinner />}>
        {(pdfDocument) => (
          <PdfHighlighter
            pdfDocument={pdfDocument}
            enableAreaSelection={(event) => event.altKey}
            onScrollChange={() => { }}
            scrollRef={(scrollTo) => {
              scrollToRef.current = scrollTo;
              setIsReady(true);
            }}
            onSelectionFinished={(
              position,
              content,
              hideTipAndSelection,
              _transformSelection,
            ) => {
              handleSelectionFinished(position, content, hideTipAndSelection);
              return null;
            }}
            highlightTransform={highlightTransform}
            highlights={highlights}
          />
        )}
      </PdfLoader>

      {/* Highlight color styles */}
      <style>{`
        .Highlight__part {
          background-color: ${getCategoryById(selectedCategory).bgColor} !important;
        }
      `}</style>
    </div>
  );
}

interface CategoryButtonProps {
  category: (typeof CATEGORIES)[number];
  isSelected: boolean;
}

function CategoryButton({ category, isSelected }: CategoryButtonProps) {
  const setSelectedCategory = usePDFStore((state) => state.setSelectedCategory);

  return (
    <button
      type="button"
      onClick={() => setSelectedCategory(category.id as CategoryId)}
      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${isSelected ? "ring-2 ring-offset-1" : "opacity-60 hover:opacity-100"
        }`}
      style={{
        backgroundColor: category.bgColor,
        color: category.color,
        ...(isSelected ? { ringColor: category.color } : {}),
      }}
    >
      {category.name}
    </button>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-500" />
    </div>
  );
}
