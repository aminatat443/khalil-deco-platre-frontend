export default function PdfDocumentViewer({ url }: { url: string }) {
  return (
    <iframe
      src={url}
      title="Aperçu PDF"
      className="min-h-0 min-w-0 flex-1 border-0 bg-[#525659]"
      type="application/pdf"
    />
  );
}
