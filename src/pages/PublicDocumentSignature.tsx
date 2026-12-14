import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, Eraser, LoaderCircle, PenLine } from "lucide-react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { RequiredLabel } from "@/components/FormHelpers";

type PublicDocument = {
  kind: "quote" | "invoice";
  number: string;
  customer: { name: string };
  project: { location: string; description?: string };
  items: Array<{ label: string; quantity: number; unit: string; amount: number }>;
  totals: { total: number };
  expiresAt: string;
};

export default function PublicDocumentSignature({ kind }: { kind: "quote" | "invoice" }) {
  const { number = "", token = "" } = useParams();
  const endpoint = `/public/${kind}-signatures/${encodeURIComponent(number)}/${encodeURIComponent(token)}`;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const pdfUrlRef = useRef("");
  const [data, setData] = useState<PublicDocument | null>(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [signerName, setSignerName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let disposed = false;
    let objectUrl = "";
    void Promise.all([api<PublicDocument>(endpoint), api<Blob>(`${endpoint}/pdf`)])
      .then(([document, pdf]) => {
        objectUrl = URL.createObjectURL(pdf);
        if (disposed) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        pdfUrlRef.current = objectUrl;
        setData(document);
        setSignerName(document.customer.name);
        setPdfUrl(objectUrl);
      })
      .catch((reason: unknown) => {
        if (!disposed) setError(reason instanceof Error ? reason.message : "Ce lien de signature est invalide ou expiré.");
      })
      .finally(() => { if (!disposed) setLoading(false); });
    return () => {
      disposed = true;
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current);
        pdfUrlRef.current = "";
      }
    };
  }, [endpoint]);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * (canvas.width / bounds.width), y: (event.clientY - bounds.top) * (canvas.height / bounds.height) };
  };
  const startDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || busy || notice) return;
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const { x, y } = point(event);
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
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const { x, y } = point(event);
    context.lineTo(x, y);
    context.stroke();
  };
  const stopDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    canvasRef.current?.releasePointerCapture(event.pointerId);
  };
  const clear = () => {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, canvasRef.current?.width || 0, canvasRef.current?.height || 0);
    setHasInk(false);
  };
  const submit = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk || signerName.trim().length < 2) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ signedAt: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ signature: canvas.toDataURL("image/png"), signerName: signerName.trim() }),
      });
      setNotice(kind === "quote"
        ? `Le devis a été accepté et signé le ${new Date(result.signedAt).toLocaleString("fr-FR")}.`
        : `La réception de la facture a été signée le ${new Date(result.signedAt).toLocaleString("fr-FR")}. Cette signature ne vaut pas paiement.`);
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
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">{kind === "quote" ? "Signature et acceptation du devis" : "Accusé de réception de la facture"}</h1>
      </header>
      {loading && <div className="flex items-center gap-2 py-12 text-sm"><LoaderCircle className="animate-spin" size={18} />Chargement du document…</div>}
      {error && <div role="alert" className="border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-[#271b1b] dark:text-red-200">{error}</div>}
      {data && <>
        <section className="grid gap-3 border border-[#e2ded5] bg-white p-4 text-sm dark:border-[#2b342c] dark:bg-[#1b221c] sm:grid-cols-2">
          <div><p className="text-xs text-[#73786f]">{kind === "quote" ? "Devis" : "Facture"}</p><p className="mt-1 font-semibold">{data.number}</p></div>
          <div><p className="text-xs text-[#73786f]">Client</p><p className="mt-1 font-semibold">{data.customer.name}</p></div>
          <div><p className="text-xs text-[#73786f]">Chantier</p><p className="mt-1 font-semibold">{data.project.location || "—"}</p></div>
          <div><p className="text-xs text-[#73786f]">Montant total</p><p className="mt-1 font-semibold">{new Intl.NumberFormat("fr-FR").format(data.totals.total)} FCFA</p></div>
          {kind === "invoice" && <p className="border-t pt-3 text-xs text-[#73786f] sm:col-span-2">Votre signature confirme uniquement la réception de la facture et ne vaut pas paiement.</p>}
          <p className="border-t pt-3 text-xs text-[#73786f] sm:col-span-2">Lien à usage unique · valable jusqu’au {new Date(data.expiresAt).toLocaleString("fr-FR")} ou jusqu’à la signature.</p>
        </section>
        {pdfUrl && <section className="overflow-hidden border border-[#e2ded5] bg-white dark:border-[#2b342c]">
          <h2 className="border-b px-4 py-3 text-sm font-semibold">Aperçu du document</h2>
          <iframe title={`Aperçu ${data.number}`} src={pdfUrl} className="h-[55vh] min-h-80 w-full bg-white" />
        </section>}
        {!notice && <section className="space-y-3 border border-[#e2ded5] bg-white p-4 dark:border-[#2b342c] dark:bg-[#1b221c]">
          <div><h2 className="text-sm font-semibold">Votre signature</h2><p className="mt-1 text-xs text-[#73786f] dark:text-[#aab3a8]">{kind === "quote" ? "La signature vaut acceptation de ce devis." : "La signature consigne la réception de la facture, sans modifier son statut de paiement."}</p></div>
          <label className="block text-xs font-medium"><RequiredLabel>Nom du signataire</RequiredLabel><input required value={signerName} onChange={(event) => setSignerName(event.target.value)} maxLength={160} className="mt-1.5 h-11 w-full border border-[#dedbd3] bg-white px-3 text-sm dark:border-[#333d34] dark:bg-[#1b221c]" /></label>
          <canvas ref={canvasRef} width={900} height={220} aria-label="Zone pour dessiner la signature du client" onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} className="h-44 w-full touch-none border border-dashed border-[#b9b7ae] bg-[#fffefa]" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={clear} disabled={!hasInk || busy} className="inline-flex min-h-10 items-center gap-2 border px-3 text-sm disabled:opacity-50"><Eraser size={15} />Effacer</button>
            <button type="button" onClick={() => void submit()} disabled={!hasInk || signerName.trim().length < 2 || busy} className="inline-flex min-h-10 items-center gap-2 bg-[#293b32] px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin" size={15} /> : <PenLine size={15} />}Confirmer et enregistrer</button>
          </div>
        </section>}
        {notice && <div role="status" className="flex flex-wrap items-center justify-between gap-3 border border-[#c6d1c7] bg-[#eef4ed] p-4 text-sm text-[#293b32] dark:border-[#3a5140] dark:bg-[#1b2a1e] dark:text-[#d4e4d5]">
          <span className="flex items-start gap-2"><Check size={18} className="mt-0.5 shrink-0" /><span>{notice} Le lien est maintenant expiré et le document signé a été actualisé.</span></span>
          {pdfUrl && <a href={pdfUrl} download={`${data.number}.pdf`} className="inline-flex min-h-10 items-center border border-[#aebfae] px-3 text-xs font-semibold hover:bg-white dark:border-[#3a5140] dark:hover:bg-[#223225]">Télécharger le document signé</a>}
        </div>}
      </>}
    </div>
  </main>;
}
