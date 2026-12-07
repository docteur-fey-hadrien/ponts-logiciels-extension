// PONTS LOGICIELS — BUNDLE DOCUMENT_START (madeformed)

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