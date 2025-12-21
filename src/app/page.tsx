"use client";

import { useEffect, useRef } from "react";

import { PDFViewer } from "@/components/pdf-viewer";
import { Sidebar } from "@/components/sidebar";
import { UploadZone } from "@/components/upload-zone";
import { extractPdfText } from "@/lib/pdf-text-extractor";
import { usePDFStore } from "@/stores/pdf-store";

export default function Home() {
  const pdfUrl = usePDFStore((state) => state.pdfUrl);
  const pdfText = usePDFStore((state) => state.pdfText);
  const setPdfText = usePDFStore((state) => state.setPdfText);
  const setPdfTextLoading = usePDFStore((state) => state.setPdfTextLoading);
  const setPdfTextError = usePDFStore((state) => state.setPdfTextError);

  // Track if we've already started extraction for this URL
  const extractionStartedRef = useRef<string | null>(null);

  // Extract PDF text in background when a new PDF is loaded
  useEffect(() => {
    if (!pdfUrl) {
      extractionStartedRef.current = null;
      return;
    }

    // Skip if we already have text for this PDF or already started extraction
    if (pdfText || extractionStartedRef.current === pdfUrl) {
      return;
    }

    extractionStartedRef.current = pdfUrl;

    const extractText = async () => {
      setPdfTextLoading(true);
      try {
        const text = await extractPdfText(pdfUrl);
        setPdfText(text);
      } catch (error) {
        console.error("Failed to extract PDF text:", error);
        setPdfTextError(
          error instanceof Error ? error.message : "Failed to extract text",
        );
      }
    };

    extractText();
  }, [pdfUrl, pdfText, setPdfText, setPdfTextLoading, setPdfTextError]);

  return (
    <div className="flex h-screen w-screen">
      {/* Left side - PDF Viewer */}
      <div className="h-full w-[60%] overflow-hidden">
        {pdfUrl ? (
          <PDFViewer />
        ) : (
          <div className="flex h-full items-center justify-center p-8">
            <UploadZone />
          </div>
        )}
      </div>

      {/* Right side - Sidebar with Tabs */}
      <div className="h-full w-[40%] shrink-0 overflow-hidden border-l bg-card">
        <Sidebar />
      </div>
    </div>
  );
}
