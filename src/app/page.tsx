"use client";

import { PDFViewer } from "@/components/pdf-viewer";
import { QuicklinksPanel } from "@/components/quicklinks-panel";
import { UploadZone } from "@/components/upload-zone";
import { usePDFStore } from "@/stores/pdf-store";

export default function Home() {
  const pdfUrl = usePDFStore((state) => state.pdfUrl);

  return (
    <div className="flex h-screen w-screen">
      {/* Left side - PDF Viewer */}
      <div className="w-[60%] h-full overflow-hidden">
        {pdfUrl ? (
          <PDFViewer />
        ) : (
          <div className="flex h-full items-center justify-center p-8">
            <UploadZone />
          </div>
        )}
      </div>

      {/* Right side - Quicklinks Panel */}
      <div className="w-[40%] shrink-0 border-l bg-card h-full overflow-hidden">
        <QuicklinksPanel />
      </div>
    </div>
  );
}
