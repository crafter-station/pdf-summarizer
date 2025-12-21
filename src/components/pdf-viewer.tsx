"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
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

  // Use ref to always have the latest selectedCategory (avoids stale closure issues)
  const selectedCategoryRef = useRef(selectedCategory);
  selectedCategoryRef.current = selectedCategory;

  // Handle scroll to highlight - using DOM-based approach as fallback
  useEffect(() => {
    if (!scrollToHighlightId) return;

    console.log("[PDFViewer] Scroll requested for:", scrollToHighlightId);

    const attemptScroll = (retryCount = 0) => {
      console.log(`[PDFViewer] Attempt scroll #${retryCount + 1}`);

      // First try: use the library's scrollTo if available
      if (scrollToRef.current) {
        const highlight = highlights.find((h) => h.id === scrollToHighlightId);
        if (highlight) {
          console.log("[PDFViewer] Using library scrollTo");
          scrollToRef.current(highlight);
          clearScrollTarget();
          return;
        }
      }

      // Fallback: scroll to the highlight element in the DOM
      const highlightWrapper = document.querySelector(
        `[data-highlight-id="${scrollToHighlightId}"]`,
      );
      console.log(
        "[PDFViewer] Looking for element with data-highlight-id:",
        scrollToHighlightId,
      );
      console.log("[PDFViewer] Found wrapper:", highlightWrapper);

      if (highlightWrapper) {
        console.log("[PDFViewer] Scrolling to element via DOM");

        // Get the actual visual highlight element (the colored part)
        const highlightPart = highlightWrapper.querySelector(
          ".Highlight__part",
        ) as HTMLElement;
        const targetElement = highlightPart || highlightWrapper;

        console.log("[PDFViewer] Target element for scroll:", targetElement);

        // Find the PDF viewer's scrollable container
        const pdfContainer = document.querySelector(
          ".PdfHighlighter",
        ) as HTMLElement;

        if (pdfContainer) {
          // Get the actual highlight visual position
          const targetRect = targetElement.getBoundingClientRect();
          const containerRect = pdfContainer.getBoundingClientRect();

          console.log("[PDFViewer] Target rect:", {
            top: targetRect.top,
            height: targetRect.height,
          });
          console.log("[PDFViewer] Container rect:", {
            top: containerRect.top,
            height: containerRect.height,
          });

          // Calculate where highlight is relative to container's scroll position
          const highlightTopInContainer =
            targetRect.top - containerRect.top + pdfContainer.scrollTop;

          // Calculate scroll position that would center the highlight
          const containerHeight = pdfContainer.clientHeight;
          const highlightHeight = targetRect.height;
          const targetScroll =
            highlightTopInContainer - containerHeight / 2 + highlightHeight / 2;

          // Clamp to valid scroll bounds (respects document start/end)
          const maxScroll = pdfContainer.scrollHeight - containerHeight;
          const clampedScroll = Math.max(0, Math.min(targetScroll, maxScroll));

          console.log("[PDFViewer] Calculated scroll:", {
            highlightTopInContainer,
            containerHeight,
            highlightHeight,
            targetScroll,
            clampedScroll,
            maxScroll,
          });

          pdfContainer.scrollTo({
            top: clampedScroll,
            behavior: "smooth",
          });
        } else {
          // Fallback to scrollIntoView if container not found
          targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        // Add a brief highlight effect
        highlightWrapper.classList.add("highlight-flash");
        setTimeout(() => {
          highlightWrapper.classList.remove("highlight-flash");
        }, 1000);

        clearScrollTarget();
        return;
      }

      // Retry if element not found yet (might still be rendering)
      if (retryCount < 20) {
        setTimeout(() => attemptScroll(retryCount + 1), 100);
      } else {
        console.log(
          "[PDFViewer] Could not find highlight element after retries",
        );
        clearScrollTarget();
      }
    };

    // Small delay to ensure DOM is ready
    setTimeout(() => attemptScroll(), 50);
  }, [scrollToHighlightId, highlights, clearScrollTarget]);

  // Apply highlight colors directly to DOM elements (fallback for CSS selector issues)
  useLayoutEffect(() => {
    for (const h of highlights) {
      const category = getCategoryById(h.categoryId);
      const wrapper = document.querySelector(`[data-highlight-id="${h.id}"]`);
      if (wrapper) {
        const parts = wrapper.querySelectorAll(".Highlight__part");
        parts.forEach((part) => {
          (part as HTMLElement).style.backgroundColor = category.bgColor;
        });
      }
    }
  }, [highlights]);

  const handleSelectionFinished = useCallback(
    (
      position: ScaledPosition,
      content: Content,
      hideTipAndSelection: () => void,
    ) => {
      // Use ref to get the latest selectedCategory value
      const currentCategory = selectedCategoryRef.current;

      console.log(
        "[PDFViewer] Creating highlight with position:",
        JSON.stringify(position, null, 2),
      );
      console.log("[PDFViewer] Position pageNumber:", position.pageNumber);
      console.log("[PDFViewer] Position boundingRect:", position.boundingRect);

      const newHighlight: Omit<Highlight, "name" | "createdAt"> = {
        id: generateId(),
        position,
        content,
        comment: { text: "", emoji: "" },
        categoryId: currentCategory,
      };

      addHighlight(newHighlight);
      hideTipAndSelection();
    },
    [addHighlight],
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
          onChange={() => {}}
        />
      );

      return (
        <div
          key={h.id}
          data-highlight-id={h.id}
          data-category-id={h.categoryId}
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
            onScrollChange={() => {}}
            scrollRef={(scrollTo) => {
              console.log(
                "[PDFViewer] scrollRef callback - scrollTo function received:",
                typeof scrollTo,
              );
              scrollToRef.current = scrollTo;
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

      {/* Highlight color styles - each highlight has its own color based on category */}
      <style>{`
        ${highlights
          .map((h) => {
            const category = getCategoryById(h.categoryId);
            return `
          [data-highlight-id="${h.id}"] .Highlight__part {
            background-color: ${category.bgColor} !important;
          }`;
          })
          .join("")}
        
        /* Flash animation for scroll-to highlight */
        @keyframes highlight-flash {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .highlight-flash .Highlight__part {
          animation: highlight-flash 0.3s ease-in-out 3;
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
      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
        isSelected ? "ring-2 ring-offset-1" : "opacity-60 hover:opacity-100"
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
