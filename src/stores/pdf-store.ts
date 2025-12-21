"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CategoryId, Highlight } from "@/types/highlight";
import { generateHighlightName } from "@/types/highlight";

interface PDFState {
  // PDF state (not persisted - files can't be stored in localStorage)
  pdfUrl: string | null;
  pdfName: string | null;

  // Highlights (persisted)
  highlights: Highlight[];

  // Selected category for new highlights
  selectedCategory: CategoryId;

  // Scroll target for navigation
  scrollToHighlightId: string | null;

  // Actions
  setPdf: (url: string, name: string) => void;
  clearPdf: () => void;
  addHighlight: (highlight: Omit<Highlight, "name" | "createdAt">) => void;
  removeHighlight: (id: string) => void;
  updateHighlightName: (id: string, name: string) => void;
  setSelectedCategory: (category: CategoryId) => void;
  scrollToHighlight: (id: string) => void;
  clearScrollTarget: () => void;
  clearAllHighlights: () => void;
  clearAll: () => void;
}

export const usePDFStore = create<PDFState>()(
  persist(
    (set, get) => ({
      pdfUrl: null,
      pdfName: null,
      highlights: [],
      selectedCategory: "concepts",
      scrollToHighlightId: null,

      setPdf: (url, name) => set({ pdfUrl: url, pdfName: name }),

      clearPdf: () => {
        const currentUrl = get().pdfUrl;
        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
        }
        set({ pdfUrl: null, pdfName: null, highlights: [] });
      },

      addHighlight: (highlight) => {
        const text = highlight.content.text || "";
        const name = generateHighlightName(text);

        set((state) => ({
          highlights: [
            ...state.highlights,
            {
              ...highlight,
              name,
              createdAt: Date.now(),
            },
          ],
        }));
      },

      removeHighlight: (id) =>
        set((state) => ({
          highlights: state.highlights.filter((h) => h.id !== id),
        })),

      updateHighlightName: (id, name) =>
        set((state) => ({
          highlights: state.highlights.map((h) =>
            h.id === id ? { ...h, name } : h,
          ),
        })),

      setSelectedCategory: (category) => set({ selectedCategory: category }),

      scrollToHighlight: (id) => set({ scrollToHighlightId: id }),

      clearScrollTarget: () => set({ scrollToHighlightId: null }),

      clearAllHighlights: () =>
        set({ highlights: [], scrollToHighlightId: null }),

      clearAll: () => {
        const currentUrl = get().pdfUrl;
        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
        }
        set({
          pdfUrl: null,
          pdfName: null,
          highlights: [],
          scrollToHighlightId: null,
        });
      },
    }),
    {
      name: "pdf-summarizer-storage",
      partialize: (state) => ({
        highlights: state.highlights,
        selectedCategory: state.selectedCategory,
      }),
    },
  ),
);
