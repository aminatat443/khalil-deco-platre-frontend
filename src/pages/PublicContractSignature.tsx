import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, Eraser, LoaderCircle, PenLine } from "lucide-react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";

type PublicContractData = {
  documentType: "contract" | "payment" | "reception" | "handover" | "special_situation" | "refusal";
  number: string;
  clientName: string;
  companyName: string;
  quoteNumber: string;
  projectAddress: string;
  workDescription: string;
  expiresAt: string;
};

const documentTypeLabels: Record<PublicContractData["documentType"], string> = {
  contract: "contrat",
  payment: "reçu de paiement",
  reception: "procès-verbal de réception",
  handover: "document de remise",
  special_situation: "document de situation particulière",
  refusal: "décharge de refus",
};

export default function PublicContractSignature() {
  const { token = "" } = useParams();
  const endpoint = `/public/contracts/signatures/${encodeURIComponent(token)}`;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const pdfUrlRef = useRef("");
  const [data, setData] = useState<PublicContractData | null>(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let disposed = false;
    let objectUrl = "";
    void Promise.all([
      api<PublicContractData>(endpoint),
      api<Blob>(`${endpoint}/pdf`),
    ]).then(([contract, pdf]) => {
      objectUrl = URL.createObjectURL(pdf);
      if (disposed) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      pdfUrlRef.current = objectUrl;
      setData(contract);
      setPdfUrl(objectUrl);
    }).catch((reason: unknown) => {
      if (!disposed) setError(reason instanceof Error ? reason.message : "Ce lien de signature est invalide ou expiré.");
    }).finally(() => {
      if (!disposed) setLoading(false);
    });
    return () => {
      disposed = true;
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
        pdfUrlRef.current = "";
      }
    };
  }, [endpoint]);

  const getPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
      y: (event.clientY - bounds.top) * (canvas.height / bounds.height),
    };
  };
  const startDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || busy || notice) return;
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const { x, y } = getPoint(event);
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 0.1, y + 0.1);
    context.lineWidth = 3.2;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#18271f";
    context.stroke();
    setHasInk(true);
  };
  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    event.preventDefault();
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const { x, y } = getPoint(event);
    context.lineTo(x, y);
    context.stroke();
  };
  const stopDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    canvasRef.current?.releasePointerCapture(event.pointerId);
  };
  const clearSignature = () => {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  };
  const submit = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ status: string; message: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ signature: canvas.toDataURL("image/png") }),
      });
      setNotice(result.message);
      setHasInk(false);
      try {
        const signedPdf = await api<Blob>(`${endpoint}/pdf`);
        const nextUrl = URL.createObjectURL(signedPdf);
        if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
        pdfUrlRef.current = nextUrl;
        setPdfUrl(nextUrl);
      } catch (reason) {
        setError(reason instanceof Error ? `Signature enregistrée, mais l’aperçu signé est indisponible : ${reason.message}` : "Signature enregistrée, mais l’aperçu signé est indisponible.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La signature n’a pas pu être enregistrée.");
    } finally {
      setBusy(false);
    }
  };

  return <main className="min-h-screen bg-[#f7f5ef] px-4 py-8 text-[#243129] dark:bg-[#121713] dark:text-[#edf0e9] sm:px-6">
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-[#e2ded5] pb-5 dark:border-[#2b342c]">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#8b7654]">KHALIL DÉCO PLÂTRE</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">Signature du {data ? documentTypeLabels[data.documentType] : "document"}</h1>
        <p className="mt-2 text-sm text-[#73786f] dark:text-[#aab3a8]">Vérifiez les informations du document, puis dessinez votre signature dans l’espace prévu.</p>
      </header>

      {loading && <div className="flex items-center gap-2 py-12 text-sm"><LoaderCircle className="animate-spin" size={18} />Chargement du contrat…</div>}
      {error && <div role="alert" className="border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-[#271b1b] dark:text-red-200">{error}</div>}
      {data && <>
        <section className="grid gap-3 border border-[#e2ded5] bg-white p-4 text-sm dark:border-[#2b342c] dark:bg-[#1b221c] sm:grid-cols-2">
          <div><p className="text-xs text-[#73786f]">Contrat</p><p className="mt-1 font-semibold">{data.number} · {data.companyName}</p></div>
          <div><p className="text-xs text-[#73786f]">Client</p><p className="mt-1 font-semibold">{data.clientName}</p></div>
          <div><p className="text-xs text-[#73786f]">Devis associé</p><p className="mt-1 font-semibold">{data.quoteNumber || "—"}</p></div>
          <div><p className="text-xs text-[#73786f]">Adresse du chantier</p><p className="mt-1 font-semibold">{data.projectAddress || "—"}</p></div>
          {data.workDescription && <div className="sm:col-span-2"><p className="text-xs text-[#73786f]">Travaux</p><p className="mt-1">{data.workDescription}</p></div>}
          <p className="border-t pt-3 text-xs text-[#73786f] sm:col-span-2">Lien à usage unique · valable jusqu’au {new Date(data.expiresAt).toLocaleString("fr-FR")} ou jusqu’à l’enregistrement de votre signature.</p>
        </section>

        {pdfUrl && <section className="overflow-hidden border border-[#e2ded5] bg-white dark:border-[#2b342c]">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">Aperçu du document</h2>
          <iframe title={`Aperçu du contrat ${data.number}`} src={pdfUrl} className="h-[55vh] min-h-80 w-full bg-white" />
        </section>}

        {!notice && <section className="space-y-3 border border-[#e2ded5] bg-white p-4 dark:border-[#2b342c] dark:bg-[#1b221c]">
          <div><h2 className="text-sm font-semibold">Votre signature</h2><p className="mt-1 text-xs text-[#73786f] dark:text-[#aab3a8]">La signature sera enregistrée pour cette version du contrat. Ce lien ne vérifie pas votre identité.</p></div>
          <canvas
            ref={canvasRef}
            width={900}
            height={220}
            aria-label="Zone pour dessiner la signature du client"
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
            className="h-44 w-full touch-none border border-dashed border-[#b9b7ae] bg-[#fffefa]"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={clearSignature} disabled={!hasInk || busy} className="inline-flex min-h-10 items-center gap-2 border px-3 text-sm disabled:opacity-50"><Eraser size={15} />Effacer</button>
            <button type="button" onClick={() => void submit()} disabled={!hasInk || busy} className="inline-flex min-h-10 items-center gap-2 bg-[#293b32] px-4 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? <LoaderCircle className="animate-spin" size={15} /> : <PenLine size={15} />}Confirmer et enregistrer ma signature
            </button>
          </div>
        </section>}
        {notice && <div role="status" className="flex flex-wrap items-center justify-between gap-3 border border-[#c6d1c7] bg-[#eef4ed] p-4 text-sm text-[#293b32] dark:border-[#3a5140] dark:bg-[#1b2a1e] dark:text-[#d4e4d5]">
          <span className="flex items-start gap-2"><Check size={18} className="mt-0.5 shrink-0" /><span>{notice} Le document signé a été actualisé.</span></span>
          {pdfUrl && <a href={pdfUrl} download={`${data.number}.pdf`} className="inline-flex min-h-10 items-center border border-[#aebfae] px-3 text-xs font-semibold hover:bg-white dark:border-[#3a5140] dark:hover:bg-[#223225]">Télécharger le document signé</a>}
        </div>}
      </>}
    </div>
  </main>;
}
