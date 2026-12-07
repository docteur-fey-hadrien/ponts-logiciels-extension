// PONTS LOGICIELS — BUNDLE DOCUMENT_IDLE (korian)
(async function() {
    try { if (window.__PONTS_GM_READY__) await window.__PONTS_GM_READY__; } catch (e) {}

/* ============================================================================
 * MODULE : NetSoins_Batch_Observations (NetSoins_Batch_Observations.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('NetSoins_Batch_Observations')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["korian.cloud"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = [];
        if (excludedPatterns.length > 0 && excludedPatterns.some(ex => href.includes(ex) || path.includes(ex))) {
            return;
        }

        const requiredPaths = [];
        if (requiredPaths.length > 0 && !requiredPaths.some(inc => href.includes(inc) || path.includes(inc))) {
            return;
        }

        window.__PONTS_BUNDLE_EXEC_DEPTH__ = (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 0) + 1;
        try {
// ==UserScript==
// @name         NetSoins - Batch Rangement Observations
// @namespace    http://tampermonkey.net/
// @version      1.2.1
// @description  Batch de rangement automatique des observations médicales et extraction batch des constantes (TA, FC, SpO2, T°, Poids) dans les dossiers résidents NetSoins Korian.
// @match        https://kdri-ext.korian.cloud/*
// @updateURL    http://localhost:8000/NetSoins_Batch_Observations.user.js
// @downloadURL  http://localhost:8000/NetSoins_Batch_Observations.user.js
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_VERSION = '1.2.1';
    const STORAGE_KEY = 'TM_NETSOINS_BATCH_OBS_QUEUE';

    // =========================================================================
    // 1. UTILITAIRES DE STOCKAGE ET PERSISTANCE
    // =========================================================================

    function getQueueData() {
        let data = null;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) data = JSON.parse(raw);
        } catch (e) {}
        if (!data || !data.items) {
            try {
                data = GM_getValue(STORAGE_KEY, null);
            } catch (e) {}
        }
        return data || {
            items: [],
            isRunning: false,
            step: 'idle',
            stepStartedAt: 0,
            currentIndex: 0
        };
    }

    function saveQueueData(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {}
        try {
            GM_setValue(STORAGE_KEY, data);
        } catch (e) {}
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function normalizeText(str) {
        return (str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[\-–—]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return (text || '').replace(/[&<>"']/g, m => map[m]);
    }

    // =========================================================================
    // 2. CONVERTISSEUR TEXTE / MARKDOWN VERS HTML RICHE POUR NETSOINS
    // =========================================================================

    function htmlToCleanMarkdown(text) {
        if (!text) return '';
        let t = text;

        // 1. Traiter les balises de saut de ligne HTML
        t = t.replace(/<\s*br\s*\/?>/gi, '\n');
        t = t.replace(/<\/(p|div|tr|h[1-6])>/gi, '\n');
        t = t.replace(/<(p|div|li|tr|h[1-6])[^>]*>/gi, '\n');
        t = t.replace(/<\s*li[^>]*>/gi, '\n- ');
        t = t.replace(/<\/\s*li>/gi, '');

        // 2. Convertir les balises et styles gras (span font-weight, strong, b) en **texte**
        t = t.replace(/<span\b[^>]*style=["'][^"']*font-weight\s*:\s*(?:bold|bolder|[6-9]00)[^"']*["'][^>]*>(.*?)<\/span>/gis, '**$1**');
        t = t.replace(/<(?:strong|b)\b[^>]*>(.*?)<\/(?:strong|b)>/gis, '**$1**');

        // 3. Convertir les balises et styles italiques en *texte*
        t = t.replace(/<span\b[^>]*style=["'][^"']*font-style\s*:\s*italic[^"']*["'][^>]*>(.*?)<\/span>/gis, '*$1*');
        t = t.replace(/<(?:em|i)\b[^>]*>(.*?)<\/(?:em|i)>/gis, '*$1*');

        // 4. Supprimer toutes les balises HTML restantes (<...>)
        t = t.replace(/<[^>]+>/g, '');

        // 5. Décoder les entités HTML courantes
        t = t.replace(/&nbsp;/gi, ' ')
             .replace(/&amp;/gi, '&')
             .replace(/&lt;/gi, '<')
             .replace(/&gt;/gi, '>')
             .replace(/&quot;/gi, '"')
             .replace(/&#0?39;/gi, "'")
             .replace(/\u00a0/g, ' ');

        // 6. Nettoyer les sauts de lignes multiples
        t = t.replace(/\n{3,}/g, '\n\n');
        return t.trim();
    }

    function formaterTexteEnHtmlRiche(input) {
        if (!input || !input.trim()) return '';

        // Nettoyer toute balise HTML parasite ou span en amont pour obtenir un Markdown parfait
        const text = htmlToCleanMarkdown(input);

        const lines = text.split(/\r?\n/);
        let htmlResult = [];
        let inList = false;
        let listType = 'ul';

        function closeListIfOpen() {
            if (inList) {
                htmlResult.push(`</${listType}>`);
                inList = false;
            }
        }

        function formatInlineMarkdown(str) {
            let res = escapeHtml(str);
            // Gras
            res = res.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            res = res.replace(/__(.+?)__/g, '<strong>$1</strong>');
            // Italique
            res = res.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
            res = res.replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g, '<em>$1</em>');
            return res;
        }

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();

            if (!line) {
                closeListIfOpen();
                continue;
            }

            // Titres Markdown (# Titre, ## Titre...)
            const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (headerMatch) {
                closeListIfOpen();
                const content = formatInlineMarkdown(headerMatch[2]);
                htmlResult.push(`<p><strong>${content}</strong></p>`);
                continue;
            }

            // Rubriques avec deux-points (ex: "Origine & Contexte :", "Résultats détaillés :", "Conclusion :")
            const titleMatch = line.match(/^([A-ZÀ-Ý0-9\s\-_'\/]{3,}\s*:)\s*(.*)$/);
            if (titleMatch && !line.startsWith('http') && !line.includes('**')) {
                closeListIfOpen();
                const titlePart = `<strong>${escapeHtml(titleMatch[1])}</strong>`;
                const restPart = titleMatch[2] ? ` ${formatInlineMarkdown(titleMatch[2])}` : '';
                htmlResult.push(`<p>${titlePart}${restPart}</p>`);
                continue;
            }

            // Listes à puces (- item, * item, • item)
            const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
            if (bulletMatch) {
                if (!inList || listType !== 'ul') {
                    closeListIfOpen();
                    htmlResult.push('<ul>');
                    inList = true;
                    listType = 'ul';
                }
                let cleanItem = bulletMatch[1].replace(/^[-*•]\s*/, '');
                htmlResult.push(`<li>${formatInlineMarkdown(cleanItem)}</li>`);
                continue;
            }

            // Listes numérotées (1. item, 2. item)
            const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
            if (numMatch) {
                if (!inList || listType !== 'ol') {
                    closeListIfOpen();
                    htmlResult.push('<ol>');
                    inList = true;
                    listType = 'ol';
                }
                let cleanItem = numMatch[2].replace(/^[-*•]\s*/, '');
                htmlResult.push(`<li>${formatInlineMarkdown(cleanItem)}</li>`);
                continue;
            }

            // Paragraphe standard
            closeListIfOpen();
            htmlResult.push(`<p>${formatInlineMarkdown(line)}</p>`);
        }

        closeListIfOpen();
        return htmlResult.join('');
    }

    // =========================================================================
    // 3. PARSER DU LOT D'OBSERVATIONS (BALISES IDENTITÉ & CONTENU)
    // =========================================================================

    function preCleanRawText(text) {
        return htmlToCleanMarkdown(text);
    }

    function cleanResidentSearchName(rawName) {
        if (!rawName) return '';
        let name = rawName;
        // 1. Supprimer toutes les balises HTML éventuelles
        name = name.replace(/<[^>]*>/g, ' ');
        // 2. Si par mégarde "Note dossier" ou "Observation" a débordé, couper avant
        name = name.split(/(?:Note\s*dossier|Observation|Message|Compte\s*rendu|État\s*de\s*santé|Décisions\s*et\s*plan)/i)[0];
        // 3. Supprimer tout préfixe markdown ou ponctuation résiduelle en tête (*, _, #, :, etc.)
        name = name.replace(/^[\s*_#:\-]+/, '');
        // 4. Supprimer un éventuel en-tête résiduel (ex: "Identité :", "Identité patient :", "Identités.patients :", "Patient :")
        name = name.replace(/^(?:Identit[ée]s?(?:\s*(?:[.\/&\-–—]|du|de\s+la|\s+de)?\s*(?:patients?|r[ée]sidents?|\(patients?\)|\(r[ée]sidents?\)))?|(?:Patient|R[ée]sident)s?)\s*:\s*/i, '');
        name = name.replace(/^[\s*_#:\-]+/, '');
        // 5. Supprimer les civilités en début de nom (M., Mme, Monsieur, Madame, etc.)
        name = name.replace(/^(?:M\.|Mme\.|Mme|Monsieur|Madame|Mr\.|Mr|Mlle\.|Mlle|M)\s+/gi, '');
        // 6. Supprimer les parenthèses de genre (H), (F) ou autres
        name = name.replace(/\([^\)]*\)/g, ' ');
        // 7. Supprimer la mention "né le..." ou "date..." si résiduelle
        name = name.replace(/\b(?:n[ée][e]?\s*le|date\s*de\s*la\s*concertation|date\s*du\s*pr[ée]l[èe]vement)\b.*/gi, ' ');
        // 8. Supprimer les marqueurs et ponctuation résiduels au début et à la fin (*, _, #, :, parenthèses orphelines, etc.)
        name = name.replace(/^[\s*_#:\-\(\)]+|[\s*_#:\-,;\(\)]+$/g, '');
        // 9. Éliminer les tirets entre prénoms ou noms composés (remplacés par un espace)
        name = name.replace(/[\-–—]+/g, ' ');
        // 10. Normaliser les espaces
        return name.replace(/\s+/g, ' ').trim();
    }

    function extractConstantesFromText(text) {
        const res = {};
        if (!text) return res;

        // TA / PA : ex "TA 13/8", "TA : 130/80 mmHg", "PA 125/75"
        const taMatch = text.match(/\b(?:TA|PA|tension(?:\s+art[ée]rielle)?)\s*[:=]?\s*(\d{2,3})\s*[\/\-]\s*(\d{2,3})\b/i);
        if (taMatch) {
            let tas = parseInt(taMatch[1], 10);
            let tad = parseInt(taMatch[2], 10);
            if (tas > 0 && tas < 35) tas *= 10;
            if (tad > 0 && tad < 25) tad *= 10;
            if (tas >= 60 && tas <= 280 && tad >= 30 && tad <= 160) {
                res.tas = tas;
                res.tad = tad;
            }
        }

        // FC / Pouls : ex "FC 72", "Pouls : 78 bpm"
        const fcMatch = text.match(/\b(?:FC|pouls|fr[ée]quence\s+cardiaque)\s*[:=]?\s*(\d{2,3})\b/i);
        if (fcMatch) {
            const fc = parseInt(fcMatch[1], 10);
            if (fc >= 30 && fc <= 220) res.fc = fc;
        }

        // SpO2 / Saturation : ex "SpO2 97%", "Sat : 96 %"
        const spo2Match = text.match(/\b(?:SpO2|Sat(?:uration)?(?:\s*O2)?)\s*[:=]?\s*(\d{2,3})\s*%?/i);
        if (spo2Match) {
            const spo2 = parseInt(spo2Match[1], 10);
            if (spo2 >= 50 && spo2 <= 100) res.spo2 = spo2;
        }

        // Température : ex "T° 37.2", "Température : 38,1°C"
        const tempMatch = text.match(/\b(?:T°|T\s*[:=]|temp[ée]rature)\s*[:=]?\s*(3\d(?:[.,]\d)?|4[0-2](?:[.,]\d)?)\s*(?:°\s*C?)?/i);
        if (tempMatch) {
            const t = parseFloat(tempMatch[1].replace(',', '.'));
            if (t >= 34 && t <= 42.5) res.temp = t;
        }

        // Poids : ex "Poids : 68 kg", "Poids 72,5kg"
        const poidsMatch = text.match(/\b(?:poids)\s*[:=]?\s*(\d{2,3}(?:[.,]\d{1,2})?)\s*kg\b/i);
        if (poidsMatch) {
            const p = parseFloat(poidsMatch[1].replace(',', '.'));
            if (p >= 20 && p <= 250) res.poids = p;
        }

        return res;
    }

    function formatConstantesLabel(c) {
        if (!c || typeof c !== 'object') return '';
        const parts = [];
        if (c.tas && c.tad) parts.push(`TA ${c.tas}/${c.tad}`);
        if (c.fc) parts.push(`FC ${c.fc}`);
        if (c.spo2) parts.push(`SpO2 ${c.spo2}%`);
        if (c.temp) parts.push(`T° ${c.temp}°C`);
        if (c.poids) parts.push(`${c.poids} kg`);
        return parts.join(' · ');
    }

    function parseBatchObservations(rawText) {
        if (!rawText || !rawText.trim()) return [];

        const cleanedText = htmlToCleanMarkdown(rawText);

        // Délimiteur universel et strict de dossiers :
        // Supporte :
        // - '!!!' (optionnellement suivi de l'en-tête Identité / Patient)
        // - 'Identité', 'Identité patient', 'Identités.patients', 'Identité du patient', 'Identité / Patient' (seul sur la ligne ou avec colon)
        // - 'Patient', 'Résident' (seul sur la ligne ou avec colon au début de la ligne)
        // ATTENTION : Ne JAMAIS capturer le mot "patient" ou "patiente" au sein d'une phrase clinique !
        const headerKw = '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?|(?:Patient|R[ée]sident)s?)';
        const delimRegex = new RegExp(
            '(?:^|\\r?\\n)\\s*(?:' +
            '!{3,}(?:\\s*\\r?\\n\\s*(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:?\\s*)?' +
            '|' +
            '(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:?\\s*(?=\\r?\\n|$)' +
            '|' +
            '(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:\\s*' +
            ')',
            'gi'
        );

        const normalized = cleanedText.replace(delimRegex, '\n###TM_BLOCK_DELIM###\n');
        const rawBlocks = normalized.split('###TM_BLOCK_DELIM###');
        const parsedItems = [];

        for (let i = 0; i < rawBlocks.length; i++) {
            const block = rawBlocks[i].trim();
            if (!block) continue;

            const lines = block.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
            if (lines.length === 0) continue;

            const idLine = lines[0].replace(/[*_]{1,2}/g, '').trim();

            // Ignorer les blocs d'introduction comme "30 dossiers traités" ou "Début de la consigne"
            if (/dossiers\s+trait[ée]s|d[ée]but\s+de\s+la\s+consigne/i.test(idLine)) {
                continue;
            }

            // Date de naissance
            const dobMatch = idLine.match(/\b(?:n[ée](?:\(e\)|e)?\s*le)\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
            const birthDate = dobMatch ? dobMatch[1] : '';

            // Nom brut (avant virgule ou avant "né(e) le" ou avant "date de/visite")
            const rawNameMatch = idLine.match(/^([^,(]+?)(?:,?\s*\(?\s*n[ée](?:\(e\)|e)?\s*le|\s*et\s*date|\s*-?\s*date\s+(?:de|visite)|$)/i);
            const rawFullName = rawNameMatch ? rawNameMatch[1].trim() : idLine;

            const searchName = cleanResidentSearchName(rawFullName);

            // Contenu de l'observation : toutes les lignes suivantes jusqu'à '!!!' ou 'Fin de la consigne'
            const contentLines = lines.slice(1);
            let noteContent = contentLines.join('\n\n');
            noteContent = noteContent.replace(/!{3,}/g, '');
            noteContent = noteContent.replace(/Fin\s+de\s+la\s+consigne\.?/gi, '').trim();

            if (searchName && noteContent) {
                parsedItems.push({
                    id: 'netsoins_obs_' + Date.now() + '_' + i + '_' + Math.random().toString(36).substring(2, 6),
                    index: parsedItems.length + 1,
                    rawName: rawFullName,
                    searchName: searchName,
                    birthDate: birthDate,
                    content: noteContent,
                    htmlContent: formaterTexteEnHtmlRiche(noteContent),
                    constantes: extractConstantesFromText(noteContent),
                    enabled: true,
                    status: 'pending', // 'pending' | 'in_progress' | 'done' | 'error' | 'skipped'
                    errorMsg: ''
                });
            }
        }

        return parsedItems;
    }

    // =========================================================================
    // 4. INTERFACE UTILISATEUR : COCKPIT FLOTTANT DÉDIÉ NETSOINS
    // =========================================================================

    let cockpitModal = null;
    let launcherBadge = null;

    function initCockpitUI() {
        if (document.getElementById('tm-netsoins-cockpit')) return;
        if (!document.body) return;

        // --- BOUTON LANCEUR FLOTTANT ---
        launcherBadge = document.createElement('div');
        launcherBadge.id = 'tm-netsoins-launcher-badge';
        launcherBadge.innerHTML = `📂 Batch NetSoins`;
        launcherBadge.style.cssText = `
            position: fixed !important;
            bottom: 18px !important;
            right: 18px !important;
            background: linear-gradient(135deg, #0284c7, #0369a1) !important;
            color: white !important;
            padding: 8px 14px !important;
            border-radius: 20px !important;
            box-shadow: 0 4px 14px rgba(2, 132, 199, 0.4) !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            font-size: 12.5px !important;
            font-weight: 700 !important;
            cursor: pointer !important;
            z-index: 99999998 !important;
            display: none;
            user-select: none !important;
            transition: transform 0.15s ease, box-shadow 0.15s ease !important;
        `;
        launcherBadge.addEventListener('mouseenter', () => {
            launcherBadge.style.transform = 'scale(1.05)';
        });
        launcherBadge.addEventListener('mouseleave', () => {
            launcherBadge.style.transform = 'scale(1)';
        });
        launcherBadge.addEventListener('click', () => {
            cockpitModal.style.display = 'flex';
            launcherBadge.style.display = 'none';
        });
        document.body.appendChild(launcherBadge);

        // --- FENÊTRE PRINCIPALE DU COCKPIT ---
        cockpitModal = document.createElement('div');
        cockpitModal.id = 'tm-netsoins-cockpit';
        cockpitModal.style.cssText = `
            position: fixed !important;
            top: 20px !important;
            right: 20px !important;
            width: 520px !important;
            max-width: 95vw !important;
            max-height: 90vh !important;
            background: #ffffff !important;
            border-radius: 12px !important;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25) !important;
            border: 2px solid #0284c7 !important;
            z-index: 99999999 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            animation: tmNetsoinsFadeIn 0.2s ease-out !important;
        `;

        cockpitModal.innerHTML = `
            <style>
                @keyframes tmNetsoinsFadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
                .tm-ns-card:hover { border-color: #0284c7 !important; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.12) !important; }
                .tm-ns-preview p { margin: 0 0 4px 0 !important; }
                .tm-ns-preview p:last-child { margin-bottom: 0 !important; }
                .tm-ns-preview ul, .tm-ns-preview ol { margin: 2px 0 4px 18px !important; padding: 0 !important; }
                .tm-ns-preview li { margin-bottom: 2px !important; }
                .tm-ns-preview strong, .tm-ns-preview b { font-weight: 700 !important; color: #0f172a !important; }
            </style>

            <!-- Header -->
            <div id="tm-ns-header" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: white; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; cursor: grab; user-select: none;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 16px;">📂</span>
                    <span style="font-weight: 700; font-size: 13.5px;">NetSoins - Batch Observations</span>
                    <span style="background: #0284c7; font-size: 10.5px; padding: 1px 6px; border-radius: 10px;">v${SCRIPT_VERSION}</span>
                </div>
                <div style="display: flex; gap: 6px; align-items: center;">
                    <button id="tm-ns-min-btn" title="Réduire" style="background: transparent; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 2px 6px;">_</button>
                    <button id="tm-ns-close-btn" title="Fermer" style="background: transparent; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 2px 6px;">✕</button>
                </div>
            </div>

            <!-- Body -->
            <div id="tm-ns-body" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; flex: 1;">
                
                <!-- Zone de Saisie Batch -->
                <div style="border: 2px solid #0284c7; border-radius: 8px; background: #ffffff; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 2px 6px rgba(2, 132, 199, 0.1);">
                    <!-- BARRE SUPÉRIEURE AVEC BOUTON DE VALIDATION (INARRÊTABLE / JAMAIS MASQUÉ) -->
                    <div style="padding: 8px 12px; background: #f0f9ff; border-bottom: 1px solid #bae6fd; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 12.5px; font-weight: 700; color: #0369a1;">📥 Collez vos observations ci-dessous :</span>
                        </div>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <button id="tm-ns-clear-input-btn" title="Vider la zone de texte" style="background: white; border: 1px solid #cbd5e1; color: #64748b; padding: 6px 12px; border-radius: 6px; font-size: 11.5px; font-weight: 600; cursor: pointer;">
                                🧹 Effacer
                            </button>
                            <button id="tm-ns-parse-btn" title="Analyser et charger les dossiers" style="background: linear-gradient(135deg, #0284c7, #0369a1); color: white; border: none; padding: 7px 18px; border-radius: 6px; font-weight: 800; font-size: 12.5px; cursor: pointer; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.4);">
                                ⚡ Valider & Charger le lot
                            </button>
                        </div>
                    </div>
                    <!-- Zone de saisie -->
                    <div id="tm-ns-paste-area" style="padding: 8px; display: flex; flex-direction: column;">
                        <textarea id="tm-ns-raw-input" placeholder="Collez ici l'ensemble des comptes rendus Heidi (reconnaît automatiquement '**Identité**', 'État de santé', '!!!')..." style="width: 100%; height: 110px; max-height: 180px; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace; font-size: 11.5px; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; resize: vertical;"></textarea>
                    </div>
                </div>

                <!-- Commandes & Actions -->
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <button id="tm-ns-toggle-btn" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; box-shadow: 0 2px 6px rgba(16,185,129,0.3);">
                        ▶️ Lancer le rangement
                    </button>
                    <div style="display: flex; gap: 5px;">
                        <button id="tm-ns-check-all" style="background: white; border: 1px solid #cbd5e1; color: #475569; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">☑️ Tout</button>
                        <button id="tm-ns-uncheck-all" style="background: white; border: 1px solid #cbd5e1; color: #475569; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">⬜ Aucun</button>
                        <button id="tm-ns-clear-all" style="background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer;">🗑️ Vider</button>
                    </div>
                </div>

                <!-- Statut & Progression -->
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                        <span id="tm-ns-status-msg" style="font-size: 12px; font-weight: 600; color: #0284c7;">Prêt</span>
                        <span id="tm-ns-counter" style="font-size: 11.5px; font-weight: 700; color: #475569;">0 / 0</span>
                    </div>
                    <div style="width: 100%; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden;">
                        <div id="tm-ns-progress" style="width: 0%; height: 100%; background: #10b981; transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Liste des observations découpées -->
                <div id="tm-ns-items-list" style="border: 1px solid #e2e8f0; border-radius: 8px; max-height: 360px; overflow-y: auto; background: white; padding: 6px; display: flex; flex-direction: column; gap: 6px;">
                </div>

            </div>
        `;

        document.body.appendChild(cockpitModal);

        // --- Événements UI ---
        document.getElementById('tm-ns-close-btn').addEventListener('click', () => {
            cockpitModal.style.display = 'none';
            launcherBadge.style.display = 'block';
        });

        const minBtn = document.getElementById('tm-ns-min-btn');
        const bodyEl = document.getElementById('tm-ns-body');
        minBtn.addEventListener('click', () => {
            if (bodyEl.style.display === 'none') {
                bodyEl.style.display = 'flex';
                minBtn.textContent = '_';
            } else {
                bodyEl.style.display = 'none';
                minBtn.textContent = '▢';
            }
        });

        function getRawBatchInputText() {
            const pasteArea = document.getElementById('tm-ns-paste-area');
            if (pasteArea) {
                const texFrame = pasteArea.querySelector('.tex_frame, [contenteditable="true"]');
                if (texFrame) {
                    const html = texFrame.innerHTML || '';
                    const text = texFrame.innerText || '';
                    if (html.trim().length > 0) return html;
                    if (text.trim().length > 0) return text;
                }
            }
            const rawInput = document.getElementById('tm-ns-raw-input');
            if (rawInput && rawInput.value && rawInput.value.trim().length > 0) {
                return rawInput.value;
            }
            return '';
        }

        const clearInputBtn = document.getElementById('tm-ns-clear-input-btn');
        if (clearInputBtn) {
            clearInputBtn.addEventListener('click', () => {
                const pasteArea = document.getElementById('tm-ns-paste-area');
                if (pasteArea) {
                    const texFrame = pasteArea.querySelector('.tex_frame, [contenteditable="true"]');
                    if (texFrame) texFrame.innerHTML = '';
                }
                const rawInput = document.getElementById('tm-ns-raw-input');
                if (rawInput) rawInput.value = '';
            });
        }

        document.getElementById('tm-ns-parse-btn').addEventListener('click', () => {
            const rawText = getRawBatchInputText();
            const parsed = parseBatchObservations(rawText);
            if (parsed.length === 0) {
                alert("Aucune observation détectée dans le texte collé. Assurez-vous que les balises d'identité ('**Identité**' ou 'Identité :') sont bien présentes.");
                return;
            }

            const queue = getQueueData();
            queue.items = parsed;
            queue.isRunning = false;
            queue.step = 'idle';
            queue.currentIndex = 0;
            saveQueueData(queue);

            renderCockpitList();
            const statusMsg = document.getElementById('tm-ns-status-msg');
            if (statusMsg) statusMsg.textContent = `${parsed.length} dossier(s) chargé(s) avec succès ! Prêt à lancer.`;
        });

        document.getElementById('tm-ns-toggle-btn').addEventListener('click', () => {
            const queue = getQueueData();
            queue.isRunning = !queue.isRunning;
            if (queue.isRunning) {
                if (!queue.step || queue.step === 'idle') {
                    queue.step = 'search_resident';
                    queue.stepStartedAt = Date.now();
                }
            }
            saveQueueData(queue);
            renderCockpitList();
        });

        document.getElementById('tm-ns-check-all').addEventListener('click', () => toggleAllItems(true));
        document.getElementById('tm-ns-uncheck-all').addEventListener('click', () => toggleAllItems(false));
        document.getElementById('tm-ns-clear-all').addEventListener('click', () => clearEntireQueue());

        makeDraggable(cockpitModal, document.getElementById('tm-ns-header'));
    }

    function renderCockpitList() {
        const queueData = getQueueData();
        const items = queueData.items || [];
        const enabledItems = items.filter(it => it.enabled);
        const doneItems = items.filter(it => it.status === 'done');

        const counterEl = document.getElementById('tm-ns-counter');
        const progressEl = document.getElementById('tm-ns-progress');
        const listDiv = document.getElementById('tm-ns-items-list');
        const toggleBtn = document.getElementById('tm-ns-toggle-btn');

        if (!counterEl || !progressEl || !listDiv) return;

        if (toggleBtn) {
            if (queueData.isRunning) {
                toggleBtn.innerHTML = '⏸️ Mettre en pause';
                toggleBtn.style.background = '#d97706';
            } else {
                toggleBtn.innerHTML = '▶️ Lancer le rangement';
                toggleBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            }
        }

        counterEl.textContent = `${doneItems.length} / ${enabledItems.length} rangé(s)`;
        progressEl.style.width = enabledItems.length > 0 ? `${(doneItems.length / enabledItems.length) * 100}%` : '0%';

        if (items.length === 0) {
            listDiv.innerHTML = `
                <div style="text-align: center; padding: 26px 10px; color: #94a3b8; font-size: 12px;">
                    Aucune observation en attente.<br>
                    <span style="font-size: 11px;">Ouvrez <b>📥 Coller un lot</b> ci-dessus pour insérer vos comptes rendus Heidi.</span>
                </div>
            `;
            return;
        }

        let html = '';
        items.forEach((item, idx) => {
            let badgeBg = '#f1f5f9';
            let badgeColor = '#64748b';
            let statusIcon = '⏳ En attente';
            let borderColor = '#e2e8f0';

            if (!item.enabled) {
                badgeBg = '#fef2f2';
                badgeColor = '#991b1b';
                statusIcon = '⏭️ Ignoré';
            } else if (item.status === 'in_progress') {
                badgeBg = '#e0f2fe';
                badgeColor = '#0369a1';
                statusIcon = '🔄 En cours';
                borderColor = '#0284c7';
            } else if (item.status === 'done') {
                badgeBg = '#ecfdf5';
                badgeColor = '#047857';
                statusIcon = '✅ Rangé';
                borderColor = '#10b981';
            } else if (item.status === 'error') {
                badgeBg = '#fef2f2';
                badgeColor = '#dc2626';
                statusIcon = '❌ ' + (item.errorMsg || 'Erreur');
                borderColor = '#ef4444';
            }

            const constLabel = formatConstantesLabel(item.constantes);
            html += `
                <div class="tm-ns-card" style="border: 1px solid ${borderColor}; border-radius: 8px; padding: 7px 9px; display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; background: ${item.enabled ? '#ffffff' : '#f8fafc'}; transition: all 0.15s ease;">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 7px; overflow: hidden; flex: 1;">
                            <input type="checkbox" class="tm-ns-checkbox" data-id="${item.id}" ${item.enabled ? 'checked' : ''} style="cursor: pointer; width: 14px; height: 14px;">
                            <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                <span style="font-weight: 700; color: ${item.enabled ? '#0f172a' : '#94a3b8'}; font-size: 12px;">${idx + 1}. ${escapeHtml(item.searchName)}</span>
                                ${item.birthDate ? `<span style="font-size: 11px; color: #64748b;"> (né le ${escapeHtml(item.birthDate)})</span>` : ''}
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="background: ${badgeBg}; color: ${badgeColor}; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 10.5px; white-space: nowrap;">
                                ${statusIcon}
                            </span>
                            <button class="tm-ns-delete-btn" data-id="${item.id}" title="Supprimer ce dossier" style="background: transparent; border: none; color: #94a3b8; font-size: 13px; cursor: pointer; padding: 0 2px;">✕</button>
                        </div>
                    </div>

                    ${constLabel ? `<div style="font-size: 10.5px; color: #0369a1; background: #e0f2fe; padding: 3px 7px; border-radius: 4px; font-weight: 600;">🩺 ${escapeHtml(constLabel)}</div>` : ''}

                    <div class="tm-ns-preview" style="font-size: 11px; color: ${item.enabled ? '#334155' : '#94a3b8'}; background: #f8fafc; padding: 6px 9px; border-radius: 5px; border-left: 3px solid ${item.enabled ? '#0284c7' : '#cbd5e1'}; line-height: 1.4; max-height: 80px; overflow-y: auto; word-break: break-word;">
                        ${item.htmlContent || formaterTexteEnHtmlRiche(item.content)}
                    </div>
                </div>
            `;
        });

        listDiv.innerHTML = html;

        listDiv.querySelectorAll('.tm-ns-checkbox').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const id = e.target.getAttribute('data-id');
                const queue = getQueueData();
                const it = (queue.items || []).find(x => x.id === id);
                if (it) {
                    it.enabled = e.target.checked;
                    if (!it.enabled) it.status = 'skipped';
                    else if (it.status === 'skipped') it.status = 'pending';
                    saveQueueData(queue);
                    renderCockpitList();
                }
            });
        });

        listDiv.querySelectorAll('.tm-ns-delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const queue = getQueueData();
                queue.items = (queue.items || []).filter(x => x.id !== id);
                saveQueueData(queue);
                renderCockpitList();
            });
        });
    }

    function toggleAllItems(check) {
        const queue = getQueueData();
        (queue.items || []).forEach(it => {
            it.enabled = check;
            if (!check) it.status = 'skipped';
            else if (it.status === 'skipped') it.status = 'pending';
        });
        saveQueueData(queue);
        renderCockpitList();
    }

    function clearEntireQueue() {
        if (!confirm("Voulez-vous vraiment vider toutes les observations du lot ?")) return;
        const queue = {
            items: [],
            isRunning: false,
            step: 'idle',
            stepStartedAt: 0,
            currentIndex: 0
        };
        saveQueueData(queue);
        renderCockpitList();
        const statusMsg = document.getElementById('tm-ns-status-msg');
        if (statusMsg) statusMsg.textContent = 'Lot vidé';
    }

    function makeDraggable(element, handle) {
        let isDragging = false;
        let startX, startY, initialX, initialY;

        handle.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = element.getBoundingClientRect();
            initialX = rect.left;
            initialY = rect.top;
            handle.style.cursor = 'grabbing';
            element.style.transform = 'none';
            element.style.left = initialX + 'px';
            element.style.top = initialY + 'px';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            element.style.left = (initialX + dx) + 'px';
            element.style.top = (initialY + dy) + 'px';
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                handle.style.cursor = 'grab';
            }
        });
    }

    // =========================================================================
    // 5. MOTEUR D'EXÉCUTION SÉQUENTIEL NETSOINS
    // =========================================================================

    let isTickProcessing = false;

    async function runEngineTick() {
        if (isTickProcessing) return;

        const queue = getQueueData();
        if (!queue || !queue.isRunning) return;

        const items = queue.items || [];
        let currentItem = items.find(it => it.enabled && (it.status === 'in_progress' || it.status === 'pending'));

        const statusMsg = document.getElementById('tm-ns-status-msg');

        if (!currentItem) {
            queue.isRunning = false;
            queue.step = 'idle';
            saveQueueData(queue);
            if (statusMsg) statusMsg.textContent = '🎉 Toutes les observations sélectionnées sont rangées !';
            renderCockpitList();
            return;
        }

        if (currentItem.status === 'pending') {
            currentItem.status = 'in_progress';
            queue.step = 'search_resident';
            queue.stepStartedAt = Date.now();
            saveQueueData(queue);
            renderCockpitList();
        }

        isTickProcessing = true;

        try {
            // -----------------------------------------------------------------
            // ÉTAPE 1 : RECHERCHE DE L'IDENTITÉ DANS LA BARRE DE RECHERCHE
            // -----------------------------------------------------------------
            if (queue.step === 'search_resident') {
                const searchInput = document.querySelector('input.dev_search_box, input[placeholder="Rechercher"], input[type="search"]');

                if (searchInput) {
                    if (statusMsg) statusMsg.textContent = `🔍 Recherche résident : ${currentItem.searchName}`;
                    
                    searchInput.focus();
                    searchInput.value = '';
                    await sleep(150);
                    
                    searchInput.value = currentItem.searchName;
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));

                    // Émission de la touche Entrée si requis par NetSoins
                    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    searchInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));

                    queue.step = 'waiting_search_results';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 2 : ATTENTE DES RÉSULTATS ET CLIC SUR LE RÉSIDENT
            // -----------------------------------------------------------------
            else if (queue.step === 'waiting_search_results') {
                if (statusMsg) statusMsg.textContent = `⏳ Attente résultat recherche : ${currentItem.searchName}`;

                const residentItems = Array.from(document.querySelectorAll(
                    'span.link.residents[data-action="change_id_resident"], netsoins-menu-resident, .resident, [onclick*="m_resident._select"]'
                ));

                const searchTokens = normalizeText(currentItem.searchName).split(' ').filter(t => t.length >= 2);
                const birthToken = currentItem.birthDate ? currentItem.birthDate.replace(/[^\d]/g, '') : '';

                let matchedEl = null;

                for (let el of residentItems) {
                    const text = normalizeText(el.textContent || '');
                    const nameMatches = searchTokens.every(t => text.includes(t));

                    if (nameMatches) {
                        if (birthToken) {
                            const cleanedDigits = text.replace(/[^\d]/g, '');
                            if (cleanedDigits.includes(birthToken)) {
                                matchedEl = el;
                                break;
                            }
                        } else {
                            matchedEl = el;
                            break;
                        }
                    }
                }

                // Si pas de correspondance exacte avec tous les tokens, tester le premier nom de famille
                if (!matchedEl && searchTokens.length > 0) {
                    for (let el of residentItems) {
                        const text = normalizeText(el.textContent || '');
                        if (text.includes(searchTokens[0])) {
                            matchedEl = el;
                            break;
                        }
                    }
                }

                if (matchedEl) {
                    if (statusMsg) statusMsg.textContent = `📂 Ouverture dossier : ${currentItem.searchName}`;
                    queue.step = 'open_medical';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);

                    await sleep(300);
                    // Clic sur l'élément span.link ou son conteneur cliquable
                    const clickable = matchedEl.closest('span.link.residents, [onclick*="m_resident._select"]') || matchedEl;
                    clickable.click();
                    await sleep(1500); // Attente chargement du dossier
                } else if (Date.now() - (queue.stepStartedAt || 0) > 7000) {
                    // Délai dépassé sans résultat
                    if (statusMsg) statusMsg.textContent = `❌ Résident non trouvé : ${currentItem.searchName}`;
                    currentItem.status = 'error';
                    currentItem.errorMsg = 'Résident non trouvé';
                    queue.step = 'search_resident';
                    saveQueueData(queue);
                    renderCockpitList();
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 3 : CLIC SUR L'ONGLET / MENU "MÉDICAL"
            // -----------------------------------------------------------------
            else if (queue.step === 'open_medical') {
                if (statusMsg) statusMsg.textContent = `🩺 Clic sur Médical : ${currentItem.searchName}`;

                const medicalLink = document.querySelector('a[file="medical/PrescriptionVueForcee"], a[module="medical"], a.together[module="medical"]')
                                 || Array.from(document.querySelectorAll('a')).find(a => {
                                     const txt = (a.textContent || '').trim().toLowerCase();
                                     return txt.includes('médical') || txt.includes('medical');
                                 });

                if (medicalLink) {
                    queue.step = 'open_observations';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    await sleep(300);
                    medicalLink.click();
                    await sleep(1200);
                } else if (Date.now() - (queue.stepStartedAt || 0) > 6000) {
                    // Si le lien Médical n'est pas encore visible, ou si on est déjà dans la section
                    queue.step = 'open_observations';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 4 : CLIC SUR L'ONGLET "OBSERVATIONS"
            // -----------------------------------------------------------------
            else if (queue.step === 'open_observations') {
                if (statusMsg) statusMsg.textContent = `📋 Clic sur Observations : ${currentItem.searchName}`;

                const obsLink = document.querySelector('a[file="medical/Consultation"], a.together[href*="/medical/Consultation"]')
                             || Array.from(document.querySelectorAll('a')).find(a => {
                                 const txt = (a.textContent || '').trim().toLowerCase();
                                 return txt === 'observations' || txt.includes('observation');
                             });

                if (obsLink) {
                    queue.step = 'click_nouveau';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    await sleep(300);
                    obsLink.click();
                    await sleep(1200);
                } else if (Date.now() - (queue.stepStartedAt || 0) > 6000) {
                    queue.step = 'click_nouveau';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 5 : CLIC SUR LE BOUTON "NOUVEAU"
            // -----------------------------------------------------------------
            else if (queue.step === 'click_nouveau') {
                if (statusMsg) statusMsg.textContent = `➕ Clic sur Nouveau : ${currentItem.searchName}`;

                const nouveauBtn = document.querySelector('a[href*="/medical/editConsultation/"], #button_httpskdriextkoriancloudindexphpnetsoinsmedicaleditconsultation')
                                || Array.from(document.querySelectorAll('a.action_link, button')).find(el => {
                                    const txt = (el.textContent || '').trim().toLowerCase();
                                    return txt.includes('nouveau');
                                });

                if (nouveauBtn) {
                    queue.step = 'waiting_editor';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    await sleep(300);
                    nouveauBtn.click();
                } else if (Date.now() - (queue.stepStartedAt || 0) > 6000) {
                    // Si l'éditeur est déjà ouvert
                    const existingEditor = document.querySelector('div.tex_frame[contenteditable="true"]');
                    if (existingEditor) {
                        queue.step = 'waiting_editor';
                        queue.stepStartedAt = Date.now();
                        saveQueueData(queue);
                    }
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 6 : ATTENTE DE L'ÉDITEUR (3 SECONDES DE SÉCURITÉ CONFORME CONSIGNE)
            // -----------------------------------------------------------------
            else if (queue.step === 'waiting_editor') {
                const editor = document.querySelector('div.tex_frame[contenteditable="true"], .tex_frame');

                const elapsed = Date.now() - (queue.stepStartedAt || 0);
                const remainingSec = Math.max(0, Math.ceil((3000 - elapsed) / 1000));

                if (editor) {
                    if (statusMsg) statusMsg.textContent = `⏳ Chargement éditeur (${remainingSec}s)...`;

                    if (elapsed >= 3000) {
                        queue.step = 'inject_text';
                        queue.stepStartedAt = Date.now();
                        saveQueueData(queue);
                    }
                } else {
                    if (statusMsg) statusMsg.textContent = `⏳ En attente de l'éditeur...`;
                    if (elapsed > 8000) {
                        if (statusMsg) statusMsg.textContent = `❌ Éditeur introuvable pour ${currentItem.searchName}`;
                        currentItem.status = 'error';
                        currentItem.errorMsg = 'Éditeur introuvable';
                        queue.step = 'search_resident';
                        saveQueueData(queue);
                        renderCockpitList();
                    }
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 7 : INJECTION DU TEXTE DANS LA ZONE CONTENTEDITABLE
            // -----------------------------------------------------------------
            else if (queue.step === 'inject_text') {
                const editor = document.querySelector('div.tex_frame[contenteditable="true"], .tex_frame');

                if (editor) {
                    if (statusMsg) statusMsg.textContent = `✍️ Injection de l'observation : ${currentItem.searchName}`;

                    const html = currentItem.htmlContent || formaterTexteEnHtmlRiche(currentItem.content);
                    editor.focus();
                    editor.innerHTML = html;

                    // Déclenchement d'événements pour avertir le framework NetSoins
                    editor.dispatchEvent(new Event('input', { bubbles: true }));
                    editor.dispatchEvent(new Event('change', { bubbles: true }));
                    editor.dispatchEvent(new Event('keyup', { bubbles: true }));
                    editor.dispatchEvent(new Event('blur', { bubbles: true }));

                    await sleep(500);

                    queue.step = 'click_save';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 8 : CLIC SUR "ENREGISTRER"
            // -----------------------------------------------------------------
            else if (queue.step === 'click_save') {
                if (statusMsg) statusMsg.textContent = `💾 Enregistrement en cours : ${currentItem.searchName}`;

                const saveBtn = Array.from(document.querySelectorAll('span.link.action_link, button, a')).find(el => {
                    const txt = (el.textContent || '').trim();
                    const onc = el.getAttribute('onclick') || '';
                    return txt.includes('Enregistrer') || onc.includes('m_submit._button');
                });

                if (saveBtn) {
                    queue.step = 'wait_saved';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);

                    await sleep(300);
                    saveBtn.click();
                } else if (Date.now() - (queue.stepStartedAt || 0) > 5000) {
                    // Tentative d'appel direct JS de Q.m_submit._button si présent
                    try {
                        const targetWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
                        if (targetWin.Q && targetWin.Q.m_submit && targetWin.Q.m_submit._button) {
                            targetWin.Q.m_submit._button(new Event('click'), document.body, 'content_ajax', '');
                            queue.step = 'wait_saved';
                            queue.stepStartedAt = Date.now();
                            saveQueueData(queue);
                        }
                    } catch (e) {}
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 9 : CONFIRMATION D'ENREGISTREMENT ET ENCHAINEMENT CONSTANTES / SUIVANT
            // -----------------------------------------------------------------
            else if (queue.step === 'wait_saved') {
                const elapsed = Date.now() - (queue.stepStartedAt || 0);

                // Attente de la fin de sauvegarde (au moins 1.8s pour laisser l'AJAX se terminer)
                if (elapsed >= 1800) {
                    const hasConst = currentItem.constantes && Object.keys(currentItem.constantes).length > 0;
                    if (hasConst) {
                        if (statusMsg) statusMsg.textContent = `🩺 Ouverture Relevés (constantes) : ${currentItem.searchName}`;
                        queue.step = 'open_releve';
                        queue.stepStartedAt = Date.now();
                        saveQueueData(queue);
                    } else {
                        currentItem.status = 'done';
                        if (statusMsg) statusMsg.textContent = `✅ ${currentItem.searchName} rangé ! Dossier suivant...`;
                        queue.step = 'search_resident';
                        queue.stepStartedAt = Date.now();
                        saveQueueData(queue);
                        renderCockpitList();
                        await sleep(1000);
                    }
                }
            }

            // -----------------------------------------------------------------
            // ÉTAPE 10 : NAVIGATION VERS RELEVÉS & SAISIE DES CONSTANTES
            // -----------------------------------------------------------------
            else if (queue.step === 'open_releve') {
                const releveLink = document.querySelector('a[href*="/medical/ResidentReleve"], a[href*="/medical/editResidentReleve"]');
                if (releveLink) {
                    queue.step = 'click_nouveau_releve';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    await sleep(250);
                    releveLink.click();
                } else if (Date.now() - (queue.stepStartedAt || 0) > 5000) {
                    // Fallback : si l'onglet Relevés est introuvable, on valide quand même l'observation
                    currentItem.status = 'done';
                    queue.step = 'search_resident';
                    saveQueueData(queue);
                    renderCockpitList();
                }
            }

            else if (queue.step === 'click_nouveau_releve') {
                const newReleveBtn = document.querySelector('a[href*="/medical/editResidentReleve/"]')
                    || Array.from(document.querySelectorAll('a.action_link, button')).find(el => (el.textContent || '').trim().toLowerCase().includes('nouveau'));
                if (newReleveBtn) {
                    queue.step = 'fill_releve';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    await sleep(300);
                    newReleveBtn.click();
                } else if (Date.now() - (queue.stepStartedAt || 0) > 5000) {
                    currentItem.status = 'done';
                    queue.step = 'search_resident';
                    saveQueueData(queue);
                    renderCockpitList();
                }
            }

            else if (queue.step === 'fill_releve') {
                const elapsed = Date.now() - (queue.stepStartedAt || 0);
                const inputs = Array.from(document.querySelectorAll('input[type="text"], input[type="number"]'));
                const findInput = (patterns) => inputs.find(inp => {
                    const ctx = `${inp.id} ${inp.name} ${inp.placeholder} ${inp.closest('tr, div, label')?.textContent || ''}`.toLowerCase();
                    return patterns.some(p => p.test(ctx));
                });

                const setVal = (inp, val) => {
                    if (!inp || val === undefined || val === null) return false;
                    inp.focus();
                    inp.value = String(val);
                    inp.dispatchEvent(new Event('input', { bubbles: true }));
                    inp.dispatchEvent(new Event('change', { bubbles: true }));
                    inp.dispatchEvent(new Event('blur', { bubbles: true }));
                    return true;
                };

                if (inputs.length > 0 && elapsed >= 1200) {
                    const c = currentItem.constantes || {};
                    setVal(findInput([/systol/, /\btas\b/, /tension.*max/]), c.tas);
                    setVal(findInput([/diastol/, /\btad\b/, /tension.*min/]), c.tad);
                    setVal(findInput([/pouls/, /\bfc\b/, /pulsation/, /fr[ée]quence\s*card/]), c.fc);
                    setVal(findInput([/satur/, /spo2/]), c.spo2);
                    setVal(findInput([/temp[ée]rature/, /\btemp\b/]), c.temp);
                    setVal(findInput([/\bpoids\b/]), c.poids);

                    const saveBtn = Array.from(document.querySelectorAll('span.link.action_link, button, a, input[type="submit"]')).find(el => {
                        const txt = (el.textContent || el.value || '').trim();
                        const onc = el.getAttribute('onclick') || '';
                        return txt.includes('Enregistrer') || onc.includes('m_submit._button');
                    });

                    if (saveBtn) {
                        queue.step = 'wait_releve_saved';
                        queue.stepStartedAt = Date.now();
                        saveQueueData(queue);
                        await sleep(300);
                        saveBtn.click();
                    } else {
                        currentItem.status = 'done';
                        queue.step = 'search_resident';
                        saveQueueData(queue);
                        renderCockpitList();
                    }
                } else if (elapsed > 7000) {
                    currentItem.status = 'done';
                    queue.step = 'search_resident';
                    saveQueueData(queue);
                    renderCockpitList();
                }
            }

            else if (queue.step === 'wait_releve_saved') {
                if (Date.now() - (queue.stepStartedAt || 0) >= 1600) {
                    currentItem.status = 'done';
                    if (statusMsg) statusMsg.textContent = `✅ ${currentItem.searchName} (obs + constantes) rangé !`;
                    queue.step = 'search_resident';
                    queue.stepStartedAt = Date.now();
                    saveQueueData(queue);
                    renderCockpitList();
                    await sleep(800);
                }
            }
        } catch (err) {
            console.error("[NetSoins Batch Observations] Erreur dans le cycle séquentiel :", err);
        } finally {
            isTickProcessing = false;
        }
    }

    // =========================================================================
    // 6. INITIALISATION & DÉMARRAGE
    // =========================================================================

    function init() {
        initCockpitUI();
        renderCockpitList();

        // Boucle séquentielle cadencée toutes les 700ms
        setInterval(runEngineTick, 700);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module NetSoins_Batch_Observations :', err);
    }
})();
})();