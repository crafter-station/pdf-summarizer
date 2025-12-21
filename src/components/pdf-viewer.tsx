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

  // Handle scroll to highlight with proper centering and animation
  useEffect(() => {
    if (!scrollToHighlightId) return;

    // Find the highlight data to get its position info
    const targetHighlight = highlights.find(
      (h) => h.id === scrollToHighlightId,
    );
    if (!targetHighlight) {
      clearScrollTarget();
      return;
    }

    // Find the PDF viewer's scrollable container
    const findScrollableContainer = (): HTMLElement | null => {
      const pdfViewer = document.querySelector(".pdfViewer");
      if (!pdfViewer) return null;

      let el: HTMLElement | null = pdfViewer as HTMLElement;
      while (el && el !== document.body) {
        const style = window.getComputedStyle(el);
        if (
          style.overflow === "auto" ||
          style.overflow === "scroll" ||
          style.overflowY === "auto" ||
          style.overflowY === "scroll"
        ) {
          return el;
        }
        el = el.parentElement;
      }
      return null;
    };

    // Calculate exact scroll position using highlight's stored position data
    const calculateExactScrollPosition = (
      pdfContainer: HTMLElement,
    ): number | null => {
      const { position } = targetHighlight;
      const pageNumber = position?.pageNumber || 1;
      const boundingRect = position?.boundingRect;

      if (!boundingRect) return null;

      // Find the target page element
      const pages = pdfContainer.querySelectorAll(".page");
      const targetPage = pages[pageNumber - 1] as HTMLElement;

      if (!targetPage) return null;

      // Get the page's position and dimensions
      const pageTop = targetPage.offsetTop;
      const pageHeight = targetPage.offsetHeight;

      // The boundingRect stores coordinates relative to the page's reference dimensions
      // We need to scale them to the actual rendered page size
      const scaleY = pageHeight / boundingRect.height;

      // Calculate the highlight's position within the page (centered on y1 and y2)
      const highlightCenterY = (boundingRect.y1 + boundingRect.y2) / 2;
      const highlightAbsoluteTop = pageTop + highlightCenterY * scaleY;

      // Calculate scroll position to center the highlight in the viewport
      const viewportCenter = pdfContainer.clientHeight / 2;
      const targetScroll = highlightAbsoluteTop - viewportCenter;

      // Clamp to valid scroll bounds
      const maxScroll = pdfContainer.scrollHeight - pdfContainer.clientHeight;
      return Math.max(0, Math.min(targetScroll, maxScroll));
    };

    // Apply animation to the highlight element
    const applyAnimation = (highlightWrapper: HTMLElement) => {
      highlightWrapper.classList.add("highlight-attention");
      setTimeout(() => {
        highlightWrapper.classList.remove("highlight-attention");
      }, 1500);
    };

    // Wait for element to be rendered and apply animation
    const waitForElementAndAnimate = (retryCount = 0) => {
      const highlightWrapper = document.querySelector(
        `[data-highlight-id="${scrollToHighlightId}"]`,
      ) as HTMLElement | null;

      if (highlightWrapper) {
        const highlightPart = highlightWrapper.querySelector(
          ".Highlight__part",
        ) as HTMLElement;
        const targetElement = highlightPart || highlightWrapper;
        const rect = targetElement.getBoundingClientRect();

        // Check if element is rendered (has dimensions)
        if (rect.height > 0) {
          applyAnimation(highlightWrapper);
          return;
        }
      }

      // Retry if element not found or not rendered yet
      if (retryCount < 30) {
        setTimeout(() => waitForElementAndAnimate(retryCount + 1), 100);
      }
    };

    // Main scroll logic
    const pdfContainer = findScrollableContainer();
    if (!pdfContainer) {
      // Fallback: use native scrollTo if container not found
      if (scrollToRef.current) {
        scrollToRef.current(targetHighlight);
      }
      clearScrollTarget();
      return;
    }

    // Calculate exact scroll position from highlight data
    const exactScroll = calculateExactScrollPosition(pdfContainer);

    if (exactScroll !== null) {
      // Perform single smooth scroll to exact position
      pdfContainer.scrollTo({
        top: exactScroll,
        behavior: "smooth",
      });

      // Wait for scroll to complete, then animate
      let animationScheduled = false;
      const onScrollEnd = () => {
        if (animationScheduled) return;
        animationScheduled = true;
        // Give a bit more time for the page to render after scroll
        setTimeout(() => waitForElementAndAnimate(), 100);
      };

      pdfContainer.addEventListener("scrollend", onScrollEnd, { once: true });
      // Fallback timeout
      setTimeout(onScrollEnd, 700);
    } else {
      // Fallback: use native scrollTo
      if (scrollToRef.current) {
        scrollToRef.current(targetHighlight);
      }
      setTimeout(() => waitForElementAndAnimate(), 200);
    }

    clearScrollTarget();
  }, [scrollToHighlightId, clearScrollTarget, highlights]);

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
