// PONTS LOGICIELS — BUNDLE DOCUMENT_START (weda)

/* ============================================================================
 * MODULE : Nettoyeur_SConnect (Nettoyeur_SConnect.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Nettoyeur_SConnect')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["weda.fr", "caresquad.fr", "madeformed.com"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = ["/vitalzen/", "/foldermedical/dmp", "binarydata.aspx", "popupviewbinary", "popupevenement"];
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
// @name         Nettoyeur Anti-Pollution SConnect (Weda & Co)
// @namespace    http://tampermonkey.net/
// @version      1.1.6
// @description  Supprime automatiquement les résidus et balises "sconnect-is-installed" des zones de texte, consultations et du presse-papiers.
// @author       Antigravity
// @match        *://*.weda.fr/*
// @match        *://secure.weda.fr/*
// @match        *://*.caresquad.fr/*
// @match        *://app.caresquad.fr/*
// @match        *://*.madeformed.com/*
// @exclude      https://secure.weda.fr/vitalzen/*
// @exclude      https://*.weda.fr/vitalzen/*
// @exclude      https://secure.weda.fr/vitalzen/gestion.aspx*
// @exclude      https://*.weda.fr/vitalzen/gestion.aspx*
// @exclude      https://secure.weda.fr/FolderMedical/DMP/*
// @exclude      https://*.weda.fr/FolderMedical/DMP/*
// @exclude      https://secure.weda.fr/*BinaryData*
// @exclude      https://*.weda.fr/*BinaryData*
// @exclude      https://secure.weda.fr/*PopUpViewBinary*
// @exclude      https://*.weda.fr/*PopUpViewBinary*
// @grant        unsafeWindow
// @run-at       document-start
// @updateURL    http://localhost:8000/Nettoyeur_SConnect.user.js
// @downloadURL  http://localhost:8000/Nettoyeur_SConnect.user.js
// ==/UserScript==

(function() {
    'use strict';

    const SCRIPT_VERSION = '1.1.6';

    if (window.top !== window.self) return;
    if ((location.hostname || '').toLowerCase().includes('heidihealth.com')) return;

    // Exclusion stricte de VitalZen (télétransmission, gestion CPS / SConnect natif), DMP et visionneuses PDF/binaires
    const _hrefLower = (window.location.href || '').toLowerCase();
    const _pathLower = (window.location.pathname || '').toLowerCase();
    if (
        _hrefLower.includes('/vitalzen/') ||
        _hrefLower.includes('/foldermedical/dmp') ||
        _pathLower.includes('binarydata.aspx') ||
        _pathLower.includes('popupviewbinary') ||
        _pathLower.includes('popupevenement') ||
        _pathLower.endsWith('.pdf')
    ) {
        return;
    }

    /**
     * 0. Transformation automatique des fenêtres Popups Weda (Notes, Post-its, etc.) en vrais Onglets
     * sans casser les cibles d'iframes nommées (lecteur PDF / aperçu WEDA) ni les URLs blob:/about:blank.
     */
    try {
        if (location.hostname.includes('weda.fr')) {
            const targetWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
            const origOpen = targetWin.__WEDA_ORIG_OPEN__ || targetWin.open || window.open;
            if (origOpen && !targetWin.__WEDA_ORIG_OPEN__) {
                targetWin.__WEDA_ORIG_OPEN__ = origOpen;
            }
            if (origOpen && !targetWin.__WEDA_POPUP_TO_TAB_INSTALLED__) {
                targetWin.__WEDA_POPUP_TO_TAB_INSTALLED__ = 'sconnect';
                const isNamedFrameTarget = function (target) {
                    if (!target || typeof target !== 'string') return false;
                    const low = target.toLowerCase();
                    if (low === '_self' || low === '_parent' || low === '_top') return true;
                    if (low === '_blank') return false;
                    try {
                        const frames = document.querySelectorAll('iframe[name], frame[name]');
                        for (let i = 0; i < frames.length; i++) {
                            if (frames[i].getAttribute('name') === target) return true;
                        }
                        if (window.frames && window.frames[target]) return true;
                    } catch (e) {}
                    return false;
                };
                const tabOpener = function (url, target, features) {
                    const urlStr = String(url || '').toLowerCase().trim();
                    const curHref = (location.href || '').toLowerCase();
                    if (
                        curHref.includes('/dmp') ||
                        urlStr.includes('/dmp') ||
                        !urlStr ||
                        urlStr === 'about:blank' ||
                        urlStr.startsWith('javascript:') ||
                        urlStr.startsWith('blob:') ||
                        urlStr.startsWith('data:') ||
                        isNamedFrameTarget(target)
                    ) {
                        return origOpen.apply(targetWin, arguments);
                    }
                    return origOpen.call(targetWin, url, '_blank');
                };
                targetWin.open = tabOpener;
                window.open = tabOpener;
            }
        }
    } catch (e) {}

    // Expression régulière pour identifier la balise et ses variantes
    const SCONNECT_REGEX = /<div\s+id=["']sconnect-is-installed["'][^>]*>[\s\S]*?<\/div>/gi;
    const SCONNECT_TEXT_REGEX = /2\.16\.\d+\.\d+/g;

    /**
     * Nettoie une chaîne de texte ou du code HTML
     */
    function nettoyerTexte(str) {
        if (!str || typeof str !== 'string') return str;
        let clean = str.replace(SCONNECT_REGEX, '');
        return clean;
    }

    /**
     * 1. Interception du Copier / Coller
     * Empêche la balise SConnect de se propager via le presse-papiers
     */
    window.addEventListener('paste', function(e) {
        if (!e.clipboardData) return;
        
        const html = e.clipboardData.getData('text/html');
        const text = e.clipboardData.getData('text/plain');

        if (html && SCONNECT_REGEX.test(html)) {
            e.preventDefault();
            const cleanHtml = nettoyerTexte(html);
            const cleanText = nettoyerTexte(text);

            if (document.queryCommandSupported && document.queryCommandSupported('insertHTML')) {
                document.execCommand('insertHTML', false, cleanHtml);
            } else {
                document.execCommand('insertText', false, cleanText);
            }
        }
    }, true);

    const IS_HEIDI = (location.hostname || '').toLowerCase().includes('heidihealth.com');

    /**
     * 2. Nettoyage actif des champs de saisie (textarea, input, contenteditable)
     */
    function purgerChampsSaisie() {
        let touched = false;
        // A. Textareas et Inputs classiques
        const inputs = document.querySelectorAll('textarea, input[type="text"]');
        inputs.forEach(el => {
            if (el.value && el.value.includes('sconnect-is-installed')) {
                touched = true;
                const pos = el.selectionStart;
                el.value = nettoyerTexte(el.value);
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                if (pos) el.setSelectionRange(pos, pos);
            }
        });

        const hasSconnectDom = touched || Boolean(document.getElementById('sconnect-is-installed') || document.querySelector('[id*="sconnect"]'));
        if (!hasSconnectDom) return;

        // B. Éléments éditables (contenteditable, zones de consultation Weda)
        const editables = document.querySelectorAll('[contenteditable="true"], .stx, .sst2, [id*="Consultation"], [id*="Observation"]');
        editables.forEach(el => {
            const scElements = el.querySelectorAll('#sconnect-is-installed, [id*="sconnect"]');
            scElements.forEach(sc => sc.remove());
        });

        // C. Balises isolées injectées dans les iframes de consultation (en ignorant les visionneuses PDF/binaires)
        document.querySelectorAll('iframe').forEach(iframe => {
            try {
                const srcLow = (iframe.getAttribute('src') || '').toLowerCase();
                if (
                    srcLow.includes('binarydata') ||
                    srcLow.includes('popupviewbinary') ||
                    srcLow.includes('popupevenement') ||
                    srcLow.endsWith('.pdf') ||
                    srcLow.startsWith('blob:')
                ) {
                    return;
                }
                const doc = iframe.contentDocument || iframe.contentWindow?.document;
                if (doc && doc.contentType !== 'application/pdf') {
                    const scElements = doc.querySelectorAll('#sconnect-is-installed');
                    scElements.forEach(sc => sc.remove());
                }
            } catch (e) {
                // Ignore cross-origin iframes
            }
        });
    }

    /**
     * 3. Observer les mutations du DOM pour nettoyer en temps réel (désactivé sur Heidi pour préserver la RAM)
     */
    if (!IS_HEIDI) {
        let timeoutPurge = null;
        const observer = new MutationObserver(() => {
            if (timeoutPurge) clearTimeout(timeoutPurge);
            timeoutPurge = setTimeout(purgerChampsSaisie, 300);
        });

        // Démarrer dès que le DOM est prêt
        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
            purgerChampsSaisie();
        } else {
            window.addEventListener('DOMContentLoaded', () => {
                observer.observe(document.body, { childList: true, subtree: true });
                purgerChampsSaisie();
            });
        }

        // Balayage de sécurité régulier (uniquement si l'onglet est visible)
        setInterval(() => {
            if (!document.hidden) purgerChampsSaisie();
        }, 2500);
    }

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Nettoyeur_SConnect :', err);
    }
})();

/* ============================================================================
 * MODULE : Pont_WEDA_Batch_Notes_Dossier (Pont_WEDA_Batch_Notes_Dossier.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Pont_WEDA_Batch_Notes_Dossier')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["secure.weda.fr", "weda.fr"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = ["/vitalzen/", "popup", "/dmp", "binarydata.aspx", "popupviewbinary", "popupevenement"];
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
// @name         Pont WEDA Batch Notes Dossier
// @namespace    http://tampermonkey.net/
// @version      3.11.11
// @description  Utilitaire de rangement autonome des notes WEDA : restitution parfaite du GRAS (<strong>), des titres, des paragraphes et des listes à puces sans tirets parasites. Sauvegarde sur le réseau et reprise sur incident.
// @match        https://secure.weda.fr/*
// @exclude      https://secure.weda.fr/vitalzen/*
// @exclude      https://*.weda.fr/vitalzen/*
// @exclude      https://secure.weda.fr/vitalzen/gestion.aspx*
// @exclude      https://*.weda.fr/vitalzen/gestion.aspx*
// @exclude      *://*.weda.fr/*PopUp*
// @exclude      *://*.weda.fr/*Popup*
// @exclude      *://*.weda.fr/*popup*
// @exclude      *://*.weda.fr/*BinaryData*
// @updateURL    http://localhost:8000/Pont_WEDA_Batch_Notes_Dossier.user.js
// @downloadURL  http://localhost:8000/Pont_WEDA_Batch_Notes_Dossier.user.js
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_openInTab
// @grant        GM_xmlhttpRequest
// @connect      brice
// @connect      127.0.0.1
// @connect      brice
// @connect      localhost
// @connect      127.0.0.1
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    if (window.__PONTS_EXTENSION_ACTIVE__ && !window.__PONTS_BUNDLE_EXEC_DEPTH__) return;
    if (window.__WEDA_BATCH_NOTES_LOADED__) return;
    window.__WEDA_BATCH_NOTES_LOADED__ = true;

    const SCRIPT_VERSION = '3.11.11';
    const WEDA_FIND_PATIENT_URL = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx';

    const hrefLower = location.href.toLowerCase();
    const pathLower = (location.pathname || '').toLowerCase();

    // =========================================================================
    // 0. EXEMPTION TOTALE ET STRICTE DES PAGES DU DMP WEDA ET VISIONNEUSES PDF
    // =========================================================================
    if (
        hrefLower.includes('/dmp/') ||
        hrefLower.includes('/dmp') ||
        pathLower.includes('/dmp') ||
        hrefLower.includes('/vitalzen/') ||
        pathLower.includes('popup') ||
        pathLower.includes('binarydata.aspx') ||
        pathLower.includes('popupviewbinary') ||
        pathLower.includes('popupevenement') ||
        pathLower.endsWith('.pdf')
    ) {
        return;
    }

    // =========================================================================
    // 1. TRANSFORMATION DES POPUPS WEDA EN ONGLETS (+ FILTRAGE RANGER)
    // =========================================================================

    try {
        const targetWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        const originalOpen = targetWin.__WEDA_ORIG_OPEN__ || targetWin.open || window.open;
        if (originalOpen && !targetWin.__WEDA_ORIG_OPEN__) {
            targetWin.__WEDA_ORIG_OPEN__ = originalOpen;
        }

        const isNamedFrameTarget = function (target) {
            if (!target || typeof target !== 'string') return false;
            const low = target.toLowerCase();
            if (low === '_self' || low === '_parent' || low === '_top') return true;
            if (low === '_blank') return false;
            try {
                const frames = document.querySelectorAll('iframe[name], frame[name]');
                for (let i = 0; i < frames.length; i++) {
                    if (frames[i].getAttribute('name') === target) return true;
                }
                if (window.frames && window.frames[target]) return true;
            } catch (e) {}
            return false;
        };

        const openAsTab = function (url, target, features) {
            const urlStr = String(url || '').toLowerCase().trim();
            const currentHref = location.href.toLowerCase();

            // EXCEPTION DMP, iframes ciblées (visionneuse PDF WEDA) et URLs about:blank / blob: / data:
            if (
                currentHref.includes('/dmp') ||
                urlStr.includes('/dmp') ||
                !urlStr ||
                urlStr === 'about:blank' ||
                urlStr.startsWith('javascript:') ||
                urlStr.startsWith('blob:') ||
                urlStr.startsWith('data:') ||
                isNamedFrameTarget(target)
            ) {
                try {
                    return originalOpen.apply(targetWin, arguments);
                } catch (e) {
                    return originalOpen.apply(window, arguments);
                }
            }

            const sid = sessionStorage.getItem('TM_WEDA_ACTIVE_RANGER_SID');

            // Si c'est l'onglet de rangement automatique en cours de travail :
            // Bloquer uniquement les alertes/post-its automatiques parasites
            if (sid && (urlStr.includes('postit') || urlStr.includes('note') || urlStr.includes('alert') || urlStr.includes('memo'))) {
                console.info('[RANGER WEDA] Alerte/note patient ignorée pendant le rangement batch :', url);
                return null;
            }

            // POUR TOUS LES AUTRES POPUPS WEDA (Mode normal) :
            // On force l'ouverture en vrai NOUVEL ONGLET en omettant tout argument "features" (width, height, etc.)
            try {
                return originalOpen.call(targetWin, url, '_blank');
            } catch (e) {
                return originalOpen.call(window, url, '_blank');
            }
        };

        targetWin.__WEDA_POPUP_TO_TAB_INSTALLED__ = 'batch_notes';
        targetWin.open = openAsTab;
        window.open = openAsTab;
    } catch (e) {}

    // Règle anti-frames et éditeurs
    if (window.top !== window.self) {
        return;
    }

    // Si c'est une page de note/post-it/alerte WEDA secondaire
    const isRangerActive = !!sessionStorage.getItem('TM_WEDA_ACTIVE_RANGER_SID');
    if (isRangerActive && (hrefLower.includes('postit') || hrefLower.includes('noteform') || hrefLower.includes('alerteform') || hrefLower.includes('memoform'))) {
        try { window.close(); } catch (e) {}
        return;
    }

    // Le script de rangement ne s'exécute STRICTEMENT que sur les 3 pages principales de WEDA
    const isMainWedaPage = hrefLower.includes('findpatientform.aspx') || 
                           hrefLower.includes('patientviewform.aspx') || 
                           hrefLower.includes('consultationform.aspx');

    if (!isMainWedaPage) {
        return;
    }

    // =========================================================================
    // 2. VÉRIFICATION DU JETON DE SESSION EXCLUSIF (ISOLATION PAR ONGLET & MULTI-POSTE)
    // =========================================================================

    function isRangerWorkerTab() {
        if (!location.hostname.includes('weda.fr')) return false;
        const hash = String(location.hash || '');
        if (hash.includes('auto_range_notes=1')) {
            sessionStorage.setItem('TM_WEDA_IS_RANGER_WORKER_TAB', 'true');
            const urlParams = new URLSearchParams(hash.replace(/^#/, ''));
            const hashSid = urlParams.get('ranger_sid');
            if (hashSid) {
                sessionStorage.setItem('TM_WEDA_ACTIVE_RANGER_SID', hashSid);
                currentSid = hashSid;
            }
            return true;
        }
        return sessionStorage.getItem('TM_WEDA_IS_RANGER_WORKER_TAB') === 'true';
    }

    function getSessionSid() {
        const hashMatch = location.hash || '';
        const urlParams = new URLSearchParams(hashMatch.replace(/^#/, ''));
        const hashSid = urlParams.get('ranger_sid');

        if (hashSid) {
            sessionStorage.setItem('TM_WEDA_ACTIVE_RANGER_SID', hashSid);
            return hashSid;
        }

        if (sessionStorage.getItem('TM_WEDA_IS_RANGER_WORKER_TAB') === 'true') {
            return sessionStorage.getItem('TM_WEDA_ACTIVE_RANGER_SID');
        }
        return null;
    }

    const SERVER_HUB_URL = 'http://localhost:8000/api/notes-rangement';
    let currentSid = getSessionSid();

    function getStorageQueueKey() {
        if (!currentSid) {
            currentSid = sessionStorage.getItem('TM_WEDA_ACTIVE_RANGER_SID') 
                      || localStorage.getItem('TM_WEDA_LAST_RANGER_SID') 
                      || (typeof GM_getValue === 'function' ? GM_getValue('TM_WEDA_LAST_RANGER_SID', null) : null);
        }
        return 'TM_WEDA_QUEUE_' + (currentSid || '');
    }

    // --- UTILITAIRES DE STOCKAGE & SYNCHRONISATION RÉSEAU ---

    function getQueueData() {
        const key = getStorageQueueKey();
        let data = null;
        try {
            const raw = localStorage.getItem(key);
            if (raw) data = JSON.parse(raw);
        } catch (e) {}
        if (!data || !data.items || data.items.length === 0) {
            try {
                data = GM_getValue(key, null);
            } catch (e) {}
        }
        // Repli : scanner les sessions batch locales récentes si currentSid était vide
        if (!data || !data.items || data.items.length === 0) {
            try {
                let latestSid = null;
                let latestTime = 0;
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('TM_WEDA_QUEUE_ranger_')) {
                        const sid = k.replace('TM_WEDA_QUEUE_', '');
                        const parsed = JSON.parse(localStorage.getItem(k) || '{}');
                        const time = parsed.updatedAt || 0;
                        if (time >= latestTime && Array.isArray(parsed.items) && parsed.items.length > 0) {
                            latestTime = time;
                            latestSid = sid;
                            data = parsed;
                        }
                    }
                }
                if (latestSid) {
                    currentSid = latestSid;
                    sessionStorage.setItem('TM_WEDA_ACTIVE_RANGER_SID', latestSid);
                }
            } catch (e) {}
        }
        return data || { items: [], isRunning: false, subStatus: 'idle' };
    }

    function saveQueueData(data) {
        if (!data) return;
        if (!currentSid && data.sessionId) {
            currentSid = data.sessionId;
        }
        data.updatedAt = Date.now();
        const key = getStorageQueueKey();
        try {
            localStorage.setItem(key, JSON.stringify(data));
            if (currentSid) localStorage.setItem('TM_WEDA_LAST_RANGER_SID', currentSid);
        } catch (e) {}
        try {
            GM_setValue(key, data);
            if (currentSid) GM_setValue('TM_WEDA_LAST_RANGER_SID', currentSid);
        } catch (e) {}

        // Sauvegarde de la trace réseau en temps réel
        syncQueueToNetwork(data);
    }

    let isNetworkSyncing = false;
    function syncQueueToNetwork(data) {
        if (!data) return;
        if (typeof GM_xmlhttpRequest !== 'function') return;

        const items = data.items || [];
        // Cas d'un vidage (tampon vidé ou tous éléments supprimés)
        if (items.length === 0 || data.action === 'clear') {
            isNetworkSyncing = true;
            updateCockpitNetworkBadge('syncing', '🔄 Nettoyage réseau...');
            try {
                GM_xmlhttpRequest({
                    method: 'POST',
                    url: SERVER_HUB_URL + '/clear',
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                    data: JSON.stringify({ action: 'clear', sessionId: currentSid, items: [] }),
                    timeout: 4500,
                    onload: function () {
                        isNetworkSyncing = false;
                        updateCockpitNetworkBadge('online', '🟢 Réseau vidé (0)');
                        console.info('[RANGER WEDA] ✅ Trace réseau réinitialisée suite au vidage local.');
                    },
                    onerror: function () {
                        isNetworkSyncing = false;
                        updateCockpitNetworkBadge('offline', '🟠 Réseau indisponible');
                    },
                    ontimeout: function () {
                        isNetworkSyncing = false;
                        updateCockpitNetworkBadge('offline', '🟠 Réseau timeout');
                    }
                });
            } catch (e) {
                isNetworkSyncing = false;
            }
            return;
        }

        isNetworkSyncing = true;
        updateCockpitNetworkBadge('syncing', '🔄 Sync...');

        try {
            // 🛡️ SÉCURITÉ MULTI-POSTE : Ne jamais diffuser isRunning: true sur le réseau local !
            // La trace réseau est purement informative et historique, pas un coordinateur d'exécution.
            const netData = Object.assign({}, data, {
                isRunning: false,
                subStatus: 'idle'
            });
            GM_xmlhttpRequest({
                method: 'POST',
                url: SERVER_HUB_URL,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                data: JSON.stringify(netData),
                timeout: 4500,
                onload: function (res) {
                    isNetworkSyncing = false;
                    if (res.status === 200) {
                        try {
                            const resObj = JSON.parse(res.responseText || '{}');
                            const done = resObj.done ?? (data.items.filter(it => it.status === 'done').length);
                            const total = resObj.total ?? data.items.length;
                            updateCockpitNetworkBadge('online', `🟢 Réseau (${done}/${total})`);
                            return;
                        } catch (e) {}
                    }
                    updateCockpitNetworkBadge('offline', '🟠 Réseau hors-ligne');
                },
                onerror: function () {
                    isNetworkSyncing = false;
                    updateCockpitNetworkBadge('offline', '🟠 Réseau indisponible');
                },
                ontimeout: function () {
                    isNetworkSyncing = false;
                    updateCockpitNetworkBadge('offline', '🟠 Réseau timeout');
                }
            });
        } catch (e) {
            isNetworkSyncing = false;
            updateCockpitNetworkBadge('offline', '🟠 Mode local');
        }
    }

    function updateCockpitNetworkBadge(state, label) {
        const badge = document.getElementById('tm-cockpit-net-badge');
        if (!badge) return;
        badge.textContent = label;
        if (state === 'online') {
            badge.style.background = '#047857';
            badge.style.color = '#ffffff';
        } else if (state === 'offline') {
            badge.style.background = '#d97706';
            badge.style.color = '#ffffff';
        } else {
            badge.style.background = '#0284c7';
            badge.style.color = '#ffffff';
        }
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

    function getTokensIdentite(str) {
        if (!str || typeof str !== 'string') return [];
        const motsParasites = new Set(['DR', 'DOCTEUR', 'HADRIEN', 'FEY', 'MEDECIN', 'PATIENT', 'RESIDENT', 'MONSIEUR', 'MADAME', 'MLE', 'MLLE', 'MME', 'MR', 'LE', 'LA', 'LES', 'DU', 'DE', 'DES']);
        return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, ' ')
            .split(/\s+/)
            .filter(t => t.length >= 2 && !motsParasites.has(t));
    }

    function estIdentiteCompatible(identite1, identite2) {
        const tokens1 = getTokensIdentite(identite1);
        const tokens2 = getTokensIdentite(identite2);
        if (tokens1.length === 0 || tokens2.length === 0) return false;

        const match1dans2 = tokens1.filter(t => tokens2.includes(t));
        const match2dans1 = tokens2.filter(t => tokens1.includes(t));

        if (tokens1.length >= 2) {
            return match1dans2.length >= 2 || (match1dans2.length >= 1 && tokens1[0] === tokens2[0] && tokens1[1] === tokens2[1]);
        }

        return tokens1.length === 1 && tokens1[0].length >= 3 && tokens2.includes(tokens1[0]);
    }

    function estNomMedecinOuSoignant(str) {
        if (!str || typeof str !== 'string') return false;
        const clean = str.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if ((clean.includes('HADRIEN') && clean.includes('FEY')) || clean.includes('Dr [NOM]') || clean.includes('DOCTEUR FEY')) return true;
        if (clean.includes('[Prénom]') && (clean.includes('ASSISTANTE') || clean.includes('SECRETARIAT'))) return true;
        return false;
    }

    function cleanPatientSearchName(rawName) {
        if (!rawName) return '';
        let name = String(rawName).trim();
        name = name.replace(/<[^>]*>/g, ' ');
        name = name.replace(/[\*_#]/g, '');
        name = name.replace(/^\s*(?:mme|mr|m\.|mlle|madame|monsieur|mademoiselle|enfant|b[ée]b[ée])\.?\s+/i, '').replace(/[,;:]+/g, ' ');
        name = name.split(/(?:Note\s*dossier|Observation|Message|Compte\s*rendu|État\s*de\s*santé|Décisions\s*et\s*plan)/i)[0];
        name = name.replace(/^[\s,;:\-–—\./]+/, '');
        name = name.replace(/^(?:Identit[ée]s?(?:\s*(?:[.\/&\-–—]|du|de\s+la|\s+de)?\s*(?:patients?|r[ée]sidents?|\(patients?\)|\(r[ée]sidents?\)))?|(?:Patient|R[ée]sident|Nom)s?)\s*:\s*/i, '');
        name = name.replace(/^(?:M\.|Mme\.|Mme|Monsieur|Madame|Mr\.|Mr|Mlle\.|Mlle|Dr\.|Dr|Docteur|M)\s+/gi, '');
        name = name.replace(/\(.*?\)/g, ' ');
        name = name.replace(/\[.*?\]/g, ' ');
        // Couper à partir de date de naissance, concertation, prélèvement, examen, visite, consultation, etc.
        name = name.replace(/\b(?:n[ée][e]?\s*le|date\s*(?:de\s*(?:la\s*)?|du\s*)?(?:concertation|consultation|visite|pr[ée]l[èe]vement|examen|analyse|r[ée]union|synth[èe]se|jour)?|pr[ée]l[èe]vement|examen|concertation|consultation|visite)\b.*$/gi, ' ');
        name = name.replace(/\b\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}\b/g, ' ');
        name = name.replace(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/g, ' ');
        // Éliminer impérativement les conjonctions parasites en fin de chaîne (ex: ", et", " et", ", et al.")
        name = name.replace(/[\s,;–—\-/]+(?:et|and|ou|avec|pour|chez|al)\b.*$/gi, ' ');
        name = name.replace(/^[\s,;:\-–—\./\(\)]+|[\s,;:\-–—\./\(\)]+$/g, '');
        name = name.replace(/[–—]+/g, '-');
        return name.replace(/\s+/g, ' ').trim();
    }

    function normaliserDdnVariantes(rawDdn) {
        const s = String(rawDdn || '').trim();
        if (!s || /^n\/a$|non\s*pr[ée]cis/i.test(s)) return [];
        const out = new Set();
        const mFr = s.match(/\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})\b/);
        if (mFr) {
            const dd = mFr[1].padStart(2, '0');
            const mm = mFr[2].padStart(2, '0');
            const yyyy = mFr[3];
            out.add(dd + mm + yyyy);
            out.add(yyyy + mm + dd);
        }
        const mIso = s.match(/\b(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})\b/);
        if (mIso) {
            const yyyy = mIso[1];
            const mm = mIso[2].padStart(2, '0');
            const dd = mIso[3].padStart(2, '0');
            out.add(dd + mm + yyyy);
            out.add(yyyy + mm + dd);
        }
        const digits = s.replace(/[^\d]/g, '');
        if (digits.length === 8) {
            out.add(digits);
            if (/^(19|20)\d{6}$/.test(digits)) {
                out.add(digits.slice(6, 8) + digits.slice(4, 6) + digits.slice(0, 4));
            } else {
                out.add(digits.slice(4, 8) + digits.slice(2, 4) + digits.slice(0, 2));
            }
        }
        return Array.from(out);
    }

    function rowMatchesDdnVariantes(rowText, ddnVariants) {
        if (!Array.isArray(ddnVariants) || ddnVariants.length === 0) return false;
        const raw = String(rowText || '');
        const normalizedDates = new Set();
        const reFr = /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})\b/g;
        let m;
        while ((m = reFr.exec(raw)) !== null) {
            normalizedDates.add(m[1].padStart(2, '0') + m[2].padStart(2, '0') + m[3]);
        }
        const reIso = /\b(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})\b/g;
        while ((m = reIso.exec(raw)) !== null) {
            normalizedDates.add(m[3].padStart(2, '0') + m[2].padStart(2, '0') + m[1]);
            normalizedDates.add(m[1] + m[2].padStart(2, '0') + m[3].padStart(2, '0'));
        }
        const digits = raw.replace(/[^\d]/g, '');
        return ddnVariants.some(v => normalizedDates.has(v) || digits.includes(v));
    }

    // =========================================================================
    // CONVERTISSEUR ET FORMATEUR HTML RICHE (TITRES, GRAS, PUCES, PARAGRAPHES)
    // =========================================================================

    function formaterTexteEnHtmlRiche(input) {
        if (!input || !input.trim()) return '';

        let text = input.trim();

        // 1. Si le texte contient déjà du HTML riche (<p>, <br>, <b>, <strong>, <ul>, <li>, <h1-6>)
        const hasHtmlTags = /<\/?(p|br|b|strong|em|i|u|h[1-6]|ul|ol|li|div|blockquote)[^>]*>/i.test(text);

        if (hasHtmlTags) {
            let cleanHtml = text
                .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                .replace(/<\/?(html|body|head|meta|link)[^>]*>/gi, '')
                .trim();
            
            cleanHtml = cleanHtml.replace(/<p\b([^>]*)>/gi, (match, attrs) => {
                if (/style\s*=\s*"[^"]*margin/i.test(attrs)) {
                    return match.replace(/margin\s*:\s*[^;"]+;?/gi, 'margin: 0 0 2px 0; line-height: 1.35;');
                }
                if (/style\s*=\s*"([^"]*)"/i.test(attrs)) {
                    return `<p style="margin: 0 0 2px 0; line-height: 1.35; ${attrs.match(/style\s*=\s*"([^"]*)"/i)[1]}"${attrs.replace(/style\s*=\s*"[^"]*"/i, '')}>`;
                }
                return `<p style="margin: 0 0 2px 0; line-height: 1.35;" ${attrs || ''}>`;
            });
            if (!/^<(p|div|h[1-6]|ul|ol|table)/i.test(cleanHtml)) {
                cleanHtml = `<p style="margin: 0 0 2px 0; line-height: 1.35;">${cleanHtml}</p>`;
            }
            return cleanHtml;
        }

        // 2. Conversion Markdown vers HTML riche propre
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
            // Gras : **texte** ou __texte__
            res = res.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            res = res.replace(/__(.+?)__/g, '<strong>$1</strong>');
            // Italique : *texte* ou _texte_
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

            // Titres Markdown (# Titre, ## Titre, ### Titre)
            const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (headerMatch) {
                closeListIfOpen();
                const level = Math.min(6, headerMatch[1].length + 2);
                const content = formatInlineMarkdown(headerMatch[2]);
                htmlResult.push(`<h${level}><strong>${content}</strong></h${level}>`);
                continue;
            }

            // Titres soulignés ou en majuscules avec deux-points (ex: "EXAMEN CLINIQUE :", "BIOLOGIE :", "CONCLUSION :")
            const titleMatch = line.match(/^([A-ZÀ-Ý0-9\s\-_'\/]{3,}\s*:)\s*(.*)$/);
            if (titleMatch && !line.startsWith('http') && !line.includes('**')) {
                closeListIfOpen();
                const titlePart = `<strong>${escapeHtml(titleMatch[1])}</strong>`;
                const restPart = titleMatch[2] ? ` ${formatInlineMarkdown(titleMatch[2])}` : '';
                htmlResult.push(`<p style="margin: 0 0 2px 0; line-height: 1.35;">${titlePart}${restPart}</p>`);
                continue;
            }

            // Listes à puces (- item, * item, • item)
            const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
            if (bulletMatch) {
                if (!inList || listType !== 'ul') {
                    closeListIfOpen();
                    htmlResult.push('<ul style="margin: 2px 0 4px 0; padding-left: 20px;">');
                    inList = true;
                    listType = 'ul';
                }
                // Nettoyer tout tiret initial résiduel pour éviter les doublons
                let cleanItem = bulletMatch[1].replace(/^[-*•]\s*/, '');
                htmlResult.push(`<li style="margin: 0 0 2px 0; line-height: 1.35;">${formatInlineMarkdown(cleanItem)}</li>`);
                continue;
            }

            // Listes numérotées (1. item, 2. item)
            const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
            if (numMatch) {
                if (!inList || listType !== 'ol') {
                    closeListIfOpen();
                    htmlResult.push('<ol style="margin: 2px 0 4px 0; padding-left: 20px;">');
                    inList = true;
                    listType = 'ol';
                }
                let cleanItem = numMatch[2].replace(/^[-*•]\s*/, '');
                htmlResult.push(`<li style="margin: 0 0 2px 0; line-height: 1.35;">${formatInlineMarkdown(cleanItem)}</li>`);
                continue;
            }

            // Paragraphe standard
            closeListIfOpen();
            htmlResult.push(`<p style="margin: 0 0 2px 0; line-height: 1.35;">${formatInlineMarkdown(line)}</p>`);
        }

        closeListIfOpen();

        return htmlResult.join('');
    }

    // --- FERMETURE AUTOMATIQUE DES MODALES / POST-IT INTERNES SUR LA PAGE DU DOSSIER ---
    function fermerPopupsAlertesInternesSiPresents() {
        if (location.href.toLowerCase().includes('/dmp')) {
            return;
        }

        const closeBtns = document.querySelectorAll(
            '.ui-dialog-titlebar-close, ' +
            'input[value="Fermer"], input[value="OK"], input[value="Valider"], input[value="Continuer"], ' +
            'button[title*="Fermer"], a[onclick*="close"], a[onclick*="Fermer"], ' +
            '#ButtonFermer, #ButtonCancel, .close-button, .btn-close, [id*="ClosePostIt"], [id*="ButtonClose"]'
        );
        for (let btn of closeBtns) {
            const modalParent = btn.closest('.ui-dialog, .modal, .popup, [role="dialog"], #divPostIt, #dialogPostIt, div[id*="PostIt"], div[id*="Alert"]');
            if (modalParent && modalParent.offsetParent !== null) {
                try {
                    btn.click();
                } catch (e) {}
            }
        }
    }

    // =========================================================================
    // 3. FILTRAGE D'AFFICHAGE DU COCKPIT (DÉSACTIVÉ AU PROFIT DU COCKPIT CENTRAL)
    // =========================================================================

    function shouldDisplayCockpitOnThisPage() {
        // Le widget dédié du Batch Notes est retiré pour éviter tout doublon avec le Cockpit centralisé
        return false;
    }

    // =========================================================================
    // 3. SYNCHRONISATION INITIALE & RÉCUPÉRATION SUR FERMETURE ACCIDENTELLE
    // =========================================================================

    function isOtherWedaWorkerTab() {
        const h = String(location.hash || '');
        if (h.includes('WEDA_QUEUE_WORKER') || h.includes('AUTO_HH_WEDA_WORKER') || h.includes('cs_job')) return true;
        try {
            if (sessionStorage.getItem('WEDA_ORCHESTRATEUR_WORKER') === 'true' ||
                sessionStorage.getItem('AUTO_HH_IS_WORKER') === 'true' ||
                sessionStorage.getItem('AUTO_HH_IS_CONTEXT_WORKER') === 'true') {
                return true;
            }
        } catch (e) {}
        return false;
    }

    function syncQueueFromNetworkOnStart() {
        if (isOtherWedaWorkerTab()) return;
        if (typeof GM_xmlhttpRequest !== 'function') {
            return;
        }

        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: SERVER_HUB_URL + '?t=' + Date.now(),
                timeout: 4000,
                onload: function (res) {
                    if (res.status === 200) {
                        try {
                            const serverData = JSON.parse(res.responseText || '{}');
                            const localData = getQueueData();

                            if (serverData && Array.isArray(serverData.items) && serverData.items.length > 0) {
                                // 🛡️ SÉCURITÉ MULTI-POSTE : neutraliser toute exécution provenant du réseau
                                const safeServerData = Object.assign({}, serverData, {
                                    isRunning: false,
                                    subStatus: 'idle'
                                });

                                // Si cet onglet n'est PAS un worker de rangement dédié, mettre à jour les statuts et injecter dans le Cockpit
                                if (!isRangerWorkerTab()) {
                                    let updated = false;
                                    if (localData && Array.isArray(localData.items) && localData.items.length > 0) {
                                        for (let sItem of serverData.items) {
                                            const sName = cleanPatientSearchName(sItem.searchName || sItem.nom || '');
                                            let lItem = localData.items.find(it => it.id === sItem.id || (sName && it.searchName && cleanPatientSearchName(it.searchName) === sName));
                                            if (lItem && sItem.status === 'done' && lItem.status !== 'done') {
                                                lItem.status = 'done';
                                                updated = true;
                                            }
                                        }
                                        if (updated) {
                                            localData.isRunning = false;
                                            localData.subStatus = 'idle';
                                            saveQueueData(localData);
                                        }
                                    } else {
                                        // Adopter la session serveur de manière passive
                                        currentSid = serverData.sessionId || currentSid;
                                        if (currentSid) sessionStorage.setItem('TM_WEDA_ACTIVE_RANGER_SID', currentSid);
                                        saveQueueData(safeServerData);
                                    }
                                    injecterDansOrchestrateur();
                                    return;
                                }

                                // Dans le worker tab légitime de rangement :
                                const hasLocalItems = localData && Array.isArray(localData.items) && localData.items.length > 0;
                                const isNewServerSession = Boolean(serverData.sessionId && serverData.sessionId !== currentSid && (!serverData.updatedAt || Date.now() - serverData.updatedAt < 3600000));

                                if (!hasLocalItems || isNewServerSession || (currentSid && localData.sessionId !== currentSid && serverData.sessionId === currentSid)) {
                                    currentSid = serverData.sessionId || currentSid;
                                    sessionStorage.setItem('TM_WEDA_ACTIVE_RANGER_SID', currentSid);
                                    saveQueueData(safeServerData);
                                    injecterDansOrchestrateur();
                                } else if (serverData.sessionId === currentSid) {
                                    let updated = false;
                                    for (let sItem of serverData.items) {
                                        let lItem = (localData.items || []).find(it => it.id === sItem.id);
                                        if (lItem && sItem.status === 'done' && lItem.status !== 'done') {
                                            lItem.status = 'done';
                                            updated = true;
                                        }
                                    }
                                    if (updated) {
                                        saveQueueData(localData);
                                    }
                                    injecterDansOrchestrateur();
                                }
                            }
                            return;
                        } catch (e) {}
                    }
                },
                onerror: function () {},
                ontimeout: function () {}
            });
        } catch (e) {}
    }

    function checkAndDisplayRecoveryPrompt() {
        // Le widget dédié du Batch Notes est retiré pour éviter tout doublon avec le Cockpit centralisé
        try {
            injecterDansOrchestrateur();
        } catch (e) {}
        return;
    }

    function evaluateAndShowBanner(sessionData, source) {
        // Désactivé : les notes sont transmises au Cockpit centralisé sans afficher de bannière doublon
        try {
            injecterDansOrchestrateur();
        } catch (e) {}
    }

    function renderRecoveryBanner(sessionData, pendingCount, totalCount, doneCount, timeLabel, source) {
        // Désactivé : pas d'injection de bannière dans le DOM
        return;
    }

    let cockpitModal = null;

    function initDedicatedWedaCockpit() {
        // Désactivé : le Cockpit centralisé WEDA gère l'affichage et l'exécution
        syncQueueFromNetworkOnStart();
        injecterDansOrchestrateur();
    }

    // =========================================================================
    // INJECTION DANS L'ORCHESTRATEUR CENTRALISÉ (localStorage partagé)
    // Le widget et le worker propres au Batch Notes restent intacts comme fallback.
    // Si l'orchestrateur n'est pas actif ou si quelque chose bug, le Batch Notes
    // continue de fonctionner normalement de son côté.
    // =========================================================================

    function injecterDansOrchestrateur() {
        if (isOtherWedaWorkerTab()) return;
        const CLE_WEDA_DEFERRED_QUEUE = 'auto_hh_weda_deferred_queue_v2';
        const data = getQueueData();
        const items = (data.items || []).filter(it => it.enabled && it.status !== 'done' && it.status !== 'skipped');

        if (items.length === 0) return;

        const deletedIds = new Set();
        try {
            const rawDel = (typeof GM_getValue === 'function') ? GM_getValue('auto_hh_weda_deleted_ids_v2', []) : [];
            if (Array.isArray(rawDel)) rawDel.forEach(id => deletedIds.add(id));
            const locDel = JSON.parse(localStorage.getItem('auto_hh_weda_deleted_ids_v2') || '[]');
            if (Array.isArray(locDel)) locDel.forEach(id => deletedIds.add(id));
        } catch(e) {}

        const mergedMap = new Map();
        try {
            const rawGM = (typeof GM_getValue === 'function') ? GM_getValue(CLE_WEDA_DEFERRED_QUEUE, []) : [];
            if (Array.isArray(rawGM)) {
                rawGM.forEach(q => {
                    if (q && q.id && !deletedIds.has(q.id)) mergedMap.set(q.id, q);
                });
            }
        } catch (e) {}
        try {
            const rawLoc = localStorage.getItem(CLE_WEDA_DEFERRED_QUEUE);
            if (rawLoc) {
                const parsed = JSON.parse(rawLoc);
                if (Array.isArray(parsed)) {
                    parsed.forEach(q => {
                        if (q && q.id && !deletedIds.has(q.id)) {
                            const ex = mergedMap.get(q.id);
                            if (!ex || (q.updatedAt || 0) >= (ex.updatedAt || 0)) mergedMap.set(q.id, q);
                        }
                    });
                }
            }
        } catch (e) {}
        let currentQueue = Array.from(mergedMap.values());

        let ajoutes = 0;

        // Synchroniser également les statuts 'done' vers l'Orchestrateur
        const allItems = (data.items || []);
        allItems.forEach(it => {
            if (it.status === 'done') {
                const batchItemId = 'batch_' + it.id;
                const target = currentQueue.find(q => q.id === batchItemId || q.id === it.id || (q.patientIdentite && it.searchName && cleanPatientSearchName(q.patientIdentite) === cleanPatientSearchName(it.searchName)));
                if (target && target.status !== 'termine' && target.status !== 'done') {
                    target.status = 'termine';
                    target.updatedAt = Date.now();
                    ajoutes++;
                }
            }
        });

        items.forEach(item => {
            const rawId = String(item.id || '');
            if (rawId.startsWith('obs_') || rawId.startsWith('job_') || rawId.startsWith('man_') || rawId.startsWith('manual_') || String(item.source || '').toLowerCase().includes('heidi')) {
                return;
            }
            const batchItemId = rawId.startsWith('batch_') ? rawId : ('batch_' + rawId);
            if (deletedIds.has(batchItemId) || deletedIds.has(item.id)) return;

            const nomComplet = cleanPatientSearchName(item.searchName || '');
            const texte = (item.noteDossier || '').trim();
            if (!nomComplet && !texte) return;

            // Éviter les doublons et NE PAS écraser les modifications manuelles de l'utilisateur dans le Cockpit
            const dejaPresent = currentQueue.some(q => q.id === batchItemId || q.id === item.id || (q.patientIdentite === nomComplet && q.texte === texte));
            if (dejaPresent) return;

            const lowerTexte = texte.toLowerCase();
            let sourceLabel = 'Batch Notes';
            let typeLabel = 'consultation';
            let tag = 'Batch';
            const isBioExplicit = item.type === 'biologie' ||
                                  (/\b(?:batch\s+bio|lecture\s+(?:de\s+)?bio(?:logie)?|bilan\s+biologique|analyse\s+biologique|hprim)\b/i.test(texte) &&
                                   !/\b(?:echo|échographie|radiologie|scanner|irm|courrier|compte\s*rendu|extraction\s+pj|consigne)\b/i.test(texte));
            const isCourrierExplicit = /\b(?:courrier|compte\s*rendu|radiologie|scanner|irm|échographie|extraction\s+pj)\b/i.test(texte);

            if (isBioExplicit) {
                sourceLabel = 'Batch Bio'; typeLabel = 'biologie'; tag = 'Bio';
            } else if (isCourrierExplicit) {
                sourceLabel = 'Batch Courrier'; typeLabel = 'courrier'; tag = 'Courrier';
            }

            const parts = nomComplet.split(/\s+/);
            currentQueue.unshift({
                id: batchItemId,
                source: sourceLabel,
                type: typeLabel,
                patientNom: parts[0] || '',
                patientPrenom: parts.slice(1).join(' ') || '',
                patientIdentite: nomComplet,
                patientDdn: item.birthDate || '',
                patDk: null,
                texte: texte,
                html: formaterTexteEnHtmlRiche(texte),
                tags: [tag],
                selectionne: true,
                status: 'en_attente',
                createdAt: Date.now(),
                updatedAt: Date.now()
            });
            ajoutes++;
        });

        if (ajoutes > 0) {
            try {
                localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(currentQueue));
                try { GM_setValue(CLE_WEDA_DEFERRED_QUEUE, currentQueue); } catch(e) {}
                try { window.dispatchEvent(new CustomEvent('AUTO_HH_NOTIF_QUEUE', { detail: { count: currentQueue.length } })); } catch(e) {}
                try {
                    const orch = window.WedaCockpit || unsafeWindow.WedaCockpit || window.WedaQueue || unsafeWindow.WedaQueue;
                    if (orch && typeof orch.getDeferredQueue === 'function') {
                        orch.getDeferredQueue(); // force re-sync
                    }
                    if (orch && typeof orch.actualiserWidgetVisuel === 'function') {
                        orch.actualiserWidgetVisuel();
                    }
                } catch(e) {}
                console.info('[BATCH NOTES] ✅ ' + ajoutes + ' note(s) injectée(s) dans l\'orchestrateur centralisé.');
            } catch (e) {
                console.warn('[BATCH NOTES] ⚠️ Impossible d\'injecter dans l\'orchestrateur :', e);
            }
        }
    }

    function createCockpitUI() {
        // Le widget dédié du Batch Notes est retiré pour éviter tout doublon avec le Cockpit centralisé
        return;

        cockpitModal = document.createElement('div');
        cockpitModal.id = 'tm-weda-notes-cockpit';
        cockpitModal.style.cssText = `
            position: fixed !important;
            top: 15px !important;
            right: 15px !important;
            width: 480px !important;
            max-width: 95vw !important;
            max-height: 88vh !important;
            background: #ffffff !important;
            border-radius: 12px !important;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25) !important;
            border: 2px solid #0284c7 !important;
            z-index: 99999999 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            animation: tmFadeIn 0.2s ease-out !important;
        `;

        cockpitModal.innerHTML = `
            <style>
                @keyframes tmFadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
                .tm-notes-card:hover { border-color: #0284c7 !important; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.15) !important; }
                .tm-note-preview p { margin: 0 0 4px 0 !important; }
                .tm-note-preview p:last-child { margin-bottom: 0 !important; }
                .tm-note-preview h3, .tm-note-preview h4, .tm-note-preview h5 { margin: 4px 0 2px 0 !important; font-size: 11.5px !important; color: #0f172a !important; font-weight: 700 !important; }
                .tm-note-preview ul, .tm-note-preview ol { margin: 2px 0 4px 18px !important; padding: 0 !important; }
                .tm-note-preview li { margin-bottom: 2px !important; }
                .tm-note-preview strong, .tm-note-preview b { font-weight: 700 !important; color: #0f172a !important; }
            </style>
            <!-- Header -->
            <div id="tm-cockpit-header" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: white; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; cursor: grab; user-select: none;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 16px;">📂</span>
                    <span style="font-weight: 700; font-size: 13.5px;">Rangement des Notes WEDA</span>
                    <span style="background: #0284c7; font-size: 10.5px; padding: 1px 6px; border-radius: 10px;">v${SCRIPT_VERSION}</span>
                    <span id="tm-cockpit-net-badge" style="background: #334155; font-size: 10px; padding: 1px 6px; border-radius: 10px; color: #ffffff;">🌐 Réseau...</span>
                </div>
                <div style="display: flex; gap: 6px; align-items: center;">
                    <button id="tm-cockpit-min-btn" style="background: transparent; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 2px 6px;">_</button>
                    <button id="tm-cockpit-close-btn" style="background: transparent; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 2px 6px;">✕</button>
                </div>
            </div>

            <!-- Body -->
            <div id="tm-cockpit-body" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; flex: 1;">
                
                <!-- Commandes du Mode Continu & Actions -->
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <button id="tm-cockpit-toggle-btn" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; box-shadow: 0 2px 6px rgba(16,185,129,0.3);">
                        ▶️ Lancer Rangement Direct (Autonome)
                    </button>
                    <div style="display: flex; gap: 5px;">
                        <button id="tm-cockpit-retry-errors" title="Relancer toutes les notes en erreur" style="display: none; background: #fffbeb; border: 1px solid #fcd34d; color: #b45309; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer;">🔄 Relancer erreurs (0)</button>
                        <button id="tm-cockpit-send-orch" title="Transférer ces notes dans la file de l'Orchestrateur" style="background: #f0fdf4; border: 1px solid #bbf7d0; color: #16a34a; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">📥 Vers Orchestrateur</button>
                        <button id="tm-cockpit-net-view" title="Consulter la trace réseau de secours des notes" style="background: #f0f9ff; border: 1px solid #bae6fd; color: #0284c7; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">🌐 Trace</button>
                        <button id="tm-cockpit-check-all" style="background: white; border: 1px solid #cbd5e1; color: #475569; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">☑️ Tout</button>
                        <button id="tm-cockpit-uncheck-all" style="background: white; border: 1px solid #cbd5e1; color: #475569; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">⬜ Aucun</button>
                        <button id="tm-cockpit-clear-all" style="background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 4px 7px; border-radius: 4px; font-size: 11px; font-weight: 700; cursor: pointer;">🗑️ Vider</button>
                    </div>
                </div>

                <!-- Status & Progress -->
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                        <span id="tm-cockpit-status-msg" style="font-size: 12px; font-weight: 600; color: #0284c7;">Prêt</span>
                        <span id="tm-cockpit-counter" style="font-size: 11.5px; font-weight: 700; color: #475569;">0 / 0</span>
                    </div>
                    <div style="width: 100%; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden;">
                        <div id="tm-cockpit-progress" style="width: 0%; height: 100%; background: #10b981; transition: width 0.3s ease;"></div>
                    </div>
                </div>

                <!-- Liste dissociée avec prévisualisation des messages -->
                <div id="tm-cockpit-items-list" style="border: 1px solid #e2e8f0; border-radius: 8px; max-height: 380px; overflow-y: auto; background: white; padding: 6px; display: flex; flex-direction: column; gap: 6px;">
                </div>

            </div>
        `;

        document.body.appendChild(cockpitModal);

        document.getElementById('tm-cockpit-close-btn').addEventListener('click', () => {
            cockpitModal.style.display = 'none';
        });

        const minBtn = document.getElementById('tm-cockpit-min-btn');
        const bodyEl = document.getElementById('tm-cockpit-body');
        minBtn.addEventListener('click', () => {
            if (bodyEl.style.display === 'none') {
                bodyEl.style.display = 'flex';
                minBtn.textContent = '_';
            } else {
                bodyEl.style.display = 'none';
                minBtn.textContent = '▢';
            }
        });

        document.getElementById('tm-cockpit-toggle-btn').addEventListener('click', () => {
            const data = getQueueData();
            data.isRunning = !data.isRunning;
            if (data.isRunning) {
                if (!data.subStatus || data.subStatus === 'idle') data.subStatus = 'open_search';
            }
            saveQueueData(data);
            renderCockpitList();
        });

        const retryErrorsBtn = document.getElementById('tm-cockpit-retry-errors');
        if (retryErrorsBtn) {
            retryErrorsBtn.addEventListener('click', () => retryAllErrors());
        }

        const sendOrchBtn = document.getElementById('tm-cockpit-send-orch');
        if (sendOrchBtn) {
            sendOrchBtn.addEventListener('click', () => {
                injecterDansOrchestrateur();
                const statusMsg = document.getElementById('tm-cockpit-status-msg');
                if (statusMsg) statusMsg.textContent = '📥 Notes transférées dans la file de l\'Orchestrateur !';
            });
        }

        document.getElementById('tm-cockpit-check-all').addEventListener('click', () => toggleAllItems(true));
        document.getElementById('tm-cockpit-uncheck-all').addEventListener('click', () => toggleAllItems(false));
        document.getElementById('tm-cockpit-clear-all').addEventListener('click', () => clearEntireQueue());
        const netViewBtn = document.getElementById('tm-cockpit-net-view');
        if (netViewBtn) {
            netViewBtn.addEventListener('click', () => {
                window.open('http://localhost:8000/notes', '_blank');
            });
        }

        makeDraggable(cockpitModal, document.getElementById('tm-cockpit-header'));
    }

    function renderCockpitList() {
        if (!shouldDisplayCockpitOnThisPage()) return;

        const queueData = getQueueData();
        const items = queueData.items || [];
        const enabledItems = items.filter(it => it.enabled);
        const doneItems = items.filter(it => it.status === 'done');
        const errorItems = items.filter(it => it.status === 'error');

        const counterEl = document.getElementById('tm-cockpit-counter');
        const progressEl = document.getElementById('tm-cockpit-progress');
        const listDiv = document.getElementById('tm-cockpit-items-list');
        const toggleBtn = document.getElementById('tm-cockpit-toggle-btn');
        const retryErrorsBtn = document.getElementById('tm-cockpit-retry-errors');

        if (!counterEl || !progressEl || !listDiv) return;

        if (retryErrorsBtn) {
            if (errorItems.length > 0) {
                retryErrorsBtn.style.display = 'inline-block';
                retryErrorsBtn.textContent = `🔄 Relancer erreurs (${errorItems.length})`;
            } else {
                retryErrorsBtn.style.display = 'none';
            }
        }

        if (toggleBtn) {
            if (queueData.isRunning) {
                toggleBtn.innerHTML = '⏸️ Pause';
                toggleBtn.style.background = '#d97706';
            } else {
                toggleBtn.innerHTML = '▶️ Lancer en continu';
                toggleBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            }
        }

        counterEl.textContent = `${doneItems.length} / ${enabledItems.length} rangé(s)${errorItems.length > 0 ? ` (${errorItems.length} err)` : ''}`;
        progressEl.style.width = enabledItems.length > 0 ? `${(doneItems.length / enabledItems.length) * 100}%` : '0%';

        if (items.length === 0) {
            listDiv.innerHTML = `
                <div style="text-align: center; padding: 24px 10px; color: #94a3b8; font-size: 12px;">
                    Aucune note en attente dans le tampon.<br>
                    <span style="font-size: 11px;">Cliquez sur <b>📂 RANGER LES NOTES DANS WEDA</b> depuis une consultation source pour charger vos dossiers.</span>
                </div>
            `;
            return;
        }

        let html = '';
        items.forEach((item, idx) => {
            let badgeBg = '#f1f5f9';
            let badgeColor = '#64748b';
            let statusIcon = '⏳ Prêt';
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
                statusIcon = '❌ Erreur';
                borderColor = '#ef4444';
            }

            const previewHtml = formaterTexteEnHtmlRiche(item.noteDossier);

            html += `
                <div class="tm-notes-card" style="border: 1px solid ${borderColor}; border-radius: 8px; padding: 7px 9px; display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; background: ${item.enabled ? '#ffffff' : '#f8fafc'}; transition: all 0.15s ease;">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 7px; overflow: hidden; flex: 1;">
                            <input type="checkbox" class="tm-note-checkbox" data-id="${item.id}" ${item.enabled ? 'checked' : ''} style="cursor: pointer; width: 14px; height: 14px;">
                            <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                <span style="font-weight: 700; color: ${item.enabled ? '#0f172a' : '#94a3b8'}; font-size: 12px;">${idx + 1}. ${escapeHtml(item.searchName)}</span>
                                ${item.birthDate ? `<span style="font-size: 11px; color: #64748b;"> (né le ${escapeHtml(item.birthDate)})</span>` : ''}
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 5px;">
                            <span style="background: ${badgeBg}; color: ${badgeColor}; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 10.5px; white-space: nowrap;">
                                ${statusIcon}
                            </span>
                            <button class="tm-edit-item-btn" data-id="${item.id}" title="Corriger l'identité (Nom, Prénom, DDN)" style="background: #f0f9ff; border: 1px solid #bae6fd; color: #0284c7; font-size: 11px; border-radius: 4px; cursor: pointer; padding: 2px 5px; line-height: 1;">✏️</button>
                            ${item.status === 'error' ? `
                                <button class="tm-retry-item-btn" data-id="${item.id}" title="Relancer cette note" style="background: #fef3c7; border: 1px solid #fde68a; color: #92400e; font-size: 11px; font-weight: 700; border-radius: 4px; cursor: pointer; padding: 2px 6px; line-height: 1;">🔄</button>
                            ` : ''}
                            <button class="tm-delete-item-btn" data-id="${item.id}" title="Supprimer cette note" style="background: transparent; border: none; color: #94a3b8; font-size: 13px; cursor: pointer; padding: 0 2px;">✕</button>
                        </div>
                    </div>

                    <div class="tm-note-preview" style="font-size: 11px; color: ${item.enabled ? '#334155' : '#94a3b8'}; background: #f8fafc; padding: 6px 9px; border-radius: 5px; border-left: 3px solid ${item.enabled ? '#0284c7' : '#cbd5e1'}; line-height: 1.4; max-height: 85px; overflow-y: auto; word-break: break-word;">
                        ${previewHtml}
                    </div>
                </div>
            `;
        });

        listDiv.innerHTML = html;

        listDiv.querySelectorAll('.tm-note-checkbox').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const id = e.target.getAttribute('data-id');
                const isChecked = e.target.checked;
                updateItemEnabledState(id, isChecked);
            });
        });

        listDiv.querySelectorAll('.tm-edit-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                ouvrirModalEditionIdentiteNote(id);
            });
        });

        listDiv.querySelectorAll('.tm-retry-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                retrySingleItem(id);
            });
        });

        listDiv.querySelectorAll('.tm-delete-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                deleteSingleItem(id);
            });
        });
    }

    function retrySingleItem(itemId) {
        const queueData = getQueueData();
        const item = (queueData.items || []).find(it => it.id === itemId);
        if (item) {
            item.status = 'pending';
            item.enabled = true;
            saveQueueData(queueData);
            renderCockpitList();
            const statusMsg = document.getElementById('tm-cockpit-status-msg');
            if (statusMsg) statusMsg.textContent = `🔄 Note "${item.searchName}" prête à être relancée`;
        }
    }

    function retryAllErrors() {
        const queueData = getQueueData();
        let count = 0;
        (queueData.items || []).forEach(it => {
            if (it.status === 'error') {
                it.status = 'pending';
                it.enabled = true;
                count++;
            }
        });
        if (count > 0) {
            saveQueueData(queueData);
            renderCockpitList();
            const statusMsg = document.getElementById('tm-cockpit-status-msg');
            if (statusMsg) statusMsg.textContent = `🔄 ${count} note(s) réinitialisée(s) pour relance`;
        }
    }

    function ouvrirModalEditionIdentiteNote(itemId) {
        const queueData = getQueueData();
        const item = (queueData.items || []).find(it => it.id === itemId);
        if (!item) return;

        const existingModal = document.getElementById('tm-edit-identity-modal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.id = 'tm-edit-identity-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(15, 23, 42, 0.6);
            backdrop-filter: blur(2px);
            z-index: 1000000;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        `;

        modal.innerHTML = `
            <div style="background: white; border-radius: 12px; width: 440px; max-width: 95vw; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); overflow: hidden; border: 1px solid #cbd5e1;">
                <div style="background: linear-gradient(135deg, #1e293b, #0f172a); color: white; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 700; font-size: 13.5px;">✏️ Corriger l'identité de la note</span>
                    <button id="tm-edit-modal-close" style="background: transparent; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; line-height: 1;">✕</button>
                </div>
                <div style="padding: 16px; display: flex; flex-direction: column; gap: 12px;">
                    <div>
                        <label style="display: block; font-size: 11.5px; font-weight: 700; color: #334155; margin-bottom: 4px;">Nom et Prénom pour la recherche WEDA :</label>
                        <input id="tm-edit-search-name-input" type="text" value="${escapeHtml(item.searchName || '')}" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12.5px; font-weight: 600; color: #0f172a; outline: none;">
                        <span style="font-size: 10.5px; color: #64748b; margin-top: 3px; display: block;">Ex: DUPONT JEAN (l'orthographe exacte permet de retrouver le patient)</span>
                    </div>
                    <div>
                        <label style="display: block; font-size: 11.5px; font-weight: 700; color: #334155; margin-bottom: 4px;">Date de naissance (JJ/MM/AAAA) :</label>
                        <input id="tm-edit-birth-date-input" type="text" placeholder="15/04/1980" value="${escapeHtml(item.birthDate || '')}" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12.5px; color: #0f172a; outline: none;">
                        <span style="font-size: 10.5px; color: #64748b; margin-top: 3px; display: block;">Optionnel mais utile pour départager les homonymes</span>
                    </div>
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; font-size: 11px; color: #475569;">
                        <b>Statut actuel :</b> ${item.status === 'error' ? '❌ En erreur' : item.status === 'done' ? '✅ Rangé' : '⏳ En attente'}<br>
                        <span style="color: #059669; font-weight: 600;">La validation réactivera automatiquement cette note pour le prochain passage.</span>
                    </div>
                    <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px;">
                        <button id="tm-edit-modal-cancel" style="background: #f1f5f9; border: 1px solid #cbd5e1; color: #475569; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">Annuler</button>
                        <button id="tm-edit-modal-save" style="background: linear-gradient(135deg, #0284c7, #0369a1); border: none; color: white; padding: 6px 16px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 4px rgba(2, 132, 199, 0.3);">Enregistrer et relancer</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const closeFn = () => modal.remove();
        document.getElementById('tm-edit-modal-close').addEventListener('click', closeFn);
        document.getElementById('tm-edit-modal-cancel').addEventListener('click', closeFn);

        const inputName = document.getElementById('tm-edit-search-name-input');
        const inputBirth = document.getElementById('tm-edit-birth-date-input');
        inputName.focus();
        inputName.select();

        document.getElementById('tm-edit-modal-save').addEventListener('click', () => {
            const newName = (inputName.value || '').trim();
            const newBirth = (inputBirth.value || '').trim();
            if (!newName) {
                alert("Veuillez renseigner au moins un nom ou prénom pour la recherche.");
                return;
            }

            item.searchName = newName;
            item.birthDate = newBirth;
            item.status = 'pending';
            item.enabled = true;
            saveQueueData(queueData);
            modal.remove();
            renderCockpitList();
            const statusMsg = document.getElementById('tm-cockpit-status-msg');
            if (statusMsg) statusMsg.textContent = `✏️ Identité mise à jour pour "${newName}" (prêt)`;
        });
    }

    function updateItemEnabledState(itemId, enabled) {
        const queueData = getQueueData();
        const item = (queueData.items || []).find(it => it.id === itemId);
        if (item) {
            item.enabled = enabled;
            if (!enabled) item.status = 'skipped';
            else if (item.status === 'skipped') item.status = 'pending';
            saveQueueData(queueData);
            renderCockpitList();
        }
    }

    function deleteSingleItem(itemId) {
        const queueData = getQueueData();
        queueData.items = (queueData.items || []).filter(it => it.id !== itemId);
        saveQueueData(queueData);
        renderCockpitList();
    }

    function clearEntireQueue() {
        if (!confirm("Voulez-vous vraiment vider toutes les notes du tampon de rangement ?")) {
            return;
        }
        const queueData = {
            sessionId: currentSid,
            items: [],
            isRunning: false,
            subStatus: 'idle',
            action: 'clear',
            updatedAt: Date.now()
        };
        saveQueueData(queueData);
        renderCockpitList();
        const statusMsg = document.getElementById('tm-cockpit-status-msg');
        if (statusMsg) statusMsg.textContent = 'Tampon vidé & trace réseau réinitialisée';
    }

    function toggleAllItems(check) {
        const queueData = getQueueData();
        (queueData.items || []).forEach(it => {
            it.enabled = check;
            if (!check) it.status = 'skipped';
            else if (it.status === 'skipped') it.status = 'pending';
        });
        saveQueueData(queueData);
        renderCockpitList();
    }

    function trouverBoutonMenuW() {
        const images = [...document.querySelectorAll('img')];
        const imgW = images.find(img => {
            const src = (img.getAttribute('src') || img.src || '').toLowerCase();
            const alt = (img.getAttribute('alt') || '').toLowerCase();
            const title = (img.getAttribute('title') || '').toLowerCase();
            return src.includes('w_bleu') || src.includes('weda') || alt.includes('weda') || title.includes('weda') || alt === 'w' || title === 'w';
        });
        if (imgW) return imgW.closest('a, button, li, [role="button"]') || imgW;

        const premierItemMenu = document.querySelector('#ContentPlaceHolder1_MenuNavigate > ul > li:first-child > a') ||
                                document.querySelector('#ContentPlaceHolder1_MenuNavigate a.popout') ||
                                document.querySelector('#ContentPlaceHolder1_MenuNavigate a');
        if (premierItemMenu) return premierItemMenu;

        const liens = [...document.querySelectorAll('a, button, [role="button"]')];
        return liens.find(el => {
            const txt = (el.textContent || el.innerText || '').trim();
            const title = (el.getAttribute('title') || '').toLowerCase();
            return txt === 'W' || txt === 'w' || title === 'w' || title.includes('menu') || title.includes('accueil');
        }) || null;
    }

    function trouverLienObservationOuConsultation() {
        const idBtn = document.querySelector('#ContentPlaceHolder1_MenuNavigate\\:submenu\\:2 > li > a') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="ButtonNouvelleConsultation"]') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="NouvelleObservation"]') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate a[href*="ConsultationForm.aspx"]') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate a[onclick*="ConsultationForm.aspx"]') ||
                      document.querySelector('a[id*="ButtonNouvelleConsultation"]') ||
                      document.querySelector('a[id*="NouvelleObservation"]') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate_Consultation') ||
                      document.querySelector('#ContentPlaceHolder1_MenuNavigate_Observation') ||
                      document.querySelector('a[id*="MenuNavigate"]:nth-child(2)');
        if (idBtn) return idBtn;

        const elements = Array.from(document.querySelectorAll('#ContentPlaceHolder1_MenuNavigate a, #ContentPlaceHolder1_MenuNavigate button, a, button, input[type="button"], input[type="submit"], li'));

        for (const el of elements) {
            // Exclure formellement l'historique des anciennes consultations
            if (el.closest && el.closest('table, tr, td, #ContentPlaceHolder1_PanelHistorique, [id*="Grid"], [id*="grid"]')) {
                continue;
            }

            const href = (el.getAttribute('href') || '').toLowerCase();
            const onclick = (el.getAttribute('onclick') || '').toLowerCase();
            const txt = (el.textContent || el.innerText || el.value || '').trim().toLowerCase();

            if (txt.includes('post-it') || txt.includes('postit') || txt.includes('note') || txt.includes('alerte') ||
                href.includes('postit') || href.includes('note') || onclick.includes('postit') || onclick.includes('note')) {
                continue;
            }

            if (txt === 'observation' || txt === 'nouvelle observation' || txt === '+ observation' ||
                txt === 'consultation' || txt === 'nouvelle consultation' || txt === '+ consultation' ||
                /^observation\s*(\(\d+\))?$/.test(txt) || /^consultation\s*(\(\d+\))?$/.test(txt)) {
                return el;
            }
        }

        return null;
    }

    async function ouvrirObservationWeda() {
        fermerPopupsAlertesInternesSiPresents();

        let lienObs = trouverLienObservationOuConsultation();
        if (lienObs) {
            try { lienObs.focus(); } catch(e) {}
            lienObs.click();
            return true;
        }

        const boutonW = trouverBoutonMenuW();
        if (boutonW) {
            ['mouseenter', 'mouseover', 'mousedown', 'mouseup', 'click'].forEach(evt => {
                try {
                    boutonW.dispatchEvent(new MouseEvent(evt, { bubbles: true, cancelable: true, view: window }));
                } catch(e) {}
            });
            try { boutonW.click(); } catch(e) {}

            await sleep(350);

            lienObs = trouverLienObservationOuConsultation();
            if (lienObs) {
                try { lienObs.focus(); } catch(e) {}
                lienObs.click();
                return true;
            }
        }

        const tousLiens = [...document.querySelectorAll('a, button, li')];
        for (const el of tousLiens) {
            const txt = (el.textContent || el.innerText || '').trim().toLowerCase();
            if (txt.includes('post-it') || txt.includes('postit') || txt.includes('note') || txt.includes('alerte')) continue;
            if (txt === 'observation' || txt === 'nouvelle observation' || txt === '+ observation' ||
                txt === 'consultation' || txt === 'nouvelle consultation' || txt === '+ consultation') {
                try { el.focus(); } catch(e) {}
                el.click();
                return true;
            }
        }

        try {
            if (typeof unsafeWindow.__doPostBack === 'function') {
                unsafeWindow.__doPostBack('ctl00$ContentPlaceHolder1$MenuNavigate', '0\\1');
                return true;
            }
        } catch (e) {}

        window.location.href = 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
        return true;
    }

    // =========================================================================
    // 4. MODULE MOTEUR SEQUENTIEL WEDA (BOUCLE 800ms)
    // =========================================================================

    function afficherBanniereRangerWorker(message, isError = false) {
        if (!document.body) return;
        let banner = document.getElementById('tm-weda-notes-ranger-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'tm-weda-notes-ranger-banner';
            banner.style.cssText = 'position:fixed;top:0;left:0;right:0;height:42px;background:linear-gradient(135deg, #0f172a, #1e293b);color:#ffffff;z-index:2147483647;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font-family:Segoe UI, sans-serif;font-size:13px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.5);border-bottom:2px solid ' + (isError ? '#ef4444' : '#0284c7') + ';';
            document.body.appendChild(banner);
        }
        banner.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:16px;">${isError ? '⚠️' : '🤖'}</span>
                <span>${escapeHtml(message)}</span>
            </div>
            <button id="tm-ranger-btn-stop" style="background:#ef4444;color:white;border:none;padding:6px 14px;border-radius:6px;font-weight:800;cursor:pointer;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,0.3);display:flex;align-items:center;gap:6px;transition:background 0.2s;">
                🛑 INTERROMPRE L'IMPORT
            </button>
        `;
        const btnStop = banner.querySelector('#tm-ranger-btn-stop');
        if (btnStop) {
            btnStop.onclick = () => {
                const q = getQueueData();
                q.isRunning = false;
                q.subStatus = 'idle';
                saveQueueData(q);
                sessionStorage.removeItem('TM_WEDA_IS_RANGER_WORKER_TAB');
                sessionStorage.removeItem('TM_WEDA_ACTIVE_RANGER_SID');
                banner.remove();
                alert("🛑 L'import / rangement des notes a été interrompu.");
                try { renderCockpitList(); } catch(e) {}
            };
        }
    }

    let isProcessingTick = false;

    async function runSequentialEngineTick() {
        // 🛡️ SÉCURITÉ MULTI-POSTE & MULTI-ONGLETS : Seul l'onglet worker dédié exécute le rangement
        if (!isRangerWorkerTab()) {
            const b = document.getElementById('tm-weda-notes-ranger-banner');
            if (b) b.remove();
            return;
        }
        if (isProcessingTick) return;

        fermerPopupsAlertesInternesSiPresents();

        const queueData = getQueueData();
        if (!queueData || !queueData.isRunning) {
            const b = document.getElementById('tm-weda-notes-ranger-banner');
            if (b) b.remove();
            return;
        }

        const items = queueData.items || [];
        let currentItem = items.find(it => it.enabled && (it.status === 'in_progress' || it.status === 'pending'));

        const statusMsg = document.getElementById('tm-cockpit-status-msg');

        if (!currentItem) {
            const b = document.getElementById('tm-weda-notes-ranger-banner');
            if (b) b.remove();
            queueData.isRunning = false;
            queueData.subStatus = 'idle';
            saveQueueData(queueData);
            sessionStorage.removeItem('TM_WEDA_IS_RANGER_WORKER_TAB');
            sessionStorage.removeItem('TM_WEDA_ACTIVE_RANGER_SID');
            const remainingErrors = items.filter(it => it.status === 'error').length;
            if (remainingErrors > 0) {
                if (statusMsg) statusMsg.textContent = `⚠️ Rangement terminé avec ${remainingErrors} dossier(s) en erreur. Corrigez avec ✏️ et relancez !`;
            } else {
                if (statusMsg) statusMsg.textContent = '🎉 Tous les dossiers sélectionnés sont rangés !';
            }
            renderCockpitList();
            return;
        }

        // Affichage persistant de la bannière worker avec bouton d'interruption
        afficherBanniereRangerWorker(`Rangement en cours : ${currentItem.searchName} [${queueData.subStatus || 'démarrage'}]`);

        if (currentItem.status === 'pending') {
            currentItem.status = 'in_progress';
            queueData.subStatus = 'open_search';
            saveQueueData(queueData);
            renderCockpitList();
        }

        isProcessingTick = true;

        try {
            // --- ETAPE 1 : OUVERTURE DE LA RECHERCHE ---
            if (queueData.subStatus === 'open_search') {
                if (!location.href.includes('FindPatientForm.aspx')) {
                    if (statusMsg) statusMsg.textContent = `🔍 Navigation recherche : ${currentItem.searchName}`;
                    afficherBanniereRangerWorker(`🔍 Navigation recherche : ${currentItem.searchName}`);
                    location.href = `${WEDA_FIND_PATIENT_URL}#auto_range_notes=1&ranger_sid=${currentSid}`;
                    isProcessingTick = false;
                    return;
                }

                const typeSel = Array.from(document.querySelectorAll('select[id*="FindPatientUcForm1"], select')).find(s =>
                    Array.from(s.options || []).some(o => /recherche d'une fiche patient/i.test(o.textContent || ''))
                );
                if (typeSel && !/recherche d'une fiche patient/i.test(typeSel.options[typeSel.selectedIndex]?.textContent || '')) {
                    const opt = Array.from(typeSel.options).find(o => /recherche d'une fiche patient/i.test(o.textContent || ''));
                    if (opt) {
                        typeSel.value = opt.value;
                        typeSel.dispatchEvent(new Event('change', { bubbles: true }));
                        isProcessingTick = false;
                        return;
                    }
                }

                const searchInput = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_TextBoxRecherche');
                const searchBtn = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_ButtonRecherchePatient');

                if (searchInput && searchBtn) {
                    const cleanSearch = cleanPatientSearchName(currentItem.searchName);
                    if (statusMsg) statusMsg.textContent = `🔍 Recherche : ${cleanSearch}`;
                    afficherBanniereRangerWorker(`🔍 Recherche : ${cleanSearch}`);
                    searchInput.value = '';
                    await sleep(60);
                    searchInput.value = cleanSearch;
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    queueData.subStatus = 'searching';
                    queueData.searchStartTime = Date.now();
                    queueData.fallbackDone = false;
                    saveQueueData(queueData);

                    await sleep(100);
                    searchBtn.click();
                }
            }
            // --- ETAPE 2 : ATTENTE DU RESULTAT ET CLIC SUR LE PATIENT ---
            else if (queueData.subStatus === 'searching') {
                if (!location.href.includes('FindPatientForm.aspx')) {
                    if (location.href.includes('PatientViewForm.aspx')) {
                        queueData.subStatus = 'opening_patient';
                        saveQueueData(queueData);
                    }
                    isProcessingTick = false;
                    return;
                }

                // Vérifier que la recherche WEDA est bien terminée (postback ASP.NET achevé + délai réactif 300ms)
                const searchElapsed = Date.now() - (queueData.searchStartTime || 0);
                let isInPostBack = false;
                try {
                    const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
                    const prm = w.Sys?.WebForms?.PageRequestManager?.getInstance();
                    if (prm && prm.get_isInAsyncPostBack()) isInPostBack = true;
                } catch(e) {}

                const cleanSearch = cleanPatientSearchName(currentItem.searchName);
                if (isInPostBack || searchElapsed < 300) {
                    if (statusMsg) statusMsg.textContent = `⏳ Recherche WEDA en cours... (${searchElapsed}ms)`;
                    afficherBanniereRangerWorker(`⏳ Recherche WEDA en cours... (${searchElapsed}ms) : ${cleanSearch}`);
                    isProcessingTick = false;
                    return;
                }

                const gridTable = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_PatientsGrid') ||
                                  document.querySelector('table[id*="PatientsGrid"]');
                if (!gridTable) {
                    isProcessingTick = false;
                    return;
                }

                const ddnVariants = normaliserDdnVariantes(currentItem.birthDate || currentItem.patientDdn);
                const rawLinks = Array.from(gridTable.querySelectorAll(
                    'a[id*="LinkButtonNom"], a[id*="LinkButtonPrenom"], tr.GridItem td:first-child a, tr.GridAltItem td:first-child a, td:first-child a'
                ));

                function isPostItOrAlerteLink(link) {
                    if (!link) return false;
                    const href = (link.getAttribute('href') || '').toLowerCase();
                    const onclick = (link.getAttribute('onclick') || '').toLowerCase();
                    const title = (link.getAttribute('title') || '').toLowerCase();
                    const id = (link.id || '').toLowerCase();
                    const className = (link.className || '').toLowerCase();
                    const txt = (link.textContent || '').trim().toLowerCase();

                    if (id.includes('postit') || id.includes('post-it') || id.includes('note') || id.includes('alerte') || id.includes('memo') || id.includes('salleattente') || id.includes('famille') || id.includes('patientinfo')) return true;
                    if (href.includes('postit') || href.includes('post-it') || href.includes('note') || href.includes('alerte') || href.includes('memo') || href.includes('salleattente') || href.includes('famille') || href.includes('patientinfo')) return true;
                    if (onclick.includes('postit') || onclick.includes('post-it') || onclick.includes('note') || onclick.includes('alerte') || onclick.includes('memo') || onclick.includes('salleattente') || onclick.includes('famille') || onclick.includes('patientinfo')) return true;
                    if (title.includes('post-it') || title.includes('postit') || title.includes('note') || title.includes('alerte') || title.includes('mémo') || title.includes('memo')) return true;
                    if (className.includes('postit') || className.includes('post-it') || className.includes('note') || className.includes('alerte')) return true;
                    if (link.querySelector('img[src*="postit"], img[src*="note"], img[title*="Post-it"], img[title*="Note"], img[alt*="Post-it"], img[alt*="Note"]')) return true;
                    if (title.includes('salle') || title.includes('famille')) return true;
                    if (!txt || txt.length < 2) return true;

                    return false;
                }

                const links = rawLinks.filter(l => !isPostItOrAlerteLink(l));
                let matchedLink = null;

                // Tokens du nom complet cherché (nom + prénom)
                const nameTokens = cleanSearch
                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                    .toLowerCase()
                    .replace(/[\-–—]+/g, ' ')
                    .split(/\s+/)
                    .filter(t => t.length >= 2);

                // 1ère priorité : collecter TOUTES les lignes compatibles (dédupliquées par <tr>) pour départager par DDN ou stopper en cas d'homonymes
                const seenRows = new Set();
                let candidates = [];
                for (let link of links) {
                    const row = link.closest('tr') || link;
                    if (seenRows.has(row)) continue;
                    const rowText = (row.textContent || link.textContent || '')
                        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .replace(/[\-–—]+/g, ' ');

                    const matchTokens = nameTokens.length > 0 && nameTokens.every(t => rowText.includes(t));
                    if (matchTokens) {
                        seenRows.add(row);
                        candidates.push({ link, row, rawText: row.textContent || link.textContent || '' });
                    }
                }

                if (candidates.length > 1 && ddnVariants.length > 0) {
                    const ddnFiltered = candidates.filter(c => rowMatchesDdnVariantes(c.rawText, ddnVariants));
                    if (ddnFiltered.length > 0) {
                        candidates = ddnFiltered;
                    }
                }

                if (candidates.length > 1) {
                    candidates.forEach(c => {
                        if (c.row && c.row.style) {
                            c.row.style.backgroundColor = '#fef3c7';
                            c.row.style.outline = '2px solid #f59e0b';
                        }
                    });
                    const msgHom = `⚠️ Homonymes (${candidates.length}) pour ${cleanSearch} : cliquez le bon dossier dans WEDA !`;
                    if (statusMsg) statusMsg.textContent = msgHom;
                    afficherBanniereRangerWorker(msgHom, true);
                    isProcessingTick = false;
                    return;
                }

                if (candidates.length === 1) {
                    matchedLink = candidates[0].link;
                }

                // 2ème priorité : si un seul résultat de patient dans la grille, ouverture directe (recherche ciblée exacte)
                if (!matchedLink && links.length === 1) {
                    matchedLink = links[0];
                }

                if (matchedLink) {
                    if (statusMsg) statusMsg.textContent = `📂 Ouverture dossier : ${currentItem.searchName}`;
                    afficherBanniereRangerWorker(`📂 Ouverture dossier : ${currentItem.searchName}`);
                    queueData.subStatus = 'opening_patient';
                    saveQueueData(queueData);
                    await sleep(80);
                    matchedLink.click();
                } else if (Date.now() - (queueData.searchStartTime || 0) > 3800) {
                    // Si aucun patient trouvé après 3.8s : marquer en erreur et enchaîner directement sur le patient suivant
                    if (statusMsg) statusMsg.textContent = `❌ Patient introuvable : ${currentItem.searchName} -> Suivant...`;
                    afficherBanniereRangerWorker(`❌ Patient introuvable : ${currentItem.searchName} -> Suivant...`, true);
                    currentItem.status = 'error';
                    currentItem.errorMessage = 'Patient non trouvé dans WEDA : ' + currentItem.searchName;
                    try {
                        let q = typeof GM_getValue === 'function' ? GM_getValue('auto_hh_weda_deferred_queue_v2', []) : [];
                        if (typeof q === 'string') { try { q = JSON.parse(q); } catch (e) { q = []; } }
                        if (!Array.isArray(q)) q = [];
                        const errId = 'batch_err_' + (currentItem.id || Date.now());
                        q = q.filter(it => it && it.id !== errId);
                        q.unshift({
                            id: errId,
                            source: 'Batch Notes WEDA',
                            type: 'consultation',
                            patientIdentite: currentItem.searchName || 'Patient inconnu',
                            patientNom: currentItem.searchName || '',
                            patientPrenom: '',
                            texte: currentItem.text || currentItem.html || '',
                            html: currentItem.html || '',
                            debriefOnly: false,
                            selectionne: true,
                            status: 'erreur',
                            erreurMessage: currentItem.errorMessage,
                            failedAt: Date.now(),
                            createdAt: Date.now(),
                            updatedAt: Date.now()
                        });
                        if (typeof GM_setValue === 'function') GM_setValue('auto_hh_weda_deferred_queue_v2', q);
                    } catch (eErr) {}
                    
                    // Enchaînement automatique direct sur le patient suivant
                    queueData.currentIndex = (queueData.currentIndex || 0) + 1;
                    queueData.subStatus = 'open_search';
                    queueData.searchStartTime = 0;
                    saveQueueData(queueData);
                    renderCockpitList();
                }
            }
            // --- ETAPE 3 : DOSSIER PATIENT OUVERT -> CLIC SUR NOUVELLE CONSULTATION ---
            else if (queueData.subStatus === 'opening_patient' || (queueData.subStatus === 'writing_consult' && !location.href.includes('ConsultationForm.aspx'))) {
                if (location.href.includes('ConsultationForm.aspx')) {
                    delete queueData.openConsultTime;
                    delete queueData.openConsultFallbackDone;
                    queueData.subStatus = 'writing_consult';
                    saveQueueData(queueData);
                    isProcessingTick = false;
                    return;
                }

                if (location.href.includes('PatientViewForm.aspx')) {
                    fermerPopupsAlertesInternesSiPresents();

                    if (statusMsg) statusMsg.textContent = `📝 Ouverture consultation : ${currentItem.searchName}`;
                    afficherBanniereRangerWorker(`📝 Ouverture consultation : ${currentItem.searchName}`);

                    if (!queueData.openConsultTime) {
                        queueData.openConsultTime = Date.now();
                        queueData.openConsultFallbackDone = false;
                        saveQueueData(queueData);

                        const newConsultBtn = document.querySelector('#ContentPlaceHolder1_MenuNavigate\\:submenu\\:2 > li > a') 
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="ButtonNouvelleConsultation"]')
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="NouvelleObservation"]')
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[href*="ConsultationForm.aspx"]')
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[onclick*="ConsultationForm.aspx"]')
                                           || document.querySelector('a[id*="ButtonNouvelleConsultation"]')
                                           || document.querySelector('a[id*="NouvelleObservation"]')
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate_Consultation')
                                           || document.querySelector('#ContentPlaceHolder1_MenuNavigate_Observation');

                        if (newConsultBtn) {
                            try { newConsultBtn.focus(); } catch(e) {}
                            newConsultBtn.click();
                        } else {
                            queueData.openConsultFallbackDone = true;
                            saveQueueData(queueData);
                            window.location.href = 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
                        }
                    } else if (!queueData.openConsultFallbackDone && (Date.now() - queueData.openConsultTime > 2500)) {
                        queueData.openConsultFallbackDone = true;
                        saveQueueData(queueData);
                        console.info('[RANGER WEDA] ⚡ Redirection directe vers ConsultationForm.aspx');
                        window.location.href = 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
                    }
                    isProcessingTick = false;
                    return;
                }
            }
            // --- ETAPE 4 : CONSULTATION OUVERTE -> INSERTION HTML RICHE ET SAUVEGARDE ---
            else if (queueData.subStatus === 'writing_consult' && location.href.includes('ConsultationForm.aspx')) {
                delete queueData.openConsultTime;
                queueData.subStatus = 'pasting';
                saveQueueData(queueData);

                if (statusMsg) statusMsg.textContent = `✍️ Insertion note : ${currentItem.searchName}`;
                afficherBanniereRangerWorker(`✍️ Insertion note : ${currentItem.searchName}`);

                // Polling réactif de l'éditeur (toutes les 120ms au lieu d'un sleep fixe de 1500ms)
                await sleep(220);
                for (let waitEd = 0; waitEd < 15; waitEd++) {
                    const ceFrame = document.querySelector('#CE_ContentPlaceHolder1_EditorConsultation1_ID_Frame, iframe[id*="EditorConsultation"], iframe[id*="editorconsultation"]');
                    const ceDoc = ceFrame ? (ceFrame.contentDocument || ceFrame.contentWindow?.document) : null;
                    if ((ceDoc && ceDoc.body) || (window.CKEDITOR && Object.keys(window.CKEDITOR.instances || {}).length > 0)) {
                        break;
                    }
                    await sleep(120);
                }

                let inserted = false;
                let rawNote = currentItem.noteDossier || '';

                // Distinction stricte du type d'en-tête de note WEDA (Débriefing interne, Courrier/CR, Biologie)
                const lowerNote = rawNote.toLowerCase();
                const typeItem = (currentItem.type || '').toLowerCase();

                const isDebrief = (typeItem === 'debriefing' ||
                                  /\b(?:supervision|d[ée]briefing|r[ée]troaction|p[ée]dagogique|ajustements\s*&\s*d[ée]cisions|interne)\b/i.test(lowerNote));
                const isCourrier = (typeItem === 'courrier' ||
                                   /\b(?:courrier|compte[\s\-]*rendu|cr\s+|radiolog|irm|scanner|radio\s+|[ée]chograph|mammograph|sp[ée]cialiste)\b/i.test(lowerNote)) && !isDebrief;
                const isBio = (typeItem === 'biologie' ||
                              /\b(?:batch\s+bio|analyse\s+biologique|bilan\s+biologique|hprim|pr[ée]l[èe]vement)\b/i.test(lowerNote)) && !isDebrief && !isCourrier;

                if (isDebrief && rawNote) {
                    let nomInterne = '';
                    const matchInterne = rawNote.match(/(?:Interne|interne)\s*:\s*(?:Dr\s+)?([A-Za-zÀ-ÖØ-öø-ÿ\s\-]+?)(?:\s*[\n\r\(\—\-]|$)/i) ||
                                         rawNote.match(/Supervision\s+consultation\s+interne\s*\((?:Dr\s+)?([A-Za-zÀ-ÖØ-öø-ÿ\s\-]+?)\)/i);
                    if (matchInterne && matchInterne[1]) {
                        nomInterne = matchInterne[1].trim();
                    }
                    const prefixDebrief = nomInterne ? `**Débriefing interne (${nomInterne}) :**\n\n` : `**Débriefing interne :**\n\n`;
                    if (!/^[\s\*\_#]*(?:d[ée]briefing\s+interne|supervision\s+consultation)/i.test(rawNote)) {
                        rawNote = `${prefixDebrief}${rawNote}`;
                    }
                } else if (isCourrier && rawNote) {
                    if (!/^[\s\*\_#]*(?:lecture\s+de\s+courrier|compte[\s\-]*rendu)/i.test(rawNote)) {
                        rawNote = `**Lecture de courrier / compte rendu :**\n\n${rawNote}`;
                    }
                } else if (isBio && rawNote) {
                    if (!/^[\s\*\_#]*(?:lecture\s+de\s+(?:r[ée]sultats?|bio)|r[ée]sultats?\s+de\s+bio)/i.test(rawNote)) {
                        rawNote = `**Lecture de résultat de biologie :**\n\n${rawNote}`;
                    }
                }

                const htmlMessage = formaterTexteEnHtmlRiche(rawNote);

                // 1. CuteEditor WEDA (Frames de consultation spécifiques)
                const cuteFrames = [
                    document.querySelector('#CE_ContentPlaceHolder1_EditorConsultation1_ID_Frame'),
                    ...document.querySelectorAll('iframe[id*="EditorConsultation"], iframe[id*="editorconsultation"]')
                ].filter(Boolean);

                for (let frame of cuteFrames) {
                    try {
                        const fDoc = frame.contentDocument || frame.contentWindow?.document;
                        if (fDoc && fDoc.body) {
                            fDoc.body.innerHTML = htmlMessage;
                            try { frame.focus(); } catch(e) {}
                            try { fDoc.body.focus(); } catch(e) {}
                            ['input', 'change', 'keyup', 'blur'].forEach(ev => {
                                try { fDoc.body.dispatchEvent(new Event(ev, { bubbles: true, cancelable: true })); } catch(e) {}
                            });
                            inserted = true;
                            break;
                        }
                    } catch (e) {}
                }

                // 2. CKEditor global sur window
                if (!inserted && window.CKEDITOR && window.CKEDITOR.instances) {
                    for (let key in window.CKEDITOR.instances) {
                        const editor = window.CKEDITOR.instances[key];
                        if (editor) {
                            try {
                                editor.setData(htmlMessage);
                                editor.updateElement();
                                inserted = true;
                                break;
                            } catch (e) {
                                try {
                                    editor.insertHtml(htmlMessage);
                                    editor.updateElement();
                                    inserted = true;
                                    break;
                                } catch (e2) {}
                            }
                        }
                    }
                }

                // 3. CKEditor dans Iframes et Body contenteditable
                if (!inserted) {
                    const iframes = document.querySelectorAll('iframe');
                    for (let iframe of iframes) {
                        try {
                            const win = iframe.contentWindow;
                            const doc = iframe.contentDocument;
                            if (win && win.CKEDITOR && win.CKEDITOR.instances) {
                                for (let key in win.CKEDITOR.instances) {
                                    const editor = win.CKEDITOR.instances[key];
                                    if (editor) {
                                        try {
                                            editor.setData(htmlMessage);
                                            editor.updateElement();
                                            inserted = true;
                                            break;
                                        } catch (e) {
                                            editor.insertHtml(htmlMessage);
                                            editor.updateElement();
                                            inserted = true;
                                            break;
                                        }
                                    }
                                }
                            }
                            if (!inserted && doc) {
                                const editorBody = doc.querySelector('body[contenteditable="true"]') || doc.querySelector('[contenteditable="true"]') || doc.body;
                                if (editorBody) {
                                    editorBody.innerHTML = htmlMessage;
                                    try { editorBody.focus(); } catch(e) {}
                                    ['input', 'change', 'keyup', 'blur'].forEach(ev => {
                                        try { editorBody.dispatchEvent(new win.Event(ev, { bubbles: true, cancelable: true })); } catch(e) {}
                                    });
                                    inserted = true;
                                }
                            }
                        } catch (e) {}
                        if (inserted) break;
                    }
                }

                // 4. Textareas
                if (!inserted) {
                    const textareas = document.querySelectorAll('textarea[name*="Observation"], textarea[name*="Consultation"], textarea.observation');
                    for (let ta of textareas) {
                        ta.value = (ta.value ? ta.value + '\n\n' : '') + rawNote;
                        ta.dispatchEvent(new Event('input', { bubbles: true }));
                        ta.dispatchEvent(new Event('change', { bubbles: true }));
                        inserted = true;
                        break;
                    }
                }

                if (inserted) {
                    if (window.CKEDITOR && window.CKEDITOR.instances) {
                        for (let key in window.CKEDITOR.instances) {
                            try { window.CKEDITOR.instances[key].updateElement(); } catch(e) {}
                        }
                    }

                    if (statusMsg) statusMsg.textContent = `💾 Enregistrement WEDA : ${currentItem.searchName}`;
                    afficherBanniereRangerWorker(`💾 Enregistrement WEDA : ${currentItem.searchName}`);
                    queueData.subStatus = 'saving';
                    queueData.saveTime = Date.now();
                    saveQueueData(queueData);

                    await sleep(250);

                    // Séquence de sauvegarde éprouvée (Retour accueil direct via PostBack W / MenuNavigate -> ButtonSave)
                    try {
                        const autoSaveBtn = document.querySelector('#ButtonAutoSave');
                        if (autoSaveBtn) autoSaveBtn.click();
                    } catch(e) {}
                    await sleep(120);

                    let clicked = false;

                    // 1. PostBack prioritaire officiel WEDA (Enregistrer et retour au dossier)
                    try {
                        if (typeof __doPostBack === 'function') {
                            __doPostBack('ctl00$ContentPlaceHolder1$EvenementUcForm1$MenuNavigate', '0');
                            clicked = true;
                        }
                    } catch (e) {}

                    // 2. Clic sur le bouton W / MenuNavigate de la consultation
                    if (!clicked) {
                        const menuSave = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_MenuNavigate > ul > li > a') 
                                      || document.querySelector('a[onclick*="MenuNavigate\',\'0\'"]')
                                      || document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_MenuNavigate a');
                        if (menuSave) {
                            menuSave.click();
                            clicked = true;
                        }
                    }

                    // 3. Clic bouton Enregistrer
                    if (!clicked) {
                        const saveBtn = document.querySelector('#ButtonSave, #ContentPlaceHolder1_EvenementUcForm1_ButtonSave, input[value="Enregistrer"], input[id*="ButtonSave"], input.buttonheader.valid[value="Enregistrer"], input[type="submit"][value*="Enregistrer"]');
                        if (saveBtn) {
                            saveBtn.click();
                            clicked = true;
                        }
                    }
                }
            }
            // --- ETAPE 5 : ATTENTE FORMELLE DE REDIRECTION ET ENCHAINEMENT DU SUIVANT ---
            else if (queueData.subStatus === 'saving') {
                const isOutOfConsultation = location.href.includes('PatientViewForm.aspx') || (!location.href.includes('ConsultationForm.aspx') && !location.href.includes('FindPatientForm.aspx'));
                
                if (isOutOfConsultation || (Date.now() - (queueData.saveTime || 0) > 2200)) {
                    currentItem.status = 'done';
                    queueData.subStatus = 'open_search';
                    saveQueueData(queueData);
                    renderCockpitList();

                    if (statusMsg) statusMsg.textContent = `✅ ${currentItem.searchName} rangé ! Passage au suivant...`;
                    afficherBanniereRangerWorker(`✅ ${currentItem.searchName} rangé ! Passage au suivant...`);
                    await sleep(150);
                    location.href = `${WEDA_FIND_PATIENT_URL}#auto_range_notes=1&ranger_sid=${currentSid}`;
                }
            }
        } catch (err) {
            console.error("Erreur moteur WEDA Notes Ranger :", err);
        } finally {
            isProcessingTick = false;
        }
    }

    function makeDraggable(element, handle) {
        let isDragging = false;
        let startX, startY, initialX, initialY;

        handle.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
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

    // Initialisation au chargement du DOM
    function initOnLoad() {
        // Suppression proactive de tout widget Batch Notes en doublon
        try {
            const oldCockpit = document.getElementById('tm-weda-notes-cockpit');
            if (oldCockpit) oldCockpit.remove();
            const oldBanner = document.getElementById('tm-weda-notes-recovery-banner');
            if (oldBanner) oldBanner.remove();
            const oldRangerBanner = document.getElementById('tm-weda-notes-ranger-banner');
            if (oldRangerBanner && !isRangerWorkerTab()) oldRangerBanner.remove();
        } catch (e) {}

        if (isOtherWedaWorkerTab()) return;

        // Synchronisation réseau et injection automatique dans l'Orchestrateur centralisé
        try {
            syncQueueFromNetworkOnStart();
            setTimeout(() => {
                injecterDansOrchestrateur();
            }, 600);
        } catch (e) {}

        // Récupération instantanée dès que l'onglet WEDA reprend le focus ou périodiquement
        try {
            window.addEventListener('focus', () => {
                if (!isOtherWedaWorkerTab()) syncQueueFromNetworkOnStart();
            });
            setInterval(() => {
                if (!isOtherWedaWorkerTab()) syncQueueFromNetworkOnStart();
            }, 10000);
        } catch (e) {}
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initOnLoad);
    } else {
        initOnLoad();
    }

    // Boucle d'automatisation continue ultra-réactive (cadencée toutes les 350ms)
    setInterval(runSequentialEngineTick, 350);

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Pont_WEDA_Batch_Notes_Dossier :', err);
    }
})();

/* ============================================================================
 * MODULE : Script_1_Courriers (Script 1 - Weda - Gestionnaire de Courriers (Téléchargement & Rangement).user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Script_1_Courriers')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["secure.weda.fr", "weda.fr"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = [];
        if (excludedPatterns.length > 0 && excludedPatterns.some(ex => href.includes(ex) || path.includes(ex))) {
            return;
        }

        const requiredPaths = ["/foldermedical/wedaechanges"];
        if (requiredPaths.length > 0 && !requiredPaths.some(inc => href.includes(inc) || path.includes(inc))) {
            return;
        }

        window.__PONTS_BUNDLE_EXEC_DEPTH__ = (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 0) + 1;
        try {
// ==UserScript==
// @name         Script 1 : Weda - Gestionnaire de Courriers (Téléchargement & Rangement)
// @namespace    http://tampermonkey.net/
// @version      3.6.1
// @description  Automatisation Weda en 2 étapes : 1. Téléchargement des PDF par lots (avec mémorisation anti-doublons et détection des nouveaux) | 2. Rangement et identification semi-automatique avec ciblage strict sur "Un patient" / dossier patient (exclusion de "Vos documents") et auto-validation native des popups INS (window.confirm). Mémoire partagée multi-PC et routine automatique 17h vers Heidi.
// @match        https://secure.weda.fr/FolderMedical/WedaEchanges*
// @grant        unsafeWindow
// @grant        GM_download
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_openInTab
// @grant        GM_notification
// @grant        GM_xmlhttpRequest
// @connect      brice
// @connect      127.0.0.1
// @connect      brice
// @connect      192.168.1.20
// @connect      localhost
// @connect      127.0.0.1
// @run-at       document-start
// @updateURL    http://localhost:8000/Script%201%20-%20Weda%20-%20Gestionnaire%20de%20Courriers%20(T%C3%A9l%C3%A9chargement%20&%20Rangement).user.js
// @downloadURL  http://localhost:8000/Script%201%20-%20Weda%20-%20Gestionnaire%20de%20Courriers%20(T%C3%A9l%C3%A9chargement%20&%20Rangement).user.js
// ==/UserScript==

(function () {
    'use strict';

    // ==========================================
    // CONFIGURATION & ÉTAT GLOBAL
    // ==========================================
    const SCRIPT_VERSION = '3.6.1';
    const EXPEDITEUR_DOSSIER_RULES = [
        {
            senderEmail: 'infirmerie.homedecortefredone@korian.mssante.fr',
            searchQuery: 'LE HOME',
            requiredTokens: ['LE', 'HOME', 'EHPAD'],
            targetLabel: 'LE HOME Ehpad'
        }
    ];
    const DEFAULT_BATCH_SIZE = 30;
    const SEL_LIEN_DOSSIER = 'span#pdfParserPatientName';
    const STORAGE_KEY_TELECHARGES = 'weda_courriers_telecharges_v3';
    const SERVER_HUB_URL = 'http://localhost:8000/api/courriers-memoire';

    let isRunning = false;
    let isPaused = false;
    let stopRequested = false;
    let currentStep = null; // 'download' ou 'archive'
    let isSyncing = false;
    let lastSyncStatus = 'idle'; // 'online', 'offline', 'syncing'

    // ==========================================
    // AUTO-VALIDATION DES POPUPS NATIVES (INS / CONFIRM)
    // ==========================================
    const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    const originalConfirm = win.confirm;
    win.confirm = function (message) {
        const msgStr = (message || '').toLowerCase();
        console.log('[WEDA AUTO] 💥 Interception native de window.confirm :', message);

        // Auto-validation spécifique pour l'INS / métadonnées CDA / import
        if (msgStr.includes('ins') ||
            msgStr.includes('importer quand meme') ||
            msgStr.includes('importer quand même') ||
            msgStr.includes('nom de naissance') ||
            msgStr.includes('fichier') ||
            msgStr.includes('cda') ||
            msgStr.includes('patient') ||
            isRunning) {
            console.log('[WEDA AUTO] ✅ Auto-validation confirm() -> TRUE (OK cliqué automatiquement)');
            return true;
        }

        return originalConfirm ? originalConfirm.apply(this, arguments) : true;
    };

    const originalAlert = win.alert;
    win.alert = function (message) {
        console.log('[WEDA AUTO] 💥 Interception native de window.alert :', message);
        if (isRunning) {
            console.log('[WEDA AUTO] ℹ️ Auto-acquittement alert() pendant l\'automatisation');
            return;
        }
        return originalAlert ? originalAlert.apply(this, arguments) : undefined;
    };

    // Initialisation au chargement de la page
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(initScript, 1000);
    } else {
        window.addEventListener('DOMContentLoaded', () => setTimeout(initScript, 1000));
    }

    function initScript() {
        creerInterfaceUtilisateur();
        marquerCourriersVisuels();
        actualiserEtatCourriers();

        // 1. Synchronisation réseau immédiate au démarrage
        syncMemoireDepuisServeur(() => {
            marquerCourriersVisuels();
            actualiserEtatCourriers();
            verifierEtLancerRoutine17hCourriers();
        });

        // 2. Rafraîchissement visuel local régulier (toutes les 2s)
        setInterval(actualiserEtatCourriers, 2000);

        // 3. Synchronisation d'arrière-plan réseau régulière (toutes les 25s)
        setInterval(() => {
            if (!isRunning) {
                syncMemoireDepuisServeur(() => {
                    marquerCourriersVisuels();
                    actualiserEtatCourriers();
                });
            }
        }, 25000);
    }

    // ==========================================
    // GESTION DU STOCKAGE PERSISTANT (MÉMOIRE LOCALE + HUB RÉSEAU)
    // ==========================================
    function getStorage(key, defaultValue = {}) {
        try {
            if (typeof GM_getValue === 'function') {
                return GM_getValue(key, defaultValue);
            }
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.warn('[WEDA AUTO] Erreur lecture storage :', e);
            return defaultValue;
        }
    }

    function setStorage(key, value) {
        try {
            if (typeof GM_setValue === 'function') {
                GM_setValue(key, value);
                return;
            }
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.warn('[WEDA AUTO] Erreur écriture storage :', e);
        }
    }

    function getHistoriqueCourriers() {
        return getStorage(STORAGE_KEY_TELECHARGES, {});
    }

    function sauvegarderHistoriqueCourriers(historique) {
        setStorage(STORAGE_KEY_TELECHARGES, historique);
    }

    function updateSyncBadge(status, text) {
        lastSyncStatus = status;
        const badge = document.getElementById('weda-sync-badge');
        if (!badge) return;
        badge.textContent = text;
        if (status === 'online') {
            badge.style.color = '#15803d';
        } else if (status === 'offline') {
            badge.style.color = '#b45309';
        } else {
            badge.style.color = '#4338ca';
        }
    }

    // Synchronisation bidirectionnelle avec le Hub Central (http://localhost:8000)
    function syncMemoireDepuisServeur(onComplete) {
        if (typeof GM_xmlhttpRequest !== 'function') {
            updateSyncBadge('offline', '🟠 Mémoire locale');
            if (onComplete) onComplete(getHistoriqueCourriers());
            return;
        }

        if (isSyncing) {
            if (onComplete) onComplete(getHistoriqueCourriers());
            return;
        }

        isSyncing = true;
        updateSyncBadge('syncing', '🔄 Synchronisation...');

        GM_xmlhttpRequest({
            method: 'GET',
            url: SERVER_HUB_URL + '?t=' + Date.now(),
            timeout: 4000,
            headers: {
                'Accept': 'application/json'
            },
            onload: function (res) {
                isSyncing = false;
                if (res.status === 200) {
                    try {
                        const serverMemory = JSON.parse(res.responseText || '{}');
                        const localMemory = getHistoriqueCourriers();
                        let newFromLocal = {};
                        let hasLocalUpdates = false;

                        // 1. Fusion serveur -> local
                        for (const [sig, item] of Object.entries(serverMemory)) {
                            if (!localMemory[sig] || (item.timestamp && (!localMemory[sig].timestamp || item.timestamp > localMemory[sig].timestamp))) {
                                localMemory[sig] = item;
                            }
                        }

                        // 2. Fusion local -> serveur (si le poste actuel avait mémorisé des éléments hors-ligne)
                        for (const [sig, item] of Object.entries(localMemory)) {
                            if (!serverMemory[sig]) {
                                newFromLocal[sig] = item;
                                hasLocalUpdates = true;
                            }
                        }

                        sauvegarderHistoriqueCourriers(localMemory);

                        if (hasLocalUpdates) {
                            envoyerNouveauxCourriersServeur(newFromLocal);
                        }

                        const total = Object.keys(localMemory).length;
                        updateSyncBadge('online', `🟢 Réseau connecté (${total})`);
                        if (onComplete) onComplete(localMemory);
                        return;
                    } catch (err) {
                        console.warn('[WEDA AUTO] Erreur traitement JSON serveur :', err);
                    }
                }
                updateSyncBadge('offline', '🟠 Serveur injoignable (mode local)');
                if (onComplete) onComplete(getHistoriqueCourriers());
            },
            onerror: function () {
                isSyncing = false;
                updateSyncBadge('offline', '🟠 Hors-ligne (mode local)');
                if (onComplete) onComplete(getHistoriqueCourriers());
            },
            ontimeout: function () {
                isSyncing = false;
                updateSyncBadge('offline', '🟠 Timeout serveur (mode local)');
                if (onComplete) onComplete(getHistoriqueCourriers());
            }
        });
    }

    function envoyerNouveauxCourriersServeur(items) {
        if (!items || Object.keys(items).length === 0) return;
        if (typeof GM_xmlhttpRequest !== 'function') return;

        GM_xmlhttpRequest({
            method: 'POST',
            url: SERVER_HUB_URL,
            timeout: 5000,
            headers: {
                'Content-Type': 'application/json'
            },
            data: JSON.stringify({ items: items }),
            onload: function (res) {
                if (res.status === 200) {
                    console.log('[WEDA AUTO] ✅ Courrier(s) synchronisé(s) vers le serveur réseau.');
                    const total = Object.keys(getHistoriqueCourriers()).length;
                    updateSyncBadge('online', `🟢 Réseau connecté (${total})`);
                }
            },
            onerror: function (err) {
                console.warn('[WEDA AUTO] ⚠️ Échec envoi serveur réseau :', err);
                updateSyncBadge('offline', '🟠 Envoi réseau en attente');
            }
        });
    }

    function viderHistoriqueCourriers() {
        const total = Object.keys(getHistoriqueCourriers()).length;
        if (confirm(`Voulez-vous vraiment effacer l'historique des ${total} courrier(s) mémorisé(s) ?\nCet effacement sera synchronisé sur tous vos PC connectés.`)) {
            sauvegarderHistoriqueCourriers({});
            marquerCourriersVisuels();
            actualiserEtatCourriers();
            updateStatus('🧹 Historique des téléchargements réinitialisé.', 'success');

            if (typeof GM_xmlhttpRequest === 'function') {
                GM_xmlhttpRequest({
                    method: 'POST',
                    url: SERVER_HUB_URL + '/clear',
                    headers: { 'Content-Type': 'application/json' },
                    data: JSON.stringify({ action: 'clear' }),
                    onload: function () {
                        console.log('[WEDA AUTO] 🧹 Mémoire réinitialisée sur le serveur réseau central.');
                        updateSyncBadge('online', '🟢 Réseau connecté (0)');
                    }
                });
            }
        }
    }

    // ==========================================
    // SIGNATURE & DÉTECTION DES DOUBLONS
    // ==========================================
    function normaliserChaine(str) {
        if (!str) return '';
        return String(str)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function genererSignatureCourrier(msgElement) {
        if (!msgElement) return '';

        // 1. Attribut ID ou data-id éventuel
        const domId = msgElement.getAttribute('id') || msgElement.getAttribute('data-id') || '';

        // 2. Éléments structurés internes
        const senderEl = msgElement.querySelector('.sender, .from, .expediteur');
        const dateEl = msgElement.querySelector('.date, .time, .timestamp');
        const subjectEl = msgElement.querySelector('.subject, .title, .objet, .messageSubject');

        const senderTxt = normaliserChaine(senderEl ? senderEl.innerText : '');
        const dateTxt = normaliserChaine(dateEl ? dateEl.innerText : '');
        const subjectTxt = normaliserChaine(subjectEl ? subjectEl.innerText : '');

        // 3. Texte brut de repli
        const rawText = normaliserChaine(msgElement.innerText || msgElement.textContent || '');

        // Construction d'une clé composite stable
        if (senderTxt || dateTxt || subjectTxt) {
            return `msg_${domId}_${senderTxt}_${dateTxt}_${subjectTxt}`.replace(/\s+/g, '_').substring(0, 150);
        }

        return `msg_${domId}_${rawText.substring(0, 100)}`.replace(/\s+/g, '_');
    }

    function estCourrierTelecharge(msgElement) {
        const signature = genererSignatureCourrier(msgElement);
        if (!signature) return false;
        const historique = getHistoriqueCourriers();
        return Boolean(historique[signature]);
    }

    function enregistrerCourrierTelecharge(msgElement, patientName = '', fileName = '') {
        const signature = genererSignatureCourrier(msgElement);
        if (!signature) return;

        const historique = getHistoriqueCourriers();
        const now = new Date();

        historique[signature] = {
            signature: signature,
            patientName: patientName || 'Inconnu',
            fileName: fileName || '',
            textExtrait: normaliserChaine(msgElement.innerText || '').substring(0, 120),
            dateTelechargement: now.toISOString(),
            dateLisible: now.toLocaleDateString('fr-FR') + ' ' + now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
            timestamp: now.getTime()
        };

        sauvegarderHistoriqueCourriers(historique);
        marquerCourrierElement(msgElement, true, historique[signature]);
        actualiserEtatCourriers();

        // Synchronisation réseau immédiate en arrière-plan vers le hub
        envoyerNouveauxCourriersServeur({ [signature]: historique[signature] });
    }

    // ==========================================
    // RECHERCHE DE LA LISTE DES COURRIERS
    // ==========================================
    function recupererListeCourriers() {
        const selecteurs = [
            '#messageList > div.messageListItem',
            '#messageList .messageListItem',
            'div.messageListItem',
            '.messageListItem',
            '#messageList > div',
            'div[class*="messageList"] > div'
        ];
        for (const sel of selecteurs) {
            const elements = document.querySelectorAll(sel);
            if (elements && elements.length > 0) {
                return Array.from(elements);
            }
        }
        return [];
    }

    // ==========================================
    // MARQUAGE VISUEL SUR L'INTERFACE WEDA
    // ==========================================
    function marquerCourrierElement(msgElement, isDownloaded, info = null) {
        if (!msgElement) return;

        let badge = msgElement.querySelector('.weda-download-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'weda-download-badge';
            badge.style.cssText = `
                display: inline-flex;
                align-items: center;
                gap: 3px;
                font-size: 10px;
                font-weight: 700;
                padding: 2px 6px;
                border-radius: 6px;
                margin-left: 6px;
                vertical-align: middle;
                user-select: none;
            `;
            const headerOrLine = msgElement.querySelector('.messageLineItem, .sender, div') || msgElement;
            headerOrLine.appendChild(badge);
        }

        if (isDownloaded) {
            const dateStr = info && info.dateLisible ? ` (le ${info.dateLisible})` : '';
            badge.textContent = '✅ Téléchargé (prêt à ranger)';
            badge.title = `Déjà téléchargé${dateStr} - Autorisé pour le rangement (Étape 2)`;
            badge.style.background = '#dcfce7';
            badge.style.color = '#15803d';
            badge.style.border = '1px solid #86efac';
            msgElement.style.borderLeft = '3px solid #22c55e';
        } else {
            badge.textContent = '🔒 Non téléchargé (non rangeable)';
            badge.title = 'Ce courrier doit d\'abord être téléchargé (Étape 1) avant de pouvoir être rangé';
            badge.style.background = '#fee2e2';
            badge.style.color = '#991b1b';
            badge.style.border = '1px solid #fca5a5';
            msgElement.style.borderLeft = '3px solid #ef4444';
        }
    }

    function marquerCourriersVisuels() {
        const messages = recupererListeCourriers();
        const historique = getHistoriqueCourriers();

        messages.forEach(msg => {
            const sig = genererSignatureCourrier(msg);
            const info = historique[sig];
            const isDownloaded = Boolean(info);
            marquerCourrierElement(msg, isDownloaded, info);
        });
    }

    function getStatistiquesCourriers() {
        const messages = recupererListeCourriers();
        const historique = getHistoriqueCourriers();

        let nbNouveaux = 0;
        let nbTelecharges = 0;
        const listeNouveaux = [];
        const listeTelecharges = [];

        messages.forEach(msg => {
            const sig = genererSignatureCourrier(msg);
            if (historique[sig]) {
                nbTelecharges++;
                listeTelecharges.push(msg);
            } else {
                nbNouveaux++;
                listeNouveaux.push(msg);
            }
        });

        return {
            total: messages.length,
            nouveaux: nbNouveaux,
            telecharges: nbTelecharges,
            listeNouveaux,
            listeTelecharges,
            totalEnMemoire: Object.keys(historique).length
        };
    }

    function actualiserEtatCourriers() {
        if (isRunning) return;

        marquerCourriersVisuels();
        const stats = getStatistiquesCourriers();

        const countInfo = document.getElementById('weda-count-info');
        if (countInfo) {
            const syncText = lastSyncStatus === 'online' ? `🟢 Réseau connecté (${stats.totalEnMemoire})` :
                             lastSyncStatus === 'syncing' ? '🔄 Synchronisation...' : '🟠 Mémoire locale';
            const syncColor = lastSyncStatus === 'online' ? '#15803d' :
                              lastSyncStatus === 'syncing' ? '#4338ca' : '#b45309';

            countInfo.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                    <span>📋 Total visibles : <b>${stats.total}</b></span>
                    <span style="color: #4338ca; font-weight: bold;">🆕 <b>${stats.nouveaux}</b> nouveau(x)</span>
                </div>
                <div style="font-size: 11px; color: #16a34a; display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span>💾 Déjà téléchargés : <b>${stats.telecharges}</b></span>
                    <span style="color: #64748b;">(Mémoire: ${stats.totalEnMemoire})</span>
                </div>
                <div style="font-size: 11px; display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #cbd5e1; padding-top: 5px;">
                    <span id="weda-sync-badge" style="font-weight: 600; color: ${syncColor};">${syncText}</span>
                    <a href="javascript:void(0)" id="weda-btn-sync-now" style="color: #2563eb; text-decoration: underline; font-size: 10.5px; font-weight: 600;">Actualiser</a>
                </div>
            `;

            const btnSync = document.getElementById('weda-btn-sync-now');
            if (btnSync) {
                btnSync.onclick = (e) => {
                    e.preventDefault();
                    syncMemoireDepuisServeur(() => {
                        marquerCourriersVisuels();
                        actualiserEtatCourriers();
                    });
                };
            }
        }

        const btnStep1New = document.getElementById('weda-btn-step1-new');
        if (btnStep1New) {
            if (stats.nouveaux > 0) {
                btnStep1New.innerHTML = `📥 1. Télécharger NOUVEAUX (${stats.nouveaux})`;
                btnStep1New.style.background = '#2563eb';
                btnStep1New.disabled = false;
                btnStep1New.style.opacity = '1';
            } else {
                btnStep1New.innerHTML = `✅ Aucun nouveau courrier`;
                btnStep1New.style.background = '#64748b';
                btnStep1New.disabled = false;
                btnStep1New.style.opacity = '0.9';
            }
        }

        const btnStep2 = document.getElementById('weda-btn-step2-archive');
        if (btnStep2) {
            if (stats.telecharges > 0) {
                btnStep2.innerHTML = `🗂️ 2. Identifier & Ranger (${stats.telecharges} prêt${stats.telecharges > 1 ? 's' : ''})`;
                btnStep2.style.background = '#059669';
                btnStep2.disabled = false;
                btnStep2.style.opacity = '1';
                btnStep2.style.cursor = 'pointer';
                btnStep2.title = `Ranger les ${stats.telecharges} courrier(s) déjà téléchargé(s)`;
            } else {
                btnStep2.innerHTML = `🔒 2. Ranger (0 téléchargé - bloqué)`;
                btnStep2.style.background = '#94a3b8';
                btnStep2.disabled = true;
                btnStep2.style.opacity = '0.65';
                btnStep2.style.cursor = 'not-allowed';
                btnStep2.title = "Action bloquée : Vous devez d'abord télécharger les courriers (Étape 1) avant de les ranger";
            }
        }
    }

    // ==========================================
    // INTERFACE UTILISATEUR FLOTTANTE
    // ==========================================
    function creerInterfaceUtilisateur() {
        if (document.getElementById('weda-gestionnaire-panel')) return;

        const panel = document.createElement('div');
        panel.id = 'weda-gestionnaire-panel';
        panel.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 999999;
            background: #ffffff;
            border: 2px solid #1e40af;
            border-radius: 14px;
            box-shadow: 0 15px 35px rgba(0,0,0,0.25);
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 13px;
            color: #0f172a;
            min-width: 330px;
            max-width: 410px;
        `;

        panel.innerHTML = `
            <div style="font-weight: 800; font-size: 15px; margin-bottom: 6px; color: #1e3a8a; display: flex; align-items: center; justify-content: space-between;">
                <span>📬 Weda Courriers</span>
                <span id="weda-badge-etat" style="font-size: 11px; background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 999px; font-weight: 700;">Prêt</span>
            </div>

            <!-- Décompte en temps réel -->
            <div id="weda-count-info" style="margin-bottom: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; font-size: 12px; color: #334155;">
                Détection de la liste en cours...
            </div>

            <!-- Paramètres du lot -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;">
                <label for="weda-input-batch-size" style="font-weight: 600; color: #334155;">Taille max du lot :</label>
                <div style="display: flex; align-items: center; gap: 4px;">
                    <input id="weda-input-batch-size" type="number" value="${DEFAULT_BATCH_SIZE}" min="1" max="100" style="width: 55px; padding: 4px 6px; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center; font-weight: bold;">
                    <span style="color: #64748b; font-size: 11px;">courriers</span>
                </div>
            </div>

            <!-- Boutons d'action par étapes -->
            <div id="weda-actions-container" style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px;">
                <!-- Bouton 1 : NOUVEAUX UNIQUEMENT -->
                <button id="weda-btn-step1-new" style="width: 100%; padding: 10px; background: #2563eb; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
                    📥 1. Télécharger NOUVEAUX
                </button>

                <!-- Bouton 1 bis : TOUT TÉLÉCHARGER (Option forcée) -->
                <button id="weda-btn-step1-all" style="width: 100%; padding: 7px; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11.5px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                    📥 Tout télécharger (Forcer le lot complet)
                </button>

                <!-- Bouton 2 : RANGEMENT -->
                <button id="weda-btn-step2-archive" style="width: 100%; padding: 10px; background: #059669; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 4px rgba(5,150,105,0.2);">
                    🗂️ 2. Identifier & Ranger (Lot de 30)
                </button>
            </div>

            <!-- Contrôles d'exécution (Pause / Stop) -->
            <div id="weda-controls-container" style="display: none; gap: 8px; margin-bottom: 10px;">
                <button id="weda-btn-pause" style="flex: 1; padding: 8px; background: #f59e0b; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
                    ⏸ Pause
                </button>
                <button id="weda-btn-stop" style="flex: 1; padding: 8px; background: #ef4444; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer;">
                    ⏹ Arrêter
                </button>
            </div>

            <!-- Barre de statut -->
            <div id="weda-status-box" style="font-size: 11px; color: #1e293b; background: #f1f5f9; padding: 8px 10px; border-radius: 8px; border: 1px solid #cbd5e1; min-height: 20px; line-height: 1.4; word-break: break-word; margin-bottom: 8px;">
                Choisissez une étape pour démarrer.
            </div>

            <!-- Gestion de l'historique mémorisé -->
            <div style="display: flex; justify-content: flex-end; align-items: center; font-size: 11px; color: #64748b; border-top: 1px solid #f1f5f9; padding-top: 6px;">
                <button id="weda-btn-clear-history" style="background: none; border: none; color: #94a3b8; cursor: pointer; text-decoration: underline; font-size: 11px; padding: 2px;">
                    🧹 Réinitialiser l'historique
                </button>
            </div>
        `;

        document.body.appendChild(panel);

        const btnStep1New = document.getElementById('weda-btn-step1-new');
        const btnStep1All = document.getElementById('weda-btn-step1-all');
        const btnStep2 = document.getElementById('weda-btn-step2-archive');
        const btnPause = document.getElementById('weda-btn-pause');
        const btnStop = document.getElementById('weda-btn-stop');
        const btnClearHistory = document.getElementById('weda-btn-clear-history');
        const countInput = document.getElementById('weda-input-batch-size');
        const actionsContainer = document.getElementById('weda-actions-container');
        const controlsContainer = document.getElementById('weda-controls-container');

        // Lancement Étape 1 : Nouveaux uniquement
        btnStep1New.onclick = async () => {
            const batchSize = parseInt(countInput.value, 10) || DEFAULT_BATCH_SIZE;
            demarrerExecution('download', actionsContainer, controlsContainer, countInput);
            try {
                await executerEtape1Telechargement(batchSize, true);
            } catch (err) {
                console.error("[WEDA AUTO] Erreur Étape 1 (Nouveaux) :", err);
                updateStatus(`Erreur : ${err.message || err}`, 'warning');
            } finally {
                arreterExecution(actionsContainer, controlsContainer, countInput);
            }
        };

        // Lancement Étape 1 bis : Tout télécharger (Forcer)
        btnStep1All.onclick = async () => {
            const batchSize = parseInt(countInput.value, 10) || DEFAULT_BATCH_SIZE;
            demarrerExecution('download', actionsContainer, controlsContainer, countInput);
            try {
                await executerEtape1Telechargement(batchSize, false);
            } catch (err) {
                console.error("[WEDA AUTO] Erreur Étape 1 (Tous) :", err);
                updateStatus(`Erreur : ${err.message || err}`, 'warning');
            } finally {
                arreterExecution(actionsContainer, controlsContainer, countInput);
            }
        };

        // Lancement Étape 2 : Rangement & Identification (conditionné au téléchargement)
        btnStep2.onclick = async () => {
            const stats = getStatistiquesCourriers();
            if (stats.telecharges === 0) {
                updateStatus("⛔ <b>Rangement impossible :</b> Aucun courrier téléchargé. Veuillez d'abord exécuter l'<b>Étape 1 (Téléchargement)</b>.", 'warning');
                return;
            }
            const batchSize = parseInt(countInput.value, 10) || DEFAULT_BATCH_SIZE;
            demarrerExecution('archive', actionsContainer, controlsContainer, countInput);
            try {
                await executerEtape2Rangement(batchSize);
            } catch (err) {
                console.error("[WEDA AUTO] Erreur Étape 2 :", err);
                updateStatus(`Erreur : ${err.message || err}`, 'warning');
            } finally {
                arreterExecution(actionsContainer, controlsContainer, countInput);
            }
        };

        // Réinitialisation de l'historique
        btnClearHistory.onclick = () => {
            viderHistoriqueCourriers();
        };

        // Pause / Reprise
        btnPause.onclick = () => {
            isPaused = !isPaused;
            if (isPaused) {
                btnPause.textContent = '▶️ Reprendre';
                btnPause.style.background = '#10b981';
                updateStatus('En pause (cliquez sur Reprendre)', 'warning');
            } else {
                btnPause.textContent = '⏸ Pause';
                btnPause.style.background = '#f59e0b';
                updateStatus('Reprise du traitement...', 'running');
            }
        };

        // Arrêt d'urgence
        btnStop.onclick = () => {
            stopRequested = true;
            isPaused = false;
            updateStatus('Arrêt demandé à la fin du courrier en cours...', 'warning');
        };

        actualiserEtatCourriers();
    }

    function demarrerExecution(step, actionsContainer, controlsContainer, countInput) {
        isRunning = true;
        isPaused = false;
        stopRequested = false;
        currentStep = step;
        actionsContainer.style.display = 'none';
        controlsContainer.style.display = 'flex';
        countInput.disabled = true;
    }

    function arreterExecution(actionsContainer, controlsContainer, countInput) {
        isRunning = false;
        isPaused = false;
        stopRequested = false;
        currentStep = null;
        actionsContainer.style.display = 'flex';
        controlsContainer.style.display = 'none';
        countInput.disabled = false;
        actualiserEtatCourriers();
        updateStatus('Prêt pour la prochaine étape.', 'success');
    }

    function updateStatus(text, type = 'info') {
        const statusEl = document.getElementById('weda-status-box');
        const badgeEl = document.getElementById('weda-badge-etat');
        if (!statusEl || !badgeEl) return;

        statusEl.innerHTML = text;
        if (type === 'running') {
            badgeEl.textContent = 'En cours';
            badgeEl.style.background = '#fef3c7';
            badgeEl.style.color = '#92400e';
        } else if (type === 'success') {
            badgeEl.textContent = 'Terminé';
            badgeEl.style.background = '#dcfce7';
            badgeEl.style.color = '#166534';
        } else if (type === 'warning') {
            badgeEl.textContent = 'Pause/Stop';
            badgeEl.style.background = '#fee2e2';
            badgeEl.style.color = '#991b1b';
        } else {
            badgeEl.textContent = 'Prêt';
            badgeEl.style.background = '#e0e7ff';
            badgeEl.style.color = '#3730a3';
        }
    }

    async function capturePdfBase64(url, nomFichier) {
        try {
            const response = await fetch(url, { credentials: 'include' });
            if (!response.ok) return null;
            const blob = await response.blob();
            if (!blob || blob.size === 0 || blob.size > 4 * 1024 * 1024) return null;
            return await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const dataUrl = String(reader.result || '');
                    const commaIdx = dataUrl.indexOf(',');
                    resolve(commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : null);
                };
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            return null;
        }
    }

    let routine17hCourriersEnCours = false;
    async function verifierEtLancerRoutine17hCourriers() {
        if (routine17hCourriersEnCours) return;
        const hasHash = (location.hash || '').includes('AUTO_17H_COURRIERS=1');
        let job17h = null;
        try { job17h = GM_getValue('AUTO_17H_COURRIERS_JOB', null); } catch (e) {}
        const jobActif = job17h && job17h.active && (Date.now() - Number(job17h.ts || 0) < 5 * 60 * 1000);
        if (!hasHash && !jobActif) return;

        routine17hCourriersEnCours = true;
        try { GM_deleteValue('AUTO_17H_COURRIERS_JOB'); } catch (e) {}
        if (hasHash) {
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        }

        // Attendre que la liste de courriers soit chargée dans le DOM (max 15s)
        for (let t = 0; t < 30; t++) {
            if (recupererListeCourriers().length > 0) break;
            await sleep(500);
        }
        marquerCourriersVisuels();
        actualiserEtatCourriers();

        const capturedPdfs = [];
        isRunning = true;
        stopRequested = false;
        isPaused = false;
        currentStep = 'download';
        try {
            await executerEtape1Telechargement(30, true, capturedPdfs);
        } finally {
            isRunning = false;
            currentStep = null;
        }

        if (capturedPdfs.length === 0) {
            try {
                if (typeof GM_notification === 'function') {
                    GM_notification({
                        title: '📬 Courriers 17h',
                        text: 'Aucun nouveau courrier à analyser aujourd\'hui.'
                    });
                }
            } catch (e) {}
            setTimeout(() => { try { window.close(); } catch (e) {} }, 1200);
            return;
        }

        const batchId = 'courriers_17h_' + Date.now();
        const launchId = 'launch_courriers_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        const payload = {
            batchId,
            createdAt: Date.now(),
            count: capturedPdfs.length,
            pdfs: capturedPdfs
        };
        const launchData = {
            action: 'start_courriers_17h',
            trigger: 'auto_17h_courriers',
            batchId,
            count: capturedPdfs.length,
            patientNom: 'LECTURE',
            patientPrenom: 'COURRIER',
            patientIdentite: 'LECTURE COURRIER',
            timestamp: Date.now()
        };

        try {
            GM_setValue('AUTO_17H_COURRIERS_PAYLOAD_' + batchId, payload);
            GM_setValue('auto_hh_launch_' + launchId, launchData);
            GM_setValue('auto_hh_latest_launch', launchData);
        } catch (e) {}

        await sleep(250);
        const urlHeidi = 'https://scribe.heidihealth.com/#AUTO_HH_LAUNCH=' + encodeURIComponent(launchId);
        try {
            if (typeof GM_openInTab === 'function') {
                GM_openInTab(urlHeidi, { active: false, insert: true });
            } else {
                window.open(urlHeidi, '_blank');
            }
        } catch (e) {
            window.open(urlHeidi, '_blank');
        }

        setTimeout(() => { try { window.close(); } catch (e) {} }, 1500);
    }

    // ==========================================
    // ÉTAPE 1 : TÉLÉCHARGEMENT DES PDF (AVEC ANTI-DOUBLONS)
    // ==========================================
    async function executerEtape1Telechargement(maxCourriers, onlyNew = true, capturedPdfs = null) {
        console.log(`[WEDA AUTO] 🚀 Démarrage Étape 1 : Téléchargement (Max: ${maxCourriers}, Nouveaux uniquement: ${onlyNew})`);

        // Synchronisation réseau préalable pour garantir la liste la plus récente
        updateStatus("🔄 Synchronisation réseau de la mémoire...", "running");
        await new Promise(resolve => syncMemoireDepuisServeur(resolve));
        marquerCourriersVisuels();

        const stats = getStatistiquesCourriers();
        const listeCible = onlyNew ? stats.listeNouveaux : recupererListeCourriers();

        if (listeCible.length === 0) {
            if (onlyNew) {
                updateStatus("✅ <b>Tous les courriers ont déjà été téléchargés !</b><br>Aucun nouveau courrier trouvé.", "success");
            } else {
                updateStatus("❌ Aucun courrier trouvé dans la liste.", "warning");
            }
            return;
        }

        const nbATraiter = Math.min(listeCible.length, maxCourriers);
        updateStatus(`🚀 Téléchargement de <b>${nbATraiter}</b> courrier(s)${onlyNew ? ' (Nouveaux)' : ''}...`, 'running');

        let nbTelecharges = 0;

        for (let i = 0; i < nbATraiter; i++) {
            if (stopRequested) break;
            await attendreSiEnPause();

            const msg = listeCible[i];
            const msgTexte = (msg.innerText || "").trim();
            const indexCourant = i + 1;

            updateStatus(`<b>[${indexCourant}/${nbATraiter}]</b> 📂 Ouverture courrier...`, 'running');
            console.log(`\n==================================================`);
            console.log(`[WEDA AUTO - ÉTAPE 1] Courrier #${indexCourant}/${nbATraiter}`);

            try {
                const prevPdfUrl = detecterUrlPdf();
                const prevLienTxt = (document.querySelector(SEL_LIEN_DOSSIER)?.innerText || '').trim();

                // 1. Clic sur la ligne pour ouvrir la prévisualisation et marquer comme lu
                const messageLine = msg.querySelector('.messageLineItem') || msg;
                declencherClicNatif(messageLine);

                // Attente réactive du chargement (120ms par cycle au lieu de 2200ms fixes)
                await sleep(220);
                let lienDossier = null;
                let pdfUrl = null;
                let pdfChips = [];
                for (let k = 0; k < 25; k++) {
                    const curLien = document.querySelector(SEL_LIEN_DOSSIER)
                        || document.querySelector('we-message-details div.docImportBody table.grid a[href*="PatientViewForm.aspx"], #messageContainer div.docImportBody table.grid a[href*="PatientViewForm.aspx"]');
                    const curTxt = (curLien?.innerText || curLien?.textContent || '').trim();
                    if (curTxt.includes('Vers dossier') || (curLien && curLien.href && curLien.href.includes('PatientViewForm.aspx'))) {
                        lienDossier = curLien;
                    }
                    pdfChips = trouverPucesPdfDansCourrier();
                    const curPdf = detecterUrlPdf();
                    if ((curPdf && curPdf !== prevPdfUrl) || pdfChips.length > 0 || (k >= 3 && (curPdf || lienDossier))) {
                        pdfUrl = curPdf;
                        if (lienDossier || pdfChips.length > 0 || k >= 4) break;
                    }
                    await sleep(120);
                }

                let nomPatient = "PATIENT_INCONNU";
                if (lienDossier) {
                    const textLink = lienDossier.innerText || lienDossier.textContent || '';
                    const cleaned = textLink.replace('Vers dossier :', '').trim();
                    if (cleaned) nomPatient = cleaned;
                }
                if (nomPatient === "PATIENT_INCONNU") {
                    const patLine = msg.querySelector('.patientLine');
                    const patTxt = (patLine?.innerText || patLine?.textContent || '').trim();
                    if (patTxt) nomPatient = patTxt.slice(0, 50);
                    else if (msgTexte.length > 0) nomPatient = msgTexte.split('\n')[0].trim().substring(0, 40);
                }

                // 3. Collecte et téléchargement des PDFs (y compris multi-PJ avec puces CDA/PDF dans we-attachment-list)
                updateStatus(`<b>[${indexCourant}/${nbATraiter}]</b> 💾 Téléchargement : ${nomPatient}...`, 'running');
                const pdfUrls = [];
                if (pdfChips.length > 0) {
                    let lastSeenUrl = prevPdfUrl;
                    for (const chip of pdfChips) {
                        const foundUrl = await activerPucePdfEtAttendreUrl(chip, lastSeenUrl);
                        if (foundUrl && !pdfUrls.includes(foundUrl)) {
                            pdfUrls.push(foundUrl);
                            lastSeenUrl = foundUrl;
                        }
                    }
                }
                if (pdfUrls.length === 0) {
                    if (!pdfUrl) pdfUrl = detecterUrlPdf();
                    if (pdfUrl && !estUrlNonPdfExclue(pdfUrl)) pdfUrls.push(pdfUrl);
                }

                if (pdfUrls.length > 0) {
                    let lastNomFichier = '';
                    for (let pIdx = 0; pIdx < pdfUrls.length; pIdx++) {
                        const curUrl = pdfUrls[pIdx];
                        const nomFichier = await telechargerPdf(curUrl, nomPatient, pIdx + 1, pdfUrls.length);
                        lastNomFichier = nomFichier;
                        if (Array.isArray(capturedPdfs) && capturedPdfs.length < 30) {
                            const totalBytesApprox = capturedPdfs.reduce((acc, it) => acc + (it.base64 ? it.base64.length * 0.75 : 0), 0);
                            if (totalBytesApprox < 24 * 1024 * 1024) {
                                const b64 = await capturePdfBase64(curUrl, nomFichier);
                                if (b64) {
                                    capturedPdfs.push({
                                        name: nomFichier,
                                        patientName: nomPatient,
                                        mimeType: 'application/pdf',
                                        base64: b64
                                    });
                                }
                            }
                        }
                        nbTelecharges++;
                    }

                    // 4. Mémorisation persistante anti-doublons
                    enregistrerCourrierTelecharge(msg, nomPatient, lastNomFichier);

                    updateStatus(`<b>[${indexCourant}/${nbATraiter}]</b> ✅ Téléchargé & Mémorisé (${pdfUrls.length} PDF) : <b>${nomPatient}</b>`, 'running');
                } else {
                    console.warn(`[WEDA AUTO] ⚠️ Aucun PDF trouvé pour ${nomPatient}`);
                    // Mémoriser quand même pour éviter de boucler indéfiniment sur un message sans PDF
                    enregistrerCourrierTelecharge(msg, nomPatient, 'SANS_PDF');
                    updateStatus(`<b>[${indexCourant}/${nbATraiter}]</b> ⚠️ Pas de PDF pour ${nomPatient}`, 'running');
                }

                await sleep(150);

            } catch (err) {
                console.error(`[WEDA AUTO] Erreur sur courrier #${indexCourant} :`, err);
            }
        }

        console.log(`[WEDA AUTO] 🎉 Étape 1 terminée : ${nbTelecharges} PDF téléchargés.`);
        updateStatus(`🎉 <b>Étape 1 terminée !</b> ${nbTelecharges} PDF téléchargé(s) et mémorisé(s).`, 'success');
        actualiserEtatCourriers();
    }

    // ==========================================
    // RECHERCHE DES BOUTONS D'IMPORT ET DOSSIER
    // ==========================================
    function estElementVosDocuments(el) {
        if (!el) return false;
        if (el.classList && el.classList.contains('importDocument')) return true;
        const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || el.value || '');
        return txt.includes('vos documents') || txt.includes('mes documents');
    }

    function trouverBoutonImportDossier() {
        // 1. Recherche prioritaire du lien de tableau direct "Importer le message" dans Weda
        const tableLinks = Array.from(document.querySelectorAll('#messageContainer .docImportBody table a, #messageContainer a'))
            .filter(el => !el.closest('#messageList') && isVisible(el) && !estElementVosDocuments(el));

        const linkMessage = tableLinks.find(el => {
            const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || '');
            return txt.includes('importer le message') || txt.includes('importer dans le dossier');
        });
        if (linkMessage) return linkMessage.closest('a, button, [role="button"], input, div.btnImport') || linkMessage;

        // 2. Recherche générale hors "Vos documents" / .importDocument
        const tousLesElements = Array.from(document.querySelectorAll('a, button, div.btnImport, div[role="button"], input[type="button"], input[type="submit"], span'))
            .filter(el => !el.closest('#messageList') && isVisible(el) && !estElementVosDocuments(el));

        // Priorité 1 : Contient "importer" ET "dossier" (ex: "Importer dans le dossier", "Importer dans le dossier patient")
        const btnImportDossier = tousLesElements.find(el => {
            const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || el.value || '');
            return txt.includes('importer') && txt.includes('dossier');
        });
        if (btnImportDossier) return btnImportDossier.closest('a, button, [role="button"], input, div.btnImport') || btnImportDossier;

        // Priorité 2 : Contient "importer le message" ou "importer ce message"
        const btnImportMessage = tousLesElements.find(el => {
            const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || el.value || '');
            return txt.includes('importer le message') || txt.includes('importer ce message');
        });
        if (btnImportMessage) return btnImportMessage.closest('a, button, [role="button"], input, div.btnImport') || btnImportMessage;

        return null;
    }

    function trouverBoutonUnPatient() {
        // 1. Recherche par sélecteur de classe prioritaire Weda
        const btnClassDirect = document.querySelector('div.btnImport.importPatient, .importPatient.targetSupprimer, .importPatient');
        if (btnClassDirect && isVisible(btnClassDirect)) {
            return btnClassDirect;
        }

        // 2. Recherche par le badge Alt+S
        const altS = document.getElementById('AltplusS');
        if (altS && isVisible(altS)) {
            const parentBtn = altS.closest('.btnImport, div[role="button"], div');
            if (parentBtn && isVisible(parentBtn)) {
                return parentBtn;
            }
        }

        // 3. Recherche textuelle "Un patient" (en excluant strictement "Vos documents")
        const tousLesElements = Array.from(document.querySelectorAll('div.btnImport, div, a, button, span, input[type="button"]'))
            .filter(el => !el.closest('#messageList') && isVisible(el) && !estElementVosDocuments(el));

        return tousLesElements.find(el => {
            const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || el.value || '');
            return txt.includes('un patient');
        }) || null;
    }

    function detectExpediteurRule(msgTextFallback = '') {
        const headerSender = document.querySelector('we-message-details .messageHeader .messageSender, #messageContainer .messageHeader .messageSender, .messageHeader');
        const combined = ((headerSender ? headerSender.innerText || headerSender.textContent : '') + ' ' + msgTextFallback).toLowerCase();
        return EXPEDITEUR_DOSSIER_RULES.find(r => combined.includes(r.senderEmail.toLowerCase())) || null;
    }

    async function rechercherEtSelectionnerPatientRule(rule) {
        if (!rule) return false;
        console.log(`[WEDA AUTO] 🏥 Règle expéditeur détectée (${rule.senderEmail}) -> recherche "${rule.targetLabel}"...`);
        updateStatus(`🏥 Expéditeur Korian détecté → recherche de <b>${rule.targetLabel}</b>...`, 'running');

        // 0. Vérifier si WEDA a déjà pré-affecté le dossier LE HOME EHPAD
        const bodyTxtNow = normaliserChaine(document.querySelector('#messageContainer')?.innerText || '');
        if (bodyTxtNow.includes('vers dossier') && rule.requiredTokens.every(tok => bodyTxtNow.includes(tok.toLowerCase()))) {
            return true;
        }

        // 1. Attendre le composant ASP.NET FindPatientUcForm1 (TextBoxNomPat / TextBoxRecherche)
        let patInput = null;
        for (let i = 0; i < 15; i++) {
            patInput = document.querySelector(
                '#ctl00_ContentPlaceHolder1_FindPatientUcForm1_TextBoxNomPat, ' +
                '#ContentPlaceHolder1_FindPatientUcForm1_TextBoxNomPat, ' +
                'input[id*="FindPatientUcForm1_TextBoxNomPat"], ' +
                'input[id*="FindPatientUcForm1_TextBoxRecherche"], ' +
                '#messageContainer input[type="text"]:not([placeholder*="titre"]):not([placeholder*="Commentaire"])'
            );
            if (patInput && isVisible(patInput)) break;
            patInput = null;
            await sleep(200);
        }

        if (patInput) {
            // S'assurer que le mode est bien "Recherche d'une fiche patient"
            const typeSel = document.querySelector('#ctl00_ContentPlaceHolder1_FindPatientUcForm1_DropDownListTypeRecherche, #ContentPlaceHolder1_FindPatientUcForm1_DropDownListTypeRecherche, select[id*="DropDownListTypeRecherche"]');
            if (typeSel && !/recherche d'une fiche patient/i.test(typeSel.options[typeSel.selectedIndex]?.textContent || '')) {
                const opt = Array.from(typeSel.options || []).find(o => /recherche d'une fiche patient/i.test(o.textContent || ''));
                if (opt) {
                    typeSel.value = opt.value;
                    typeSel.dispatchEvent(new Event('change', { bubbles: true }));
                    await sleep(400);
                }
            }

            const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
            if (desc && desc.set) desc.set.call(patInput, rule.searchQuery);
            else patInput.value = rule.searchQuery;
            patInput.focus();
            patInput.dispatchEvent(new Event('input', { bubbles: true }));
            patInput.dispatchEvent(new Event('change', { bubbles: true }));
            patInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
            await sleep(300);

            const searchBtn = document.querySelector(
                '#ctl00_ContentPlaceHolder1_FindPatientUcForm1_ButtonFindPatient, ' +
                '#ContentPlaceHolder1_FindPatientUcForm1_ButtonFindPatient, ' +
                'input[id*="FindPatientUcForm1_ButtonFindPatient"], ' +
                'input[id*="ButtonRecherchePatient"]'
            ) || Array.from((patInput.closest('div, form') || document).querySelectorAll('button, input[type="button"], input[type="submit"], a')).find(el => {
                if (!isVisible(el)) return false;
                const t = normaliserChaine(el.innerText || el.textContent || el.value || '');
                return t === 'chercher' || t === 'rechercher';
            });
            if (searchBtn) {
                declencherClicNatif(searchBtn);
            }
            await sleep(900);
        }

        // 2. Sélectionner la ligne correspondant strictement à LE HOME Ehpad dans PatientsGridOld
        for (let attempt = 0; attempt < 12; attempt++) {
            const gridLinks = Array.from(document.querySelectorAll(
                '#ctl00_ContentPlaceHolder1_FindPatientUcForm1_PatientsGridOld a[id*="LinkButtonPatientGetNomPrenom"], ' +
                'table[id*="PatientsGrid"] a[id*="GetNomPrenom"], ' +
                '#ctl00_ContentPlaceHolder1_FindPatientUcForm1_PatientsGridOld tr, ' +
                '#messageContainer tr, #messageContainer a'
            )).filter(el => {
                if (!isVisible(el) || el.closest('#messageList')) return false;
                const t = normaliserChaine(el.innerText || el.textContent || '');
                return t.length > 3 && t.length < 180 && rule.requiredTokens.every(tok => t.includes(tok.toLowerCase()));
            });
            if (gridLinks.length > 0) {
                const target = gridLinks[0];
                const clickEl = target.tagName === 'A' ? target : (target.querySelector('a[id*="GetNomPrenom"], a') || target);
                declencherClicNatif(clickEl);
                await sleep(700);
                return true;
            }
            await sleep(250);
        }
        return false;
    }

    // ==========================================
    // ÉTAPE 2 : IDENTIFICATION & RANGEMENT
    // ==========================================
    async function executerEtape2Rangement(maxCourriers) {
        console.log(`[WEDA AUTO] 🚀 Démarrage Étape 2 : Rangement de ${maxCourriers} courriers.`);

        // 1. Synchronisation réseau préalable de la mémoire
        updateStatus("🔄 Synchronisation réseau de la mémoire...", "running");
        await new Promise(resolve => syncMemoireDepuisServeur(resolve));
        marquerCourriersVisuels();

        const stats = getStatistiquesCourriers();
        if (stats.telecharges === 0) {
            updateStatus("⛔ <b>Rangement impossible :</b> Aucun courrier téléchargé n'est prêt à être rangé. Exécutez l'Étape 1.", "warning");
            return;
        }

        const maxARanger = Math.min(stats.telecharges, maxCourriers);
        updateStatus(`🚀 Démarrage du rangement de <b>${maxARanger}</b> courrier(s) téléchargé(s)...`, 'running');

        let nbRanges = 0;
        let offset = 0;

        while (nbRanges < maxARanger && !stopRequested) {
            await attendreSiEnPause();

            const messages = recupererListeCourriers();
            if (messages.length === 0) {
                updateStatus("❌ Aucun courrier restant dans la boîte de réception.", "warning");
                break;
            }

            if (offset >= messages.length) {
                console.log("[WEDA AUTO] Fin de la liste des courriers disponibles.");
                break;
            }

            const msg = messages[offset];
            const msgTexteInitial = (msg.innerText || "").trim();
            const indexCourant = nbRanges + 1;

            // RÈGLE STRICTE : Si le courrier n'est pas téléchargé, INTERDICTION ABSOLUE de le ranger !
            if (!estCourrierTelecharge(msg)) {
                console.warn(`[WEDA AUTO - ÉTAPE 2] ⛔ Courrier non téléchargé ignoré (non rangeable) : "${msgTexteInitial.substring(0, 40)}"`);
                offset++;
                continue;
            }

            console.log(`\n==================================================`);
            console.log(`[WEDA AUTO - ÉTAPE 2] Courrier téléchargé #${indexCourant}/${maxARanger} (Offset: ${offset})`);
            updateStatus(`<b>[${indexCourant}/${maxARanger}]</b> 📂 Sélection courrier...`, 'running');

            try {
                // 1. Clic sur la ligne pour ouvrir + attente réactive
                const messageLine = msg.querySelector('.messageLineItem') || msg;
                declencherClicNatif(messageLine);
                await sleep(350);

                // 2. Détection réactive de l'identité et des boutons d'import (toutes les 120ms au lieu de 2200ms + 400ms)
                let lienDossier = null;
                let btnImportDossier = null;
                let btnUnPatient = null;

                for (let k = 0; k < 28; k++) {
                    lienDossier = document.querySelector(SEL_LIEN_DOSSIER);
                    if (!lienDossier || !(lienDossier.innerText || lienDossier.textContent || '').includes('Vers dossier')) {
                        lienDossier = null;
                    }

                    btnImportDossier = trouverBoutonImportDossier();
                    btnUnPatient = trouverBoutonUnPatient();

                    if (btnImportDossier || (lienDossier && btnImportDossier) || (btnUnPatient && k >= 10)) {
                        break;
                    }
                    await sleep(120);
                }

                // 3. Déclenchement de l'import (Priorité absolue au bouton "Importer dans le dossier" / "Importer le message", puis "Un patient")
                updateStatus(`<b>[${indexCourant}/${maxARanger}]</b> 📥 Lancement import...`, 'running');

                let boutonImportClique = null;
                const btnImporterDirect = !btnImportDossier && lienDossier ? trouverBoutonValidationFinale(null) : null;
                if (btnImportDossier) {
                    boutonImportClique = btnImportDossier;
                    const txtBtn = (btnImportDossier.innerText || btnImportDossier.textContent || btnImportDossier.value || 'Importer').trim();
                    console.log(`[WEDA AUTO] ➡️ Clic sur bouton d'import dossier détecté : "${txtBtn}"...`);
                    declencherClicNatif(btnImportDossier);
                    // Pause pour laisser ASP.NET exécuter l'import sans requête concurrente
                    await sleep(1000);
                } else if (btnImporterDirect && isVisible(btnImporterDirect)) {
                    boutonImportClique = btnImporterDirect;
                    const txtBtn = (btnImporterDirect.innerText || btnImporterDirect.textContent || btnImporterDirect.value || 'Importer').trim();
                    console.log(`[WEDA AUTO] ➡️ Patient déjà ciblé ("Vers dossier"), clic direct sur "${txtBtn}"...`);
                    declencherClicNatif(btnImporterDirect);
                    await sleep(1000);
                } else if (btnUnPatient && isVisible(btnUnPatient)) {
                    boutonImportClique = btnUnPatient;
                    console.log("[WEDA AUTO] ➡️ Clic sur 'Un patient' (recherche requise)...");
                    declencherClicNatif(btnUnPatient);
                    await sleep(600);
                    const expRule = detectExpediteurRule(msgTexteInitial);
                    if (expRule) {
                        await rechercherEtSelectionnerPatientRule(expRule);
                    }
                } else {
                    console.warn("[WEDA AUTO] ⚠️ Aucun bouton d'import patient trouvé après attente.");
                }

                // 4. Tentative de validation automatique tout en laissant la main à l'utilisateur
                updateStatus(`<b>[${indexCourant}/${maxARanger}]</b> ✍️ Validation (Auto + Suivi humain)...`, 'running');

                const debutValidation = Date.now();
                let disparu = false;
                let dernierClicValidation = 0;

                // Boucle réactive : surveille le classement ou valide une modale surgissante / bouton final
                while (Date.now() - debutValidation < 15000) {
                    await attendreSiEnPause();

                    // Tenter de fermer/valider uniquement les popups INS / confirmation (jamais la recherche patient)
                    tenterValidationModaleAuto();

                    // Vérifier d'abord si le courrier a déjà disparu de la liste
                    const listeAvantClic = recupererListeCourriers();
                    if (!listeAvantClic[offset] || (listeAvantClic[offset].innerText || "").trim() !== msgTexteInitial) {
                        disparu = true;
                        break;
                    }

                    // Tenter de cliquer sur le bouton de validation finale si disponible (avec anti-rebond 1200ms)
                    if (Date.now() - dernierClicValidation > 1200) {
                        const btnFinal = trouverBoutonValidationFinale(boutonImportClique);
                        if (btnFinal && isVisible(btnFinal)) {
                            const txt = (btnFinal.value || btnFinal.innerText || btnFinal.textContent || '').trim();
                            console.log(`[WEDA AUTO] Clic sur bouton de validation finale : "${txt}"`);
                            try { btnFinal.scrollIntoView({ block: 'nearest' }); } catch (e) {}
                            declencherClicNatif(btnFinal);
                            dernierClicValidation = Date.now();
                            await sleep(800);
                        }
                    }

                    // Vérifier immédiatement après le clic si le courrier a disparu de la liste
                    const listeActuelle = recupererListeCourriers();
                    if (!listeActuelle[offset] || (listeActuelle[offset].innerText || "").trim() !== msgTexteInitial) {
                        disparu = true;
                        break; // Document classé avec succès !
                    }

                    await sleep(250);
                }

                // 5. Confirmation rapide
                if (!disparu) {
                    for (let k = 0; k < 6; k++) {
                        const nouveauMsgList = recupererListeCourriers();
                        if (!nouveauMsgList[offset] || (nouveauMsgList[offset].innerText || "").trim() !== msgTexteInitial) {
                            disparu = true;
                            break;
                        }
                        await sleep(180);
                    }
                }

                if (disparu) {
                    console.log("[WEDA AUTO] 🎉 Courrier classé et retiré de la liste !");
                    updateStatus(`<b>[${indexCourant}/${maxARanger}]</b> ✅ Classé dans le dossier !`, 'running');
                } else {
                    console.warn("[WEDA AUTO] ⚠️ Courrier non archivé après le délai. On passe au suivant (offset++).");
                    updateStatus(`<b>[${indexCourant}/${maxARanger}]</b> ⚠️ Non classé (passé au suivant)`, 'warning');
                    offset++;
                }

            } catch (errCourrier) {
                console.error(`[WEDA AUTO] Erreur sur courrier #${indexCourant} :`, errCourrier);
                offset++;
            }

            nbRanges++;
            await sleep(180);
        }

        console.log(`[WEDA AUTO] 🏁 Étape 2 terminée : ${nbRanges} courriers traités.`);
        updateStatus(`🎉 <b>Étape 2 terminée !</b> ${nbRanges} courriers traités.`, 'success');
    }

    // ==========================================
    // RECHERCHE DU BOUTON DE VALIDATION FINALE
    // ==========================================
    function estModaleRecherchePatient(container) {
        if (!container) return false;
        const hasSearchInput = !!container.querySelector('input[type="text"], input[type="search"], input[id*="Recherche" i], input[placeholder*="Recherch" i], input[placeholder*="Patient" i]');
        const txt = (container.innerText || '').toLowerCase();
        return hasSearchInput || txt.includes('rechercher un patient') || txt.includes('sélectionner un patient') || txt.includes('selectionner un patient');
    }

    function trouverBoutonValidationFinale(boutonDejaClique) {
        const estExclu = (el) => {
            if (!el || !isVisible(el)) return true;
            if (el.disabled || el.classList?.contains('disabled') || el.getAttribute?.('aria-disabled') === 'true') return true;
            if (el === boutonDejaClique || el.closest('#messageList') || estElementVosDocuments(el)) return true;
            if (el.closest('.pdfViewer, #toolbarViewer, #toolbarContainer, we-pdf-viewer, pdf-viewer, [class*="pdf-toolbar" i], [class*="viewer-toolbar" i], [id*="pdfToolbar" i]')) return true;
            if (el.classList?.contains('importPatient') || el.classList?.contains('importDocument') || el.id === 'AltplusS') return true;
            const txt = normaliserChaine(el.value || el.innerText || el.textContent || el.getAttribute?.('title') || el.getAttribute?.('aria-label') || '');
            if (txt.includes('un patient') || txt.includes('vos documents')) return true;
            if (/^(telecharger|download|imprimer|print|zoom|rotation|tourner)/.test(txt)) return true;
            return false;
        };

        // 0. Priorité absolue : bouton "Importer" / "Importer Alt+V" dans le panneau de droite Weda Échanges
        const detailsScopes = Array.from(document.querySelectorAll('we-message-details, #messageContainer')).filter(isVisible);
        for (const scope of detailsScopes) {
            const btnPanel = Array.from(scope.querySelectorAll('button, input[type="button"], input[type="submit"], a, [role="button"], .targetValider, .button, .btn, .btnImport'))
                .filter(el => !estExclu(el));

            const btnImporterExact = btnPanel.find(b => {
                const txt = normaliserChaine(b.value || b.innerText || b.textContent || b.getAttribute('title') || '');
                return /^importer(\s*alt\s*\+\s*v)?$/.test(txt) || txt.includes('importer alt+v') || txt === 'valider';
            }) || btnPanel.find(b => {
                const txt = normaliserChaine(b.value || b.innerText || b.textContent || b.getAttribute('title') || '');
                return txt.includes('importer');
            });
            if (btnImporterExact) return btnImporterExact;

            // Fallback Weda : <div> ou <span> cliquable sans role="button" ni classe standard
            const divSpanCandidates = Array.from(scope.querySelectorAll('div, span')).filter(el => {
                if (estExclu(el)) return false;
                const txt = normaliserChaine(el.innerText || el.textContent || el.getAttribute('title') || '');
                if (!/^importer(\s*alt\s*\+\s*v)?$/.test(txt) && txt !== 'valider') return false;
                return !Array.from(el.children).some(ch => {
                    const chTxt = normaliserChaine(ch.innerText || ch.textContent || '');
                    return /^importer(\s*alt\s*\+\s*v)?$/.test(chTxt) || chTxt === 'valider';
                });
            });
            if (divSpanCandidates.length > 0) return divSpanCandidates[0];
        }

        // 1. Chercher les sélecteurs de validation spécifiques WEDA (ex: .targetValider)
        const selSpecifiques = [
            'button.button.valid.targetValider',
            '.targetValider',
            'button.valid',
            'input.targetValider',
            'button.btnValider',
            'input[id*="btnValider" i]'
        ];

        for (const sel of selSpecifiques) {
            const elements = Array.from(document.querySelectorAll(sel))
                .filter(el => !estExclu(el));
            if (elements.length > 0) return elements[0];
        }

        // 2. Chercher dans une boîte de dialogue de confirmation (HORS modale de recherche patient)
        const modalContainers = Array.from(document.querySelectorAll('.modal, .dialog, p-dialog, mat-dialog-container, div[role="dialog"], .window, .popup, div[class*="modal" i], div[class*="popup" i], div[class*="dialog" i], div[id*="modal" i], div[id*="dialog" i]'))
            .filter(c => isVisible(c) && !estModaleRecherchePatient(c));

        for (const container of modalContainers) {
            const boutons = Array.from(container.querySelectorAll('button, input[type="button"], input[type="submit"], a.btn, a.button, div[role="button"]'))
                .filter(el => !estExclu(el));

            const btnOk = boutons.find(b => {
                const txt = normaliserChaine(b.value || b.innerText || b.textContent || b.getAttribute('title') || '');
                return txt === 'valider' || txt === 'enregistrer' || txt === 'confirmer' || txt === 'ok' || txt === 'oui' || txt.includes('importer');
            });
            if (btnOk) return btnOk;
        }

        return null;
    }

    // ==========================================
    // DÉTECTION & TÉLÉCHARGEMENT PDF
    // ==========================================
    function collecterNoeudsAvecShadowDom(rootNode, selector, out = [], visited = new Set()) {
        if (!rootNode || visited.has(rootNode)) return out;
        visited.add(rootNode);
        try {
            if (typeof rootNode.querySelectorAll === 'function') {
                rootNode.querySelectorAll(selector).forEach(n => out.push(n));
                rootNode.querySelectorAll('*').forEach(el => {
                    if (el.shadowRoot) {
                        collecterNoeudsAvecShadowDom(el.shadowRoot, selector, out, visited);
                    }
                    if (el.tagName === 'IFRAME') {
                        try {
                            const iDoc = el.contentDocument || (el.contentWindow && el.contentWindow.document);
                            if (iDoc) collecterNoeudsAvecShadowDom(iDoc, selector, out, visited);
                        } catch (_) {}
                    }
                });
            }
        } catch (_) {}
        return out;
    }

    function estUrlNonPdfExclue(rawUrl) {
        const s = String(rawUrl || '').trim().toLowerCase();
        if (!s || s === 'about:blank' || s === '#' || s.startsWith('javascript:')) return true;
        if (s.includes('cdaviewerform') || s.includes('viewerform') && s.includes('cda')) return true;
        if (/\.(?:xml|zip)(?:$|\?|#)/i.test(s)) return true;
        return false;
    }

    function extraireUrlDepuisViewerSrc(rawUrl) {
        if (!rawUrl) return null;
        let resolved = String(rawUrl).trim();
        if (estUrlNonPdfExclue(resolved)) return null;
        try {
            if (/^(?:blob|data):/i.test(resolved)) return resolved;
            const urlObj = new URL(resolved, location.href);
            const paramFile = urlObj.searchParams.get('file') || urlObj.searchParams.get('src') || urlObj.searchParams.get('url');
            if (paramFile) {
                const decoded = decodeURIComponent(paramFile);
                if (estUrlNonPdfExclue(decoded)) return null;
                return /^(?:blob|data):/i.test(decoded) ? decoded : new URL(decoded, location.href).href;
            }
            resolved = urlObj.href;
        } catch (e) {}
        return estUrlNonPdfExclue(resolved) ? null : resolved;
    }

    function trouverPucesPdfDansCourrier() {
        const scopes = Array.from(document.querySelectorAll('we-attachment-list, we-message-details, #messageContainer'));
        const root = scopes.length ? scopes : [document];
        const seen = new Set();
        const chips = [];
        for (const sc of root) {
            const btns = sc.querySelectorAll('button.chip, .chip-row button, we-attachment-list .chip');
            for (const b of btns) {
                if (seen.has(b)) continue;
                seen.add(b);
                const hasCdaBadge = !!b.querySelector('.ftbadge.cda, span.cda');
                const hasPdfBadge = !!b.querySelector('.ftbadge.pdf, span.pdf');
                const chipName = (b.querySelector('.chip-name')?.textContent || b.textContent || '').trim().toLowerCase();
                if (hasPdfBadge || (!hasCdaBadge && /\.pdf\b/.test(chipName))) {
                    chips.push(b);
                }
            }
        }
        return chips;
    }

    async function activerPucePdfEtAttendreUrl(chip, prevUrl = null) {
        if (chip) {
            const isAlreadyOpen = chip.classList?.contains('open') || chip.getAttribute?.('aria-expanded') === 'true';
            if (!isAlreadyOpen) {
                try { chip.scrollIntoView({ block: 'nearest' }); } catch (_) {}
                try { chip.click(); } catch (_) {}
            }
        }
        const t0 = Date.now();
        while (Date.now() - t0 < 2500) {
            const cur = detecterUrlPdf();
            if (cur && !estUrlNonPdfExclue(cur) && (!prevUrl || cur !== prevUrl || (Date.now() - t0 > 450))) {
                return cur;
            }
            await sleep(120);
        }
        return detecterUrlPdf();
    }

    function detecterUrlPdf() {
        let pdfUrl = null;

        // 0. Priorité absolue nouvelle appli WedaEchanges : we-attachment-list
        const dlBtn = document.querySelector('we-attachment-list .doc-card-actions-row a.btn[download], we-attachment-list a[download]');
        if (dlBtn) {
            const dlName = (dlBtn.getAttribute('download') || '').toLowerCase();
            const rawHref = dlBtn.getAttribute('href') || dlBtn.href || '';
            if ((dlName.endsWith('.pdf') || /binarydata|\.pdf|blob:/i.test(rawHref)) && !estUrlNonPdfExclue(rawHref)) {
                pdfUrl = extraireUrlDepuisViewerSrc(rawHref);
                if (pdfUrl) return pdfUrl;
            }
        }

        const viewFrame = document.querySelector('#iFrameViewFile, we-attachment-list iframe');
        if (viewFrame) {
            const fSrc = viewFrame.getAttribute('src') || viewFrame.src || '';
            if (!estUrlNonPdfExclue(fSrc) && (/binarydata|\.pdf|blob:|getfile|attachment|download/i.test(fSrc))) {
                pdfUrl = extraireUrlDepuisViewerSrc(fSrc);
                if (pdfUrl) return pdfUrl;
            }
        }

        let maxArea = 0;
        let largestElement = null;

        const mediaElements = collecterNoeudsAvecShadowDom(document, 'iframe, embed, object');
        for (const el of mediaElements) {
            const srcCandidate = el.getAttribute('src') || el.getAttribute('data') || el.src || el.data || '';
            if (estUrlNonPdfExclue(srcCandidate)) continue;
            const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 0, height: 0 };
            const area = (rect.width || 0) * (rect.height || 0);
            const isBlobOrPdf = /^blob:|pdf|binarydata|getfile|attachment|download/i.test(srcCandidate);
            if ((area > maxArea && area > 40000) || (!largestElement && isBlobOrPdf && srcCandidate)) {
                if (area >= maxArea || isBlobOrPdf) {
                    maxArea = Math.max(maxArea, area);
                    largestElement = el;
                }
            }
        }

        if (largestElement) {
            pdfUrl = extraireUrlDepuisViewerSrc(largestElement.getAttribute('src') || largestElement.getAttribute('data') || largestElement.src || largestElement.data);
        }

        if (!pdfUrl) {
            const dlLinks = collecterNoeudsAvecShadowDom(
                document,
                'we-attachment-list a[download], we-message-details a, #messageContainer a, a[download], a[href*="GetFile" i], a[href*="BinaryData" i], a[href*="Attachment" i], a[href*="Download" i], a[href*=".pdf" i], a[href^="blob:"]'
            );
            const matchLink = dlLinks.find(a => {
                const href = a.getAttribute('href') || a.href || '';
                if (estUrlNonPdfExclue(href)) return false;
                return a.hasAttribute('download') || /^blob:|(\.pdf\b)|GetFile|BinaryData|Attachment|Download/i.test(href);
            });
            if (matchLink) {
                pdfUrl = extraireUrlDepuisViewerSrc(matchLink.getAttribute('href') || matchLink.href);
            }
        }

        if (!pdfUrl) {
            const resources = Array.from(performance.getEntriesByType('resource'));
            const pdfResource = resources.reverse().find(r => {
                const n = (r.name || '').toLowerCase();
                if (estUrlNonPdfExclue(n)) return false;
                return n.includes('.pdf') ||
                    n.includes('document') ||
                    n.includes('binarydata') ||
                    n.includes('attachment') ||
                    n.includes('getfile') ||
                    n.includes('download') ||
                    n.startsWith('blob:');
            });
            if (pdfResource) pdfUrl = pdfResource.name;
        }

        return pdfUrl;
    }

    async function telechargerPdf(url, patientName, index, totalInMsg = 1) {
        try {
            const nomNettoye = patientName.replace(/[<>:"\/\\|?*]+/g, '_').trim();
            const dateCourrier = new Date().toISOString().slice(0, 10);
            const suffix = (totalInMsg > 1) ? ` (${index})` : '';
            const nomFichier = `${nomNettoye} - ${dateCourrier}${suffix}.pdf`;
            const isDirectBlobOrData = /^blob:|^data:/i.test(String(url || ''));

            // Contournement GM_download pour blob:/data: (incompatible Tampermonkey dans la nouvelle visionneuse)
            if (typeof GM_download === 'function' && !isDirectBlobOrData) {
                return new Promise((resolve) => {
                    GM_download({
                        url: url,
                        name: nomFichier,
                        saveAs: false,
                        onload: () => {
                            console.log(`[WEDA AUTO] 💾 GM_download réussi : ${nomFichier}`);
                            resolve(nomFichier);
                        },
                        onerror: (err) => {
                            console.warn("[WEDA AUTO] GM_download échoué, fallback fetch :", err);
                            telechargerViaFetch(url, nomFichier).then(() => resolve(nomFichier));
                        }
                    });
                });
            } else {
                await telechargerViaFetch(url, nomFichier);
                return nomFichier;
            }
        } catch (e) {
            console.error("[WEDA AUTO] Erreur telechargerPdf :", e);
            return 'document.pdf';
        }
    }

    async function telechargerViaFetch(url, nomFichier) {
        try {
            const response = await fetch(url, { credentials: 'include' });
            if (response.ok) {
                const blob = await response.blob();
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = nomFichier;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
                return;
            }
        } catch (e) {
            if (!String(url || '').startsWith('blob:')) throw e;
        }
        if (String(url || '').startsWith('blob:')) {
            const a = document.createElement('a');
            a.href = url;
            a.download = nomFichier;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    }

    // ==========================================
    // CLIC NATIF ET VALIDATION DES MODALES
    // ==========================================
    function declencherClicNatif(el) {
        if (!el) return;
        try {
            const clickable = el.closest('a, button, [role="button"], input, div.btnImport, .button, .btn, .targetValider') || el;
            clickable.scrollIntoView({ block: 'nearest' });
            clickable.click();
        } catch (e) {
            console.error("[WEDA AUTO] Erreur declencherClicNatif :", e);
        }
    }

    function tenterValidationModaleAuto() {
        const modalContainers = document.querySelectorAll('.modal, .dialog, p-dialog, mat-dialog-container, div[role="dialog"], .window, .popup, div[class*="modal" i], div[class*="popup" i], div[class*="dialog" i], div[id*="modal" i], div[id*="dialog" i]');

        for (const container of modalContainers) {
            if (!isVisible(container) || estModaleRecherchePatient(container)) continue;
            const boutons = Array.from(container.querySelectorAll('button, input[type="button"], input[type="submit"], a.btn, a.button, div[role="button"]'))
                .filter(el => !estElementVosDocuments(el));

            const btnValider = boutons.find(b => {
                const txt = (b.value || b.innerText || b.textContent || b.getAttribute('title') || '').toLowerCase().trim();
                return txt.includes('continuer') ||
                       txt.includes('importer quand même') ||
                       txt.includes('importer quand meme') ||
                       txt.includes('ignorer') ||
                       txt.includes('valider') ||
                       txt.includes('oui') ||
                       txt.includes('ok') ||
                       txt.includes('confirmer') ||
                       txt.includes('poursuivre') ||
                       txt.includes('accepter') ||
                       txt.includes('forcer');
            }) || boutons.find(b => b.classList.contains('btn-primary') || b.classList.contains('btn-success') || b.classList.contains('targetValider'));

            if (btnValider && isVisible(btnValider)) {
                console.log("[WEDA AUTO] 💥 Auto-validation modale/INS :", btnValider.innerText || btnValider.value);
                declencherClicNatif(btnValider);
                return true;
            }
        }
        return false;
    }

    function isVisible(el) {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && window.getComputedStyle(el).display !== 'none' && window.getComputedStyle(el).visibility !== 'hidden';
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function attendreSiEnPause() {
        while (isPaused && !stopRequested) {
            await sleep(500);
        }
    }

    // Protection globale : Avertissement si clic manuel d'import sur un courrier non téléchargé
    document.addEventListener('click', function (e) {
        if (isRunning) return;

        const target = e.target;
        if (!target) return;

        const estBoutonImport = target.closest(
            'div.btnImport.importPatient, .importPatient, #AltplusS, ' +
            '#messageContainer .docImportBody table a, ' +
            'button.valid, button.targetValider, .targetValider, ' +
            'input[value*="Importer" i], button[title*="Importer" i]'
        );

        if (!estBoutonImport || estElementVosDocuments(estBoutonImport)) return;

        // Trouver la ligne de courrier actuellement sélectionnée
        const rows = recupererListeCourriers();
        const activeRow = document.querySelector('#messageList > div.selected, #messageList .messageListItem.selected, #messageList .messageListItem.active') ||
                          rows.find(el => el.classList && (el.classList.contains('selected') || el.classList.contains('active')));

        if (activeRow && !estCourrierTelecharge(activeRow)) {
            const confirmForce = confirm(
                "⛔ ATTENTION : Ce courrier N'A PAS ÉTÉ TÉLÉCHARGÉ !\n\n" +
                "La règle de sécurité impose que chaque courrier soit téléchargé (Étape 1) avant d'être rangé.\n\n" +
                "Voulez-vous quand même forcer le rangement sans téléchargement ?"
            );
            if (!confirmForce) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.warn("[WEDA AUTO] ⛔ Rangement manuel bloqué car courrier non téléchargé.");
            }
        }
    }, true);

    try {
        window.__WEDA_S1_TEST__ = {
            estUrlNonPdfExclue,
            extraireUrlDepuisViewerSrc,
            trouverPucesPdfDansCourrier,
            activerPucePdfEtAttendreUrl,
            detecterUrlPdf,
            trouverBoutonValidationFinale
        };
    } catch (e) {}

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Script_1_Courriers :', err);
    }
})();