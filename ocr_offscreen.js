/**
 * Ponts Logiciels — Moteur OCR & Extraction PDF 100 % local (Offscreen Document MV3)
 * Aucune donnée patient ne quitte le poste.
 */
(function () {
    'use strict';

    let tesseractWorkerPromise = null;

    if (typeof pdfjsLib !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('ocr/pdf.worker.min.js');
    }

    async function getTesseractWorker() {
        if (!tesseractWorkerPromise) {
            tesseractWorkerPromise = (async () => {
                const worker = await Tesseract.createWorker('fra', 1, {
                    workerPath: chrome.runtime.getURL('ocr/worker.min.js'),
                    corePath: chrome.runtime.getURL('ocr'),
                    langPath: chrome.runtime.getURL('ocr/lang'),
                    workerBlobURL: false,
                    cacheMethod: 'none',
                    gzip: true
                });
                return worker;
            })().catch((err) => {
                tesseractWorkerPromise = null;
                throw err;
            });
        }
        return tesseractWorkerPromise;
    }

    function base64ToUint8Array(b64) {
        const clean = String(b64 || '').replace(/^data:[^;]+;base64,/, '');
        const bin = atob(clean);
        const len = bin.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = bin.charCodeAt(i);
        }
        return bytes;
    }

    function isPdfBytes(bytes, mimeType) {
        if (mimeType && String(mimeType).toLowerCase().includes('pdf')) return true;
        return bytes && bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    }

    function countAlphaNum(str) {
        return String(str || '').replace(/[^a-zA-Z0-9À-ÿ]/g, '').length;
    }

    async function ocrCanvasWithFallback(fullCanvas) {
        const worker = await getTesseractWorker();

        // 1. Pass rapide sur les 65 % supérieurs (en-tête patient + titre + destinataire)
        const cropH = Math.max(1, Math.round(fullCanvas.height * 0.65));
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = fullCanvas.width;
        cropCanvas.height = cropH;
        const cCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
        cCtx.fillStyle = '#ffffff';
        cCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
        cCtx.drawImage(fullCanvas, 0, 0, fullCanvas.width, cropH, 0, 0, cropCanvas.width, cropH);

        const topRes = await worker.recognize(cropCanvas);
        const topText = (topRes && topRes.data && topRes.data.text) ? topRes.data.text.trim() : '';
        cropCanvas.width = 1;
        cropCanvas.height = 1;

        if (countAlphaNum(topText) >= 30) {
            return topText;
        }

        // 2. Fallback sur la page complète si l'en-tête contient trop peu de texte
        const fullRes = await worker.recognize(fullCanvas);
        return (fullRes && fullRes.data && fullRes.data.text) ? fullRes.data.text.trim() : topText;
    }

    async function extractPdfTextOrOcr(bytes) {
        if (typeof pdfjsLib === 'undefined') {
            throw new Error('pdfjsLib non chargé dans ocr_offscreen');
        }
        const loadingTask = pdfjsLib.getDocument({ data: bytes, verbosity: 0 });
        const pdfDoc = await loadingTask.promise;

        try {
            const page1 = await pdfDoc.getPage(1);
            const txtContent1 = await page1.getTextContent();
            let textLayer = txtContent1.items.map(it => it.str || '').join(' ').replace(/\s+/g, ' ').trim();

            if (countAlphaNum(textLayer) < 60 && pdfDoc.numPages >= 2) {
                const page2 = await pdfDoc.getPage(2);
                const txtContent2 = await page2.getTextContent();
                const t2 = txtContent2.items.map(it => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
                textLayer = [textLayer, t2].filter(Boolean).join('\n');
            }

            if (countAlphaNum(textLayer) >= 40) {
                return { text: textLayer, source: 'pdf_text', pages: pdfDoc.numPages };
            }

            // PDF scanné (image sans couche texte) -> rendu canvas page 1 puis OCR Tesseract
            const rawVp = page1.getViewport({ scale: 1 });
            const maxDim = Math.max(rawVp.width, rawVp.height) || 1000;
            const scale = Math.min(2.0, 1800 / maxDim);
            const vp = page1.getViewport({ scale: Math.max(1.2, scale) });

            const canvas = document.createElement('canvas');
            canvas.width = Math.round(vp.width);
            canvas.height = Math.round(vp.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await page1.render({ canvasContext: ctx, viewport: vp }).promise;
            const ocrText = await ocrCanvasWithFallback(canvas);
            canvas.width = 1;
            canvas.height = 1;
            return { text: ocrText, source: 'ocr_pdf', pages: pdfDoc.numPages };
        } finally {
            try { await pdfDoc.destroy(); } catch (e) {}
        }
    }

    async function extractImageOcr(bytes, mimeType) {
        const type = (mimeType && String(mimeType).startsWith('image/')) ? mimeType : 'image/jpeg';
        const blob = new Blob([bytes], { type });
        const bitmap = await createImageBitmap(blob);
        try {
            const maxDim = Math.max(bitmap.width, bitmap.height) || 1;
            const ratio = maxDim > 1800 ? (1800 / maxDim) : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
            canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

            const ocrText = await ocrCanvasWithFallback(canvas);
            canvas.width = 1;
            canvas.height = 1;
            return { text: ocrText, source: 'ocr_image', pages: 1 };
        } finally {
            try { bitmap.close(); } catch (e) {}
        }
    }

    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        if (!msg || msg.type !== 'PONTS_OFFSCREEN_OCR_RUN') return false;
        const startedAt = Date.now();
        (async () => {
            try {
                const payload = msg.payload || {};
                const bytes = base64ToUint8Array(payload.base64 || '');
                if (!bytes || bytes.length === 0) {
                    sendResponse({ ok: false, error: 'Document binaire vide' });
                    return;
                }
                const out = isPdfBytes(bytes, payload.mimeType)
                    ? await extractPdfTextOrOcr(bytes)
                    : await extractImageOcr(bytes, payload.mimeType);

                sendResponse({
                    ok: true,
                    text: out.text || '',
                    source: out.source,
                    pages: out.pages || 1,
                    durationMs: Date.now() - startedAt
                });
            } catch (err) {
                sendResponse({
                    ok: false,
                    error: err ? (err.message || String(err)) : 'Erreur OCR inconnue',
                    durationMs: Date.now() - startedAt
                });
            }
        })();
        return true;
    });
})();
