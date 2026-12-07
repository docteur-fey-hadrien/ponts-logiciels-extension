// PONTS LOGICIELS — BUNDLE DOCUMENT_IDLE (brice)
(async function() {
    try { if (window.__PONTS_GM_READY__) await window.__PONTS_GM_READY__; } catch (e) {}

/* ============================================================================
 * MODULE : Weda_Orchestrateur_Queue (Weda_Orchestrateur_Queue.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Weda_Orchestrateur_Queue')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["weda.fr", "caresquad.fr", "heidihealth.com", "brice", "127.0.0.1", "localhost", "127.0.0.1"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = ["popup", "binarydata.aspx", "popupviewbinary", "popupevenement"];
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
// @name         WEDA - Orchestrateur de File d'Attente & Widget Multi-Tâches
// @namespace    http://tampermonkey.net/
// @version      1.12.0
// @description  Cockpit centralisé de supervision, buffer de rangement différé en fin de journée (Heidi, Courriers, Biologie) et exécution séquentielle autonome WEDA.
// @match        https://secure.weda.fr/*
// @match        https://*.weda.fr/*
// @match        https://app.caresquad.fr/*
// @match        https://scribe.heidihealth.com/*
// @match        https://*.heidihealth.com/*
// @match        http://localhost:8000/*
// @match        http://127.0.0.1:8000/*
// @match        http://localhost:8000/*
// @match        http://127.0.0.1:8000/*
// @exclude      *://*.weda.fr/*PopUp*
// @exclude      *://*.weda.fr/*Popup*
// @exclude      *://*.weda.fr/*popup*
// @updateURL    http://localhost:8000/Weda_Orchestrateur_Queue.user.js
// @downloadURL  http://localhost:8000/Weda_Orchestrateur_Queue.user.js
// @all-frames   false
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_openInTab
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @grant        GM_notification
// @grant        unsafeWindow
// @connect      127.0.0.1
// @connect      brice
// @connect      127.0.0.1
// @connect      192.168.1.62
// @connect      bleu
// @connect      localhost
// ==/UserScript==
(function () {
    'use strict';
    if (window.__PONTS_EXTENSION_ACTIVE__ && !window.__PONTS_BUNDLE_EXEC_DEPTH__) return;
    if (window.__WEDA_ORCHESTRATEUR_LOADED__) return;
    window.__WEDA_ORCHESTRATEUR_LOADED__ = true;
    if (window.top !== window.self) return;
    if (location.hostname.includes('weda.fr') && location.pathname.toLowerCase().includes('popup')) return;
    const IS_HEIDI = location.hostname.includes('heidihealth.com');
    const IS_COCKPIT_PAGE = location.pathname.toLowerCase().includes('/cockpit');
    window.__wedaCockpitMaster = true;
    try { unsafeWindow.__wedaCockpitMaster = true; } catch(e) {}
    /************************************************************
     * CONFIGURATION & CONSTANTES PARTAGÉES
     ************************************************************/
    const VERSION_ORCHESTRATEUR = '1.12.0';
    const CLE_WEDA_WORKER_MUTEX = 'auto_hh_weda_worker_mutex_stable';
    const CLE_WEDA_FIFO_CONTINUATION = 'auto_hh_weda_fifo_continuation_v1';
    const CLE_WEDA_QUEUE_ITEMS = 'auto_hh_weda_queue_items_stable';
    const CLE_TRANSFER_PREFIX = 'auto_hh_transfer_job_stable_';
    const CLE_WEDA_DEFERRED_QUEUE = 'auto_hh_weda_deferred_queue_v2';
    const CLE_WEDA_DELETED_IDS = 'auto_hh_weda_deleted_ids_v2';
    const CLE_WEDA_AUDIT_LOG = 'auto_hh_weda_audit_log_v2';
    const CLE_COCKPIT_ENGINE_STATE = 'auto_hh_cockpit_engine_state_v2';
    const CLE_WEDA_IS_BLEU_HOST = 'TM_WEDA_IS_BLEU_HOST';
    const CLE_WEDA_AUTO_20H30_ENABLED = 'TM_WEDA_AUTO_20H30_ENABLED';
    const CLE_WEDA_AUTO_20H30_LAST_DATE = 'TM_WEDA_AUTO_20H30_LAST_DATE';
    const CLE_WEDA_AUTO_17H_ENABLED = 'TM_WEDA_AUTO_17H_ENABLED';
    const CLE_WEDA_AUTO_17H_LAST_DATE = 'TM_WEDA_AUTO_17H_LAST_DATE';
    // Règle absolue : identifier si une observation n'est pas encore rangée
    const CLE_RANGED_FINGERPRINTS = 'auto_hh_weda_ranged_fingerprints_v1';
    function calculerEmpreinteNoteWeda(patientIdentite, texte) {
        const normPat = String(patientIdentite || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
        const normTxt = String(texte || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/\s+/g, ' ').trim();
        if (!normTxt) return '';
        const payload = normPat + '||' + normTxt;
        let hash = 2166136261;
        for (let i = 0; i < payload.length; i++) {
            hash ^= payload.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(16) + '_' + normTxt.length;
    }
    function enregistrerEmpreinteRangeeWeda(item) {
        if (!item) return;
        const fp = calculerEmpreinteNoteWeda(item.patientIdentite || item.patientNom, item.texte);
        if (!fp) return;
        try {
            const now = Date.now();
            const cutoff = now - (30 * 24 * 60 * 60 * 1000);
            const raw = localStorage.getItem(CLE_RANGED_FINGERPRINTS);
            let list = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(list)) list = [];
            list = list.filter(e => e && e.hash && e.hash !== fp && (e.timestamp || 0) >= cutoff);
            list.unshift({ hash: fp, patient: item.patientIdentite || '', timestamp: now });
            if (list.length > 500) list = list.slice(0, 500);
            localStorage.setItem(CLE_RANGED_FINGERPRINTS, JSON.stringify(list));
        } catch(e) {}
    }
    function estEmpreinteDejaRangeeWeda(item, queue) {
        if (!item) return false;
        const fp = calculerEmpreinteNoteWeda(item.patientIdentite || item.patientNom, item.texte);
        if (!fp) return false;
        try {
            const raw = localStorage.getItem(CLE_RANGED_FINGERPRINTS);
            const list = raw ? JSON.parse(raw) : [];
            if (Array.isArray(list) && list.some(e => e && e.hash === fp)) return true;
        } catch(e) {}
        if (Array.isArray(queue)) {
            return queue.some(o => o && o.id !== item.id && (o.status === 'termine' || o.status === 'done') && calculerEmpreinteNoteWeda(o.patientIdentite || o.patientNom, o.texte) === fp);
        }
        return false;
    }
    function estObservationPasEncoreRangee(item) {
        if (!item) return false;
        if (item.debriefOnly === true || (item.source || '').toLowerCase().includes('flash')) return false;
        const status = String(item.status || '').toLowerCase();
        return status !== 'termine' && status !== 'done';
    }
    let estHostBleuDetecte = false;
    let webrtcBleuChecked = false;
    // Détection formelle du poste BLEU (Dr [NOM] - 192.168.1.62)
    function verifierSiPosteBleu() {
        if (!IS_WEDA || estHostBleuDetecte) return;
        // 1. Détection via serveur hub http://localhost:8000/api/whoami
        if (typeof GM_xmlhttpRequest === 'function') {
            try {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: 'http://localhost:8000/api/whoami?t=' + Date.now(),
                    timeout: 2500,
                    onload: function (res) {
                        if (res.status === 200) {
                            try {
                                const data = JSON.parse(res.responseText);
                                if (data.is_bleu === true || data.client_ip === '192.168.1.62' || (data.client_host && data.client_host.toLowerCase().includes('bleu'))) {
                                    estHostBleuDetecte = true;
                                    GM_setValue(CLE_WEDA_IS_BLEU_HOST, true);
                                    return;
                                }
                            } catch(e) {}
                        }
                        if (!GM_getValue(CLE_WEDA_IS_BLEU_HOST + '_MANUEL', false)) {
                            estHostBleuDetecte = false;
                            GM_setValue(CLE_WEDA_IS_BLEU_HOST, false);
                        }
                    },
                    onerror: function () {
                        // Secours via IP directe de Brice si DNS local non résolu
                        GM_xmlhttpRequest({
                            method: 'GET',
                            url: 'http://127.0.0.1:8000/api/whoami?t=' + Date.now(),
                            timeout: 2500,
                            onload: function (res2) {
                                if (res2.status === 200) {
                                    try {
                                        const data2 = JSON.parse(res2.responseText);
                                        if (data2.is_bleu === true || data2.client_ip === '192.168.1.62' || (data2.client_host && data2.client_host.toLowerCase().includes('bleu'))) {
                                            estHostBleuDetecte = true;
                                            GM_setValue(CLE_WEDA_IS_BLEU_HOST, true);
                                            return;
                                        }
                                    } catch(e) {}
                                }
                                if (!GM_getValue(CLE_WEDA_IS_BLEU_HOST + '_MANUEL', false)) {
                                    estHostBleuDetecte = false;
                                    GM_setValue(CLE_WEDA_IS_BLEU_HOST, false);
                                }
                            },
                            onerror: function () {
                                if (!GM_getValue(CLE_WEDA_IS_BLEU_HOST + '_MANUEL', false)) {
                                    estHostBleuDetecte = false;
                                    GM_setValue(CLE_WEDA_IS_BLEU_HOST, false);
                                }
                            }
                        });
                    }
                });
            } catch(e) {}
        }
        // 2. Détection locale WebRTC candidate IP 192.168.1.62 (une seule fois par onglet + fermeture stricte)
        if (!webrtcBleuChecked) {
            webrtcBleuChecked = true;
            try {
                const RTCPC = window.RTCPeerConnection || window.mozRTCPeerConnection || window.webkitRTCPeerConnection;
                if (RTCPC) {
                    const pc = new RTCPC({ iceServers: [] });
                    const closePc = () => { try { pc.onicecandidate = null; pc.close(); } catch (e) {} };
                    setTimeout(closePc, 2500);
                    pc.createDataChannel('');
                    pc.createOffer().then(offer => pc.setLocalDescription(offer)).catch(closePc);
                    pc.onicecandidate = (ice) => {
                        if (!ice || !ice.candidate || !ice.candidate.candidate) return;
                        const match = /([0-9]{1,3}(\.[0-9]{1,3}){3})/.exec(ice.candidate.candidate);
                        if (match && match[1] === '192.168.1.62') {
                            estHostBleuDetecte = true;
                            GM_setValue(CLE_WEDA_IS_BLEU_HOST, true);
                            closePc();
                        }
                    };
                }
            } catch(e) {}
        }
    }
    function estSurPosteBleu() {
        if (estHostBleuDetecte) return true;
        try {
            return Boolean(GM_getValue(CLE_WEDA_IS_BLEU_HOST, false));
        } catch(e) {
            return false;
        }
    }
    function getDeletedIds() {
        try {
            const rawGM = GM_getValue(CLE_WEDA_DELETED_IDS, []);
            let ids = Array.isArray(rawGM) ? rawGM : [];
            const localRaw = localStorage.getItem(CLE_WEDA_DELETED_IDS);
            if (localRaw) {
                try {
                    const parsed = JSON.parse(localRaw);
                    if (Array.isArray(parsed)) {
                        ids = Array.from(new Set([...ids, ...parsed]));
                    }
                } catch(e) {}
            }
            return ids.slice(-500);
        } catch(e) {
            return [];
        }
    }
    function enregistrerIdSupprime(id) {
        if (!id) return;
        try {
            const ids = getDeletedIds();
            if (!ids.includes(id)) {
                ids.push(id);
                const trimmed = ids.slice(-500);
                GM_setValue(CLE_WEDA_DELETED_IDS, trimmed);
                try { localStorage.setItem(CLE_WEDA_DELETED_IDS, JSON.stringify(trimmed)); } catch(e) {}
            }
        } catch(e) {}
    }
    const WEDA_FIND_PATIENT_URL = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx';
    const TTL_MUTEX_MS = 25000;
    const INTERVALLE_SURVEILLANCE_MS = 500;
    const IS_WEDA = location.hostname.includes('weda.fr');
    const IS_CARESQUAD = location.hostname.includes('caresquad.fr');
    /************************************************************
     * MODULE IDENTITÉ & TOKENS
     ************************************************************/
    function estDossierArchiveCollectif(identite) {
        const clean = String(identite || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .replace(/\s+/g, ' ')
            .trim();
        return /^(?:SISRA\s+FEY|BIO\s+FEY|DEBRIEF\s+INTERNE|EQUIPE\s+FEY|LECTURE\s+COURRIER|LECTURE\s+BIO)$/.test(clean);
    }

    function estBatchWedaEnCours() {
        try {
            const m = getMutexActif();
            if (m && m.timestamp && (Date.now() - Number(m.timestamp) < TTL_MUTEX_MS)) return true;
        } catch (e) {}
        try {
            const st = getEngineState();
            if (st && st.running) return true;
        } catch (e) {}
        return false;
    }

    let _wedaFifoSeqCounter = 0;
    function assignFifoOrder(item) {
        if (!item) return 0;
        if (!item.fifoOrder) {
            item.fifoOrder = Date.now() * 100 + ((++_wedaFifoSeqCounter) % 100);
        }
        return item.fifoOrder;
    }

    function selectNextFifoPendingItem(queue, preferFifoOnly = false) {
        if (!Array.isArray(queue)) return null;
        const cands = queue.filter(it => {
            if (!it || it.selectionne === false || it.status !== 'en_attente' || !estObservationPasEncoreRangee(it)) return false;
            if (preferFifoOnly && !it.fifoQueued) return false;
            return true;
        });
        if (cands.length === 0) return null;
        cands.sort((a, b) => Number(a.fifoOrder || a.queuedAt || a.createdAt || 0) - Number(b.fifoOrder || b.queuedAt || b.createdAt || 0));
        return cands[0];
    }

    function enfilerContinuationFifo(reason, silent = false) {
        try {
            GM_setValue(CLE_WEDA_FIFO_CONTINUATION, { ts: Date.now(), reason: String(reason || 'batch') });
        } catch (e) {}
        if (!silent) {
            try {
                let toast = document.getElementById('weda-fifo-queued-toast');
                if (!toast && document.body) {
                    toast = document.createElement('div');
                    toast.id = 'weda-fifo-queued-toast';
                    toast.style.cssText = 'position:fixed; bottom:20px; right:20px; z-index:2147483647; background:#0369a1; color:#fff; border:1.5px solid #7dd3fc; border-radius:10px; padding:10px 14px; font-family:system-ui,-apple-system,sans-serif; font-size:12.5px; font-weight:700; box-shadow:0 8px 24px rgba(0,0,0,0.35); max-width:420px;';
                    document.body.appendChild(toast);
                }
                if (toast) {
                    toast.textContent = '⏳ Un batch WEDA est déjà en cours — ajouté à la file FIFO (passera automatiquement à la suite).';
                    setTimeout(() => { if (toast && toast.isConnected) toast.remove(); }, 5000);
                }
            } catch (e) {}
        }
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
        // Si identité cherchée a 2 mots ou plus (ex: NOM PRENOM) : il faut au moins 2 mots en commun
        if (tokens1.length >= 2) {
            return match1dans2.length >= 2 || (match1dans2.length >= 1 && tokens1[0] === tokens2[0] && tokens1[1] === tokens2[1]);
        }
        // Si 1 seul mot recherché : doit faire au moins 3 lettres et être présent exactement dans l'autre
        return tokens1.length === 1 && tokens1[0].length >= 3 && tokens2.includes(tokens1[0]);
    }
    function normaliserNomPrenom(nom, prenom) {
        const n = (nom || '').trim();
        const p = (prenom || '').trim();
        return [n, p].filter(Boolean).join(' ').trim();
    }
    /************************************************************
     * GESTION DU BUFFER CENTRAL & DU JOURNAL D'AUDIT (GM)
     ************************************************************/
    function getDeferredQueue() {
        const deletedIds = new Set(getDeletedIds());
        const map = new Map();
        // 1. Lire GM_getValue (synchronisé cross-domain entre Heidi, WEDA et Brice)
        try {
            const rawGM = GM_getValue(CLE_WEDA_DEFERRED_QUEUE, []);
            if (Array.isArray(rawGM)) {
                rawGM.forEach(it => {
                    if (it && it.id && !deletedIds.has(it.id)) map.set(it.id, it);
                });
            }
        } catch (e) {}
        // 2. Fusionner avec localStorage (partagé avec Batch Notes, SMS CareSquad sur le même domaine)
        try {
            const localRaw = localStorage.getItem(CLE_WEDA_DEFERRED_QUEUE);
            if (localRaw) {
                const parsed = JSON.parse(localRaw);
                if (Array.isArray(parsed)) {
                    parsed.forEach(it => {
                        if (it && it.id && !deletedIds.has(it.id)) {
                            const existing = map.get(it.id);
                            if (!existing || (it.updatedAt || 0) >= (existing.updatedAt || 0)) {
                                map.set(it.id, it);
                            }
                        }
                    });
                }
            }
        } catch (e) {}
        const items = Array.from(map.values());
        // Tri : plus récents en premier
        items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const mutex = getMutexActif();
        items.forEach(it => {
            if (it.status === 'en_cours' && !mutex && (Date.now() - Number(it.updatedAt || 0)) > 45000) {
                it.status = 'en_attente';
            }
            if (it.selectionne === undefined) {
                it.selectionne = true;
            }
        });
        return items;
    }
    function relayerObservationViaNotesRangement(item) {
        if (!item || typeof GM_xmlhttpRequest !== 'function') return;
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'http://localhost:8000/api/notes-rangement?t=' + Date.now(),
                timeout: 3500,
                onload: function(res) {
                    try {
                        let d = (res.status === 200 && res.responseText) ? JSON.parse(res.responseText) : {};
                        if (!d || typeof d !== 'object') d = {};
                        if (!Array.isArray(d.items)) d.items = [];
                        d.items = d.items.filter(it => it && it.id !== item.id);
                        d.items.unshift({
                            id: item.id,
                            source: item.source || 'Heidi',
                            type: item.type || 'consultation',
                            searchName: item.patientIdentite || '',
                            nom: item.patientNom || '',
                            prenom: item.patientPrenom || '',
                            patientIdentite: item.patientIdentite || '',
                            patientNom: item.patientNom || '',
                            patientPrenom: item.patientPrenom || '',
                            birthDate: item.patientDdn || '',
                            patDk: item.patDk || null,
                            noteDossier: item.texte || '',
                            texte: item.texte || '',
                            html: item.html || '',
                            praticien: item.praticien || '',
                            debriefOnly: !!item.debriefOnly,
                            tags: item.tags || [],
                            selectionne: item.selectionne !== false,
                            status: item.status || 'en_attente',
                            createdAt: item.createdAt || Date.now(),
                            updatedAt: item.updatedAt || Date.now()
                        });
                        d.sessionId = d.sessionId || ('cockpit_sync_' + new Date().toISOString().slice(0, 10));
                        d.total = d.items.length;
                        d.done = d.items.filter(it => it && it.status === 'done').length;
                        d.isRunning = false;
                        d.running = false;
                        d.subStatus = 'idle';
                        d.updatedAtIso = new Date().toISOString();
                        syncBatchPayloadToServerHub(d);
                    } catch(e) {}
                }
            });
        } catch(e) {}
    }
    function postToDeferredQueueHub(payloadObj) {
        // Mode Poste Local Dédié : aucune diffusion sur le serveur central
        return;
    }
    function syncQueueToServerHub(items) {
        if (!Array.isArray(items) || typeof GM_xmlhttpRequest !== 'function') return;
        syncBatchPayloadToServerHub({
            sessionId: 'cockpit_sync_' + new Date().toISOString().slice(0, 10),
            items: items,
            deletedIds: getDeletedIds(),
            updatedAt: Date.now()
        });
    }
    function sauvegarderDeferredQueue(items, skipServerSync = false) {
        const queueToSave = items || [];
        try {
            GM_setValue(CLE_WEDA_DEFERRED_QUEUE, queueToSave);
        } catch (e) {}
        try {
            localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(queueToSave));
        } catch (e) {}
        try {
            window.dispatchEvent(new CustomEvent('AUTO_HH_NOTIF_QUEUE', { detail: { count: queueToSave.length, fromOrchestrator: true } }));
        } catch (e) {}
        if (!skipServerSync) {
            syncQueueToServerHub(queueToSave);
        }
    }
    function getAuditLog() {
        try {
            const raw = GM_getValue(CLE_WEDA_AUDIT_LOG, []);
            if (!Array.isArray(raw)) return [];
            return raw;
        } catch (e) {
            return [];
        }
    }
    function ajouterAudit(action, item, details = '') {
        try {
            const logs = getAuditLog();
            logs.unshift({
                id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2),
                timestamp: Date.now(),
                action,
                source: item?.source || 'Inconnu',
                patientIdentite: item?.patientIdentite || 'Sans identité',
                details
            });
            // Conserver les 200 derniers événements
            if (logs.length > 200) logs.length = 200;
            GM_setValue(CLE_WEDA_AUDIT_LOG, logs);
        } catch (e) {}
    }
    function getMutexActif() {
        try {
            const m = GM_getValue(CLE_WEDA_WORKER_MUTEX, null);
            if (!m) return null;
            const age = Date.now() - Number(m.timestamp || 0);
            if (age > TTL_MUTEX_MS) {
                GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
                return null;
            }
            return m;
        } catch (e) {
            return null;
        }
    }
    function getEngineState() {
        try {
            const state = GM_getValue(CLE_COCKPIT_ENGINE_STATE, { running: false, currentIndex: 0, total: 0 });
            if (state && state.running) {
                const age = Date.now() - (state.updatedAt || state.startTime || 0);
                const mutex = getMutexActif();
                if ((!mutex && age > 25000) || age > 120000) {
                    console.warn('[WEDA COCKPIT] Déblocage automatique du moteur de batch (âge :', age, 'ms)');
                    const resetState = { running: false, currentIndex: 0, total: 0 };
                    GM_setValue(CLE_COCKPIT_ENGINE_STATE, resetState);
                    return resetState;
                }
            }
            return state;
        } catch (e) {
            return { running: false, currentIndex: 0, total: 0 };
        }
    }
    function saveEngineState(state) {
        try {
            if (state && typeof state === 'object') {
                state.updatedAt = Date.now();
            }
            GM_setValue(CLE_COCKPIT_ENGINE_STATE, state);
        } catch (e) {}
    }
    /************************************************************
     * API UNIVERSELLE WEDACOCKPIT (EXPOSÉE SUR WINDOW)
     ************************************************************/
    const WedaCockpit = {
        version: VERSION_ORCHESTRATEUR,
        // Récupère l'ensemble de l'état
        getEtat: function () {
            return {
                buffer: getDeferredQueue(),
                audit: getAuditLog(),
                mutex: getMutexActif(),
                engine: getEngineState()
            };
        },
        // Ajoute une observation au buffer centralisé (Heidi, Courrier, Bio, Batch)
        ajouterObservation: function (obs) {
            if (!obs) return null;
            const queue = getDeferredQueue();
            const id = obs.id || ('obs_' + Date.now() + '_' + Math.random().toString(36).slice(2));
            const nom = (obs.patientNom || '').trim();
            const prenom = (obs.patientPrenom || '').trim();
            const identite = (obs.patientIdentite || normaliserNomPrenom(nom, prenom)).trim();
            const nouvelItem = {
                id,
                source: obs.source || 'Heidi',
                type: obs.type || 'consultation',
                titre: obs.titre || '',
                patientIdentite: identite || 'Patient Inconnu',
                patientNom: nom,
                patientPrenom: prenom,
                patientDdn: obs.patientDdn || '',
                patDk: obs.patDk || null,
                texte: obs.texte || '',
                html: obs.html || '',
                praticien: obs.praticien || '',
                debriefOnly: !!obs.debriefOnly,
                isArchiveBlock: !!obs.isArchiveBlock,
                tags: Array.isArray(obs.tags) ? obs.tags : [],
                selectionne: obs.selectionne !== undefined ? !!obs.selectionne : true,
                status: obs.status || 'en_attente', // 'en_attente', 'en_cours', 'termine', 'erreur'
                createdAt: obs.createdAt || Date.now(),
                updatedAt: Date.now(),
                historique: [
                    { action: 'creation', source: obs.source || 'Heidi', timestamp: Date.now() }
                ]
            };
            const filtered = queue.filter(it => it && it.id !== id);
            filtered.unshift(nouvelItem);
            sauvegarderDeferredQueue(filtered, true);
            relayerObservationViaNotesRangement(nouvelItem);
            const srcLow = (nouvelItem.source || '').toLowerCase();
            const typeLow = (nouvelItem.type || '').toLowerCase();
            const estCourrierOuBio = typeLow === 'courrier' || typeLow === 'courrier_dmp' || typeLow === 'biologie' || srcLow.includes('courrier') || srcLow.includes('dmp') || srcLow.includes('bio') || srcLow.includes('hprim');
            if (!nouvelItem.isArchiveBlock && !estCourrierOuBio && (srcLow.includes('heidi') || nouvelItem.debriefOnly || typeLow === 'consultation') && (nouvelItem.texte || '').trim() && typeof GM_xmlhttpRequest === 'function') {
                const proPayload = JSON.stringify({
                    action: 'add',
                    item: {
                        id: nouvelItem.id,
                        author: nouvelItem.praticien || 'Dr [NOM] Hadrien',
                        patient: nouvelItem.patientIdentite,
                        patientDdn: nouvelItem.patientDdn || '',
                        patDk: nouvelItem.patDk || '',
                        text: nouvelItem.texte,
                        source: nouvelItem.source || 'Heidi',
                        debriefOnly: !!nouvelItem.debriefOnly,
                        createdAt: nouvelItem.createdAt
                    }
                });
                try {
                    GM_xmlhttpRequest({
                        method: 'POST',
                        url: 'http://localhost:8000/api/pros-observations',
                        headers: { 'Content-Type': 'application/json; charset=utf-8' },
                        data: proPayload,
                        timeout: 3500,
                        onerror: () => {
                            try {
                                GM_xmlhttpRequest({ method: 'POST', url: 'http://127.0.0.1:8000/api/pros-observations', headers: { 'Content-Type': 'application/json; charset=utf-8' }, data: proPayload, timeout: 3500 });
                            } catch (_) {}
                        }
                    });
                } catch (ePros) {}
            }
            ajouterAudit('BUFFER_AJOUT', nouvelItem, `Ajouté depuis ${nouvelItem.source}`);
            actualiserWidgetVisuel();
            console.info('[WEDA COCKPIT] Observation ajoutée au buffer central :', nouvelItem);
            return id;
        },
        // Modifie une observation à la main (identité ET/OU contenu de la note)
        modifierObservation: function (id, patch) {
            const queue = getDeferredQueue();
            const item = queue.find(it => it.id === id);
            if (!item) return false;
            const ancienneIdentite = item.patientIdentite;
            Object.assign(item, patch, { updatedAt: Date.now() });
            if (patch.patientIdentite) {
                item.patientIdentite = patch.patientIdentite.trim();
                const parts = item.patientIdentite.split(/\s+/);
                item.patientNom = parts[0] || '';
                item.patientPrenom = parts.slice(1).join(' ') || '';
            } else if (patch.patientNom !== undefined || patch.patientPrenom !== undefined) {
                item.patientIdentite = normaliserNomPrenom(item.patientNom, item.patientPrenom) || item.patientNom || '';
            }
            if (patch.texte !== undefined) {
                item.texte = patch.texte;
                if (!patch.html) {
                    item.html = formaterTexteEnHtmlRiche(patch.texte);
                }
            }
            // Si le dossier était en erreur ou que l'identité est modifiée, réinitialiser en 'en_attente'
            if (item.status === 'erreur' || item.status === 'error' || patch.status === 'en_attente' || patch.patientIdentite || patch.patientNom) {
                item.status = 'en_attente';
                delete item.erreurMessage;
                item.selectionne = true;
            }
            if (!item.historique) item.historique = [];
            item.historique.push({
                action: 'modification_manuelle',
                source: 'Cockpit UI',
                details: `Modifié manuellement : "${ancienneIdentite}" ➔ "${item.patientIdentite}"`,
                timestamp: Date.now()
            });
            sauvegarderDeferredQueue(queue);
            ajouterAudit('BUFFER_MODIF', item, `Dossier modifié : "${ancienneIdentite}" ➔ "${item.patientIdentite}"`);
            // 🛡️ SYNCHRONISATION : répercuter immédiatement sur les tampons Batch locaux et le serveur hub
            // pour empêcher TOUTE ré-injection ou écrasement intempestif lors des syncs périodiques !
            synchroniserModificationSurTamponsEtReseau(item);
            actualiserWidgetVisuel();
            return true;
        },
        // Sauvegarde directe du buffer (appelée depuis l'UI cockpit)
        sauvegarderDeferredQueue: function (items) {
            sauvegarderDeferredQueue(items);
            return items;
        },
        // Supprime une observation
        supprimerObservation: function (id) {
            enregistrerIdSupprime(id);
            let queue = getDeferredQueue();
            const supprime = queue.find(it => it.id === id);
            queue = queue.filter(it => it.id !== id);
            sauvegarderDeferredQueue(queue, true);
            postToDeferredQueueHub({ action: 'delete', id: id });
            try {
                const localRaw = localStorage.getItem(CLE_WEDA_DEFERRED_QUEUE);
                if (localRaw) {
                    const parsed = JSON.parse(localRaw);
                    if (Array.isArray(parsed)) {
                        localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(parsed.filter(it => it && it.id !== id)));
                    }
                }
            } catch(e) {}
            if (supprime) ajouterAudit('BUFFER_SUPPR', supprime, 'Supprimé manuellement du buffer');
            actualiserWidgetVisuel();
            return queue;
        },
        // Vider les observations terminées
        viderTermines: function () {
            let queue = getDeferredQueue();
            const aSupprimer = queue.filter(it => it.status === 'termine' || it.status === 'done');
            aSupprimer.forEach(it => enregistrerIdSupprime(it.id));
            const restantes = queue.filter(it => it.status !== 'termine' && it.status !== 'done');
            sauvegarderDeferredQueue(restantes, true);
            postToDeferredQueueHub({ action: 'delete_many', ids: aSupprimer.map(it => it.id) });
            try {
                localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(restantes));
            } catch(e) {}
            // Nettoyage dans les tampons locaux Batch Notes (TM_WEDA_QUEUE_*)
            nettoyerTerminesDansSessionsLocales(aSupprimer);
            // Nettoyage sur le serveur hub
            syncClearTerminesToNetworkHub(aSupprimer);
            ajouterAudit('BUFFER_VIDER_TERMINES', null, `Nettoyage de ${aSupprimer.length} observation(s) terminée(s)`);
            actualiserWidgetVisuel();
            return restantes;
        },
        // Supprime la sélection active
        supprimerSelection: function () {
            let queue = getDeferredQueue();
            const supprimes = queue.filter(it => it.selectionne && it.status !== 'en_cours');
            supprimes.forEach(it => enregistrerIdSupprime(it.id));
            queue = queue.filter(it => !it.selectionne || it.status === 'en_cours');
            sauvegarderDeferredQueue(queue, true);
            postToDeferredQueueHub({ action: 'delete_many', ids: supprimes.map(it => it.id) });
            try {
                localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(queue));
            } catch(e) {}
            nettoyerTerminesDansSessionsLocales(supprimes);
            syncClearTerminesToNetworkHub(supprimes);
            supprimes.forEach(it => ajouterAudit('BUFFER_SUPPR_GROUPE', it, 'Suppression groupée'));
            actualiserWidgetVisuel();
            return queue;
        },
        // Supprime l'ensemble des observations (vide complètement le buffer)
        supprimerTout: function () {
            let queue = getDeferredQueue();
            const supprimes = queue.filter(it => it.status !== 'en_cours');
            supprimes.forEach(it => enregistrerIdSupprime(it.id));
            const restantes = queue.filter(it => it.status === 'en_cours');
            sauvegarderDeferredQueue(restantes, true);
            postToDeferredQueueHub({ action: 'clear' });
            try {
                localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(restantes));
            } catch(e) {}
            nettoyerTerminesDansSessionsLocales(supprimes);
            syncClearTerminesToNetworkHub(supprimes);
            supprimes.forEach(it => ajouterAudit('BUFFER_VIDER_TOUT', it, `Vidage complet du buffer (${supprimes.length} dossiers)`));
            actualiserWidgetVisuel();
            return restantes;
        },
        // Sélectionne ou désélectionne tout (exclut strictement les dossiers déjà rangés)
        selectionnerToutes: function (selectionner) {
            const queue = getDeferredQueue();
            queue.forEach(it => {
                if (estObservationPasEncoreRangee(it)) {
                    it.selectionne = !!selectionner;
                } else {
                    it.selectionne = false; // Ne JAMAIS sélectionner un dossier déjà rangé
                }
            });
            sauvegarderDeferredQueue(queue);
            actualiserWidgetVisuel();
        },
        // Bascule la sélection d'une observation
        toggleSelection: function (id) {
            const queue = getDeferredQueue();
            const item = queue.find(it => it.id === id);
            if (item) {
                item.selectionne = !item.selectionne;
                sauvegarderDeferredQueue(queue);
                actualiserWidgetVisuel();
            }
        },
        // Interrompre l'import / rangement à tout moment
        interrompreRangement: function () {
            saveEngineState({ running: false, currentIndex: 0, total: 0 });
            GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
            const queue = getDeferredQueue();
            let changed = false;
            queue.forEach(it => {
                if (it.status === 'en_cours') {
                    it.status = 'en_attente';
                    changed = true;
                }
            });
            if (changed) sauvegarderDeferredQueue(queue);
            ajouterAudit('RANGEMENT_INTERROMPU', null, "Rangement interrompu manuellement par l'utilisateur");
            const badge = document.getElementById('weda-worker-status-banner');
            if (badge) badge.remove();
            actualiserWidgetVisuel();
            alert("🛑 L'importation / rangement WEDA a été interrompu.");
        },
        // Lance le rangement autonome du soir (silent = true pour l'exécution automatique à 20h30 sans popups bloquants)
        lancerRangementSoir: function (silent = false) {
            const queue = getDeferredQueue();
            const aTraiter = queue.filter(it => it.selectionne && estObservationPasEncoreRangee(it) && (!silent || (it.status !== 'erreur' && it.status !== 'error')));
            if (aTraiter.length === 0) {
                if (!silent) {
                    alert('Aucune observation non rangée sélectionnée pour le rangement.');
                }
                return;
            }
            const alreadyRunning = estBatchWedaEnCours();
            let modifQueue = false;
            try { GM_setValue('TM_WEDA_BATCH_SILENT_MODE', !!silent); } catch (e) {}
            aTraiter.forEach(it => {
                if (!it.fifoOrder) {
                    assignFifoOrder(it);
                    modifQueue = true;
                }
                if (alreadyRunning && !it.fifoQueued) {
                    it.fifoQueued = true;
                    modifQueue = true;
                }
                if (it.status === 'en_cours' || (!silent && (it.status === 'erreur' || it.status === 'error'))) {
                    it.status = 'en_attente';
                    delete it.erreurMessage;
                    modifQueue = true;
                }
            });
            if (modifQueue) {
                sauvegarderDeferredQueue(queue);
            }
            if (alreadyRunning) {
                enfilerContinuationFifo('Batch ajouté en FIFO', silent);
                ajouterAudit('BATCH_FIFO_EN_ATTENTE', null, `${aTraiter.length} dossier(s) ajouté(s) en file FIFO derrière le batch en cours`);
                actualiserWidgetVisuel();
                return;
            }
            const firstItem = selectNextFifoPendingItem(queue, false) || aTraiter[0];
            const state = {
                running: true,
                startTime: Date.now(),
                currentIndex: 0,
                total: aTraiter.length,
                currentId: firstItem.id
            };
            saveEngineState(state);
            ajouterAudit('RANGEMENT_DEMARRE', null, `Lancement du rangement du soir (${aTraiter.length} observations)`);
            WedaCockpit.traiterItemCourantWeda(firstItem, true, { bypassBusyCheck: true });
            actualiserWidgetVisuel();
        },
        // Ranger immédiatement une observation unique (mode unitaire)
        rangerImmediatement: function (id) {
            const queue = getDeferredQueue();
            const item = queue.find(it => it.id === id);
            if (!item) return;
            if (item.status === 'en_cours' && (Date.now() - (item.updatedAt || 0)) < 90000) {
                alert('⏳ Le rangement de ce dossier est déjà en cours...');
                return;
            }
            if (item.status === 'termine' || item.status === 'done' || estEmpreinteDejaRangeeWeda(item, queue)) {
                if (!confirm(`⚠️ Cette observation semble déjà avoir été rangée dans le dossier WEDA de ${item.patientIdentite || 'ce patient'}.\n\nVoulez-vous vraiment l'insérer à nouveau ?`)) {
                    return;
                }
            }
            enregistrerEmpreinteRangeeWeda(item);
            if (estBatchWedaEnCours()) {
                item.status = 'en_attente';
                item.selectionne = true;
                item.fifoQueued = true;
                delete item.erreurMessage;
                assignFifoOrder(item);
                sauvegarderDeferredQueue(queue);
                enfilerContinuationFifo('Item unitaire ajouté en FIFO', false);
                ajouterAudit('RANGEMENT_UNITAIRE_FIFO', item, 'Mis en file FIFO (batch déjà en cours)');
                actualiserWidgetVisuel();
                return;
            }
            const state = {
                running: true,
                startTime: Date.now(),
                currentIndex: 0,
                total: 1,
                currentId: item.id
            };
            saveEngineState(state);
            ajouterAudit('RANGEMENT_UNITAIRE', item, 'Rangement unitaire immédiat demandé');
            WedaCockpit.traiterItemCourantWeda(item, false, { bypassBusyCheck: true });
            actualiserWidgetVisuel();
        },
        // Ouvre le worker WEDA dans un NOUVEL ONGLET pour un item donné
        traiterItemCourantWeda: function (item, isBatch = false, opts = {}) {
            if (!item) return;
            if (!opts.bypassBusyCheck && estBatchWedaEnCours()) {
                const qBusy = getDeferredQueue();
                const qMatch = qBusy.find(it => it && it.id === item.id) || item;
                qMatch.status = 'en_attente';
                qMatch.selectionne = true;
                qMatch.fifoQueued = true;
                assignFifoOrder(qMatch);
                if (!qBusy.some(it => it && it.id === qMatch.id)) qBusy.unshift(qMatch);
                sauvegarderDeferredQueue(qBusy);
                enfilerContinuationFifo('Item mis en file FIFO', true);
                actualiserWidgetVisuel();
                return;
            }
            const jobId = 'job_' + String(item.id).replace(/^job_/, '');
            item.status = 'en_cours';
            item.updatedAt = Date.now();
            const queue = getDeferredQueue();
            const idx = queue.findIndex(it => it.id === item.id);
            if (idx !== -1) {
                queue[idx].status = 'en_cours';
                sauvegarderDeferredQueue(queue);
            }
            // 🛡️ SÉCURITÉ MÉDECIN : Ne jamais chercher le dossier du Dr [NOM] !
        if (estNomMedecinOuSoignant(item.patientIdentite || item.patientNom)) {
            item.status = 'erreur';
            item.erreurMessage = '⚠️ Nom du médecin (Dr [NOM]) détecté au lieu du patient. Corrigez avec ✏️.';
            sauvegarderDeferredQueue(queue);
            ajouterAudit('ERREUR_SOIGNANT', item, 'Tentative de recherche sur le nom du médecin évitée.');
            actualiserWidgetVisuel();
            alert('⚠️ Attention : Le dossier porte le nom du médecin (' + (item.patientIdentite || item.patientNom) + '). Veuillez corriger l\'identité avec ✏️ avant de lancer.');
            return;
        }
        // Enregistrer dans le format compatible worker WEDA
            const jobData = {
                jobId,
                status: 'pending',
                createdAt: Date.now(),
                patDk: item.patDk || null,
                patientNom: item.patientNom || '',
                patientPrenom: item.patientPrenom || '',
                patientIdentite: item.patientIdentite || '',
                patientDdn: item.patientDdn || item.ddn || '',
                type: item.type || 'consultation',
                atcdItems: Array.isArray(item.atcdItems) ? item.atcdItems : null,
                texte: item.texte || '',
                html: item.html || '',
                tagsToApply: item.tags || [],
                isBatch: !!isBatch
            };
            GM_setValue(CLE_TRANSFER_PREFIX + jobId, jobData);
            try { localStorage.setItem(CLE_TRANSFER_PREFIX + jobId, JSON.stringify(jobData)); } catch (e) {}
            GM_setValue(CLE_WEDA_WORKER_MUTEX, {
                owner: jobId,
                source: 'Cockpit ' + item.source,
                label: `Rangement : ${item.patientIdentite}`,
                timestamp: Date.now()
            });
            try {
                localStorage.setItem(CLE_WEDA_WORKER_MUTEX, JSON.stringify({
                    owner: jobId,
                    source: 'Cockpit ' + item.source,
                    label: `Rangement : ${item.patientIdentite}`,
                    timestamp: Date.now()
                }));
            } catch (e) {}
            // Toujours ouvrir sur la page recherche d'identité (FindPatientForm.aspx)
            const targetUrl = WEDA_FIND_PATIENT_URL + '#WEDA_QUEUE_WORKER=' + encodeURIComponent(jobId) + (isBatch ? '&batch=1' : '&batch=0');
            console.info('[WEDA COCKPIT] 🚀 Ouverture du NOUVEL ONGLET de rangement sur FindPatientForm :', item.patientIdentite, targetUrl);
            // Ouvre TOUJOURS dans un NOUVEL ONGLET sans toucher à l'onglet en cours
            try {
                if (typeof GM_openInTab === 'function') {
                    GM_openInTab(targetUrl, { active: true, insert: true });
                } else {
                    window.open(targetUrl, '_blank');
                }
            } catch (e) {
                window.open(targetUrl, '_blank');
            }
        },
        // Archive tout le bloc dans un dossier récapitulatif (BIO Fey / SISRA Fey / DEBRIEF INTERNE / EQUIPE Fey)
        // ET découpe en parallèle la partie batch vers la file Cockpit/Orchestrateur
        archiverEtBatcherDepuisHeidi: function (payload) {
            if (!payload || !payload.texte) return { ok: false, reason: 'Contenu vide' };
            const texteComplet = String(payload.texte || '').trim();
            if (texteComplet.length < 30) return { ok: false, reason: 'Contenu trop court' };

            const DEFAULT_ARCHIVE_DOSSIERS = {
                bio: 'BIO Fey',
                courrier: 'SISRA Fey',
                debrief: 'DEBRIEF INTERNE',
                concertation: 'EQUIPE Fey'
            };
            let customDossiers = {};
            try {
                const rawCustom = GM_getValue('AUTO_HH_ARCHIVE_DOSSIERS', null);
                if (rawCustom && typeof rawCustom === 'object') customDossiers = rawCustom;
                else if (typeof rawCustom === 'string') customDossiers = JSON.parse(rawCustom);
            } catch (e) {}
            const dossiersMap = { ...DEFAULT_ARCHIVE_DOSSIERS, ...(customDossiers && typeof customDossiers === 'object' ? customDossiers : {}) };

            const detecterCategorieArchive = (txt, promptTitle, sessId) => {
                const explicit = String(payload.category || '').toLowerCase().trim();
                if (['bio', 'courrier', 'debrief', 'concertation'].includes(explicit)) return explicit;
                const combined = [promptTitle || '', sessId || '', txt.slice(0, 1800)].join('\n').toLowerCase();
                if (/batch\s+supervision\s+internes|d[ée]briefing\s+consultation\s+interne|supervision\s+consultation\s+interne|debrief\s+interne/.test(combined)) {
                    return 'debrief';
                }
                if (/r[ée]union\s+(?:cas\s+patients\s+msp|[àa]\s+th[èe]me)|concertation\s+pluriprofessionnelle|asalee|equipe\s+fey/.test(combined)) {
                    return 'concertation';
                }
                if (/lecture\s+bio|batch\s+bio|lecture\s+de\s+r[ée]sultat\s+de\s+biologie|tableau\s+bio|bio\s+fey/.test(combined)) {
                    return 'bio';
                }
                if (/lecture\s+courrier|bloc\s*2\s*:\s*r[ée]sum[ée]\s+flash|sisra\s+fey|courriers\s+pj|r[ée]sum[ée]\s+musk|ranger\s+les\s+notes\s+dans\s+weda/.test(combined)) {
                    return 'courrier';
                }
                return null;
            };

            const category = detecterCategorieArchive(texteComplet, payload.promptTitle, payload.sessionIdentite);
            if (!category) return { ok: false, reason: 'Catégorie archive non reconnue' };

            const archiveDossier = String(dossiersMap[category] || payload.defaultDossier || DEFAULT_ARCHIVE_DOSSIERS[category]).trim();

            // Anti-doublon temporel (5 minutes) sauf forçage manuel
            const fp = `${category}|${archiveDossier}|${texteComplet.slice(0, 220)}|${texteComplet.length}`;
            try {
                const lastFp = GM_getValue('AUTO_HH_LAST_ARCHIVE_BATCH_FP', null);
                if (!payload.force && lastFp && lastFp.fp === fp && (Date.now() - Number(lastFp.ts || 0) < 5 * 60 * 1000)) {
                    return { ok: false, duplicate: true, reason: 'Déjà archivé récemment', category, archiveDossier };
                }
                GM_setValue('AUTO_HH_LAST_ARCHIVE_BATCH_FP', { fp, ts: Date.now() });
            } catch (e) {}

            // Extraire uniquement la partie batch (entre "Début de la consigne :" et "Fin de la consigne.") si présente
            let batchSource = '';
            const mBatchZone = texteComplet.match(/D[ée]but\s+de\s+la\s+consigne\s*:[^\n\r]*[\r\n]+([\s\S]*?)(?:Fin\s+de\s+la\s+consigne\.?!*|$)/i);
            if (mBatchZone && mBatchZone[1] && mBatchZone[1].trim().length > 10) {
                batchSource = mBatchZone[1].trim();
            } else if (/(?:^|\r?\n)\s*(?:#{1,6}\s*)?(?:\*{1,2}|_{1,2})?Identit[ée]/i.test(texteComplet) && /Note\s*(?:de\s+)?dossier/i.test(texteComplet)) {
                batchSource = texteComplet;
            }

            const catMeta = {
                bio: { title: '🧪 Archive Lecture Bio', source: 'Batch Bio', type: 'biologie', tag: 'Bio', archiveTag: 'Archive Bio' },
                courrier: { title: '📄 Archive Lecture Courriers', source: 'Batch Courrier', type: 'courrier', tag: 'Courrier', archiveTag: 'Archive Courrier' },
                debrief: { title: '🎓 Archive Débriefing Interne', source: 'Batch Débriefing', type: 'debriefing', tag: 'Débrief', archiveTag: 'Archive Débrief' },
                concertation: { title: '🤝 Archive Concertation Équipe', source: 'Batch Concertation', type: 'consultation', tag: 'Réunion', archiveTag: 'Archive Équipe' }
            }[category];

            const parsedBatchItems = [];
            if (batchSource) {
                const usesIdentite = /(?:^|\r?\n)\s*(?:#{1,6}\s*)?(?:\*{1,2}|_{1,2})?Identit[ée]/i.test(batchSource);
                const headerKw = usesIdentite
                    ? '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?)'
                    : '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?|(?:Patient|R[ée]sident)s?)';
                const delimRegex = new RegExp(
                    '(?:^|\\r?\\n)\\s*(?:' +
                    '!{3,}(?:\\s*\\r?\\n\\s*(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:?\\s*)?' +
                    '|' +
                    '(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*(?=\\r?\\n|$)' +
                    '|' +
                    '(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:\\s*' +
                    ')',
                    'gi'
                );
                const cleanRaw = batchSource
                    .replace(/D[ée]but\s+de\s+la\s+consigne\s*:[^\n\r]*/gi, '')
                    .replace(/Fin\s+de\s+la\s+consigne\.?!*/gi, '')
                    .trim();
                const blocks = cleanRaw.replace(delimRegex, '\n###TM_BATCH_SPLIT###\n').split('###TM_BATCH_SPLIT###').filter(b => b.trim().length > 0);
                for (const rawB of blocks) {
                    const b = rawB.replace(/^(?:[-*_—–\s]{3,}\r?\n)+/, '').replace(/(?:\r?\n[-*_—–\s]{3,})+$/, '').trim();
                    if (!b) continue;
                    const lines = b.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
                    if (lines.length === 0) continue;
                    const firstLine = lines[0];
                    if (/dossiers\s+trait[ée]s|ranger\s+les\s+notes|consigne|batch\s+(?:supervision|bio|courrier|sms)|ouverture\s+caresquad|envoyer\s+sms/i.test(firstLine)) {
                        continue;
                    }
                    let rawNom = firstLine.replace(/^[\s*_#:\-]+/, '').split(/(?:\bNote\s*dossier\b|\bMessage\b|(?:,|\s+)\s*n[ée](?:\s*\(\s*e\s*\)|e)?\s+le\b|\()/i)[0].trim();
                    rawNom = rawNom.replace(/[\*\_#]/g, '').trim();
                    if (/\[(?:NOM|Pr[ée]nom)/i.test(rawNom)) continue;
                    const nomPropre = cleanPatientSearchName(rawNom);
                    if (!nomPropre || estNomMedecinOuSoignant(nomPropre)) continue;

                    const mDdn = b.match(/\b(?:n[ée][e]?\s*le|ddn\s*:?)\s*([0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{2,4})/i);
                    const ddnTrouve = mDdn ? mDdn[1].trim() : '';

                    let texteNote = '';
                    const mNote = b.match(/(?:\*{1,2})?Note\s*(?:de\s+)?dossier(?:\*{1,2})?\s*:(?:\*{1,2})?\s*([\s\S]*?)(?=(?:\*{1,2})?(?:Message|SMS|Mail|Email)\b|!{3}|\*{3}|$)/i);
                    if (mNote && mNote[1].trim()) {
                        texteNote = mNote[1].trim();
                    } else {
                        texteNote = lines.slice(1).join('\n').trim() || b.trim();
                    }
                    texteNote = texteNote.replace(/(?:\*{1,2})?(?:Message(?:\s*(?:SMS|Mail|Email|\/\s*Mail))?|SMS|Mail|Email)(?:\*{1,2})?\s*:[\s\S]*/i, '').trim();
                    texteNote = texteNote.replace(/!{3,}|\*{3,}/g, '').trim();
                    if (!texteNote) continue;

                    if (category === 'bio' && !/^[\s\*\_#]*(?:lecture\s+de\s+(?:r[ée]sultats?|bio)|r[ée]sultats?\s+de\s+bio)/i.test(texteNote)) {
                        texteNote = `**Lecture de résultat de biologie :**\n\n${texteNote}`;
                    }
                    const parts = nomPropre.split(/\s+/);
                    parsedBatchItems.push({
                        id: 'batch_auto_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                        source: catMeta.source,
                        type: catMeta.type,
                        patientNom: parts[0] || '',
                        patientPrenom: parts.slice(1).join(' ') || '',
                        patientIdentite: nomPropre,
                        patientDdn: ddnTrouve,
                        patDk: null,
                        texte: texteNote,
                        html: formaterTexteEnHtmlRiche(texteNote),
                        tags: [catMeta.tag],
                        selectionne: true,
                        status: 'en_attente',
                        createdAt: Date.now(),
                        updatedAt: Date.now()
                    });
                }
            }

            const dateStrFr = new Date().toLocaleDateString('fr-FR');
            const archiveHeader = `**${catMeta.title} du ${dateStrFr}**`;
            const archiveTexte = texteComplet.startsWith('**' + catMeta.title)
                ? texteComplet
                : `${archiveHeader}\n\n${texteComplet}`;
            const archiveHtml = (payload.html && String(payload.html).trim().length > 10)
                ? `<p><strong>${catMeta.title} du ${dateStrFr}</strong></p>${payload.html}`
                : formaterTexteEnHtmlRiche(archiveTexte);
            const archParts = archiveDossier.split(/\s+/);
            const archiveItem = {
                id: 'arch_' + category + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                source: catMeta.archiveTag,
                type: catMeta.type,
                titre: `${catMeta.title} (${dateStrFr})`,
                patientNom: archParts[0] || archiveDossier,
                patientPrenom: archParts.slice(1).join(' ') || '',
                patientIdentite: archiveDossier,
                patientDdn: '',
                patDk: null,
                isArchiveBlock: true,
                texte: archiveTexte,
                html: archiveHtml,
                tags: [catMeta.tag],
                selectionne: true,
                status: 'en_attente',
                createdAt: Date.now(),
                updatedAt: Date.now(),
                historique: [{ action: 'creation', source: catMeta.archiveTag, timestamp: Date.now() }]
            };

            const queue = getDeferredQueue();
            let batchCount = 0;
            let skippedDupCount = 0;

            const busyBeforePush = estBatchWedaEnCours();
            for (const bItem of parsedBatchItems) {
                const already = queue.some(q => q && (q.patientIdentite === bItem.patientIdentite && q.texte === bItem.texte));
                if (already) {
                    skippedDupCount++;
                    continue;
                }
                assignFifoOrder(bItem);
                if (busyBeforePush) bItem.fifoQueued = true;
                queue.unshift(bItem);
                relayerObservationViaNotesRangement(bItem);
                batchCount++;
            }

            assignFifoOrder(archiveItem);
            if (busyBeforePush) archiveItem.fifoQueued = true;
            queue.unshift(archiveItem);
            relayerObservationViaNotesRangement(archiveItem);
            sauvegarderDeferredQueue(queue, false);
            ajouterAudit('ARCHIVE_ET_BATCH_AUTO', archiveItem, `Archive → ${archiveDossier} + ${batchCount} patient(s) en Batch`);
            actualiserWidgetVisuel();

            if (payload.autoRunArchive === true) {
                let stopActive = false;
                try {
                    const stopTs = Number(GM_getValue('AUTO_HH_EMERGENCY_STOP_TS', 0) || 0);
                    if (stopTs && Date.now() - stopTs < 1500) stopActive = true;
                } catch (e) {}
                if (!stopActive) {
                    if (busyBeforePush || estBatchWedaEnCours()) {
                        enfilerContinuationFifo(`Archive ${archiveDossier} ajoutée en FIFO`, false);
                    } else {
                        WedaCockpit.traiterItemCourantWeda(archiveItem, false);
                    }
                }
            }

            return {
                ok: true,
                queuedBehindActiveBatch: busyBeforePush || estBatchWedaEnCours(),
                category,
                archiveDossier,
                archiveItemId: archiveItem.id,
                batchCount,
                skippedDupCount
            };
        },
        enfilerBatchAtcdCourriers: function (groups, opts = {}) {
            if (!Array.isArray(groups) || groups.length === 0) return { ok: false, count: 0 };
            const queue = getDeferredQueue();
            const alreadyRunning = estBatchWedaEnCours();
            const createdItems = [];
            const nowBase = Date.now();
            groups.forEach((g, idx) => {
                const identite = cleanPatientSearchName(g && g.identite ? g.identite : '');
                const atcdItems = Array.isArray(g && g.items) ? g.items.filter(Boolean) : [];
                if (!identite || atcdItems.length === 0 || estDossierArchiveCollectif(identite)) return;
                const parts = identite.split(/\s+/);
                const resumeTxt = atcdItems.map(a => `- [${String(a.rubrique || 'medicaux').toUpperCase()}] ${a.nom || ''}`).join('\n');
                const newItem = {
                    id: 'atcd_batch_' + (nowBase + idx) + '_' + Math.random().toString(36).slice(2, 6),
                    source: 'Batch ATCD Courrier',
                    type: 'atcd_only',
                    patientNom: parts[0] || '',
                    patientPrenom: parts.slice(1).join(' ') || '',
                    patientIdentite: identite,
                    patientDdn: String(g.ddn || '').trim(),
                    patDk: null,
                    atcdItems,
                    texte: `🧬 Import ATCD Courrier (${atcdItems.length}) pour ${identite} :\n${resumeTxt}`,
                    html: '',
                    tags: ['ATCD'],
                    selectionne: true,
                    status: 'en_attente',
                    fifoQueued: true,
                    createdAt: nowBase + idx,
                    updatedAt: nowBase + idx
                };
                assignFifoOrder(newItem);
                queue.unshift(newItem);
                createdItems.push(newItem);
            });
            if (createdItems.length === 0) return { ok: false, count: 0 };
            sauvegarderDeferredQueue(queue, false);
            ajouterAudit('BATCH_ATCD_COURRIER', null, `${createdItems.length} patient(s) mis en file pour import ATCD courrier`);
            actualiserWidgetVisuel();

            if (opts.autoStart !== false) {
                if (alreadyRunning || estBatchWedaEnCours()) {
                    enfilerContinuationFifo(`Batch ATCD (${createdItems.length} patients)`, !!opts.silent);
                } else {
                    const state = {
                        running: true,
                        startTime: Date.now(),
                        currentIndex: 0,
                        total: createdItems.length,
                        currentId: createdItems[0].id
                    };
                    saveEngineState(state);
                    WedaCockpit.traiterItemCourantWeda(createdItems[0], true, { bypassBusyCheck: true });
                }
            }
            return { ok: true, count: createdItems.length, queuedBehindActiveBatch: alreadyRunning };
        },
        // Forcer le déblocage en cas d'incident
        clearAll: function () {
            GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
            try { GM_deleteValue(CLE_WEDA_FIFO_CONTINUATION); } catch (e) {}
            saveEngineState({ running: false, currentIndex: 0, total: 0 });
            const queue = getDeferredQueue();
            queue.forEach(it => {
                if (it.status === 'en_cours') it.status = 'en_attente';
            });
            sauvegarderDeferredQueue(queue);
            ajouterAudit('DEBLOCAGE_FORCE', null, 'Déblocage forcé du verrou WEDA');
            actualiserWidgetVisuel();
        }
    };
    try { window.WedaCockpit = WedaCockpit; } catch (e) {}
    try { unsafeWindow.WedaCockpit = WedaCockpit; } catch (e) {}
    try { window.WedaQueue = WedaCockpit; } catch (e) {}
    try { unsafeWindow.WedaQueue = WedaCockpit; } catch (e) {}
    // Synchronisation en cascade des modifications manuelles (Identité & Note) sur les tampons locaux Batch et le hub
    function synchroniserModificationSurTamponsEtReseau(item) {
        if (!item || !item.id) return;
        const baseId = item.id.replace(/^batch_/, '');
        // 1. Mettre à jour les éventuelles sessions de Batch Notes (TM_WEDA_QUEUE_*) dans localStorage
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('TM_WEDA_QUEUE_')) {
                    try {
                        const parsed = JSON.parse(localStorage.getItem(k));
                        if (parsed && Array.isArray(parsed.items)) {
                            let match = parsed.items.find(it => it.id === item.id || it.id === baseId);
                            if (match) {
                                match.searchName = item.patientIdentite;
                                match.nom = item.patientNom;
                                match.prenom = item.patientPrenom;
                                match.birthDate = item.patientDdn || '';
                                if (item.texte) match.noteDossier = item.texte;
                                match.updatedAt = Date.now();
                                localStorage.setItem(k, JSON.stringify(parsed));
                                if (typeof GM_setValue === 'function') {
                                    GM_setValue(k, parsed);
                                }
                                syncBatchPayloadToServerHub(parsed);
                            }
                        }
                    } catch(e) {}
                }
            }
        } catch(e) {}
        // 2. Mettre à jour dans GM_setValue
        try {
            if (typeof GM_listValues === 'function') {
                const gmKeys = GM_listValues();
                gmKeys.forEach(k => {
                    if (k && k.startsWith('TM_WEDA_QUEUE_')) {
                        try {
                            const parsed = GM_getValue(k);
                            if (parsed && Array.isArray(parsed.items)) {
                                let match = parsed.items.find(it => it.id === item.id || it.id === baseId);
                                if (match) {
                                    match.searchName = item.patientIdentite;
                                    match.nom = item.patientNom;
                                    match.prenom = item.patientPrenom;
                                    match.birthDate = item.patientDdn || '';
                                    if (item.texte) match.noteDossier = item.texte;
                                    match.updatedAt = Date.now();
                                    GM_setValue(k, parsed);
                                }
                            }
                        } catch(e) {}
                    }
                });
            }
        } catch(e) {}
    }
    function syncBatchPayloadToServerHub(payload) {
        if (!payload || typeof GM_xmlhttpRequest !== 'function') return;
        try {
            // 🛡️ SÉCURITÉ MULTI-POSTE : Ne jamais diffuser isRunning/running: true sur le réseau local
            const netPayload = Object.assign({}, payload, {
                isRunning: false,
                running: false,
                subStatus: 'idle'
            });
            GM_xmlhttpRequest({
                method: 'POST',
                url: 'http://localhost:8000/api/notes-rangement',
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                data: JSON.stringify(netPayload),
                timeout: 3500,
                onerror: function() {
                    try {
                        GM_xmlhttpRequest({
                            method: 'POST',
                            url: 'http://127.0.0.1:8000/api/notes-rangement',
                            headers: { 'Content-Type': 'application/json; charset=utf-8' },
                            data: JSON.stringify(netPayload),
                            timeout: 3500
                        });
                    } catch(e) {}
                }
            });
        } catch(e) {}
    }
    // --- SYNCHRONISATION MULTI-POSTES DES STATUTS RANGÉS ---
    function diffuserItemRangeSurReseau(item) {
        if (!item || typeof GM_xmlhttpRequest !== 'function') return;
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'http://localhost:8000/api/notes-rangement?t=' + Date.now(),
                timeout: 3500,
                onload: function(res) {
                    if (res.status === 200) {
                        try {
                            const sData = JSON.parse(res.responseText || '{}');
                            if (Array.isArray(sData.items)) {
                                const iName = cleanPatientSearchName(item.patientIdentite || item.patientNom || '');
                                let updated = false;
                                sData.items.forEach(it => {
                                    const sName = cleanPatientSearchName(it.searchName || it.nom || '');
                                    if (it.id === item.id || it.id === String(item.id).replace(/^batch_/, '') || (sName && iName && (sName === iName || estIdentiteCompatible(sName, iName)))) {
                                        it.status = 'done';
                                        it.updatedAt = Date.now();
                                        updated = true;
                                    }
                                });
                                if (updated) {
                                    syncBatchPayloadToServerHub(sData);
                                }
                            }
                        } catch(e) {}
                    }
                }
            });
        } catch(e) {}
    }
    function synchroniserStatutsDepuisHubReseau() {
        // Mode Poste Local Dédié : aucune absorption depuis le serveur central
        return;
        if (typeof GM_xmlhttpRequest !== 'function') return;
        const deleted = new Set(getDeletedIds());
        // 1. Synchronisation avec les notes batch (/api/notes-rangement)
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'http://localhost:8000/api/notes-rangement?t=' + Date.now(),
                timeout: 3500,
                onload: function(res) {
                    if (res.status === 200) {
                        try {
                            const data = JSON.parse(res.responseText || '{}');
                            const serverItems = data.items;
                            if (!Array.isArray(serverItems) || serverItems.length === 0) return;
                            const queue = getDeferredQueue();
                            let changed = false;
                            serverItems.forEach(sItem => {
                                if (!sItem) return;
                                const rawSid = String(sItem.id || '');
                                const isHeidiItem = (String(sItem.source || '').toLowerCase().includes('heidi') || rawSid.startsWith('obs_'));
                                const itemId = isHeidiItem ? rawSid : (rawSid.startsWith('batch_') ? rawSid : 'batch_' + rawSid);
                                if (deleted.has(itemId) || deleted.has(rawSid) || deleted.has(sItem.id)) return;
                                const sName = cleanPatientSearchName(sItem.patientIdentite || sItem.searchName || sItem.nom || '');
                                const localMatch = queue.find(q => {
                                    if (q.id === sItem.id || q.id === itemId || ('batch_' + q.id) === rawSid) return true;
                                    if (!isHeidiItem) {
                                        const qName = cleanPatientSearchName(q.patientIdentite || q.patientNom || '');
                                        if (qName && sName && (qName === sName || estIdentiteCompatible(qName, sName))) {
                                            return true;
                                        }
                                    }
                                    return false;
                                });
                                if (localMatch) {
                                    if (sItem.status === 'done' && localMatch.status !== 'termine' && localMatch.status !== 'done') {
                                        localMatch.status = 'termine';
                                        localMatch.updatedAt = Date.now();
                                        changed = true;
                                    }
                                } else if (sItem.status !== 'done') {
                                    // Absorber la note batch ou l'observation Heidi dans la file d'attente du widget
                                    const texte = (sItem.noteDossier || sItem.texte || '').trim();
                                    if (sName || texte) {
                                        const lower = texte.toLowerCase();
                                        const isBio = !isHeidiItem && (sItem.type === 'biologie' || (lower.includes('biologie') || lower.includes('bio') || lower.includes('hprim')));
                                        const isCourrier = !isHeidiItem && (lower.includes('courrier') || lower.includes('compte rendu') || lower.includes('radiographie') || lower.includes('scanner') || lower.includes('irm') || lower.includes('echographie'));
                                        const src = isHeidiItem ? (sItem.source || 'Heidi') : (isBio ? 'Batch Bio' : (isCourrier ? 'Batch Courrier' : 'Batch Notes'));
                                        const tag = isHeidiItem ? null : (isBio ? 'Bio' : (isCourrier ? 'Courrier' : 'Batch'));
                                        const typ = isHeidiItem ? (sItem.type || 'consultation') : (isBio ? 'biologie' : (isCourrier ? 'courrier' : 'consultation'));
                                        const parts = sName.split(/\s+/);
                                        queue.unshift({
                                            id: itemId,
                                            source: src,
                                            type: typ,
                                            patientNom: sItem.patientNom || parts[0] || '',
                                            patientPrenom: sItem.patientPrenom || parts.slice(1).join(' ') || '',
                                            patientIdentite: sName || 'Patient Heidi',
                                            patientDdn: sItem.patientDdn || sItem.birthDate || '',
                                            patDk: sItem.patDk || null,
                                            texte: texte,
                                            html: sItem.html || formaterTexteEnHtmlRiche(texte),
                                            tags: Array.isArray(sItem.tags) ? sItem.tags : (tag ? [tag] : []),
                                            selectionne: true,
                                            status: 'en_attente',
                                            createdAt: sItem.createdAt || Date.now(),
                                            updatedAt: sItem.updatedAt || Date.now()
                                        });
                                        changed = true;
                                    }
                                }
                            });
                            if (changed) {
                                sauvegarderDeferredQueue(queue, true);
                                actualiserWidgetVisuel();
                            }
                        } catch(e) {}
                    }
                }
            });
        } catch(e) {}
        // 2. Synchronisation avec la file différée centralisée (/api/deferred-queue ou /weda_deferred_queue.json)
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'http://localhost:8000/api/deferred-queue?t=' + Date.now(),
                timeout: 3500,
                onload: function(res) {
                    let d = null;
                    if (res.status === 200) {
                        try { d = JSON.parse(res.responseText || '{}'); } catch(e) {}
                    }
                    if (!d || !Array.isArray(d.items)) {
                        // Secours fichier statique
                        GM_xmlhttpRequest({
                            method: 'GET',
                            url: 'http://localhost:8000/weda_deferred_queue.json?t=' + Date.now(),
                            timeout: 3500,
                            onload: function(r2) {
                                if (r2.status === 200) {
                                    try {
                                        const d2 = JSON.parse(r2.responseText || '{}');
                                        if (Array.isArray(d2.items)) integrerItemsServeurDansQueue(d2.items);
                                    } catch(e) {}
                                }
                            }
                        });
                        return;
                    }
                    integrerItemsServeurDansQueue(d.items);
                }
            });
        } catch(e) {}
    }
    function integrerItemsServeurDansQueue(serverItems) {
        if (!Array.isArray(serverItems) || serverItems.length === 0) return;
        const deleted = new Set(getDeletedIds());
        const queue = getDeferredQueue();
        let changed = false;
        serverItems.forEach(sItem => {
            if (!sItem || !sItem.id || deleted.has(sItem.id) || deleted.has(String(sItem.id))) return;
            const existing = queue.find(it => it.id === sItem.id);
            if (existing) {
                if ((sItem.status === 'done' || sItem.status === 'termine') && existing.status !== 'termine' && existing.status !== 'done') {
                    existing.status = 'termine';
                    existing.updatedAt = Date.now();
                    changed = true;
                }
                if ((sItem.updatedAt || 0) > (existing.updatedAt || 0)) {
                    if (sItem.patientIdentite) existing.patientIdentite = sItem.patientIdentite;
                    if (sItem.patientDdn) existing.patientDdn = sItem.patientDdn;
                    if (sItem.texte) existing.texte = sItem.texte;
                    if (sItem.html) existing.html = sItem.html;
                    existing.updatedAt = sItem.updatedAt;
                    changed = true;
                }
            } else {
                queue.push(sItem);
                changed = true;
            }
        });
        if (changed) {
            queue.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            sauvegarderDeferredQueue(queue, true);
            actualiserWidgetVisuel();
        }
    }
    function nettoyerTerminesDansSessionsLocales(aSupprimer) {
        if (!Array.isArray(aSupprimer) || aSupprimer.length === 0) return;
        const supprIds = new Set(aSupprimer.map(it => it.id));
        const supprNames = new Set(aSupprimer.map(it => cleanPatientSearchName(it.patientIdentite || it.patientNom || '')));
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('TM_WEDA_QUEUE_')) {
                    try {
                        const parsed = JSON.parse(localStorage.getItem(k));
                        if (parsed && Array.isArray(parsed.items)) {
                            const before = parsed.items.length;
                            parsed.items = parsed.items.filter(it => {
                                const itName = cleanPatientSearchName(it.searchName || it.nom || '');
                                return !supprIds.has(it.id) && !supprIds.has('batch_' + it.id) && !supprNames.has(itName);
                            });
                            if (parsed.items.length !== before) {
                                localStorage.setItem(k, JSON.stringify(parsed));
                                if (typeof GM_setValue === 'function') GM_setValue(k, parsed);
                            }
                        }
                    } catch(e) {}
                }
            }
        } catch(e) {}
    }
    function syncClearTerminesToNetworkHub(aSupprimer) {
        if (typeof GM_xmlhttpRequest !== 'function') return;
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: 'http://localhost:8000/api/notes-rangement?t=' + Date.now(),
                timeout: 3500,
                onload: function(res) {
                    if (res.status === 200) {
                        try {
                            const data = JSON.parse(res.responseText || '{}');
                            if (Array.isArray(data.items)) {
                                const supprNames = new Set((aSupprimer || []).map(it => cleanPatientSearchName(it.patientIdentite || it.patientNom || '')));
                                data.items = data.items.filter(it => {
                                    if (it.status === 'done') return false;
                                    const itName = cleanPatientSearchName(it.searchName || it.nom || '');
                                    return !supprNames.has(itName);
                                });
                                syncBatchPayloadToServerHub(data);
                            }
                        } catch(e) {}
                    }
                }
            });
        } catch(e) {}
    }
    /************************************************************
     * SUPERVISION DU MOTEUR DU SOIR (SURVEILLANCE WORKER WEDA)
     ************************************************************/
    function surveillerAvancementMoteur() {
        const state = getEngineState();
        if (!state || !state.running) return;
        const queue = getDeferredQueue();
        const enAttente = queue.filter(it => it.selectionne && estObservationPasEncoreRangee(it));
        if (enAttente.length === 0) {
            console.info('[WEDA COCKPIT] 🎉 Toutes les observations sont terminées !');
            saveEngineState({ running: false, currentIndex: state.total, total: state.total });
            GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
            ajouterAudit('RANGEMENT_COMPLET_TERMINE', null, `Fin du rangement : ${state.total} observations traitées`);
            actualiserWidgetVisuel();
        } else {
            actualiserWidgetVisuel();
        }
    }
    /************************************************************
     * MOTEUR D'EXÉCUTION SÉQUENTIELLE WEDA (WORKER AUTONOME)
     ************************************************************/
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    function isWorkerTab() {
        if (!IS_WEDA) return false;
        const hash = String(location.hash || '');
        // 🛡️ EXCLUSIONS STRICTES POUR PROTÉGER LES ACTIONS AUTONOMES ET HEIDI :
        // 1. Rangements autonomes du Batch Notes
        if (hash.includes('auto_range_notes') || hash.includes('ranger_sid')) return false;
        // 2. Traitements SMS Caresquad
        if (hash.includes('cs_job')) return false;
        // 3. Imports de contexte Heidi
        if (hash.includes('ctx_') || hash.includes('AUTO_HH_WEDA_WORKER=ctx_')) return false;
        if (sessionStorage.getItem('auto_hh_weda_context_worker_job_stable') || sessionStorage.getItem('AUTO_HH_IS_CONTEXT_WORKER') === 'true') return false;
        // 4. Session active du ranger autonome en sessionStorage
        if (sessionStorage.getItem('TM_WEDA_RANGER_ACTIVE') === 'true') return false;
        // 5. Transferts Flash Heidi (Connecteur autonome)
        if (hash.includes('AUTO_HH_WEDA_WORKER') || sessionStorage.getItem('AUTO_HH_IS_WORKER') === 'true' || sessionStorage.getItem('auto_hh_weda_worker_job_stable')) return false;
        // Détection formelle via le hash d'ouverture de l'Orchestrateur EN PRIORITÉ
        if (hash.includes('WEDA_QUEUE_WORKER')) {
            sessionStorage.setItem('WEDA_ORCHESTRATEUR_WORKER', 'true');
            if (hash.includes('batch=1')) {
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'true');
            } else if (hash.includes('batch=0')) {
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'false');
            }
            try {
                const params = new URLSearchParams(hash.replace(/^#/, ''));
                let jobId = params.get('WEDA_QUEUE_WORKER');
                if (jobId === '1' && params.get('job')) {
                    jobId = params.get('job');
                }
                if (jobId && jobId !== '1') sessionStorage.setItem('WEDA_ORCHESTRATEUR_JOB_ID', jobId);
            } catch (e) {}
            // Nettoie l'URL sans recharger la page
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
            return true;
        }
        // Si l'onglet a déjà été formellement identifié comme worker dans cet onglet
        if (sessionStorage.getItem('WEDA_ORCHESTRATEUR_WORKER') === 'true') return true;
        return false;
    }
    function estNomMedecinOuSoignant(str) {
        if (!str || typeof str !== 'string') return false;
        const clean = str.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if ((clean.includes('HADRIEN') && clean.includes('FEY')) || clean.includes('Dr [NOM]') || clean.includes('DOCTEUR FEY')) return true;
        if (clean.includes('[Prénom]') && (clean.includes('ASSISTANTE') || clean.includes('SECRETARIAT'))) return true;
        return false;
    }
    function cleanPatientSearchName(raw) {
        if (!raw) return '';
        let s = String(raw).trim();
        // Retirer balises HTML et Markdown gras/italique
        s = s.replace(/<[^>]*>/g, ' ').replace(/[\*_#]/g, '');
        // Retirer civilités en début de chaîne (Mme, M., Mr, Mlle, etc.) et ponctuation parasite (, ; :)
        s = s.replace(/^\s*(?:mme|mr|m\.|mlle|madame|monsieur|mademoiselle|enfant|b[ée]b[ée])\.?\s+/i, '').replace(/[,;:]+/g, ' ');
        // Retirer sections suivantes si collées
        s = s.split(/(?:Note\s*dossier|Observation|Message|Compte\s*rendu|État\s*de\s*santé|Décisions\s*et\s*plan)/i)[0];
        // Retirer préfixes administratifs
        s = s.replace(/^(?:Identit[ée]s?(?:\s*(?:[.\/&\-–—]|du|de\s+la|\s+de)?\s*(?:patients?|r[ée]sidents?|\(patients?\)|\(r[ée]sidents?\)))?|(?:Patient|R[ée]sident|Nom)s?)\s*:\s*/i, '');
        s = s.replace(/^(?:M\.|Mme\.|Mme|Monsieur|Madame|Mr\.|Mr|Mlle\.|Mlle|Dr\.|Dr|Docteur|M)\s+/gi, '');
        // Normaliser né(e) et nés(es) avant de retirer les parenthèses
        s = s.replace(/n[ée]s?\s*\(\s*e\s*s?\s*\)/gi, 'né');
        // Retirer récursivement le contenu entre parenthèses et crochets
        while (/\([^()]*\)/.test(s)) {
            s = s.replace(/\([^()]*\)/g, ' ');
        }
        while (/\[[^\[\]]*\]/.test(s)) {
            s = s.replace(/\[[^\[\]]*\]/g, ' ');
        }
        // Couper à partir de date de naissance, concertation, prélèvement, examen, visite, consultation, etc.
        s = s.replace(/\b(?:n[ée][e]?\s*le|date\s*(?:de\s*(?:la\s*)?|du\s*)?(?:concertation|consultation|visite|pr[ée]l[èe]vement|examen|analyse|r[ée]union|synth[èe]se|jour)?|pr[ée]l[èe]vement|examen|concertation|consultation|visite)\b.*$/gi, ' ');
        // Retirer dates isolées (ex: 12/03/1980, 02/10/2026 ou 1980-03-12)
        s = s.replace(/\b\d{4}[/\-.]\d{1,2}[/\-.]\d{1,2}\b/g, ' ');
        s = s.replace(/\b\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}\b/g, ' ');
        // Éliminer impérativement les conjonctions parasites en fin de chaîne (ex: ", et", " et", ", et al.")
        s = s.replace(/[\s,;–—\-/]+(?:et|and|ou|avec|pour|chez|al)\b.*$/gi, ' ');
        // Supprimer toute ponctuation parasite en début ou fin
        s = s.replace(/^[\s,;:\-–—\./\(\)]+|[\s,;:\-–—\./\(\)]+$/g, '');
        s = s.replace(/[–—]+/g, '-');
        s = s.replace(/\s+/g, ' ').trim();
        return s;
    }
    function extractWedaGridRowText(row) {
        if (!row) return '';
        const tds = Array.from(row.querySelectorAll('td'));
        const baseTxt = tds.length > 0
            ? tds.map(td => (td.innerText || td.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')
            : (row.innerText || row.textContent || '').replace(/\s+/g, ' ').trim();
        const dobEl = row.querySelector('a[id*="DateNaissance" i], td:nth-child(4)');
        const dobTxt = dobEl ? (dobEl.textContent || '').trim() : '';
        return (dobTxt && !baseTxt.includes(dobTxt)) ? `${baseTxt} | ${dobTxt}` : baseTxt;
    }

    function normaliserDdnVariantes(rawDdn) {
        const s = String(rawDdn || '').trim();
        if (!s || /^n\/a$|non\s*pr[ée]cis/i.test(s)) return [];
        const out = new Set();
        const mFr = s.match(/(?:^|\D)(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})(?:\D|$)/);
        if (mFr) {
            const dd = mFr[1].padStart(2, '0');
            const mm = mFr[2].padStart(2, '0');
            let yyyy = mFr[3];
            if (yyyy.length === 2) {
                const yrNum = parseInt(yyyy, 10);
                yyyy = (yrNum <= (new Date().getFullYear() % 100) + 1 ? '20' : '19') + yyyy;
            }
            out.add(dd + mm + yyyy);
            out.add(yyyy + mm + dd);
            out.add(dd + mm + yyyy.slice(2));
        }
        const mIso = s.match(/(?:^|\D)(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})(?:\D|$)/);
        if (mIso) {
            const yyyy = mIso[1];
            const mm = mIso[2].padStart(2, '0');
            const dd = mIso[3].padStart(2, '0');
            out.add(dd + mm + yyyy);
            out.add(yyyy + mm + dd);
            out.add(dd + mm + yyyy.slice(2));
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
        const reFr = /(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/g;
        let m;
        while ((m = reFr.exec(raw)) !== null) {
            const dd = m[1].padStart(2, '0');
            const mm = m[2].padStart(2, '0');
            let yyyy = m[3];
            if (yyyy.length === 2) {
                const yrNum = parseInt(yyyy, 10);
                yyyy = (yrNum <= (new Date().getFullYear() % 100) + 1 ? '20' : '19') + yyyy;
            }
            normalizedDates.add(dd + mm + yyyy);
            normalizedDates.add(yyyy + mm + dd);
            normalizedDates.add(dd + mm + yyyy.slice(2));
        }
        const reIso = /(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/g;
        while ((m = reIso.exec(raw)) !== null) {
            const dd = m[3].padStart(2, '0');
            const mm = m[2].padStart(2, '0');
            const yyyy = m[1];
            normalizedDates.add(dd + mm + yyyy);
            normalizedDates.add(yyyy + mm + dd);
            normalizedDates.add(dd + mm + yyyy.slice(2));
        }
        const digits = raw.replace(/[^\d]/g, '');
        return ddnVariants.some(v => normalizedDates.has(v) || (v.length >= 8 && digits.includes(v)));
    }
    function extraireNomPrenomPourRecherche(item) {
        if (!item) return '';
        const n = (item.patientNom || '').trim();
        const p = (item.patientPrenom || '').trim();
        if (n && p) {
            return cleanPatientSearchName(`${n} ${p}`);
        }
        return cleanPatientSearchName(item.patientIdentite || n || '');
    }
    function fermerPopupsAlertesInternesSiPresents() {
        const alertCloseSelectors = [
            'input[id*="ButtonClose"]',
            'input[id*="ButtonCancel"]',
            'input[value="Fermer"]',
            'input[value="Annuler"]',
            'button[id*="ButtonClose"]',
            'div[id*="Popup"] a.close',
            '.ui-dialog-titlebar-close'
        ];
        for (const sel of alertCloseSelectors) {
            const btns = document.querySelectorAll(sel);
            btns.forEach(btn => {
                if (btn && btn.offsetParent !== null) {
                    try { btn.click(); } catch(e) {}
                }
            });
        }
    }
    function normaliserHtmlHeidiPourWeda(htmlBrut) {
        if (!htmlBrut) return '';
        let html = String(htmlBrut).trim();
        // Éliminer les iframe ou balises suspectes
        html = html.replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/<iframe[\s\S]*?>/gi, '');
        // Supprimer les paragraphes totalement vides
        html = html.replace(/<p[^>]*>\s*<\/p>/gi, '');
        // Réduire les paragraphes vides consécutifs (<p><br></p>) à un seul
        html = html.replace(/(<p[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/p>\s*){2,}/gi, '<p style="margin: 0 0 2px 0; line-height: 1.35;"><br/></p>');
        // Styliser chaque paragraphe pour imposer un interligne compact strictement conforme à Heidi et au mode Flash
        html = html.replace(/<p\b([^>]*)>/gi, (match, attrs) => {
            if (/style\s*=\s*"[^"]*margin/i.test(attrs)) {
                return match.replace(/margin\s*:\s*[^;"]+;?/gi, 'margin: 0 0 2px 0; line-height: 1.35;');
            }
            if (/style\s*=\s*"([^"]*)"/i.test(attrs)) {
                return `<p style="margin: 0 0 2px 0; line-height: 1.35; ${attrs.match(/style\s*=\s*"([^"]*)"/i)[1]}"${attrs.replace(/style\s*=\s*"[^"]*"/i, '')}>`;
            }
            return `<p style="margin: 0 0 2px 0; line-height: 1.35;" ${attrs || ''}>`;
        });
        // Styliser également les listes à puces <ul>, <ol>, <li>
        html = html.replace(/<ul\b([^>]*)>/gi, '<ul style="margin: 2px 0 4px 0; padding-left: 20px;">');
        html = html.replace(/<ol\b([^>]*)>/gi, '<ol style="margin: 2px 0 4px 0; padding-left: 20px;">');
        html = html.replace(/<li\b([^>]*)>/gi, '<li style="margin: 0 0 2px 0; line-height: 1.35;">');
        return `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.35; color: #1e293b;">${html}</div>`;
    }
    function formaterTexteEnHtmlRiche(rawText) {
        if (!rawText) return '';
        if (/<[a-z][\s\S]*>/i.test(rawText)) {
            return normaliserHtmlHeidiPourWeda(rawText);
        }
        const raw = String(rawText).trim();
        const lignes = raw.split(/\r\n|\n|\r/);
        const htmlLignes = [];
        for (let i = 0; i < lignes.length; i++) {
            const l = lignes[i];
            if (l.trim().length === 0) {
                if (htmlLignes.length > 0 && !htmlLignes[htmlLignes.length - 1].includes('<br/>')) {
                    htmlLignes.push('<p style="margin: 0 0 2px 0; line-height: 1.35;"><br/></p>');
                }
            } else {
                let formatted = l
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.*?)\*/g, '<em>$1</em>');
                htmlLignes.push(`<p style="margin: 0 0 2px 0; line-height: 1.35;">${formatted}</p>`);
            }
        }
        return `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.35; color: #1e293b;">${htmlLignes.join('')}</div>`;
    }
    function creerFragmentWedaDepuisHtml(doc, htmlNettoye, rawTextFallback) {
        let cleanHtml = '';
        if (htmlNettoye && String(htmlNettoye).trim().length > 0) {
            cleanHtml = String(htmlNettoye).trim();
            cleanHtml = cleanHtml.replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/<iframe[\s\S]*?>/gi, '');
            cleanHtml = cleanHtml.replace(/<p[^>]*>\s*<\/p>/gi, '');
            cleanHtml = cleanHtml.replace(/(<p[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/p>\s*){2,}/gi, '<p style="margin: 0 0 2px 0; line-height: 1.35;"><br/></p>');
            cleanHtml = cleanHtml.replace(/<p\b([^>]*)>/gi, (match, attrs) => {
                if (/style\s*=\s*"[^"]*margin/i.test(attrs)) {
                    return match.replace(/margin\s*:\s*[^;"]+;?/gi, 'margin: 0 0 2px 0; line-height: 1.35;');
                }
                if (/style\s*=\s*"([^"]*)"/i.test(attrs)) {
                    return `<p style="margin: 0 0 2px 0; line-height: 1.35; ${attrs.match(/style\s*=\s*"([^"]*)"/i)[1]}"${attrs.replace(/style\s*=\s*"[^"]*"/i, '')}>`;
                }
                return `<p style="margin: 0 0 2px 0; line-height: 1.35;" ${attrs || ''}>`;
            });
            cleanHtml = cleanHtml.replace(/<ul\b([^>]*)>/gi, '<ul style="margin: 2px 0 4px 0; padding-left: 20px;">');
            cleanHtml = cleanHtml.replace(/<ol\b([^>]*)>/gi, '<ol style="margin: 2px 0 4px 0; padding-left: 20px;">');
            cleanHtml = cleanHtml.replace(/<li\b([^>]*)>/gi, '<li style="margin: 0 0 2px 0; line-height: 1.35;">');
        } else if (rawTextFallback) {
            const raw = String(rawTextFallback).trim();
            const lignes = raw.split(/\r\n|\n|\r/);
            const htmlLignes = [];
            for (let i = 0; i < lignes.length; i++) {
                const l = lignes[i];
                if (l.trim().length === 0) {
                    if (htmlLignes.length > 0 && !htmlLignes[htmlLignes.length - 1].includes('<br/>')) {
                        htmlLignes.push('<p style="margin: 0 0 2px 0; line-height: 1.35;"><br/></p>');
                    }
                } else {
                    let formatted = l
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        .replace(/\*(.*?)\*/g, '<em>$1</em>');
                    htmlLignes.push(`<p style="margin: 0 0 2px 0; line-height: 1.35;">${formatted}</p>`);
                }
            }
            cleanHtml = htmlLignes.join('');
        }
        const div = doc.createElement('div');
        div.style.cssText = 'font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.35; color: #1e293b;';
        div.innerHTML = cleanHtml;
        const fragment = doc.createDocumentFragment();
        while (div.firstChild) {
            fragment.appendChild(div.firstChild);
        }
        return fragment;
    }
    function doitContinuerEnBatchFifo(queue, isBatch) {
        if (isBatch) {
            return Boolean(selectNextFifoPendingItem(queue, false));
        }
        try {
            const cont = GM_getValue(CLE_WEDA_FIFO_CONTINUATION, null);
            if (cont && cont.ts && (Date.now() - Number(cont.ts) < 30 * 60 * 1000)) {
                if (selectNextFifoPendingItem(queue, false)) return true;
            }
        } catch (e) {}
        return Boolean(selectNextFifoPendingItem(queue, true));
    }

    function finaliserOuEnchainerWorkerOrch(queue, isBatch, finishMsg = '🎉 Rangement terminé !') {
        if (doitContinuerEnBatchFifo(queue, isBatch)) {
            sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'true');
            afficherBadgeWorker('🔄 Passage au dossier suivant (file FIFO)...');
            setTimeout(() => {
                window.location.href = WEDA_FIND_PATIENT_URL + '#WEDA_QUEUE_WORKER=1&batch=1';
            }, 150);
            return true;
        }
        afficherBadgeWorker(finishMsg);
        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
        sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
        sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
        try { GM_deleteValue(CLE_WEDA_FIFO_CONTINUATION); } catch (e) {}
        GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
        saveEngineState({ running: false, currentIndex: 0, total: 0 });
        setTimeout(() => { try { window.close(); } catch (e) {} }, 1100);
        return false;
    }

    function passerAuPatientSuivantWorker(raison = '⏭️ Passé manuellement') {
        try {
            const queue = getDeferredQueue();
            const jobId = sessionStorage.getItem('WEDA_ORCHESTRATEUR_JOB_ID');
            const isBatch = location.hash.includes('batch=1') || sessionStorage.getItem('WEDA_ORCHESTRATEUR_BATCH') === 'true';

            let currentItem = null;
            if (jobId) {
                currentItem = queue.find(it => it && it.id === jobId);
            }
            if (!currentItem) {
                currentItem = queue.find(it => it && it.selectionne !== false && it.status === 'en_cours' && estObservationPasEncoreRangee(it))
                           || queue.find(it => it && it.selectionne !== false && it.status === 'en_attente' && estObservationPasEncoreRangee(it));
            }
            if (currentItem) {
                currentItem.status = 'erreur';
                currentItem.erreurMessage = raison;
                currentItem.failedAt = Date.now();
                currentItem.updatedAt = Date.now();
                sauvegarderDeferredQueue(queue);
                ajouterAudit('PATIENT_PASSE_SUIVANT', currentItem, raison);
            }

            [
                'WEDA_WORKER_LAST_SEARCH',
                'WEDA_WORKER_SEARCH_TIME',
                'WEDA_WORKER_FALLBACK_DONE',
                'WEDA_WORKER_HUMAN_EDIT_ITEM',
                'WEDA_WORKER_HUMAN_EDIT_TS',
                'WEDA_WORKER_HOMONYM_START',
                'WEDA_COURRIER_DMP_STAGE',
                'WEDA_DMP_CPS_BYPASS_UNTIL',
                'WEDA_ITEM_JUST_SAVED',
                'WEDA_TRANSITION_NEXT_BATCH',
                'WEDA_ORCHESTRATEUR_JOB_ID',
                'WEDA_ORCHESTRATEUR_CONSULT_OPENING',
                'WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME',
                'WEDA_ORCH_PENDING_ATCD',
                'WEDA_ORCH_ATCD_LAUNCHED',
                'WEDA_ORCH_ATCD_DONE',
                'WEDA_ORCH_LAST_PATIENT_URL'
            ].forEach(k => sessionStorage.removeItem(k));
            try { GM_setValue('WEDA_DMP_ALLOW_CPS_UNTIL', 0); } catch (e) {}

            const contFifo = doitContinuerEnBatchFifo(queue, isBatch);
            if (contFifo) {
                const resteCount = queue.filter(it => it && it.selectionne !== false && it.status === 'en_attente' && estObservationPasEncoreRangee(it)).length;
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'true');
                afficherBadgeWorker(`⏩ Dossier suivant (${resteCount} restant(s))...`, true);
                setTimeout(() => {
                    window.location.href = WEDA_FIND_PATIENT_URL + '#WEDA_QUEUE_WORKER=1&batch=1';
                }, 250);
            } else {
                const totalErreurs = queue.filter(it => it && it.status === 'erreur').length;
                const totalTermines = queue.filter(it => it && (it.status === 'termine' || it.status === 'done')).length;
                try { GM_deleteValue(CLE_WEDA_FIFO_CONTINUATION); } catch (e) {}
                afficherBadgeWorker(`🏁 Rangement terminé : ${totalTermines} rangé(s), ${totalErreurs} en erreur.`, totalErreurs > 0);
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
                GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
                saveEngineState({ running: false, currentIndex: 0, total: 0 });
                setTimeout(() => {
                    try { window.close(); } catch (e) {}
                }, 1500);
            }
        } catch (err) {
            console.warn('[WEDA WORKER] Erreur passerAuPatientSuivantWorker :', err);
        }
    }

    function afficherBadgeWorker(message, isError = false) {
        let badge = document.getElementById('weda-worker-status-banner');
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'weda-worker-status-banner';
            badge.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                height: 38px;
                background: linear-gradient(135deg, #0f172a, #1e293b);
                color: #ffffff;
                z-index: 2147483647;
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 0 16px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                font-size: 13px;
                font-weight: 600;
                box-shadow: 0 2px 10px rgba(0,0,0,0.4);
                border-bottom: 2px solid ${isError ? '#ef4444' : '#0284c7'};
            `;
            badge.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                    <span id="weda-worker-status-icon" style="font-size: 16px; flex-shrink: 0;">${isError ? '⚠️' : '🤖'}</span>
                    <span id="weda-worker-status-msg" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"></span>
                </div>
                <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                    <button id="weda-worker-btn-skip" type="button" style="background: #d97706; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">⏭️ PASSER AU SUIVANT</button>
                    <button id="weda-worker-btn-stop" type="button" style="background: #ef4444; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">🛑 INTERROMPRE L'IMPORT</button>
                </div>
            `;
            document.body.appendChild(badge);
            badge.querySelector('#weda-worker-btn-skip')?.addEventListener('click', () => {
                passerAuPatientSuivantWorker('⏭️ Passé manuellement depuis le bandeau WEDA');
            });
            badge.querySelector('#weda-worker-btn-stop')?.addEventListener('click', () => {
                WedaCockpit.interrompreRangement();
            });
        }
        badge.style.borderBottomColor = isError ? '#ef4444' : '#0284c7';
        const iconEl = badge.querySelector('#weda-worker-status-icon');
        const msgEl = badge.querySelector('#weda-worker-status-msg');
        if (iconEl) iconEl.textContent = isError ? '⚠️' : '🤖';
        if (msgEl) msgEl.textContent = String(message || '');
    }
    /************************************************************
     * MODULE EXTRACTION & INJECTION DE CONSTANTES ET ÉTIQUETTES
     ************************************************************/
    const SELECTEUR_TENSION_SYS_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_0';
    const SELECTEUR_TENSION_DIA_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_1';
    const SELECTEUR_FREQUENCE_CARDIAQUE_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_2';
    const SELECTEUR_POIDS_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_3';
    const SELECTEUR_TAILLE_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_4';
    const SELECTEUR_PERIMETRE_CRANIEN_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_5';
    const SELECTEUR_TEMPERATURE_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_6';
    const SELECTEUR_SATURATION_WEDA = '#ContentPlaceHolder1_SuivisGrid_EditBoxGridSuiviReponse_7';
    const ETIQUETTES_WEDA_CONNUES = [
        'Alcool', 'Angine', 'ASALEE', 'Chute', 'CoViD', 'DT2', 'ETP', 'HTA', 'IC', 'Ongle incarné'
    ];
    function extraireConstantesCliniquesDepuisTexte(texte) {
        const source = String(texte || '').replace(/\u00a0/g, ' ');
        const result = {};
        // 1. Tension Artérielle (TA / PA / Tension)
        const regexTa = /(?:ta|pa|tension(?:\s+art[eé]rielle)?)\s*[:=]?\s*(\d{1,3}(?:[.,]\d)?)\s*[/]\s*(\d{1,3}(?:[.,]\d)?)/i;
        const matchTa = source.match(regexTa);
        if (matchTa) {
            let sys = parseFloat(matchTa[1].replace(',', '.'));
            let dia = parseFloat(matchTa[2].replace(',', '.'));
            if (sys < 30) sys = Math.round(sys * 10);
            if (dia < 30) dia = Math.round(dia * 10);
            if (sys >= 60 && sys <= 260) result.tensionSys = String(sys);
            if (dia >= 30 && dia <= 160) result.tensionDia = String(dia);
        }
        // 2. Fréquence cardiaque / Pouls
        const regexFc = /(?:fc|pouls|fr[eé]quence\s*cardiaque)\s*[:=]?\s*(\d{2,3})\b/i;
        const matchFc = source.match(regexFc);
        if (matchFc) {
            const val = parseInt(matchFc[1], 10);
            if (val >= 30 && val <= 230) result.fc = String(val);
        }
        // 3. Poids (kg)
        const regexPoids = /(?:poids\s*[:=]?\s*)?(\d{1,3}(?:[.,]\d{1,2})?)\s*kg\b/i;
        const matchPoids = source.match(regexPoids);
        if (matchPoids) {
            const val = parseFloat(matchPoids[1].replace(',', '.'));
            if (val >= 2 && val <= 300) result.poids = String(val).replace('.', ',');
        }
        // 4. Taille (cm ou m)
        const regexCm = /(?:taille\s*[:=]?\s*)?(\d{2,3})\s*cm\b/i;
        const matchCm = source.match(regexCm);
        if (matchCm) {
            const val = parseInt(matchCm[1], 10);
            if (val >= 40 && val <= 230) result.taille = String(val);
        } else {
            const regexM = /(?:taille\s*[:=]?\s*)?([12])\s*[,.]\s*(\d{2})\s*m\b/i;
            const matchM = source.match(regexM);
            if (matchM) {
                const val = parseInt(matchM[1], 10) * 100 + parseInt(matchM[2], 10);
                if (val >= 40 && val <= 230) result.taille = String(val);
            }
        }
        // 5. Température (°C)
        const regexTemp = /(?:temp[eé]rature|temp|t°?)\s*[:=]?\s*(\d{1,2}(?:[.,]\d)?)\s*(?:°\s*c|c\b|degr[eé]s)?/i;
        const matchTemp = source.match(regexTemp);
        if (matchTemp) {
            let val = parseFloat(matchTemp[1].replace(',', '.'));
            if (val < 10) val = val * 10;
            if (val >= 34 && val <= 43) result.temp = String(val).replace('.', ',');
        }
        // 6. Saturation (SpO2 / Sat)
        const regexSat = /(?:spo2|sat(?:uration)?)\s*[:=]?\s*(\d{2,3})\s*%?/i;
        const matchSat = source.match(regexSat);
        if (matchSat) {
            const val = parseInt(matchSat[1], 10);
            if (val >= 60 && val <= 100) result.sat = String(val);
        }
        // 7. Périmètre crânien (PC)
        const regexPc = /(?:pc|p[eé]rim[eè]tre\s*cr[aâ]nien)\s*[:=]?\s*(\d{2}(?:[.,]\d)?)\s*cm?/i;
        const matchPc = source.match(regexPc);
        if (matchPc) {
            const val = parseFloat(matchPc[1].replace(',', '.'));
            if (val >= 25 && val <= 65) result.pc = String(val).replace('.', ',');
        }
        return result;
    }
    function extraireEtiquettesDepuisTexte(texte, tagsExistants = []) {
        const tags = Array.isArray(tagsExistants) ? [...tagsExistants] : [];
        const source = String(texte || '').toLowerCase();
        ETIQUETTES_WEDA_CONNUES.forEach(etiquette => {
            const tagLower = etiquette.toLowerCase();
            if (tagLower === 'hta' && (/\bhta\b/.test(source) || source.includes('hypertension'))) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'dt2' && (/\bdt2\b/.test(source) || source.includes('diabete de type 2') || source.includes('diabète de type 2'))) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'covid' && (source.includes('covid') || source.includes('sars-cov-2'))) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'angine' && source.includes('angine')) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'alcool' && (source.includes('ethylisme') || source.includes('alcool'))) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'chute' && source.includes('chute')) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (tagLower === 'ic' && (/\bic\b/.test(source) || source.includes('insuffisance cardiaque'))) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            } else if (source.includes(tagLower)) {
                if (!tags.includes(etiquette)) tags.push(etiquette);
            }
        });
        return tags;
    }
    async function injecterConstantesDansFormulaireWeda(constantes) {
        if (!constantes || typeof constantes !== 'object') return 0;
        const champs = [
            { sel: SELECTEUR_TENSION_SYS_WEDA, val: constantes.tensionSys, nom: 'Tension Systolique' },
            { sel: SELECTEUR_TENSION_DIA_WEDA, val: constantes.tensionDia, nom: 'Tension Diastolique' },
            { sel: SELECTEUR_FREQUENCE_CARDIAQUE_WEDA, val: constantes.fc, nom: 'Fréquence Cardiaque' },
            { sel: SELECTEUR_POIDS_WEDA, val: constantes.poids, nom: 'Poids' },
            { sel: SELECTEUR_TAILLE_WEDA, val: constantes.taille, nom: 'Taille' },
            { sel: SELECTEUR_PERIMETRE_CRANIEN_WEDA, val: constantes.pc, nom: 'Périmètre Crânien' },
            { sel: SELECTEUR_TEMPERATURE_WEDA, val: constantes.temp, nom: 'Température' },
            { sel: SELECTEUR_SATURATION_WEDA, val: constantes.sat, nom: 'Saturation' }
        ];
        let injectedCount = 0;
        for (const champ of champs) {
            if (!champ.val) continue;
            const input = document.querySelector(champ.sel);
            if (input && (!input.value || input.value.trim() === '')) {
                input.value = champ.val;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
                input.dispatchEvent(new Event('blur', { bubbles: true }));
                injectedCount++;
            }
        }
        if (injectedCount > 0) {
            console.info(`[WEDA WORKER] 📊 ${injectedCount} constante(s) renseignée(s) dans WEDA.`);
        }
        return injectedCount;
    }
    async function appliquerEtiquettesDansFormulaireWeda(tags) {
        if (!Array.isArray(tags) || tags.length === 0) return 0;
        const btnPanel = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_ButtonStatEtiquette');
        if (!btnPanel) return 0;
        let grid = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_GlossairesGrid');
        if (!grid || grid.offsetParent === null) {
            btnPanel.click();
            await sleep(400);
            grid = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_GlossairesGrid');
        }
        if (!grid) return 0;
        let applied = 0;
        const rows = [...grid.querySelectorAll('tr')];
        for (const tag of tags) {
            const tagNorm = String(tag).toLowerCase().replace(/[^a-z0-9]/g, '');
            const matchingRow = rows.find(r => {
                const textNorm = (r.textContent || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                return textNorm.includes(tagNorm);
            });
            if (matchingRow) {
                const link = matchingRow.querySelector('a[id*="LinkButtonAffecterEtiquette"]') 
                          || matchingRow.querySelector('a[id*="LinkButtonGlossaireTitre"]') 
                          || matchingRow.querySelector('a');
                if (link) {
                    link.click();
                    applied++;
                    console.info(`[WEDA WORKER] 🏷️ Étiquette appliquée : ${tag}`);
                    await sleep(350);
                }
            }
        }
        return applied;
    }
    /************************************************************
     * MODULE D'OUVERTURE DE L'OBSERVATION CLINIQUE (W PUIS OBSERVATION)
     ************************************************************/
    function trouverBoutonMenuW() {
        // 1. Recherche par image logo WEDA (W_BLEU ou logo Weda)
        const images = [...document.querySelectorAll('img')];
        const imgW = images.find(img => {
            const src = (img.getAttribute('src') || img.src || '').toLowerCase();
            const alt = (img.getAttribute('alt') || '').toLowerCase();
            const title = (img.getAttribute('title') || '').toLowerCase();
            return src.includes('w_bleu') || src.includes('weda') || alt.includes('weda') || title.includes('weda') || alt === 'w' || title === 'w';
        });
        if (imgW) {
            return imgW.closest('a, button, li, [role="button"]') || imgW;
        }
        // 2. Premier item du menu principal MenuNavigate
        const premierItemMenu = document.querySelector('#ContentPlaceHolder1_MenuNavigate > ul > li:first-child > a') ||
                                document.querySelector('#ContentPlaceHolder1_MenuNavigate a.popout') ||
                                document.querySelector('#ContentPlaceHolder1_MenuNavigate a') ||
                                document.querySelector('div[id*="MenuNavigate"] ul > li:first-child > a');
        if (premierItemMenu) return premierItemMenu;
        // 3. Lien ou bouton avec texte ou titre "W"
        const liens = [...document.querySelectorAll('a, button, [role="button"]')];
        return liens.find(el => {
            const txt = (el.textContent || el.innerText || '').trim();
            const title = (el.getAttribute('title') || '').toLowerCase();
            return txt === 'W' || txt === 'w' || title === 'w' || title.includes('menu') || title.includes('accueil');
        }) || null;
    }
    function trouverLienObservationOuConsultation() {
        // 1. Sélecteurs connus d'ASP.NET WEDA (Menu Navigate & Boutons explicites)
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
        // 2. Recherche par libellé explicite "Observation" ou "Consultation"
        for (const el of elements) {
            const txt = (el.textContent || el.innerText || el.value || '').trim().toLowerCase();
            const href = (el.getAttribute('href') || '').toLowerCase();
            const onclick = (el.getAttribute('onclick') || '').toLowerCase();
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
    async function ouvrirObservationWeda(currentItem) {
        fermerPopupsAlertesInternesSiPresents();
        // 1. Vérifier si le lien Observation ou Consultation est déjà directement accessible dans le DOM
        let lienObs = trouverLienObservationOuConsultation();
        if (lienObs) {
            console.info('[WEDA WORKER] 🎯 Bouton Observation/Consultation trouvé directement dans le DOM :', lienObs);
            try { lienObs.focus(); } catch(e) {}
            lienObs.click();
            return true;
        }
        // 2. Séquence W puis Observation : Déplier le menu W
        const boutonW = trouverBoutonMenuW();
        if (boutonW) {
            console.info('[WEDA WORKER] 🖱️ Clic / Survol sur le bouton W pour déplier le menu :', boutonW);
            ['mouseenter', 'mouseover', 'mousedown', 'mouseup', 'click'].forEach(evt => {
                try {
                    boutonW.dispatchEvent(new MouseEvent(evt, { bubbles: true, cancelable: true, view: window }));
                } catch(e) {}
            });
            try { boutonW.click(); } catch(e) {}
            // Attente pour laisser le sous-menu ASP.NET s'afficher
            await sleep(350);
            // Re-recherche dans le DOM après affichage du menu
            lienObs = trouverLienObservationOuConsultation();
            if (lienObs) {
                console.info('[WEDA WORKER] 🎯 Bouton Observation trouvé après ouverture du menu W :', lienObs);
                try { lienObs.focus(); } catch(e) {}
                lienObs.click();
                return true;
            }
        }
        // 3. Recherche textuelle élargie dans tous les éléments cliquables
        const tousLiens = [...document.querySelectorAll('a, button, li, span[onclick], div[onclick]')];
        for (const el of tousLiens) {
            const txt = (el.textContent || el.innerText || '').trim().toLowerCase();
            if (txt.includes('post-it') || txt.includes('postit') || txt.includes('note') || txt.includes('alerte')) continue;
            if (txt === 'observation' || txt === 'nouvelle observation' || txt === '+ observation' ||
                txt === 'consultation' || txt === 'nouvelle consultation' || txt === '+ consultation' ||
                /^observation\s*(\(\d+\))?$/.test(txt) || /^consultation\s*(\(\d+\))?$/.test(txt)) {
                console.info('[WEDA WORKER] 🎯 Élément trouvé par libellé exact :', txt, el);
                try { el.focus(); } catch(e) {}
                el.click();
                return true;
            }
        }
        // 4. Fallback PostBack ASP.NET MenuNavigate
        try {
            const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            if (typeof w.__doPostBack === 'function') {
                console.info('[WEDA WORKER] ⚡ PostBack MenuNavigate 0\\1');
                w.__doPostBack('ctl00$ContentPlaceHolder1$MenuNavigate', '0\\1');
            }
        } catch (e) {}
        // 5. Fallback ultime garanti : redirection directe vers ConsultationForm.aspx après court délai
        setTimeout(() => {
            try {
                if (location.href.toLowerCase().includes('patientviewform.aspx')) {
                    console.info('[WEDA WORKER] ⚡ Redirection directe vers ConsultationForm.aspx après attente');
                    window.location.href = 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
                }
            } catch(e) {}
        }, 1600);
        return true;
    }
    /************************************************************
     * CIBLAGE STRICT DE "HISTOIRE DE LA MALADIE" DANS CONSULTATIONFORM
     * (EXCLUSION FORMELLE DE LA ZONE CONFIDENTIELLE / POST-IT / MEMO)
     ************************************************************/
    function trouverEditeurConsultationHistoireMaladie() {
        const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
        // 1. Sélecteurs spécifiques CuteEditor WEDA Consultation ("Histoire de la maladie")
        const specificSelectors = [
            '#CE_ContentPlaceHolder1_EditorConsultation1_ID_Frame',
            'iframe[id*="EditorConsultation"]',
            'iframe[id*="editorconsultation"]',
            'iframe[id*="EditorConsultation1"]',
            'iframe[name*="EditorConsultation"]'
        ];
        for (const sel of specificSelectors) {
            const frame = document.querySelector(sel);
            if (frame) {
                try {
                    const doc = frame.contentDocument || frame.contentWindow?.document;
                    if (doc && doc.body) {
                        console.info('[WEDA WORKER] 🎯 Éditeur Consultation (Histoire de la maladie) trouvé via sélecteur ID :', sel);
                        return { type: 'cute_frame', frame, doc, body: doc.body };
                    }
                } catch(e) {}
            }
        }
        function estZoneConfidentielle(el) {
            if (!el) return false;
            const str = (
                (el.id || '') + ' ' +
                (el.name || '') + ' ' +
                (el.className || '') + ' ' +
                (el.getAttribute?.('title') || '') + ' ' +
                (el.getAttribute?.('aria-label') || '')
            ).toLowerCase();
            if (str.includes('confidentiel') || str.includes('prive') || str.includes('secret') || 
                str.includes('memo') || str.includes('postit') || str.includes('post-it') || str.includes('alerte')) {
                return true;
            }
            const parent = el.closest ? el.closest('tr, table, div, fieldset') : null;
            if (parent) {
                const pText = (parent.innerText || parent.textContent || '').toLowerCase().slice(0, 150);
                if (pText.includes('confidentiel') || pText.includes('note confidentielle') || pText.includes('mémo') || pText.includes('post-it')) {
                    return true;
                }
            }
            return false;
        }
        // 1.5. Recherche par label textuel "Histoire de la maladie"
        const labels = Array.from(document.querySelectorAll('td, th, span, div, label, b, strong'));
        const labelHistoire = labels.find(el => {
            const t = (el.textContent || '').trim().toLowerCase();
            return t === 'histoire de la maladie' || t.startsWith('histoire de la maladie');
        });
        if (labelHistoire) {
            const container = (labelHistoire.closest ? labelHistoire.closest('tr, table, div.evenement, div[id*="Consultation"], fieldset') : null) || labelHistoire.parentElement;
            if (container) {
                const f = container.querySelector('iframe');
                if (f && !estZoneConfidentielle(f)) {
                    try {
                        const doc = f.contentDocument || f.contentWindow?.document;
                        if (doc && doc.body) {
                            console.info('[WEDA WORKER] 🎯 Éditeur Consultation trouvé via label "Histoire de la maladie" :', f);
                            return { type: 'cute_frame', frame: f, doc, body: doc.body };
                        }
                    } catch(e) {}
                }
            }
        }
        // 1.8. Champ textarea consultation WEDA natif (#ContentPlaceHolder1_EvenementUcForm1_TextBoxConsultation)
        const textareaConsultation = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_TextBoxConsultation') ||
                                     document.querySelector('textarea[id*="TextBoxConsultation"]') ||
                                     document.querySelector('textarea[name*="TextBoxConsultation"]');
        if (textareaConsultation && !estZoneConfidentielle(textareaConsultation)) {
            console.info('[WEDA WORKER] 🎯 Textarea Consultation (Histoire de la maladie) trouvée :', textareaConsultation.id);
            return { type: 'textarea', element: textareaConsultation };
        }
        // 2. Recherche parmi toutes les iframes en EXCLUANT strictement la zone confidentielle
        const allIframes = Array.from(document.querySelectorAll('iframe'));
        for (const iframe of allIframes) {
            if (estZoneConfidentielle(iframe)) continue;
            const idLower = (iframe.id || '').toLowerCase();
            const nameLower = (iframe.name || '').toLowerCase();
            if (idLower.includes('consultation') || idLower.includes('observation') || idLower.includes('histoire') ||
                nameLower.includes('consultation') || nameLower.includes('observation')) {
                try {
                    const doc = iframe.contentDocument || iframe.contentWindow?.document;
                    if (doc && doc.body) {
                        console.info('[WEDA WORKER] 🎯 Éditeur Consultation trouvé via nom iframe :', iframe.id);
                        return { type: 'cute_frame', frame: iframe, doc, body: doc.body };
                    }
                } catch(e) {}
            }
        }
        // 3. Repli : CuteEditor non confidentiel
        for (const iframe of allIframes) {
            if (estZoneConfidentielle(iframe)) continue;
            const idLower = (iframe.id || '').toLowerCase();
            if (idLower.includes('frame') && (idLower.includes('ce_') || iframe.classList.contains('CuteEditorFrame'))) {
                try {
                    const doc = iframe.contentDocument || iframe.contentWindow?.document;
                    if (doc && doc.body) {
                        console.info('[WEDA WORKER] 🎯 Éditeur CuteEditor non-confidentiel trouvé :', iframe.id);
                        return { type: 'cute_frame', frame: iframe, doc, body: doc.body };
                    }
                } catch(e) {}
            }
        }
        // 4. CKEditor (instance consultation uniquement)
        const ck = w.CKEDITOR || window.CKEDITOR;
        if (ck && ck.instances) {
            for (let key in ck.instances) {
                const kLower = key.toLowerCase();
                if (kLower.includes('confidentiel') || kLower.includes('prive') || kLower.includes('memo')) continue;
                if (kLower.includes('consultation') || kLower.includes('observation')) {
                    return { type: 'ckeditor', editor: ck.instances[key] };
                }
            }
            for (let key in ck.instances) {
                const kLower = key.toLowerCase();
                if (kLower.includes('confidentiel') || kLower.includes('prive') || kLower.includes('memo')) continue;
                return { type: 'ckeditor', editor: ck.instances[key] };
            }
        }
        // 5. Textareas non confidentielles
        const textareas = document.querySelectorAll('textarea[name*="Consultation"], textarea[name*="Observation"], textarea[id*="Consultation"], textarea[id*="Observation"]');
        for (let ta of textareas) {
            const idLower = (ta.id || '').toLowerCase();
            const nameLower = (ta.name || '').toLowerCase();
            if (idLower.includes('confidentiel') || nameLower.includes('confidentiel')) continue;
            return { type: 'textarea', element: ta };
        }
        return null;
    }
    async function insererDansConsultationHistoireMaladie(htmlContent, rawText) {
        const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
        const cible = trouverEditeurConsultationHistoireMaladie();
        if (!cible) {
            console.warn('[WEDA WORKER] ⚠️ Aucun éditeur de consultation "Histoire de la maladie" trouvé !');
            return false;
        }
        if (cible.type === 'cute_frame') {
            const frameDoc = cible.doc;
            const body = cible.body;
            // Nettoyage préventif
            body.querySelectorAll('iframe').forEach(f => f.remove());
            // Nettoyage impératif si l'éditeur CuteEditor ne contient que des résidus vides (<br>, &nbsp;, <p><br></p>)
            const texteActuel = (body.innerText || body.textContent || '').replace(/[\s\u00a0]+/g, ' ').trim();
            const estVide = texteActuel.length === 0;
            if (estVide) {
                body.innerHTML = '';
            }
            const dejaTexte = !estVide;
            if (dejaTexte) {
                body.appendChild(frameDoc.createElement('br'));
                body.appendChild(frameDoc.createElement('br'));
            }
            const fragment = creerFragmentWedaDepuisHtml(frameDoc, htmlContent, rawText);
            body.appendChild(fragment);
            try { body.focus(); } catch(e) {}
            ['input', 'change', 'keyup', 'blur'].forEach(type => {
                try { body.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })); } catch (e) {}
            });
            // Synchronisation de l'API CuteEditor
            try {
                let ce = null;
                if (typeof w.CE_GetEditor === 'function') {
                    ce = w.CE_GetEditor('CE_ContentPlaceHolder1_EditorConsultation1_ID') 
                      || w.CE_GetEditor('ContentPlaceHolder1_EditorConsultation1')
                      || w.CE_GetEditor('ContentPlaceHolder1_EditorConsultation1_ID');
                }
                if (!ce && w.CE_ContentPlaceHolder1_EditorConsultation1_ID) {
                    ce = w.CE_ContentPlaceHolder1_EditorConsultation1_ID;
                }
                if (ce && typeof ce.updateElement === 'function') {
                    ce.updateElement();
                }
            } catch(e) {}
            // Synchronisation du champ caché de données CuteEditor
            try {
                const hiddenData = document.querySelector('textarea[id*="EditorConsultation"][id*="_Data"], input[id*="EditorConsultation"][id*="_Data"]');
                if (hiddenData) {
                    hiddenData.value = body.innerHTML;
                }
            } catch(e) {}
            return true;
        }
        if (cible.type === 'ckeditor') {
            try {
                cible.editor.setData(htmlContent);
                cible.editor.updateElement();
                return true;
            } catch(e) {
                try {
                    cible.editor.insertHtml(htmlContent);
                    cible.editor.updateElement();
                    return true;
                } catch(e2) {}
            }
        }
        if (cible.type === 'textarea') {
            const ta = cible.element;
            ta.value = (ta.value ? ta.value + '\n\n' : '') + (rawText || htmlContent);
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            ta.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
        return false;
    }
    function getPageRequestManagerWeda() {
        try {
            const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            if (w.Sys && w.Sys.WebForms && w.Sys.WebForms.PageRequestManager && typeof w.Sys.WebForms.PageRequestManager.getInstance === 'function') {
                return w.Sys.WebForms.PageRequestManager.getInstance();
            }
        } catch (e) {}
        return null;
    }
    function attendreFinAsyncPostBackWeda(timeoutMs = 6000) {
        const prm = getPageRequestManagerWeda();
        if (!prm || typeof prm.get_isInAsyncPostBack !== 'function' || !prm.get_isInAsyncPostBack()) return Promise.resolve('aucun_postback');
        return new Promise(resolve => {
            let termine = false;
            let timer = null;
            function finir(raison) {
                if (termine) return;
                termine = true;
                try { if (typeof prm.remove_endRequest === 'function') prm.remove_endRequest(handlerEndRequest); } catch (e) {}
                if (timer) clearTimeout(timer);
                resolve(raison);
            }
            function handlerEndRequest() { finir('endRequest'); }
            try {
                if (typeof prm.add_endRequest === 'function') prm.add_endRequest(handlerEndRequest);
            } catch (e) {
                finir('add_endRequest_impossible');
                return;
            }
            timer = setTimeout(() => finir('timeout_postback'), timeoutMs);
        });
    }
    function forcerSynchronisationCuteEditor() {
        try {
            const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            let ce = null;
            const isCourrierForm = document.querySelector('#CE_ContentPlaceHolder1_EditorCourrier_ID_Frame, iframe[id*="EditorCourrier"]');
            const editorIds = isCourrierForm
                ? ['CE_ContentPlaceHolder1_EditorCourrier_ID', 'ContentPlaceHolder1_EditorCourrier', 'ContentPlaceHolder1_EditorCourrier_ID']
                : ['CE_ContentPlaceHolder1_EditorConsultation1_ID', 'ContentPlaceHolder1_EditorConsultation1', 'ContentPlaceHolder1_EditorConsultation1_ID'];
            if (typeof w.CE_GetEditor === 'function') {
                for (const eid of editorIds) {
                    ce = w.CE_GetEditor(eid);
                    if (ce) break;
                }
            }
            if (!ce) {
                ce = isCourrierForm ? w.CE_ContentPlaceHolder1_EditorCourrier_ID : w.CE_ContentPlaceHolder1_EditorConsultation1_ID;
            }
            if (ce && typeof ce.updateElement === 'function') {
                ce.updateElement();
            }
            const hiddenData = isCourrierForm
                ? document.querySelector('textarea[id*="EditorCourrier"], input[id*="EditorCourrier"][id*="_Data"]')
                : document.querySelector('textarea[id*="EditorConsultation"][id*="_Data"], input[id*="EditorConsultation"][id*="_Data"]');
            const ceFrame = isCourrierForm
                ? document.querySelector('#CE_ContentPlaceHolder1_EditorCourrier_ID_Frame, iframe[id*="EditorCourrier"]')
                : document.querySelector('#CE_ContentPlaceHolder1_EditorConsultation1_ID_Frame, iframe[id*="EditorConsultation"]');
            const frameDoc = ceFrame?.contentDocument || ceFrame?.contentWindow?.document;
            if (hiddenData && frameDoc?.body && frameDoc.body.innerHTML) {
                hiddenData.value = frameDoc.body.innerHTML;
            }
        } catch(e) {}
    }
    function fermerAlerteTypeDocModifieWeda() {
        try {
            const modals = Array.from(document.querySelectorAll('.ui-dialog, mat-dialog-container, .cdk-overlay-pane, .modal, [role="dialog"], [role="alertdialog"], div[id*="Panel" i]'));
            for (const m of modals) {
                if (!m || m.offsetParent === null) continue;
                const txt = (m.textContent || '').toLowerCase();
                if (/type\s+de\s+document\s+modifi|pensez\s+[àa]\s+enregistrer\s+avant\s+l.?envoi\s+au\s+dmp/.test(txt)) {
                    const btns = Array.from(m.querySelectorAll('button, input[type="button"], input[type="submit"], a'));
                    const okBtn = btns.find(b => b.offsetParent !== null && /^(ok|fermer|compris|continuer|valider|×|x)$/i.test((b.textContent || b.value || '').trim()))
                               || btns.find(b => b.offsetParent !== null);
                    if (okBtn) {
                        okBtn.click();
                        return true;
                    }
                }
            }
        } catch (e) {}
        return false;
    }

    function activerBypassCpsPourDmp(dureeMs = 180000) {
        const until = Date.now() + dureeMs;
        try { sessionStorage.setItem('WEDA_DMP_CPS_BYPASS_UNTIL', String(until)); } catch (e) {}
        try { GM_setValue('WEDA_DMP_ALLOW_CPS_UNTIL', until); } catch (e) {}
    }

    function desactiverBypassCpsPourDmp() {
        try { sessionStorage.removeItem('WEDA_DMP_CPS_BYPASS_UNTIL'); } catch (e) {}
        try { GM_setValue('WEDA_DMP_ALLOW_CPS_UNTIL', 0); } catch (e) {}
    }

    function notifierEchecDmpCps(titre, msg) {
        try {
            if (typeof GM_notification === 'function') {
                GM_notification({
                    title: titre,
                    text: msg,
                    timeout: 8000
                });
            }
        } catch (e) {}
    }

    function detecterEtatCpsOuErreurDmp() {
        try {
            const dialogs = Array.from(document.querySelectorAll('mat-dialog-container, .ui-dialog, .modal, [role="dialog"], [role="alertdialog"], dmp-share-document'));
            let hasPin = false;
            let hasLoading = false;
            for (const el of dialogs) {
                if (!el || el.id === 'weda-worker-status-banner') continue;
                if (el.offsetParent === null && el.tagName.toLowerCase() !== 'dmp-share-document') continue;
                if (el.querySelector('iframe, embed, object, #ContentPlaceHolder1_ViewPdfDocumentUCForm1_PanelViewDocument')) continue;

                const txtRaw = (el.textContent || '').replace(/\s+/g, ' ').trim();
                const txt = txtRaw.toLowerCase();
                if (!txt && !el.querySelector('teleski-pin-page, teleski-loading-page, .dmpSendSpinner')) continue;
                if (/type\s+de\s+document\s+modifi|pensez\s+[àa]\s+enregistrer\s+avant/.test(txt)) continue;

                if (el.querySelector('teleski-pin-page') || /code\s*porteur|veuillez\s+entrer\s+votre\s+code|authentification\s+cps/i.test(txt)) {
                    hasPin = true;
                    continue;
                }

                const isCpsErr = (/(?:cps|carte\s+cps|lecteur)/i.test(txt) && /(?:absente?|non\s+d[ée]tect[ée]e?|introuvable|ins[ée]rer|erreur|[ée]chec|[ée]chou[ée]|impossible|non\s+connect|d[ée]connect|session\s+expir|non\s+logu)/i.test(txt));
                if (isCpsErr) {
                    return { status: 'cps_error', message: txtRaw.slice(0, 180) || 'Erreur de lecture / connexion carte CPS' };
                }

                const isDmpErr = /l['’]envoi\s+au\s+dmp\s+a\s+[ée]chou[ée]|le\s+dmp\s+n['’]existe\s+pas|ins-nir.*pas\s+renseign|erreur\s+d['’]envoi.*dmp|[ée]chec.*dmp/i.test(txt)
                    || (txt.includes('dmp') && /(?:[ée]chou[ée]|erreur|impossible)/i.test(txt) && !/fermer|enregistrer\s+avant/i.test(txt));
                if (isDmpErr) {
                    return { status: 'dmp_error', message: txtRaw.slice(0, 180) || 'Échec de publication sur le DMP' };
                }

                const spinner = el.querySelector('teleski-loading-page, .dmpSendSpinner, img[src*="spinner" i], img[src*="loading" i]');
                if (spinner && spinner.offsetParent !== null) {
                    hasLoading = true;
                }
            }
            if (hasPin) return { status: 'pin_required', message: 'Code porteur CPS demandé' };
            if (hasLoading) return { status: 'loading', message: 'Connexion CPS / envoi DMP en cours...' };
        } catch (e) {}
        return { status: 'ok', message: '' };
    }

    function finaliserCourrierDmpEtEnchainer(currentItem, queue, isBatch) {
        sessionStorage.removeItem('WEDA_COURRIER_DMP_STAGE');
        desactiverBypassCpsPourDmp();
        currentItem.status = 'termine';
        currentItem.updatedAt = Date.now();
        enregistrerEmpreinteRangeeWeda(currentItem);
        sauvegarderDeferredQueue(queue);
        diffuserItemRangeSurReseau(currentItem);
        sessionStorage.setItem('WEDA_ITEM_JUST_SAVED', currentItem.id);
        sessionStorage.setItem('WEDA_TRANSITION_NEXT_BATCH', 'true');
        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
        ajouterAudit('COURRIER_DMP_ENVOYE', currentItem, 'Courrier DMP enregistré, imprimé et envoyé vers DMP');

        finaliserOuEnchainerWorkerOrch(queue, isBatch, `✅ Courrier DMP ${currentItem.patientIdentite} envoyé !`);
    }

    async function echouerCourrierDmpEtNotifier(currentItem, queue, isBatch, raison) {
        sessionStorage.removeItem('WEDA_COURRIER_DMP_STAGE');
        desactiverBypassCpsPourDmp();
        currentItem.status = 'erreur';
        currentItem.erreurMessage = raison;
        currentItem.failedAt = Date.now();
        currentItem.updatedAt = Date.now();
        sauvegarderDeferredQueue(queue);
        ajouterAudit('COURRIER_DMP_ERREUR', currentItem, raison);
        afficherBadgeWorker(`❌ ${currentItem.patientIdentite} : ${raison}`, true);
        notifierEchecDmpCps('Envoi DMP impossible (CPS / WEDA)', `${currentItem.patientIdentite} : ${raison}`);
        await sleep(2200);
        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
        if (doitContinuerEnBatchFifo(queue, isBatch)) {
            sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'true');
            window.location.href = WEDA_FIND_PATIENT_URL + '#WEDA_QUEUE_WORKER=1&batch=1';
        } else {
            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
            try { GM_deleteValue(CLE_WEDA_FIFO_CONTINUATION); } catch (e) {}
            GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
            saveEngineState({ running: false, currentIndex: 0, total: 0 });
        }
    }

    async function attendreVerificationEnvoiDmpEtFinaliser(currentItem, queue, isBatch, baseMinWaitMs = 1500) {
        await attendreFinAsyncPostBackWeda(5000);
        const tStart = Date.now();
        let pinFirstSeenAt = 0;
        let pinNotified = false;
        const MAX_NORMAL_WAIT_MS = 12000;
        const MAX_PIN_WAIT_MS = 25000;

        while (true) {
            const st = detecterEtatCpsOuErreurDmp();
            const elapsed = Date.now() - tStart;

            if (st.status === 'cps_error' || st.status === 'dmp_error') {
                await echouerCourrierDmpEtNotifier(currentItem, queue, isBatch, `❌ Envoi DMP impossible : ${st.message}`);
                return false;
            }

            if (st.status === 'pin_required') {
                if (!pinFirstSeenAt) pinFirstSeenAt = Date.now();
                const pinElapsed = Date.now() - pinFirstSeenAt;
                const remSec = Math.max(0, Math.ceil((MAX_PIN_WAIT_MS - pinElapsed) / 1000));
                afficherBadgeWorker(`🔐 Code porteur CPS requis — connectez votre CPS pour envoyer au DMP (${remSec}s)...`, true);
                if (!pinNotified) {
                    pinNotified = true;
                    notifierEchecDmpCps('Code porteur CPS requis (DMP)', `${currentItem.patientIdentite} : veuillez saisir votre code porteur CPS dans WEDA.`);
                }
                if (pinElapsed >= MAX_PIN_WAIT_MS) {
                    await echouerCourrierDmpEtNotifier(currentItem, queue, isBatch, '🔐 Carte CPS non loguée (code porteur requis) — envoi DMP impossible');
                    return false;
                }
                await sleep(300);
                continue;
            }

            if (st.status === 'loading') {
                afficherBadgeWorker(`☁️ Connexion CPS / envoi DMP en cours : ${currentItem.patientIdentite}`);
                if (elapsed >= MAX_NORMAL_WAIT_MS) {
                    await echouerCourrierDmpEtNotifier(currentItem, queue, isBatch, '⏱️ Délai dépassé sur la connexion CPS / envoi DMP');
                    return false;
                }
                await sleep(300);
                continue;
            }

            if (elapsed >= baseMinWaitMs) {
                finaliserCourrierDmpEtEnchainer(currentItem, queue, isBatch);
                return true;
            }
            await sleep(250);
        }
    }

    function extraireAtcdCourrierPourOrchestrateur(item) {
        if (!item || !item.texte || item.atcdImported || item.isArchiveBlock || estDossierArchiveCollectif(item.patientIdentite)) return [];
        const texte = String(item.texte || '');
        try {
            if (typeof window.AUTO_HH_PARSER_ATCD_COURRIER === 'function') {
                const parsed = window.AUTO_HH_PARSER_ATCD_COURRIER(texte);
                if (parsed && Array.isArray(parsed.items)) return parsed.items;
            }
        } catch (e) {}

        // Secours autonome si Connecteur n'a pas encore exposé AUTO_HH_PARSER_ATCD_COURRIER
        const items = [];
        const lines = texte.replace(/\r\n/g, '\n').split('\n');
        const rx = /^(?:atcd\s*(?:a|à)\s*mettre\s*(?:a|à)\s*jour|nouve(?:l|aux|lle|lles)\s+(?:atcd|ant[ée]c[ée]dents?)(?:\s*(?:a|à)\s*(?:mettre\s*(?:a|à)\s*jour|int[ée]grer|ajouter))?)\s*(?:\(\s*([^)]+)\s*\)|\[\s*([^\]]+)\s*\])\s*[:\-–—]?\s*(.+)$/i;
        for (const rawLine of lines) {
            const clean = rawLine.replace(/^\s*[-*•]+\s*/, '').replace(/\*{1,3}|_{1,2}|`/g, '').replace(/\s*\.?\s*!{2,}\s*$/, '').replace(/\.+\s*$/, '').trim();
            const m = clean.match(rx);
            if (!m) continue;
            const tag = (m[1] || m[2] || '').trim().toUpperCase();
            let body = (m[3] || '').trim();
            if (!body || /^(?:omettre|aucun|ras|n[ée]ant|sans objet)/i.test(body) || /\[(?:AAAA|Intitul[ée]|CHIR\s*\/)/i.test(body)) continue;
            let date = '';
            const mDate = body.match(/^((?:19|20)\d{2}(?:\/\d{2}(?:\/\d{2})?)?|\d{2}\/\d{2}\/(?:19|20)\d{2})\s*[:\-–—]\s*(.+)$/);
            if (mDate) {
                date = mDate[1].trim();
                body = mDate[2].trim();
            }
            let rubrique = 'medicaux';
            if (tag.includes('CHIR')) rubrique = 'chirurgicaux';
            else if (tag.includes('FAM')) rubrique = 'familiaux';
            else if (tag.includes('ALL')) rubrique = 'allergies_med';
            else if (tag.includes('PATHO') || tag.includes('CHRON') || tag.includes('ALD')) rubrique = 'pathologies';
            else if (tag.includes('GYN')) rubrique = 'gyneco';
            else if (tag.includes('OBS')) rubrique = 'obstetrique';
            const nom = (rubrique === 'pathologies' || rubrique === 'familiaux' || !date) ? body : `${date} - ${body}`;
            items.push({
                id: 'atcd_fb_' + (items.length + 1),
                rubrique,
                nom: nom.slice(0, 120),
                date,
                commentaire: '',
                lienFamilial: '',
                gras: rubrique === 'allergies_med',
                cim10: null
            });
        }
        return items;
    }

    function lireJsonSessionStorageOrch(key) {
        try {
            const raw = sessionStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    let isSequentialTickProcessing = false;
    async function runSequentialEngineTick() {
        if (!IS_WEDA || !isWorkerTab() || isSequentialTickProcessing) return;
        isSequentialTickProcessing = true;
        try {
            const queue = getDeferredQueue();
            const batchFlag = sessionStorage.getItem('WEDA_ORCHESTRATEUR_BATCH');
            const isBatch = batchFlag === 'true' || (batchFlag !== 'false' && Boolean(getEngineState()?.running));
            if (isBatch && batchFlag !== 'true') {
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_BATCH', 'true');
            }
            const currentUrlTick = location.href.toLowerCase();

            // -------------------------------------------------------------
            // GESTION DU CHAÎNAGE ATCD COURRIER (ANTECEDENTFORM & RETOUR)
            // -------------------------------------------------------------
            // Cas A : Page AntecedentForm.aspx en cours d'exécution par Connecteur
            if (currentUrlTick.includes('antecedentform.aspx')) {
                const pendingAtcd = lireJsonSessionStorageOrch('WEDA_ORCH_PENDING_ATCD');
                const directJob = GM_getValue('TM_WEDA_DIRECT_IMPORT_JOB', null);
                if (pendingAtcd || (directJob && directJob.route === 'weda_atcd')) {
                    const startedTs = Number((pendingAtcd && pendingAtcd.createdAt) || (directJob && directJob.createdAt) || Date.now());
                    if (Date.now() - startedTs > 45000) {
                        sessionStorage.setItem('WEDA_ORCH_ATCD_DONE', JSON.stringify({
                            itemId: (pendingAtcd && pendingAtcd.itemId) || (directJob && directJob.sourceBatchItemId) || '',
                            patientIdentite: (pendingAtcd && pendingAtcd.patientIdentite) || (directJob && directJob.identite) || '',
                            added: 0,
                            skipped: 0,
                            cim: 0,
                            error: 'Timeout intégration ATCD sur AntecedentForm',
                            isBatch: !!((pendingAtcd && pendingAtcd.isBatch) || (directJob && directJob.sourceIsBatch)),
                            doneAt: Date.now()
                        }));
                        GM_setValue('TM_WEDA_DIRECT_IMPORT_JOB', null);
                        sessionStorage.removeItem('WEDA_DIRECT_IMPORT_ACTIVE');
                        const btnExit = document.getElementById('ContentPlaceHolder1_ButtonExit');
                        if (btnExit) btnExit.click();
                        else { try { window.history.back(); } catch (e) {} }
                    } else {
                        GM_setValue(CLE_WEDA_WORKER_MUTEX, {
                            owner: 'worker_atcd_' + ((pendingAtcd && pendingAtcd.itemId) || 'job'),
                            source: 'Orchestrateur ATCD Courrier',
                            label: 'Intégration ATCD : ' + ((pendingAtcd && pendingAtcd.patientIdentite) || 'Patient'),
                            timestamp: Date.now()
                        });
                        afficherBadgeWorker(`🧬 Intégration des nouveaux ATCD dans WEDA : ${(pendingAtcd && pendingAtcd.patientIdentite) || 'Patient'}...`);
                    }
                    isSequentialTickProcessing = false;
                    return;
                }
            }

            // Cas B : Retour sur PatientViewForm.aspx après intégration ATCD terminée
            const atcdDone = lireJsonSessionStorageOrch('WEDA_ORCH_ATCD_DONE');
            if (atcdDone && currentUrlTick.includes('patientviewform.aspx')) {
                sessionStorage.removeItem('WEDA_ORCH_ATCD_DONE');
                sessionStorage.removeItem('WEDA_ORCH_PENDING_ATCD');
                sessionStorage.removeItem('WEDA_ORCH_ATCD_LAUNCHED');
                sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME');
                sessionStorage.removeItem('WEDA_ORCH_LAST_PATIENT_URL');

                const targetItem = atcdDone.itemId ? queue.find(it => it && (it.id === atcdDone.itemId || ('job_' + it.id) === atcdDone.itemId)) : null;
                if (targetItem) {
                    targetItem.atcdImported = {
                        added: Number(atcdDone.added || 0),
                        skipped: Number(atcdDone.skipped || 0),
                        cim: Number(atcdDone.cim || 0),
                        error: atcdDone.error || null,
                        doneAt: atcdDone.doneAt || Date.now()
                    };
                    targetItem.status = 'termine';
                    targetItem.updatedAt = Date.now();
                    sauvegarderDeferredQueue(queue);
                    diffuserItemRangeSurReseau(targetItem);
                    ajouterAudit(
                        'ATCD_COURRIER_AJOUTES',
                        targetItem,
                        atcdDone.error
                            ? `⚠️ ATCD non intégrés (${atcdDone.error})`
                            : `🧬 +${targetItem.atcdImported.added} ATCD intégré(s), ${targetItem.atcdImported.skipped} déjà présent(s)`
                    );
                }

                if (atcdDone.error) {
                    afficherBadgeWorker(`⚠️ ${atcdDone.patientIdentite} : courrier rangé, ATCD ignorés (${atcdDone.error})`, true);
                } else if (Number(atcdDone.added || 0) > 0) {
                    afficherBadgeWorker(`🧬 ${atcdDone.patientIdentite} : +${atcdDone.added} ATCD intégré(s) !`);
                } else {
                    afficherBadgeWorker(`ℹ️ ${atcdDone.patientIdentite} : ATCD déjà présents dans WEDA`);
                }

                finaliserOuEnchainerWorkerOrch(queue, isBatch || atcdDone.isBatch, `🧬 ${atcdDone.patientIdentite} : ATCD traités !`);
                isSequentialTickProcessing = false;
                return;
            }

            // Cas C : Retour sur PatientViewForm.aspx avec des ATCD courrier en attente d'ouverture de AntecedentForm.aspx
            const pendingAtcdView = lireJsonSessionStorageOrch('WEDA_ORCH_PENDING_ATCD');
            if (pendingAtcdView && Array.isArray(pendingAtcdView.atcdItems) && pendingAtcdView.atcdItems.length > 0 && currentUrlTick.includes('patientviewform.aspx')) {
                const alreadyLaunched = sessionStorage.getItem('WEDA_ORCH_ATCD_LAUNCHED') === pendingAtcdView.itemId;
                if (alreadyLaunched) {
                    if (Date.now() - Number(pendingAtcdView.createdAt || 0) > 15000) {
                        sessionStorage.removeItem('WEDA_ORCH_PENDING_ATCD');
                        sessionStorage.removeItem('WEDA_ORCH_ATCD_LAUNCHED');
                        const resteBatch = queue.some(it => it && it.selectionne !== false && it.status === 'en_attente' && estObservationPasEncoreRangee(it));
                        if ((isBatch || pendingAtcdView.isBatch) && resteBatch) {
                            window.location.href = WEDA_FIND_PATIENT_URL + '#WEDA_QUEUE_WORKER=1&batch=1';
                        } else {
                            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
                            sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
                            GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
                            saveEngineState({ running: false, currentIndex: 1, total: 1 });
                            setTimeout(() => { try { window.close(); } catch (e) {} }, 800);
                        }
                    }
                    isSequentialTickProcessing = false;
                    return;
                }

                sessionStorage.setItem('WEDA_ORCH_ATCD_LAUNCHED', pendingAtcdView.itemId);
                let curPatDk = pendingAtcdView.patDk || '';
                try {
                    const mDk = location.href.match(/[?&]pat_?dk=([^&]+)/i);
                    if (mDk && mDk[1]) curPatDk = decodeURIComponent(mDk[1]);
                } catch (e) {}

                const atcdJob = {
                    id: 'wdi_orch_atcd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    route: 'weda_atcd',
                    titre: 'Import ATCD Courrier',
                    identite: pendingAtcdView.patientIdentite || '',
                    patDk: curPatDk,
                    patientDdn: pendingAtcdView.patientDdn || '',
                    assocUrl: location.href,
                    sourceBatchItemId: pendingAtcdView.itemId,
                    sourceIsBatch: !!pendingAtcdView.isBatch,
                    autoSaveAndReturn: true,
                    atcdPlan: {
                        wipeExisting: false,
                        deduplicateExisting: true,
                        items: pendingAtcdView.atcdItems,
                        modeDeVie: null
                    },
                    status: 'pending',
                    createdAt: Date.now()
                };
                GM_setValue('TM_WEDA_DIRECT_IMPORT_JOB', atcdJob);
                sessionStorage.setItem('WEDA_DIRECT_IMPORT_ACTIVE', atcdJob.id);

                afficherBadgeWorker(`🧬 Ouverture Antécédents (+${pendingAtcdView.atcdItems.length} ATCD) : ${pendingAtcdView.patientIdentite}`);
                let wentAtcd = false;
                try {
                    const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
                    if (typeof w.__doPostBack === 'function') {
                        w.__doPostBack('ctl00$ContentPlaceHolder1$ButtonGotoAntecedent', '');
                        wentAtcd = true;
                    }
                } catch (e) {}
                if (!wentAtcd) {
                    const btnAtcd = document.getElementById('ContentPlaceHolder1_ButtonGotoAntecedent')
                        || document.querySelector('a[id*="ButtonGotoAntecedent"], input[id*="ButtonGotoAntecedent"], a[onclick*="ButtonGotoAntecedent"]');
                    if (btnAtcd) btnAtcd.click();
                }
                isSequentialTickProcessing = false;
                return;
            }

            const savedJobId = sessionStorage.getItem('WEDA_ORCHESTRATEUR_JOB_ID');
            // Identifier l'élément courant (priorité absolue au job ciblé en mode unitaire batch=0)
            let currentItem = (!isBatch && savedJobId)
                ? queue.find(it => (it.id === savedJobId || ('job_' + it.id) === savedJobId) && estObservationPasEncoreRangee(it))
                : null;
            if (!currentItem) {
                currentItem = queue.find(it => it.status === 'en_cours');
            }
            if (!currentItem && savedJobId) {
                // 🛡️ ANTI-BOUCLE CRUCIAL : Ne JAMAIS reprendre un item déjà rangé
                currentItem = queue.find(it => (it.id === savedJobId || ('job_' + it.id) === savedJobId) && estObservationPasEncoreRangee(it));
                if (currentItem) {
                    currentItem.status = 'en_cours';
                    currentItem.updatedAt = Date.now();
                    sauvegarderDeferredQueue(queue);
                } else {
                    // L'ancien job est déjà terminé, on nettoie le sessionStorage
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                }
            }
            if (!currentItem && (isBatch || doitContinuerEnBatchFifo(queue, isBatch))) {
                // Prendre le prochain sélectionné en attente par ordre FIFO, JAMAIS un déjà en erreur ou rangé
                currentItem = selectNextFifoPendingItem(queue, false);
                if (currentItem) {
                    currentItem.status = 'en_cours';
                    delete currentItem.erreurMessage;
                    currentItem.updatedAt = Date.now();
                    sauvegarderDeferredQueue(queue);
                }
            }
            // Si plus aucun élément à traiter
            if (!currentItem) {
                afficherBadgeWorker('🎉 Rangement terminé ! Toutes les observations sélectionnées sont rangées.');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_WORKER');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_BATCH');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                try { GM_deleteValue(CLE_WEDA_FIFO_CONTINUATION); } catch (e) {}
                GM_deleteValue(CLE_WEDA_WORKER_MUTEX);
                saveEngineState({ running: false, currentIndex: 0, total: 0 });
                setTimeout(() => {
                    try { window.close(); } catch(e) {}
                }, 2500);
                isSequentialTickProcessing = false;
                return;
            }
            // Renouveler le mutex pour sécuriser le traitement
            GM_setValue(CLE_WEDA_WORKER_MUTEX, {
                owner: 'worker_' + currentItem.id,
                source: 'Orchestrateur ' + (isBatch ? 'Batch' : 'Unitaire'),
                label: `Rangement : ${currentItem.patientIdentite}`,
                timestamp: Date.now()
            });
            const currentUrl = location.href.toLowerCase();
            // -------------------------------------------------------------
            // ÉTAPE 1 : PAGE DE RECHERCHE PATIENT (FindPatientForm.aspx)
            // -------------------------------------------------------------
            if (currentUrl.includes('findpatientform.aspx')) {
                sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                sessionStorage.removeItem('WEDA_COURRIER_DMP_STAGE');
                sessionStorage.removeItem('WEDA_ORCH_PENDING_ATCD');
                sessionStorage.removeItem('WEDA_ORCH_ATCD_LAUNCHED');
                sessionStorage.removeItem('WEDA_ORCH_ATCD_DONE');
                sessionStorage.removeItem('WEDA_ORCH_LAST_PATIENT_URL');
                afficherBadgeWorker(`🔍 Recherche du patient : ${currentItem.patientIdentite}`);
                const typeSel = Array.from(document.querySelectorAll('select[id*="FindPatientUcForm1"], select')).find(s =>
                    Array.from(s.options || []).some(o => /recherche d'une fiche patient/i.test(o.textContent || ''))
                );
                if (typeSel && !/recherche d'une fiche patient/i.test(typeSel.options[typeSel.selectedIndex]?.textContent || '')) {
                    const opt = Array.from(typeSel.options).find(o => /recherche d'une fiche patient/i.test(o.textContent || ''));
                    if (opt) {
                        typeSel.value = opt.value;
                        typeSel.dispatchEvent(new Event('change', { bubbles: true }));
                        isSequentialTickProcessing = false;
                        return;
                    }
                }

                const searchInput = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_TextBoxRecherche') ||
                                    document.querySelector('input[name*="TextBoxRecherche"]');
                const searchBtn = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_ButtonRecherchePatient') ||
                                  document.querySelector('input[name*="ButtonRecherchePatient"]');

                // Détecter toute saisie humaine directe dans le champ de recherche WEDA
                if (searchInput && !searchInput.dataset.wqHumanListenerAttached) {
                    searchInput.dataset.wqHumanListenerAttached = '1';
                    const markHumanEdit = (ev) => {
                        if (ev && ev.isTrusted) {
                            const activeJobId = sessionStorage.getItem('WEDA_ORCHESTRATEUR_JOB_ID') || currentItem.id;
                            sessionStorage.setItem('WEDA_WORKER_HUMAN_EDIT_ITEM', activeJobId);
                            sessionStorage.setItem('WEDA_WORKER_HUMAN_EDIT_TS', String(Date.now()));
                        }
                    };
                    searchInput.addEventListener('keydown', markHumanEdit);
                    searchInput.addEventListener('input', markHumanEdit);
                }

                const isHumanEditingThisItem = sessionStorage.getItem('WEDA_WORKER_HUMAN_EDIT_ITEM') === currentItem.id;
                if (isHumanEditingThisItem) {
                    const humanEditElapsed = Date.now() - Number(sessionStorage.getItem('WEDA_WORKER_HUMAN_EDIT_TS') || 0);
                    const remSec = Math.max(0, Math.ceil((45000 - humanEditElapsed) / 1000));
                    if (humanEditElapsed > 45000) {
                        passerAuPatientSuivantWorker('⏱️ Délai dépassé après correction manuelle');
                        isSequentialTickProcessing = false;
                        return;
                    }
                    afficherBadgeWorker(`✍️ Saisie manuelle détectée pour ${currentItem.patientIdentite} — ouvrez le dossier ou « Passer au suivant » (${remSec}s)`);
                    isSequentialTickProcessing = false;
                    return;
                }

                const lastSearched = sessionStorage.getItem('WEDA_WORKER_LAST_SEARCH');
                const searchStartTime = Number(sessionStorage.getItem('WEDA_WORKER_SEARCH_TIME') || 0);
                const cleanNomPrenom = extraireNomPrenomPourRecherche(currentItem);
                if (lastSearched !== currentItem.id && searchInput && searchBtn) {
                    searchInput.value = '';
                    await sleep(40);
                    searchInput.value = cleanNomPrenom;
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));
                    sessionStorage.setItem('WEDA_WORKER_LAST_SEARCH', currentItem.id);
                    sessionStorage.setItem('WEDA_WORKER_SEARCH_TIME', String(Date.now()));
                    sessionStorage.removeItem('WEDA_WORKER_FALLBACK_DONE');
                    sessionStorage.removeItem('WEDA_WORKER_HOMONYM_START');
                    await sleep(100);
                    searchBtn.click();
                    isSequentialTickProcessing = false;
                    return;
                }
                // Vérifier que la recherche WEDA est bien terminée (postback ASP.NET achevé + délai réactif 300ms)
                const searchElapsed = Date.now() - searchStartTime;
                let isInPostBack = false;
                try {
                    const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
                    const prm = w.Sys?.WebForms?.PageRequestManager?.getInstance();
                    if (prm && prm.get_isInAsyncPostBack()) isInPostBack = true;
                } catch(e) {}
                if (isInPostBack || searchElapsed < 300) {
                    afficherBadgeWorker(`⏳ Recherche WEDA en cours... (${searchElapsed}ms)`);
                    isSequentialTickProcessing = false;
                    return;
                }
                // Recherche lancée : analyser les résultats dans la grille (si absente -> 0 résultat, ne pas bloquer)
                const gridTable = document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_PatientsGridOld') ||
                                  document.querySelector('#ContentPlaceHolder1_FindPatientUcForm1_PatientsGrid') ||
                                  document.querySelector('table[id*="PatientsGrid"]');
                function isPostItOrAlerteLink(link) {
                    if (!link) return true;
                    const txt = (link.textContent || '').trim().toLowerCase();
                    if (!txt) return true;
                    const href = (link.getAttribute('href') || '').toLowerCase();
                    const onclick = (link.getAttribute('onclick') || '').toLowerCase();
                    const title = (link.getAttribute('title') || '').toLowerCase();
                    const id = (link.id || '').toLowerCase();
                    const className = (link.className || '').toLowerCase();
                    if (id.includes('postit') || id.includes('post-it') || id.includes('note') || id.includes('alerte') || id.includes('memo') || id.includes('salleattente') || id.includes('famille') || id.includes('patientinfo')) return true;
                    if (href.includes('postit') || href.includes('post-it') || href.includes('note') || href.includes('alerte') || href.includes('memo')) return true;
                    if (onclick.includes('postit') || onclick.includes('post-it') || onclick.includes('note') || onclick.includes('alerte') || onclick.includes('memo')) return true;
                    if (title.includes('post-it') || title.includes('postit') || title.includes('note') || title.includes('alerte') || title.includes('mémo') || title.includes('memo')) return true;
                    if (className.includes('postit') || className.includes('post-it') || className.includes('note') || className.includes('alerte')) return true;
                    if (link.querySelector('img[src*="postit"], img[src*="note"], img[title*="Post-it"], img[title*="Note"], img[alt*="Post-it"], img[alt*="Note"]')) return true;
                    return false;
                }
                function normaliserTexteComparaison(str) {
                    if (!str) return '';
                    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
                }
                const nameTokens = getTokensIdentite(cleanNomPrenom);
                const ddnVariants = normaliserDdnVariantes(currentItem.patientDdn || currentItem.ddn || currentItem.birthDate);
                // Récupérer toutes les lignes de la grille (exclure l'en-tête)
                const candidateRows = gridTable
                    ? Array.from(gridTable.querySelectorAll('tr')).filter(tr => {
                        if (tr.querySelector('th') || tr.classList.contains('GridHeader') || tr.classList.contains('grid-header') || tr.classList.contains('grid-pager')) return false;
                        return tr.querySelectorAll('td').length >= 2;
                    })
                    : [];
                let matchedCandidates = [];
                for (let row of candidateRows) {
                    const rowFullTxt = extractWedaGridRowText(row);
                    const rowNorm = normaliserTexteComparaison(rowFullTxt);
                    const rowLinks = Array.from(row.querySelectorAll('a')).filter(l => !isPostItOrAlerteLink(l));
                    if (rowLinks.length === 0) continue;
                    const patientLink = rowLinks.find(l => l.id?.includes('LinkButtonNom') || l.id?.includes('LinkButtonPrenom') || l.id?.includes('NomPrenom') || l.id?.includes('GetNom')) || rowLinks[0];
                    // Vérifier si TOUS les tokens du nom cherché (Nom + Prénom) sont présents dans la ligne
                    const allTokensMatch = nameTokens.length > 0 && nameTokens.every(t => rowNorm.includes(t));
                    if (allTokensMatch) {
                        matchedCandidates.push({ link: patientLink, row, rowText: rowFullTxt });
                    }
                }
                if (matchedCandidates.length > 1 && ddnVariants.length > 0) {
                    const ddnFiltered = matchedCandidates.filter(c => rowMatchesDdnVariantes(c.rowText, ddnVariants));
                    if (ddnFiltered.length > 0) {
                        matchedCandidates = ddnFiltered;
                    }
                }
                if (matchedCandidates.length > 1) {
                    const isSilentAuto = isBatch && GM_getValue('TM_WEDA_BATCH_SILENT_MODE', false) === true;
                    if (isSilentAuto) {
                        passerAuPatientSuivantWorker(`⚠️ Homonymes (${matchedCandidates.length}) : sélection/précision manuelle requise`);
                        isSequentialTickProcessing = false;
                        return;
                    }
                    let homonymStart = Number(sessionStorage.getItem('WEDA_WORKER_HOMONYM_START') || 0);
                    if (!homonymStart) {
                        homonymStart = Date.now();
                        sessionStorage.setItem('WEDA_WORKER_HOMONYM_START', String(homonymStart));
                    }
                    const homonymElapsed = Date.now() - homonymStart;
                    if (homonymElapsed > 25000) {
                        passerAuPatientSuivantWorker(`⏱️ Timeout homonymes (${matchedCandidates.length}) — passage au suivant`);
                        isSequentialTickProcessing = false;
                        return;
                    }
                    matchedCandidates.forEach(c => {
                        if (c.row && c.row.style) {
                            c.row.style.backgroundColor = '#fef3c7';
                            c.row.style.outline = '2px solid #f59e0b';
                        }
                    });
                    const remHomSec = Math.max(0, Math.ceil((25000 - homonymElapsed) / 1000));
                    afficherBadgeWorker(`⚠️ Homonymes (${matchedCandidates.length}) pour ${cleanNomPrenom} : cliquez le bon dossier (${remHomSec}s)`, true);
                    isSequentialTickProcessing = false;
                    return;
                }
                let matchedLink = matchedCandidates.length === 1 ? matchedCandidates[0].link : null;
                // Si un seul résultat dans la grille et que le nom de famille (premier token) est dedans
                if (!matchedLink && candidateRows.length === 1 && nameTokens.length >= 1) {
                    const row = candidateRows[0];
                    const rowNorm = normaliserTexteComparaison(row.textContent || '');
                    if (rowNorm.includes(nameTokens[0])) {
                        const rowLinks = Array.from(row.querySelectorAll('a')).filter(l => !isPostItOrAlerteLink(l));
                        if (rowLinks.length > 0) {
                            matchedLink = rowLinks.find(l => l.id?.includes('LinkButtonNom') || l.id?.includes('LinkButtonPrenom')) || rowLinks[0];
                        }
                    }
                }
                if (matchedLink) {
                    afficherBadgeWorker(`📂 Ouverture du dossier patient : ${cleanNomPrenom}`);
                    sessionStorage.removeItem('WEDA_WORKER_LAST_SEARCH');
                    sessionStorage.removeItem('WEDA_WORKER_SEARCH_TIME');
                    sessionStorage.removeItem('WEDA_WORKER_FALLBACK_DONE');
                    sessionStorage.removeItem('WEDA_WORKER_HOMONYM_START');
                    await sleep(80);
                    matchedLink.click();
                    isSequentialTickProcessing = false;
                    return;
                }
                // Fallbacks successifs si 0 résultat (nom composé avec tirets/double tiret, sans accent, token inversé)
                const fallbackStep = Number(sessionStorage.getItem('WEDA_WORKER_FALLBACK_DONE') || 0);
                if (searchElapsed > 1800 && candidateRows.length === 0 && searchInput && searchBtn) {
                    const fallbackCandidates = [];
                    const noAccentClean = cleanNomPrenom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\-–—']+/g, ' ').replace(/\s+/g, ' ').trim();
                    if (noAccentClean && noAccentClean !== cleanNomPrenom) fallbackCandidates.push(noAccentClean);
                    if (nameTokens.length >= 2) {
                        const sortedTok = [...nameTokens].sort((a, b) => b.length - a.length);
                        if (sortedTok[0] && !fallbackCandidates.includes(sortedTok[0])) fallbackCandidates.push(sortedTok[0]);
                        if (nameTokens[0] && !fallbackCandidates.includes(nameTokens[0])) fallbackCandidates.push(nameTokens[0]);
                        if (nameTokens[1] && !fallbackCandidates.includes(nameTokens[1])) fallbackCandidates.push(nameTokens[1]);
                    } else if (nameTokens.length === 1 && nameTokens[0].length >= 5) {
                        fallbackCandidates.push(nameTokens[0].slice(0, 4));
                    }
                    if (fallbackStep < fallbackCandidates.length) {
                        const nextQuery = fallbackCandidates[fallbackStep];
                        sessionStorage.setItem('WEDA_WORKER_FALLBACK_DONE', String(fallbackStep + 1));
                        sessionStorage.setItem('WEDA_WORKER_SEARCH_TIME', String(Date.now()));
                        afficherBadgeWorker(`🔍 Repli recherche WEDA (${fallbackStep + 1}) : ${nextQuery}...`);
                        searchInput.value = '';
                        await sleep(40);
                        searchInput.value = nextQuery;
                        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                        searchInput.dispatchEvent(new Event('change', { bubbles: true }));
                        await sleep(100);
                        searchBtn.click();
                        isSequentialTickProcessing = false;
                        return;
                    }
                }
                // Si introuvable après 6 secondes (ou erreur d'identité bloquante) : MARQUER EN ERREUR ET ENCHAÎNER SUR LE SUIVANT
                if (searchElapsed > 6000) {
                    passerAuPatientSuivantWorker(`❌ Patient introuvable dans WEDA : ${cleanNomPrenom}`);
                    isSequentialTickProcessing = false;
                    return;
                }
                const remWaitSec = Math.max(0, Math.ceil((6000 - searchElapsed) / 1000));
                afficherBadgeWorker(`🔎 Vérification identité « ${cleanNomPrenom} » (${remWaitSec}s) — tapez pour corriger ou « Passer au suivant »`, candidateRows.length === 0 && searchElapsed > 1500);
            }
            // -------------------------------------------------------------
            // ÉTAPE 2 : DOSSIER PATIENT OUVERT (PatientViewForm.aspx) -> W PUIS OBSERVATION
            // -------------------------------------------------------------
            else if (currentUrl.includes('patientviewform.aspx')) {
                sessionStorage.removeItem('WEDA_WORKER_HUMAN_EDIT_ITEM');
                sessionStorage.removeItem('WEDA_WORKER_HUMAN_EDIT_TS');
                sessionStorage.removeItem('WEDA_WORKER_HOMONYM_START');
                fermerPopupsAlertesInternesSiPresents();
                if (sessionStorage.getItem('WEDA_COURRIER_DMP_STAGE') === 'printed:' + currentItem.id) {
                    activerBypassCpsPourDmp(180000);
                    afficherBadgeWorker(`☁️ Vérification CPS & finalisation DMP : ${currentItem.patientIdentite}`);
                    await attendreVerificationEnvoiDmpEtFinaliser(currentItem, queue, isBatch, 1500);
                    isSequentialTickProcessing = false;
                    return;
                }
                // 🛡️ VÉRIFICATION CRUCIALE ANTI-BOUCLE / TRANSITION BATCH :
                // L'observation vient-elle d'être enregistrée (retour depuis ConsultationForm.aspx) ?
                const isReturningFromSave = sessionStorage.getItem('WEDA_TRANSITION_NEXT_BATCH') === 'true'
                    || Boolean(sessionStorage.getItem('WEDA_ITEM_JUST_SAVED'));
                if (isReturningFromSave) {
                    sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                    sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                    finaliserOuEnchainerWorkerOrch(queue, isBatch, `✅ ${currentItem.patientIdentite} rangé avec succès !`);
                    isSequentialTickProcessing = false;
                    return;
                }
                // Cas spécial : batch ATCD courrier uniquement (sans créer de consultation WEDA)
                if (currentItem.type === 'atcd_only' && Array.isArray(currentItem.atcdItems) && currentItem.atcdItems.length > 0 && !currentItem.atcdImported) {
                    let patDkCur = currentItem.patDk || '';
                    try {
                        const mDk = location.href.match(/[?&]pat_?dk=([^&]+)/i);
                        if (mDk && mDk[1]) patDkCur = decodeURIComponent(mDk[1]);
                    } catch (e) {}
                    sessionStorage.setItem('WEDA_ORCH_PENDING_ATCD', JSON.stringify({
                        itemId: currentItem.id,
                        patientIdentite: currentItem.patientIdentite || '',
                        patientDdn: currentItem.patientDdn || '',
                        patDk: patDkCur,
                        isBatch: true,
                        atcdItems: currentItem.atcdItems,
                        createdAt: Date.now()
                    }));
                    sessionStorage.removeItem('WEDA_ORCH_ATCD_LAUNCHED');
                    sessionStorage.removeItem('WEDA_ORCH_ATCD_DONE');
                    isSequentialTickProcessing = false;
                    return;
                }
                const isCourrierDmp = (currentItem.type === 'courrier_dmp' || (currentItem.source || '').toLowerCase().includes('dmp'));
                // 🛡️ GARDE STRICT ANTI-OUVERTURE EN MASSE : une seule demande d'ouverture par dossier
                if (sessionStorage.getItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING') === 'true') {
                    const elapsed = Date.now() - parseInt(sessionStorage.getItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME') || '0', 10);
                    if (elapsed > 1200) {
                        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME');
                        sessionStorage.removeItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING');
                        window.location.href = isCourrierDmp
                            ? 'https://secure.weda.fr/FolderMedical/CourrierForm.aspx'
                            : 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
                    }
                    isSequentialTickProcessing = false;
                    return;
                }
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING', 'true');
                sessionStorage.setItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME', String(Date.now()));
                sessionStorage.setItem('WEDA_ORCH_LAST_PATIENT_URL', location.href);
                if (isCourrierDmp) {
                    activerBypassCpsPourDmp(180000);
                    afficherBadgeWorker(`📤 Ouverture Courrier DMP : ${currentItem.patientIdentite}`);
                    try {
                        const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
                        if (typeof w.__doPostBack === 'function') {
                            w.__doPostBack('ctl00$ContentPlaceHolder1$MenuNavigate', '0\\7');
                        } else {
                            window.location.href = 'https://secure.weda.fr/FolderMedical/CourrierForm.aspx';
                        }
                    } catch (e) {
                        window.location.href = 'https://secure.weda.fr/FolderMedical/CourrierForm.aspx';
                    }
                    isSequentialTickProcessing = false;
                    return;
                }
                afficherBadgeWorker(`📝 Ouverture consultation : ${currentItem.patientIdentite}`);
                const newConsultBtn = document.querySelector('#ContentPlaceHolder1_MenuNavigate\\:submenu\\:2 > li > a') 
                                   || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="ButtonNouvelleConsultation"]')
                                   || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[id*="NouvelleObservation"]')
                                   || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[href*="ConsultationForm.aspx"]')
                                   || document.querySelector('#ContentPlaceHolder1_MenuNavigate a[onclick*="ConsultationForm.aspx"]')
                                   || document.querySelector('a[id*="ButtonNouvelleConsultation"]')
                                   || document.querySelector('a[id*="NouvelleObservation"]');
                if (newConsultBtn) {
                    try { newConsultBtn.focus(); } catch(e) {}
                    newConsultBtn.click();
                } else {
                    window.location.href = 'https://secure.weda.fr/FolderMedical/ConsultationForm.aspx';
                }
                isSequentialTickProcessing = false;
                return;
            }
            // -------------------------------------------------------------
            // ÉTAPE 3 : CONSULTATION OUVERTE (ConsultationForm.aspx)
            // -------------------------------------------------------------
            else if (currentUrl.includes('consultationform.aspx')) {
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING');
                // 🛡️ GARDE ANTI-BOUCLE CRUCIAL : si l'observation a déjà été sauvegardée
                const isAlreadySaved = sessionStorage.getItem('WEDA_TRANSITION_NEXT_BATCH') === 'true'
                    || Boolean(sessionStorage.getItem('WEDA_ITEM_JUST_SAVED'))
                    || currentItem.status === 'termine';
                if (isAlreadySaved) {
                    console.info('[WEDA WORKER] Consultation déjà enregistrée pour cet item, enchaînement immédiat.');
                    sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                    sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                    finaliserOuEnchainerWorkerOrch(queue, isBatch, `✅ ${currentItem.patientIdentite} rangé avec succès !`);
                    isSequentialTickProcessing = false;
                    return;
                }
                afficherBadgeWorker(`✍️ Insertion de l'observation : ${currentItem.patientIdentite}`);
                // Polling réactif de l'éditeur (toutes les 120ms au lieu de 1000ms fixe)
                await sleep(200);
                for (let waitEd = 0; waitEd < 12; waitEd++) {
                    if (trouverEditeurConsultationHistoireMaladie()) break;
                    await sleep(120);
                }
                let rawText = currentItem.texte || '';
                // 🛡️ BIOLOGIE : N'activer le préfixe biologie QUE si la source est explicitement de la biologie ou un labo
                // JAMAIS pour une observation générale de consultation médicale ni une archive complète !
                const isBioExplicit = !currentItem.isArchiveBlock && (currentItem.type === 'biologie' ||
                                      (currentItem.source && (currentItem.source.toLowerCase().includes('bio') || currentItem.source.toLowerCase().includes('hprim'))) ||
                                      (currentItem.tags && currentItem.tags.includes('Bio'))) &&
                                      !/\b(?:echo|échographie|radiologie|scanner|irm|courrier|extraction\s+pj)\b/i.test(rawText);
                if (isBioExplicit && rawText) {
                    if (!/^[\s\*\_#]*(?:lecture\s+de\s+(?:r[ée]sultats?|bio)|r[ée]sultats?\s+de\s+bio)/i.test(rawText)) {
                        rawText = `**Lecture de résultat de biologie :**\n\n${rawText}`;
                    }
                }
                // 🛡️ RESPECT DE LA MISE EN FORME INITIALE (HTML PRIORITAIRE) :
                // Utiliser le HTML d'origine (Heidi / CareSquad / Cockpit) s'il est fourni pour restituer le gras, puces, paragraphes
                const htmlContent = (currentItem.html && currentItem.html.trim().length > 10) 
                    ? currentItem.html 
                    : formaterTexteEnHtmlRiche(rawText);
                // 1. D'ABORD : Insertion ciblée dans "Histoire de la maladie" (CuteEditor) AVANT tout postback
                const inserted = await insererDansConsultationHistoireMaladie(htmlContent, rawText);
                if (inserted) {
                    forcerSynchronisationCuteEditor();
                    await sleep(120);
                }
                // 2. Renseignement des constantes cliniques détectées (sauf pour une archive multi-patients BIO/SISRA/DEBRIEF/EQUIPE FEY)
                if (!currentItem.isArchiveBlock) {
                    try {
                        const constantes = extraireConstantesCliniquesDepuisTexte(rawText);
                        const nbConstantes = await injecterConstantesDansFormulaireWeda(constantes);
                        if (nbConstantes > 0) {
                            afficherBadgeWorker(`📊 ${nbConstantes} constante(s) renseignée(s) : ${currentItem.patientIdentite}`);
                            await sleep(150);
                        }
                    } catch (errConst) {
                        console.warn('[WEDA WORKER] Erreur injection constantes :', errConst);
                    }
                }
                // 3. Application des étiquettes (tags)
                try {
                    const tagsAAppliquer = extraireEtiquettesDepuisTexte(rawText, currentItem.tags || []);
                    if (tagsAAppliquer.length > 0) {
                        const nbTags = await appliquerEtiquettesDansFormulaireWeda(tagsAAppliquer);
                        if (nbTags > 0) {
                            afficherBadgeWorker(`🏷️ ${nbTags} étiquette(s) appliquée(s) : ${currentItem.patientIdentite}`);
                            await sleep(180);
                        }
                    }
                } catch (errTags) {
                    console.warn('[WEDA WORKER] Erreur application étiquettes :', errTags);
                }
                // 4. Attente impérative de la fin des éventuels postbacks ASP.NET des constantes et étiquettes
                await attendreFinAsyncPostBackWeda(4000);
                // 5. Synchronisation ULTIME et FORCÉE de CuteEditor avant postback de sauvegarde
                forcerSynchronisationCuteEditor();
                await sleep(120);
                if (inserted) {
                    afficherBadgeWorker(`💾 Enregistrement WEDA : ${currentItem.patientIdentite}`);
                    // Détecter les nouveaux antécédents avant de sauvegarder et retourner au dossier patient
                    const atcdCourrierItems = extraireAtcdCourrierPourOrchestrateur(currentItem);
                    if (atcdCourrierItems.length > 0) {
                        let patDkCur = currentItem.patDk || '';
                        try {
                            const mDk = (sessionStorage.getItem('WEDA_ORCH_LAST_PATIENT_URL') || location.href).match(/[?&]pat_?dk=([^&]+)/i);
                            if (mDk && mDk[1]) patDkCur = decodeURIComponent(mDk[1]);
                        } catch (e) {}
                        sessionStorage.setItem('WEDA_ORCH_PENDING_ATCD', JSON.stringify({
                            itemId: currentItem.id,
                            patientIdentite: currentItem.patientIdentite || '',
                            patientDdn: currentItem.patientDdn || '',
                            patDk: patDkCur,
                            isBatch: !!isBatch,
                            atcdItems: atcdCourrierItems,
                            createdAt: Date.now()
                        }));
                        sessionStorage.removeItem('WEDA_ORCH_ATCD_LAUNCHED');
                        sessionStorage.removeItem('WEDA_ORCH_ATCD_DONE');
                    }
                    // Marquer comme terminé et positionner le verrou anti-boucle AVANT le postback qui décharge la page
                    currentItem.status = 'termine';
                    currentItem.updatedAt = Date.now();
                    enregistrerEmpreinteRangeeWeda(currentItem);
                    sauvegarderDeferredQueue(queue);
                    diffuserItemRangeSurReseau(currentItem);
                    sessionStorage.setItem('WEDA_ITEM_JUST_SAVED', currentItem.id);
                    sessionStorage.setItem('WEDA_TRANSITION_NEXT_BATCH', 'true');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                    ajouterAudit('OBSERVATION_RANGEE', currentItem, 'Observation insérée et sauvegardée dans WEDA');
                    // Déclencher ButtonAutoSave en amont si présent pour flusher le brouillon CuteEditor
                    try {
                        const autoSaveBtn = document.querySelector('#ButtonAutoSave');
                        if (autoSaveBtn) autoSaveBtn.click();
                    } catch(e) {}
                    await sleep(120);
                    let clicked = false;
                    // 1. PostBack prioritaire officiel WEDA (Enregistrer et retour au dossier)
                    try {
                        const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
                        if (typeof w.__doPostBack === 'function') {
                            w.__doPostBack('ctl00$ContentPlaceHolder1$EvenementUcForm1$MenuNavigate', '0');
                            clicked = true;
                        }
                    } catch (e) {}
                    // 2. Clic sur le bouton W / MenuNavigate de la consultation
                    if (!clicked) {
                        const menuSave = document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_MenuNavigate > ul > li > a') 
                                      || document.querySelector('a[onclick*="MenuNavigate\',\'0\'"]')
                                      || document.querySelector('#ContentPlaceHolder1_EvenementUcForm1_MenuNavigate a');
                        if (menuSave) {
                            try { menuSave.focus(); } catch(e) {}
                            menuSave.click();
                            clicked = true;
                        }
                    }
                    // 3. Clic bouton Enregistrer
                    if (!clicked) {
                        const saveBtn = document.querySelector('#ButtonSave, #ContentPlaceHolder1_EvenementUcForm1_ButtonSave, input[value="Enregistrer"], input[id*="ButtonSave"], input.buttonheader.valid[value="Enregistrer"], input[type="submit"][value*="Enregistrer"]');
                        if (saveBtn) {
                            try { saveBtn.focus(); } catch(e) {}
                            saveBtn.click();
                            clicked = true;
                        }
                    }
                    // Marquer comme terminé et confirmer les drapeaux
                    currentItem.status = 'termine';
                    currentItem.updatedAt = Date.now();
                    enregistrerEmpreinteRangeeWeda(currentItem);
                    sauvegarderDeferredQueue(queue);
                    diffuserItemRangeSurReseau(currentItem);
                    sessionStorage.setItem('WEDA_ITEM_JUST_SAVED', currentItem.id);
                    sessionStorage.setItem('WEDA_TRANSITION_NEXT_BATCH', 'true');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                    // ✅ CORRECTIF FLASH : nettoyer aussi le job GM si c'était un job Flash
                    try {
                        const flashJobKey = CLE_TRANSFER_PREFIX + currentItem.id;
                        const flashJob = GM_getValue(flashJobKey, null);
                        if (flashJob) {
                            GM_setValue(flashJobKey, { ...flashJob, status: 'done', finishedAt: Date.now() });
                            console.info('[WEDA WORKER] Job Flash marqué terminé dans GM :', currentItem.id);
                        }
                    } catch(e) {}
                    afficherBadgeWorker(atcdCourrierItems.length > 0
                        ? `🧬 ${currentItem.patientIdentite} rangé — ouverture Antécédents (+${atcdCourrierItems.length} ATCD)...`
                        : `✅ ${currentItem.patientIdentite} rangé avec succès !`);
                    await sleep(500);
                    // Si de nouveaux ATCD courrier sont à intégrer, laisser MenuNavigate('0') revenir sur PatientViewForm.aspx
                    if (atcdCourrierItems.length > 0) {
                        const fallbackPatientUrl = sessionStorage.getItem('WEDA_ORCH_LAST_PATIENT_URL');
                        setTimeout(() => {
                            if (location.href.toLowerCase().includes('consultationform.aspx') && fallbackPatientUrl) {
                                window.location.href = fallbackPatientUrl;
                            }
                        }, 4500);
                    } else {
                        finaliserOuEnchainerWorkerOrch(queue, isBatch, `✅ ${currentItem.patientIdentite} rangé avec succès !`);
                    }
                }
            }
            // -------------------------------------------------------------
            // ÉTAPE 3b : COURRIER DMP OUVERT (CourrierForm.aspx)
            // -------------------------------------------------------------
            else if (currentUrl.includes('courrierform.aspx')) {
                activerBypassCpsPourDmp(180000);
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_PATIENT_VIEW_TIME');
                sessionStorage.removeItem('WEDA_ORCHESTRATEUR_CONSULT_OPENING');
                const isAlreadySaved = sessionStorage.getItem('WEDA_TRANSITION_NEXT_BATCH') === 'true'
                    || Boolean(sessionStorage.getItem('WEDA_ITEM_JUST_SAVED'))
                    || currentItem.status === 'termine';
                if (isAlreadySaved) {
                    sessionStorage.removeItem('WEDA_TRANSITION_NEXT_BATCH');
                    sessionStorage.removeItem('WEDA_ITEM_JUST_SAVED');
                    sessionStorage.removeItem('WEDA_COURRIER_DMP_STAGE');
                    sessionStorage.removeItem('WEDA_ORCHESTRATEUR_JOB_ID');
                    finaliserOuEnchainerWorkerOrch(queue, isBatch, `✅ Courrier DMP ${currentItem.patientIdentite} envoyé !`);
                    isSequentialTickProcessing = false;
                    return;
                }

                const stageSaved = 'saved:' + currentItem.id;
                const stagePrinted = 'printed:' + currentItem.id;
                let currentStage = sessionStorage.getItem('WEDA_COURRIER_DMP_STAGE') || '';

                const attendrePdfFermerEtFinaliserDmp = async () => {
                    afficherBadgeWorker(`📄 Validation aperçu PDF & envoi DMP : ${currentItem.patientIdentite}`);
                    let pdfModalSeenAndClosed = false;
                    const tPrintStart = Date.now();
                    while (Date.now() - tPrintStart < 15000) {
                        const btnClose = document.getElementById('ContentPlaceHolder1_ViewPdfDocumentUCForm1_ButtonClose');
                        const panel = document.getElementById('ContentPlaceHolder1_ViewPdfDocumentUCForm1_PanelViewDocument');
                        const prm = getPageRequestManagerWeda();
                        const inPostback = Boolean(prm && typeof prm.get_isInAsyncPostBack === 'function' && prm.get_isInAsyncPostBack());
                        if (btnClose && panel && btnClose.offsetParent !== null && panel.offsetParent !== null && !inPostback) {
                            await sleep(300);
                            btnClose.click();
                            pdfModalSeenAndClosed = true;
                            break;
                        }
                        await sleep(250);
                    }

                    await attendreVerificationEnvoiDmpEtFinaliser(currentItem, queue, isBatch, pdfModalSeenAndClosed ? 1500 : 900);
                };

                // ÉTAPE 3 : Impression déjà déclenchée -> attendre PDF, fermer, attendre DMP et enchaîner
                if (currentStage === stagePrinted) {
                    await attendrePdfFermerEtFinaliserDmp();
                    isSequentialTickProcessing = false;
                    return;
                }

                // ÉTAPE 1 : Collage + Type 11488-4 + Enregistrement (#ButtonSave)
                if (currentStage !== stageSaved) {
                    afficherBadgeWorker(`📤 Collage Courrier DMP : ${currentItem.patientIdentite}`);
                    let frameDoc = null;
                    let iframe = null;
                    for (let waitEd = 0; waitEd < 25; waitEd++) {
                        iframe = document.querySelector('#CE_ContentPlaceHolder1_EditorCourrier_ID_Frame, iframe[id*="EditorCourrier"]');
                        frameDoc = iframe?.contentDocument || iframe?.contentWindow?.document;
                        const frameHref = (frameDoc && frameDoc.location && frameDoc.location.href) || '';
                        if (frameDoc?.body && frameDoc.readyState === 'complete' && frameHref !== 'about:blank') break;
                        await sleep(200);
                    }
                    if (!frameDoc?.body) {
                        isSequentialTickProcessing = false;
                        return;
                    }

                    const titleInp = document.getElementById('TextBoxEvenementTitre');
                    if (titleInp) {
                        titleInp.value = currentItem.titre || 'Compte rendu de consultation — Synthèse patient';
                    }

                    const rawText = currentItem.texte || '';
                    const htmlContent = (currentItem.html && currentItem.html.trim().length > 10)
                        ? currentItem.html
                        : formaterTexteEnHtmlRiche(rawText);

                    const injecterCourrierDansEditeur = () => {
                        const fr = document.querySelector('#CE_ContentPlaceHolder1_EditorCourrier_ID_Frame, iframe[id*="EditorCourrier"]');
                        const fDoc = fr?.contentDocument || fr?.contentWindow?.document;
                        if (fDoc?.body) {
                            fDoc.body.innerHTML = htmlContent;
                            const hiddenTa = document.querySelector('textarea[id*="EditorCourrier"], input[id*="EditorCourrier"][id*="_Data"]');
                            if (hiddenTa) hiddenTa.value = fDoc.body.innerHTML;
                        }
                        forcerSynchronisationCuteEditor();
                    };

                    injecterCourrierDansEditeur();

                    const selType = document.getElementById('ContentPlaceHolder1_DropDownListDocumentTypes');
                    if (selType) {
                        selType.value = '11488-4';
                        selType.dispatchEvent(new Event('change', { bubbles: true }));
                        await attendreFinAsyncPostBackWeda(5000);
                        await sleep(300);
                        fermerAlerteTypeDocModifieWeda();
                        const frAfter = document.querySelector('#CE_ContentPlaceHolder1_EditorCourrier_ID_Frame, iframe[id*="EditorCourrier"]');
                        const fDocAfter = frAfter?.contentDocument || frAfter?.contentWindow?.document;
                        if (fDocAfter?.body && !String(fDocAfter.body.textContent || '').trim()) {
                            injecterCourrierDansEditeur();
                        } else {
                            forcerSynchronisationCuteEditor();
                        }
                    } else {
                        await sleep(300);
                    }

                    afficherBadgeWorker(`💾 Enregistrement courrier avant impression DMP : ${currentItem.patientIdentite}`);
                    sessionStorage.setItem('WEDA_COURRIER_DMP_STAGE', stageSaved);
                    const saveBtn = document.querySelector('#ButtonSave, #ContentPlaceHolder1_ButtonSave, #ContentPlaceHolder1_EvenementUcForm1_ButtonSave, input[id*="ButtonSave"], input[value="Enregistrer"], a[id*="ButtonSave"], button[id*="ButtonSave"]');
                    if (saveBtn) {
                        try { saveBtn.focus(); } catch (e) {}
                        saveBtn.click();
                        await attendreFinAsyncPostBackWeda(6000);
                        await sleep(600);
                        fermerAlerteTypeDocModifieWeda();
                    }
                    currentStage = stageSaved;
                }

                // ÉTAPE 2 : Enregistrement effectué -> Impression du modèle DMP -> Étape 3
                if (currentStage === stageSaved) {
                    fermerAlerteTypeDocModifieWeda();
                    const tMenuWait = Date.now();
                    let menuLinks = [];
                    while (Date.now() - tMenuWait < 4000) {
                        menuLinks = Array.from(document.querySelectorAll('#ContentPlaceHolder1_MenuPrint a, a[onclick*="MenuPrint"], a[href*="MenuPrint"]'));
                        if (menuLinks.length > 0) break;
                        await sleep(150);
                    }

                    afficherBadgeWorker(`🖨️ Impression modèle DMP : ${currentItem.patientIdentite}`);
                    let printLaunched = false;
                    const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;

                    const getLinkSig = (a) => {
                        const txt = (a.textContent || a.title || '').trim();
                        const onclk = a.getAttribute('onclick') || '';
                        const href = a.getAttribute('href') || '';
                        return { txt, rawCall: `${onclk} ${href}` };
                    };

                    let matchLink = menuLinks.find(a => {
                        const s = getLinkSig(a);
                        return s.rawCall.includes('Dhf203634') || /7\.\s*dr\s*fey.*compte\s*rendu/i.test(s.txt);
                    });
                    if (!matchLink) {
                        matchLink = menuLinks.find(a => {
                            const s = getLinkSig(a);
                            return s.rawCall.includes('Dhf333329') || /1\.\s*(?:equipe|dr)\s*fey.*courrier/i.test(s.txt);
                        });
                    }
                    if (!matchLink) {
                        matchLink = menuLinks.find(a => {
                            const s = getLinkSig(a);
                            return s.rawCall.includes('MenuPrint') && /Dhf\d+/i.test(s.rawCall);
                        });
                    }

                    sessionStorage.setItem('WEDA_COURRIER_DMP_STAGE', stagePrinted);

                    if (matchLink) {
                        try { matchLink.focus(); } catch (e) {}
                        try {
                            matchLink.click();
                            printLaunched = true;
                        } catch (e) {}
                    }

                    if (!printLaunched) {
                        for (const argTry of ['\\Dhf203634', '\\Dhf333329']) {
                            try {
                                if (typeof w.__doPostBack === 'function') {
                                    w.__doPostBack('ctl00$ContentPlaceHolder1$MenuPrint', argTry);
                                    printLaunched = true;
                                    break;
                                }
                            } catch (e) {}
                        }
                    }

                    if (!printLaunched) {
                        await echouerCourrierDmpEtNotifier(currentItem, queue, isBatch, '⚠️ Impression modèle DMP introuvable sur CourrierForm.aspx');
                        isSequentialTickProcessing = false;
                        return;
                    }

                    await attendrePdfFermerEtFinaliserDmp();
                }
            }
        } catch (err) {
            console.error('[WEDA WORKER] Erreur dans runSequentialEngineTick :', err);
        } finally {
            isSequentialTickProcessing = false;
        }
    }
    /************************************************************
     * MODAL D'ABSORPTION / IMPORT (BATCH NOTES, BIO, TEXTE)
     ************************************************************/
    function ouvrirModalImportBatch() {
        if (modalElement) modalElement.remove();
        modalElement = document.createElement('div');
        modalElement.id = 'weda-cockpit-import-modal';
        modalElement.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(15, 23, 42, 0.8);
            backdrop-filter: blur(8px);
            z-index: 2147483645;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #f8fafc;
        `;
        modalElement.innerHTML = `
            <div style="background: #1e293b; border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; width: 520px; max-width: 95vw; max-height: 90vh; overflow-y: auto; padding: 20px; box-shadow: 0 20px 40px rgba(0,0,0,0.6); display: flex; flex-direction: column; gap: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: #38bdf8; display: flex; align-items: center; gap: 8px;">
                        <span>📥</span> Importer & Absorber des Observations
                    </h3>
                    <button id="wq-btn-close-import" style="background: transparent; border: none; color: #94a3b8; font-size: 18px; cursor: pointer;">✕</button>
                </div>
                <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.4;">
                    Centralisez dans ce Cockpit vos observations issues des tampons Batch Notes, des Biologies du jour, ou collez directement des observations manuelles.
                </p>
                <!-- Boutons d'absorption automatique -->
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button id="wq-btn-open-full-tab" style="background: linear-gradient(135deg, #1e293b, #0f172a); border: 1px solid rgba(56, 189, 248, 0.4); color: #38bdf8; padding: 10px 14px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                        <span>🖥️ Ouvrir le Dashboard Plein Écran Chrome</span>
                        <span>🔗</span>
                    </button>
                    <button id="wq-btn-absorb-batch-notes" style="background: #0284c7; color: white; border: none; padding: 9px 14px; border-radius: 6px; font-weight: 600; font-size: 12.5px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                        <span>📂 Absorber le tampon Batch Notes Dossier</span>
                        <span id="wq-batch-notes-count" style="background: rgba(255,255,255,0.2); padding: 2px 7px; border-radius: 10px; font-size: 11px;">Scanner</span>
                    </button>
                </div>
                <!-- Zone d'import manuel / texte -->
                <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 4px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 10px;">
                    <label style="font-size: 12px; font-weight: 600; color: #cbd5e1;">Ou coller une consigne / observation :</label>
                    <input type="text" id="wq-import-patient" placeholder="Identité patient (optionnel si présent dans le texte collé)" style="background: #0f172a; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; padding: 7px 10px; color: #ffffff; font-size: 12px;">
                    <textarea id="wq-import-texte" placeholder="Collez ici du texte unitaire ou un résultat batch multi-patients (Bio, Courriers, etc.)..." style="background: #0f172a; border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; padding: 8px 10px; color: #ffffff; font-size: 12px; min-height: 90px; resize: vertical;"></textarea>
                    <button id="wq-btn-import-manual" style="background: #3b82f6; color: white; border: none; padding: 8px; border-radius: 6px; font-weight: 600; font-size: 12px; cursor: pointer; margin-top: 4px;">
                        ➕ Analyser & Ajouter au Cockpit
                    </button>
                </div>
                <div id="wq-import-status" style="font-size: 11.5px; color: #38bdf8; min-height: 16px;"></div>
            </div>
        `;
        document.body.appendChild(modalElement);
        const btnClose = modalElement.querySelector('#wq-btn-close-import');
        if (btnClose) btnClose.onclick = () => { modalElement.remove(); modalElement = null; };
        const btnOpenFull = modalElement.querySelector('#wq-btn-open-full-tab');
        if (btnOpenFull) {
            btnOpenFull.onclick = () => {
                if (window.PontsHub && typeof window.PontsHub.openCockpitTab === 'function') window.PontsHub.openCockpitTab();
                else window.open('http://localhost:8000/cockpit.html', '_blank');
            };
        }
        // Absorption Batch Notes
        const btnAbsorbBatch = modalElement.querySelector('#wq-btn-absorb-batch-notes');
        const countBatchEl = modalElement.querySelector('#wq-batch-notes-count');
        const statusEl = modalElement.querySelector('#wq-import-status');
        if (btnAbsorbBatch) {
            btnAbsorbBatch.onclick = () => {
                let candidates = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('TM_WEDA_QUEUE_')) {
                        try {
                            const parsed = JSON.parse(localStorage.getItem(k));
                            if (parsed && Array.isArray(parsed.items)) candidates.push(...parsed.items);
                        } catch(e) {}
                    }
                }
                try {
                    if (typeof GM_listValues === 'function') {
                        const keys = GM_listValues();
                        keys.forEach(k => {
                            if (k && k.startsWith('TM_WEDA_QUEUE_')) {
                                try {
                                    const parsed = GM_getValue(k);
                                    if (parsed && Array.isArray(parsed.items)) candidates.push(...parsed.items);
                                } catch(e) {}
                            }
                        });
                    }
                } catch(e) {}
                if (candidates.length === 0) {
                    statusEl.textContent = 'Aucun élément trouvé dans le tampon Batch Notes local.';
                    return;
                }
                const currentQueue = getDeferredQueue();
                let imported = 0;
                candidates.forEach(cand => {
                    const patientNom = cand.searchName || cand.nom || '';
                    const texte = cand.noteDossier || cand.text || '';
                    if (!patientNom && !texte) return;
                    const dejaPresent = currentQueue.some(q => q.patientIdentite === patientNom && q.texte === texte);
                    if (!dejaPresent) {
                        const lower = texte.toLowerCase();
                        const isBio = lower.includes('biologie') || lower.includes('hprim');
                        const isCourrier = lower.includes('courrier') || lower.includes('compte rendu');
                        const src = isBio ? 'Batch Bio' : (isCourrier ? 'Batch Courrier' : 'Batch Notes');
                        const tag = isBio ? 'Bio' : (isCourrier ? 'Courrier' : 'Batch');
                        currentQueue.unshift({
                            id: 'batch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                            source: src,
                            type: isBio ? 'biologie' : (isCourrier ? 'courrier' : 'consultation'),
                            patientNom: patientNom,
                            patientPrenom: cand.prenom || '',
                            patientIdentite: patientNom,
                            patientDdn: cand.birthDate || '',
                            patDk: null,
                            texte: texte,
                            html: formaterTexteEnHtmlRiche(texte),
                            tags: [tag],
                            selectionne: true,
                            status: 'en_attente',
                            createdAt: cand.createdAt || Date.now(),
                            updatedAt: Date.now()
                        });
                        imported++;
                    }
                });
                sauvegarderDeferredQueue(currentQueue);
                statusEl.textContent = `✅ ${imported} observation(s) importée(s) avec succès !`;
                countBatchEl.textContent = `${imported} importées`;
                actualiserWidgetVisuel();
            };
        }
        // Ajout manuel ou collage batch multi-patients
        const btnManual = modalElement.querySelector('#wq-btn-import-manual');
        if (btnManual) {
            btnManual.onclick = () => {
                const patInput = modalElement.querySelector('#wq-import-patient');
                const textInput = modalElement.querySelector('#wq-import-texte');
                const patient = (patInput.value || '').trim();
                const texte = (textInput.value || '').trim();
                if (!patient && !texte) {
                    alert('Veuillez renseigner au moins une identité ou un texte.');
                    return;
                }
                const currentQueue = getDeferredQueue();
                // 1. Détection et parsing de tableau Markdown (| ... | ... |)
                const lines = texte.split(/\r?\n/).filter(l => l.trim().startsWith('|') && l.trim().endsWith('|'));
                if (lines.length >= 2 && lines.some(l => l.includes('---'))) {
                    let ajoutes = 0;
                    lines.forEach(line => {
                        if (line.includes('---') || /(?:Priorité|Validation|Conduite|Intitulé|Type d'examen)/i.test(line)) return;
                        const cells = line.split('|').map(c => c.trim()).filter(Boolean);
                        if (cells.length < 2) return;
                        // Recherche de l'identité dans les 2 premières cellules
                        const cellId = cells[0].length > 4 && !cells[0].includes('URGENT') && !cells[0].includes('ROUTINE') ? cells[0] : (cells[1] || '');
                        const mDdn = cellId.match(/(\d{2}\/\d{2}\/\d{4})/);
                        const cleanNom = cleanPatientSearchName(cellId);
                        // Recherche de la consigne / note dans les cellules suivantes
                        const noteCells = cells.slice(1).filter(c => c !== cellId && c.length > 5);
                        const noteTexte = noteCells.join('\n\n') || cellId;
                        if (cleanNom && cleanNom.length >= 2) {
                            const lower = noteTexte.toLowerCase();
                            const isBio = lower.includes('bio') || lower.includes('hprim') || lower.includes('prélèvement');
                            const isCourrier = lower.includes('courrier') || lower.includes('compte rendu') || lower.includes('radio') || lower.includes('écho');
                            currentQueue.unshift({
                                id: 'batch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                                source: isBio ? 'Batch Bio' : (isCourrier ? 'Batch Courrier' : 'Batch Notes'),
                                type: isBio ? 'biologie' : (isCourrier ? 'courrier' : 'consultation'),
                                patientNom: cleanNom.split(/\s+/)[0] || '',
                                patientPrenom: cleanNom.split(/\s+/).slice(1).join(' ') || '',
                                patientIdentite: cleanNom,
                                patientDdn: mDdn ? mDdn[1] : '',
                                patDk: null,
                                texte: noteTexte,
                                html: formaterTexteEnHtmlRiche(noteTexte),
                                tags: [isBio ? 'Bio' : (isCourrier ? 'Courrier' : 'Batch')],
                                selectionne: true,
                                status: 'en_attente',
                                createdAt: Date.now(),
                                updatedAt: Date.now()
                            });
                            ajoutes++;
                        }
                    });
                    if (ajoutes > 0) {
                        sauvegarderDeferredQueue(currentQueue);
                        statusEl.textContent = `✅ ${ajoutes} observation(s) importée(s) depuis le tableau Markdown !`;
                        patInput.value = '';
                        textInput.value = '';
                        actualiserWidgetVisuel();
                        return;
                    }
                }
                // 2. Découpage par blocs de consignes (Support universel : gras, markdown, séparateurs, Batch Bio, Supervision, Courriers)
                const hasBatchMarkers = /(?:Identit[ée]|Patient|Note\s*dossier|D[ée]but\s+de\s+la\s+consigne|BATCH\s+BIO)/i.test(texte);
                if (hasBatchMarkers) {
                    const usesIdentite = /(?:^|\r?\n)\s*(?:#{1,6}\s*)?(?:\*{1,2}|_{1,2})?Identit[ée]/i.test(texte);
                    const headerKw = usesIdentite
                        ? '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?)'
                        : '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?|(?:Patient|R[ée]sident)s?)';
                    const delimRegex = new RegExp(
                        '(?:^|\\r?\\n)\\s*(?:' +
                        '!{3,}(?:\\s*\\r?\\n\\s*(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:?\\s*)?' +
                        '|' +
                        '(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*(?=\\r?\\n|$)' +
                        '|' +
                        '(?:[-*_—–]{3,}\\s*\\r?\\n\\s*)?(?:#{1,6}\\s*)?(?:\\*{1,2}|_{1,2})?' + headerKw + '\\s*(?::\\s*)?(?:\\*{1,2}|_{1,2})?\\s*:\\s*' +
                        ')',
                        'gi'
                    );
                    let cleanRaw = texte
                        .replace(/D[ée]but\s+de\s+la\s+consigne\s*:[^\n\r]*/gi, '')
                        .replace(/Fin\s+de\s+la\s+consigne\.?!*/gi, '')
                        .trim();
                    const normalized = cleanRaw.replace(delimRegex, '\n###TM_BATCH_SPLIT###\n');
                    const blocks = normalized.split('###TM_BATCH_SPLIT###').filter(b => b.trim().length > 0);
                    let ajoutes = 0;
                    blocks.forEach(rawB => {
                        const b = rawB.replace(/^(?:[-*_—–\s]{3,}\r?\n)+/, '').replace(/(?:\r?\n[-*_—–\s]{3,})+$/, '').trim();
                        if (!b) return;
                        const lines = b.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
                        if (lines.length === 0) return;
                        const firstLine = lines[0];
                        if (/dossiers\s+trait[ée]s|ranger\s+les\s+notes|consigne|batch\s+(?:supervision|bio|courrier|sms)|ouverture\s+caresquad|envoyer\s+sms/i.test(firstLine)) {
                            return;
                        }
                        // Nom du patient
                        let rawNom = firstLine.replace(/^[\s*_#:\-]+/, '').split(/(?:\bNote\s*dossier\b|\bMessage\b|(?:,|\s+)\s*n[ée](?:\s*\(\s*e\s*\)|e)?\s+le\b|\()/i)[0].trim();
                        rawNom = rawNom.replace(/[\*\_#]/g, '').trim();
                        const nomPropre = cleanPatientSearchName(rawNom || patient);
                        // Date de naissance
                        const mDdn = b.match(/\b(?:n[ée][e]?\s*le|ddn\s*:?)\s*([0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{2,4})/i);
                        const ddnTrouve = mDdn ? mDdn[1].trim() : '';
                        // Note dossier
                        let texteNote = '';
                        const mNote = b.match(/(?:\*{1,2})?Note\s*(?:de\s+)?dossier(?:\*{1,2})?\s*:(?:\*{1,2})?\s*([\s\S]*?)(?=(?:\*{1,2})?(?:Message|SMS|Mail|Email)\b|!{3}|\*{3}|$)/i);
                        if (mNote && mNote[1].trim()) {
                            texteNote = mNote[1].trim();
                        } else {
                            texteNote = lines.slice(1).join('\n').trim() || b.trim();
                        }
                        texteNote = texteNote.replace(/(?:\*{1,2})?(?:Message(?:\s*(?:SMS|Mail|Email|\/\s*Mail))?|SMS|Mail|Email)(?:\*{1,2})?\s*:[\s\S]*/i, '').trim();
                        texteNote = texteNote.replace(/!{3,}|\*{3,}/g, '').trim();
                        if (nomPropre && texteNote) {
                            const lower = (texteNote + ' ' + texte).toLowerCase();
                            const isBio = lower.includes('biologie') || lower.includes('hprim') || lower.includes('prélèvement') || lower.includes('batch bio') || lower.includes('prise de sang');
                            const isCourrier = !isBio && (lower.includes('courrier') || lower.includes('spécialiste') || lower.includes('compte rendu') || lower.includes('radio') || lower.includes('irm') || lower.includes('scanner') || lower.includes('écho'));
                            const src = isBio ? 'Batch Bio' : (isCourrier ? 'Batch Courrier' : 'Batch Notes');
                            const tag = isBio ? 'Bio' : (isCourrier ? 'Courrier' : 'Batch');
                            if (isBio && !/^[\s\*\_#]*(?:lecture\s+de\s+(?:r[ée]sultats?|bio)|r[ée]sultats?\s+de\s+bio)/i.test(texteNote)) {
                                texteNote = `**Lecture de résultat de biologie :**\n\n${texteNote}`;
                            }
                            const parts = nomPropre.split(/\s+/);
                            currentQueue.unshift({
                                id: 'batch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                                source: src,
                                type: isBio ? 'biologie' : (isCourrier ? 'courrier' : 'consultation'),
                                patientNom: parts[0] || '',
                                patientPrenom: parts.slice(1).join(' ') || '',
                                patientIdentite: nomPropre,
                                patientDdn: ddnTrouve,
                                patDk: null,
                                texte: texteNote,
                                html: formaterTexteEnHtmlRiche(texteNote),
                                tags: [tag],
                                selectionne: true,
                                status: 'en_attente',
                                createdAt: Date.now(),
                                updatedAt: Date.now()
                            });
                            ajoutes++;
                        }
                    });
                    if (ajoutes > 0) {
                        sauvegarderDeferredQueue(currentQueue);
                        statusEl.textContent = `✅ ${ajoutes} observation(s) multi-patients détectée(s) et ajoutée(s) !`;
                        patInput.value = '';
                        textInput.value = '';
                        actualiserWidgetVisuel();
                        return;
                    }
                }
                // Cas unitaire normal
                currentQueue.unshift({
                    id: 'man_' + Date.now(),
                    source: 'Manuel',
                    patientNom: patient,
                    patientPrenom: '',
                    patientIdentite: patient || 'Patient non renseigné',
                    patDk: null,
                    texte: texte,
                    html: formaterTexteEnHtmlRiche(texte),
                    tags: ['Manuel'],
                    selectionne: true,
                    status: 'en_attente',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                sauvegarderDeferredQueue(currentQueue);
                statusEl.textContent = `✅ Observation pour "${patient || 'Patient'}" ajoutée !`;
                patInput.value = '';
                textInput.value = '';
                actualiserWidgetVisuel();
            };
        }
    }
    /************************************************************
     * INTERFACE UTILISATEUR COCKPIT (DÉPLAÇABLE & RÉDUCTIBLE)
     ************************************************************/
    let widgetElement = null;
    let modalElement = null;
    let lastWidgetSignature = '';
    const STORAGE_KEY_POS = 'TM_WEDA_COCKPIT_POS_V2';
    const STORAGE_KEY_MIN = 'TM_WEDA_COCKPIT_MIN_V2';
    function getEstReduit() {
        if (IS_HEIDI) {
            try {
                // Sur Heidi : mode RÉDUIT par défaut systématique
                const exp = sessionStorage.getItem('TM_HEIDI_ORCH_EXPANDED');
                return exp !== 'true';
            } catch (e) {
                return true;
            }
        }
        try {
            const v = localStorage.getItem(STORAGE_KEY_MIN);
            return v === null ? true : (v === 'true');
        } catch (e) {
            return true;
        }
    }
    function setEstReduit(reduit) {
        if (IS_HEIDI) {
            try {
                sessionStorage.setItem('TM_HEIDI_ORCH_EXPANDED', String(!reduit));
            } catch (e) {}
        } else {
            try {
                localStorage.setItem(STORAGE_KEY_MIN, String(reduit));
            } catch (e) {}
        }
        lastWidgetSignature = ''; // Invalider le cache pour actualisation immédiate
    }
    function getSavedPosition() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY_POS);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }
    function savePosition(left, top) {
        try {
            localStorage.setItem(STORAGE_KEY_POS, JSON.stringify({ left, top }));
        } catch (e) {}
    }
    function creerStylesWidget() {
        if (document.getElementById('weda-cockpit-styles')) return;
        const style = document.createElement('style');
        style.id = 'weda-cockpit-styles';
        style.textContent = `
            #weda-cockpit-widget {
                position: fixed;
                z-index: 2147483640;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                font-size: 12px;
                color: #f8fafc;
                background: rgba(15, 23, 42, 0.95);
                backdrop-filter: blur(14px);
                border: 1px solid rgba(255, 255, 255, 0.16);
                box-shadow: 0 16px 36px -4px rgba(0, 0, 0, 0.6), 0 4px 12px -2px rgba(0, 0, 0, 0.4);
                user-select: none;
                transition: opacity 0.25s ease, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
            }
            /* --- MODE RÉDUIT (PASTILLE) --- */
            #weda-cockpit-widget.wq-minimized {
                border-radius: 9999px;
                padding: 7px 15px;
                cursor: grab;
                display: inline-flex;
                align-items: center;
                gap: 9px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
            }
            #weda-cockpit-widget.wq-minimized:active { cursor: grabbing; }
            #weda-cockpit-widget.wq-minimized .wq-panel-body,
            #weda-cockpit-widget.wq-minimized .wq-panel-footer,
            #weda-cockpit-widget.wq-minimized .wq-header-full {
                display: none !important;
            }
            #weda-cockpit-widget.wq-minimized .wq-pill-content {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                white-space: nowrap;
            }
            /* --- MODE ÉTENDU --- */
            #weda-cockpit-widget:not(.wq-minimized) {
                width: 380px;
                max-width: calc(100vw - 30px);
                border-radius: 14px;
                overflow: hidden;
            }
            #weda-cockpit-widget:not(.wq-minimized) .wq-pill-content {
                display: none !important;
            }
            .wq-header-full {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 10px 14px;
                background: rgba(30, 41, 59, 0.9);
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                cursor: grab;
                font-weight: 700;
            }
            .wq-header-full:active { cursor: grabbing; }
            .wq-header-title {
                display: flex;
                align-items: center;
                gap: 7px;
                color: #e2e8f0;
                font-size: 12.5px;
            }
            .wq-header-actions { display: flex; align-items: center; gap: 4px; }
            .wq-btn-icon {
                background: transparent;
                border: none;
                color: #94a3b8;
                cursor: pointer;
                font-size: 13px;
                padding: 3px 6px;
                border-radius: 4px;
                line-height: 1;
                transition: background 0.15s, color 0.15s;
            }
            .wq-btn-icon:hover {
                color: #ffffff;
                background: rgba(255, 255, 255, 0.14);
            }
            .wq-panel-body {
                padding: 12px 14px;
                max-height: 380px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .wq-toolbar-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding-bottom: 6px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.06);
            }
            .wq-toolbar-left {
                display: flex;
                align-items: center;
                gap: 6px;
                font-size: 11px;
                color: #94a3b8;
                cursor: pointer;
            }
            .wq-btn-primary {
                background: linear-gradient(135deg, #059669, #10b981);
                color: #ffffff;
                border: none;
                padding: 5px 12px;
                border-radius: 6px;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                box-shadow: 0 2px 6px rgba(5, 150, 105, 0.4);
                transition: filter 0.15s, transform 0.15s;
            }
            .wq-btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
            .wq-btn-primary:active { transform: translateY(0); }
            .wq-btn-secondary {
                background: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(255, 255, 255, 0.15);
                color: #e2e8f0;
                padding: 4px 9px;
                border-radius: 5px;
                font-size: 11px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.15s;
            }
            .wq-btn-secondary:hover { background: rgba(255, 255, 255, 0.18); color: #ffffff; }
            .wq-btn-danger-xs {
                background: transparent;
                border: 1px solid rgba(239, 68, 68, 0.4);
                color: #f87171;
                padding: 3px 7px;
                border-radius: 5px;
                font-size: 10px;
                cursor: pointer;
                transition: all 0.15s;
            }
            .wq-btn-danger-xs:hover { background: rgba(239, 68, 68, 0.2); color: #ffffff; }
            .wq-item-card {
                display: flex;
                flex-direction: column;
                align-items: stretch;
                background: rgba(30, 41, 59, 0.6);
                border: 1px solid rgba(255, 255, 255, 0.07);
                padding: 7px 10px;
                border-radius: 8px;
                gap: 6px;
                transition: background 0.15s, border-color 0.15s;
            }
            .wq-item-card:hover {
                background: rgba(30, 41, 59, 0.85);
                border-color: rgba(255, 255, 255, 0.15);
            }
            .wq-card-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                width: 100%;
            }
            .wq-item-preview {
                font-size: 11px;
                color: #cbd5e1;
                background: rgba(15, 23, 42, 0.6);
                border-left: 3px solid #0284c7;
                padding: 4px 8px;
                border-radius: 4px;
                line-height: 1.35;
                max-height: 48px;
                overflow: hidden;
                text-overflow: ellipsis;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
                cursor: pointer;
                transition: background 0.15s, border-color 0.15s;
            }
            .wq-item-preview:hover {
                background: rgba(15, 23, 42, 0.9);
                border-color: #38bdf8;
                color: #f1f5f9;
            }
            .wq-item-left {
                display: flex;
                align-items: center;
                gap: 8px;
                overflow: hidden;
                flex: 1;
            }
            .wq-checkbox {
                cursor: pointer;
                accent-color: #10b981;
                width: 14px;
                height: 14px;
            }
            .wq-patient-info {
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            .wq-patient-nom {
                font-weight: 700;
                color: #f1f5f9;
                font-size: 12px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .wq-patient-sub {
                font-size: 10px;
                color: #94a3b8;
                display: flex;
                align-items: center;
                gap: 5px;
            }
            .wq-tag-badge {
                font-size: 9px;
                font-weight: 700;
                padding: 1px 5px;
                border-radius: 4px;
                text-transform: uppercase;
            }
            .wq-tag-heidi { background: #6366f1; color: white; }
            .wq-tag-bio { background: #06b6d4; color: white; }
            .wq-tag-courrier { background: #8b5cf6; color: white; }
            .wq-tag-batch { background: #f59e0b; color: white; }
            .wq-actions-item {
                display: flex;
                align-items: center;
                gap: 4px;
                flex-shrink: 0;
            }
            .wq-btn-action {
                background: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(255, 255, 255, 0.08);
                color: #cbd5e1;
                cursor: pointer;
                font-size: 11px;
                padding: 3px 6px;
                border-radius: 5px;
                line-height: 1;
                transition: all 0.15s;
            }
            .wq-btn-action:hover { background: rgba(255, 255, 255, 0.2); color: #ffffff; }
            .wq-pulse {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #38bdf8;
                box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.7);
                animation: wq-pulse-anim 1.5s infinite;
                flex-shrink: 0;
            }
            .wq-pulse-amber {
                background: #fbbf24;
                box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.7);
                animation: wq-pulse-anim 1.5s infinite;
            }
            .wq-pulse-green {
                background: #34d399;
                box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7);
                animation: wq-pulse-anim 1.5s infinite;
            }
            @keyframes wq-pulse-anim {
                0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.7); }
                70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(56, 189, 248, 0); }
                100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
            }
            .wq-panel-footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 7px 14px;
                background: rgba(15, 23, 42, 0.85);
                border-top: 1px solid rgba(255, 255, 255, 0.08);
            }
            .wq-footer-link {
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.15);
                color: #94a3b8;
                border-radius: 4px;
                font-size: 10px;
                padding: 3px 8px;
                cursor: pointer;
            }
            .wq-footer-link:hover { color: #f87171; border-color: #f87171; }
            /* --- MODALE D'ÉDITION D'IDENTITÉ --- */
            #weda-cockpit-modal {
                position: fixed;
                top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(0, 0, 0, 0.65);
                backdrop-filter: blur(4px);
                z-index: 2147483647;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .wq-modal-card {
                background: #1e293b;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 12px;
                width: 360px;
                box-shadow: 0 20px 40px rgba(0,0,0,0.5);
                padding: 16px;
                color: #f8fafc;
            }
            .wq-modal-title { font-size: 14px; font-weight: 700; margin-bottom: 12px; display: flex; align-items: center; gap: 6px; }
            .wq-modal-field { margin-bottom: 10px; }
            .wq-modal-label { display: block; font-size: 11px; color: #94a3b8; margin-bottom: 4px; }
            .wq-modal-input {
                width: 100%; box-sizing: border-box; background: #0f172a; border: 1px solid rgba(255, 255, 255, 0.15);
                border-radius: 6px; padding: 6px 10px; color: #ffffff; font-size: 12px; outline: none;
            }
            .wq-modal-input:focus { border-color: #38bdf8; }
            .wq-modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
            .wq-btn-cancel { background: transparent; border: 1px solid #64748b; color: #cbd5e1; padding: 5px 12px; border-radius: 6px; cursor: pointer; }
            .wq-btn-save { background: #0284c7; border: none; color: #ffffff; padding: 5px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; }
            /* --- MODALE DE VISUALISATION DU CONTENU DE L'OBSERVATION --- */
            #weda-cockpit-obs-modal {
                position: fixed;
                top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(0, 0, 0, 0.72);
                backdrop-filter: blur(5px);
                z-index: 2147483647;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .wq-obs-modal-card {
                background: #1e293b;
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 12px;
                width: 620px;
                max-width: 95vw;
                max-height: 86vh;
                display: flex;
                flex-direction: column;
                box-shadow: 0 24px 48px rgba(0,0,0,0.6);
                color: #f8fafc;
                overflow: hidden;
            }
            .wq-obs-modal-header {
                padding: 12px 16px;
                background: rgba(15, 23, 42, 0.9);
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .wq-obs-modal-body {
                padding: 14px 16px;
                overflow-y: auto;
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .wq-obs-content-view {
                background: #0f172a;
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 8px;
                padding: 12px 14px;
                font-size: 12.5px;
                line-height: 1.55;
                color: #e2e8f0;
                max-height: 52vh;
                overflow-y: auto;
                word-break: break-word;
            }
            .wq-obs-content-view p { margin: 0 0 6px 0; }
            .wq-obs-content-view p:last-child { margin-bottom: 0; }
            .wq-obs-content-view strong, .wq-obs-content-view b { color: #38bdf8; font-weight: 700; }
            .wq-obs-content-view ul, .wq-obs-content-view ol { margin: 4px 0 6px 18px; padding: 0; }
            .wq-obs-content-view li { margin-bottom: 3px; }
            .wq-obs-content-edit {
                width: 100%;
                box-sizing: border-box;
                background: #0f172a;
                border: 1px solid rgba(255, 255, 255, 0.15);
                border-radius: 8px;
                padding: 10px;
                color: #ffffff;
                font-size: 12px;
                font-family: inherit;
                line-height: 1.45;
                resize: vertical;
                min-height: 180px;
                max-height: 52vh;
                outline: none;
            }
            .wq-obs-content-edit:focus { border-color: #38bdf8; }
            .wq-obs-modal-footer {
                padding: 10px 16px;
                background: rgba(15, 23, 42, 0.9);
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
            }
        `;
        document.head.appendChild(style);
    }
    /************************************************************
     * DRAG & DROP
     ************************************************************/
    function attacherDragAndDrop(el) {
        if (el.dataset.dragAttached === 'true') return;
        el.dataset.dragAttached = 'true';
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;
        let isDragging = false;
        let hasMoved = false;
        const handleMouseDown = (e) => {
            if (e.target.closest('button') || e.target.closest('input')) return;
            if (!el.classList.contains('wq-minimized') && !e.target.closest('.wq-header-full')) return;
            e.preventDefault();
            startX = e.clientX;
            startY = e.clientY;
            const rect = el.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            isDragging = true;
            hasMoved = false;
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        };
        const handleMouseMove = (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved = true;
            let newLeft = initialLeft + dx;
            let newTop = initialTop + dy;
            const maxLeft = window.innerWidth - el.offsetWidth - 8;
            const maxTop = window.innerHeight - el.offsetHeight - 8;
            newLeft = Math.max(8, Math.min(newLeft, maxLeft));
            newTop = Math.max(8, Math.min(newTop, maxTop));
            el.style.left = newLeft + 'px';
            el.style.top = newTop + 'px';
            el.style.right = 'auto';
            el.style.bottom = 'auto';
        };
        const handleMouseUp = () => {
            if (!isDragging) return;
            isDragging = false;
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            if (hasMoved) {
                const rect = el.getBoundingClientRect();
                savePosition(rect.left, rect.top);
            } else {
                const reduit = getEstReduit();
                setEstReduit(!reduit);
                actualiserWidgetVisuel();
            }
        };
        el.addEventListener('mousedown', handleMouseDown);
    }
    function appliquerPositionInitiale(el) {
        const pos = getSavedPosition();
        if (pos && typeof pos.left === 'number' && typeof pos.top === 'number') {
            const maxLeft = Math.max(8, window.innerWidth - (el.offsetWidth || 360) - 8);
            const maxTop = Math.max(8, window.innerHeight - (el.offsetHeight || 60) - 8);
            el.style.left = Math.max(8, Math.min(pos.left, maxLeft)) + 'px';
            el.style.top = Math.max(8, Math.min(pos.top, maxTop)) + 'px';
            el.style.right = 'auto';
            el.style.bottom = 'auto';
        } else {
            el.style.bottom = '20px';
            el.style.right = '20px';
            el.style.left = 'auto';
            el.style.top = 'auto';
        }
    }
    /************************************************************
     * MODALE D'ÉDITION MANUELLE DE L'IDENTITÉ
     ************************************************************/
    function ouvrirModalEditionObservation(itemId, initialMode = 'edit') {
        const queue = getDeferredQueue();
        const item = queue.find(it => it.id === itemId);
        if (!item) return;
        if (modalElement) modalElement.remove();
        const oldObsModal = document.getElementById('weda-cockpit-obs-modal');
        if (oldObsModal) oldObsModal.remove();
        const identiteActuelle = item.patientIdentite || [item.patientNom, item.patientPrenom].filter(Boolean).join(' ') || '';
        const sourceLabel = item.source || 'Heidi';
        const timeStr = item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        let contenuHtml = item.html || '';
        if (!contenuHtml && item.texte) {
            contenuHtml = item.texte.split('\n').map(l => `<p style="margin: 0 0 3px 0; line-height: 1.35;">${escapeHtml(l) || '&nbsp;'}</p>`).join('');
        }
        modalElement = document.createElement('div');
        modalElement.id = 'weda-cockpit-modal';
        modalElement.innerHTML = `
            <div class="wq-modal-card" style="width: 580px; max-width: 95vw; max-height: 90vh; display: flex; flex-direction: column;">
                <div class="wq-modal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
                    <div style="font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 8px;">
                        <span>✏️</span>
                        <span>Modifier Dossier & Observation</span>
                        <span class="wq-tag-badge wq-tag-heidi" style="font-size: 10px;">${escapeHtml(sourceLabel)}</span>
                    </div>
                    <button id="wq-edit-close-x" style="background: transparent; border: none; color: #94a3b8; font-size: 18px; cursor: pointer; padding: 2px 6px;">✕</button>
                </div>
                <div style="overflow-y: auto; flex: 1; padding-right: 4px;">
                    <!-- SECTION 1 : IDENTITÉ DU PATIENT -->
                    <div style="background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 10px; margin-bottom: 12px;">
                        <div style="font-size: 11px; font-weight: 700; color: #38bdf8; margin-bottom: 8px; text-transform: uppercase;">👤 Identité Patient WEDA</div>
                        <div class="wq-modal-field">
                            <label class="wq-modal-label">Identité complète (Recherche principale WEDA) :</label>
                            <input type="text" class="wq-modal-input" id="wq-edit-identite" value="${escapeHtml(identiteActuelle)}" placeholder="Ex: DUPONT Jean">
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <div class="wq-modal-field" style="flex: 1.2;">
                                <label class="wq-modal-label">Nom :</label>
                                <input type="text" class="wq-modal-input" id="wq-edit-nom" value="${escapeHtml(item.patientNom || '')}" placeholder="Nom de famille">
                            </div>
                            <div class="wq-modal-field" style="flex: 1.2;">
                                <label class="wq-modal-label">Prénom :</label>
                                <input type="text" class="wq-modal-input" id="wq-edit-prenom" value="${escapeHtml(item.patientPrenom || '')}" placeholder="Prénom">
                            </div>
                            <div class="wq-modal-field" style="flex: 1;">
                                <label class="wq-modal-label">Date naissance :</label>
                                <input type="text" class="wq-modal-input" id="wq-edit-ddn" value="${escapeHtml(item.patientDdn || '')}" placeholder="JJ/MM/AAAA">
                            </div>
                        </div>
                    </div>
                    <!-- SECTION 2 : CONTENU DE LA NOTE / OBSERVATION -->
                    <div style="background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 10px; margin-bottom: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                            <div style="font-size: 11px; font-weight: 700; color: #38bdf8; text-transform: uppercase;">📝 Contenu de l'Observation / Note</div>
                            <div style="display: flex; gap: 4px;">
                                <button type="button" id="wq-tab-edit" style="background: ${initialMode === 'edit' ? '#0284c7' : 'rgba(255,255,255,0.08)'}; border: none; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10.5px; cursor: pointer;">✏️ Éditer le texte</button>
                                <button type="button" id="wq-tab-view" style="background: ${initialMode === 'view' ? '#0284c7' : 'rgba(255,255,255,0.08)'}; border: none; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10.5px; cursor: pointer;">👁️ Aperçu mis en forme</button>
                            </div>
                        </div>
                        <div id="wq-edit-box-wrap" style="display: ${initialMode === 'edit' ? 'block' : 'none'};">
                            <textarea id="wq-edit-texte" class="wq-modal-input" style="min-height: 180px; resize: vertical; line-height: 1.4; font-family: inherit; font-size: 12px;">${escapeHtml(item.texte || '')}</textarea>
                        </div>
                        <div id="wq-view-box-wrap" class="wq-obs-content-view" style="display: ${initialMode === 'view' ? 'block' : 'none'}; max-height: 240px; overflow-y: auto; background: #0f172a; padding: 10px; border-radius: 6px; font-size: 12px; line-height: 1.4; border: 1px solid rgba(255,255,255,0.1);">
                            ${contenuHtml || '<em style="color: #64748b;">(Aucun contenu dans cette observation)</em>'}
                        </div>
                    </div>
                </div>
                <div class="wq-modal-actions" style="margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; gap: 6px;">
                        <button class="wq-btn-cancel" id="wq-edit-cancel">Annuler</button>
                        <button id="wq-edit-copy-btn" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #cbd5e1; padding: 5px 10px; border-radius: 6px; font-size: 11px; cursor: pointer;">📋 Copier</button>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        <button id="wq-edit-run-now" style="background: linear-gradient(135deg, #059669, #10b981); border: none; color: #ffffff; padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;">⚡ Ranger maintenant</button>
                        <button class="wq-btn-save" id="wq-edit-save" style="background: #0284c7; border: none; color: #ffffff; padding: 5px 14px; border-radius: 6px; font-weight: 700; cursor: pointer;">💾 Enregistrer</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modalElement);
        const identiteInput = modalElement.querySelector('#wq-edit-identite');
        const nomInput = modalElement.querySelector('#wq-edit-nom');
        const prenomInput = modalElement.querySelector('#wq-edit-prenom');
        const ddnInput = modalElement.querySelector('#wq-edit-ddn');
        const texteInput = modalElement.querySelector('#wq-edit-texte');
        const editWrap = modalElement.querySelector('#wq-edit-box-wrap');
        const viewWrap = modalElement.querySelector('#wq-view-box-wrap');
        const tabEdit = modalElement.querySelector('#wq-tab-edit');
        const tabView = modalElement.querySelector('#wq-tab-view');
        // Onglet Édition
        tabEdit.onclick = () => {
            editWrap.style.display = 'block';
            viewWrap.style.display = 'none';
            tabEdit.style.background = '#0284c7';
            tabView.style.background = 'rgba(255,255,255,0.08)';
            texteInput.focus();
        };
        // Onglet Aperçu
        tabView.onclick = () => {
            const currentTxt = texteInput.value;
            const updatedHtml = formaterTexteEnHtmlRiche(currentTxt);
            viewWrap.innerHTML = updatedHtml || '<em style="color: #64748b;">(Aucun contenu)</em>';
            editWrap.style.display = 'none';
            viewWrap.style.display = 'block';
            tabView.style.background = '#0284c7';
            tabEdit.style.background = 'rgba(255,255,255,0.08)';
        };
        // Synchronisation automatique si l'utilisateur saisit directement dans Identité complète
        identiteInput?.addEventListener('input', () => {
            const val = identiteInput.value.trim();
            const parts = val.split(/\s+/);
            if (parts.length > 0) {
                if (nomInput) nomInput.value = parts[0] || '';
                if (prenomInput) prenomInput.value = parts.slice(1).join(' ') || '';
            }
        });
        setTimeout(() => { if (identiteInput) identiteInput.focus(); }, 100);
        const fermerModal = () => {
            if (modalElement) {
                modalElement.remove();
                modalElement = null;
            }
        };
        modalElement.querySelector('#wq-edit-close-x').onclick = fermerModal;
        modalElement.querySelector('#wq-edit-cancel').onclick = fermerModal;
        modalElement.onclick = (e) => {
            if (e.target === modalElement) fermerModal();
        };
        // Bouton Copier
        modalElement.querySelector('#wq-edit-copy-btn').onclick = () => {
            const txt = texteInput?.value || '';
            try {
                navigator.clipboard.writeText(txt).then(() => {
                    const btn = modalElement.querySelector('#wq-edit-copy-btn');
                    btn.textContent = '✅ Copié !';
                    setTimeout(() => { btn.textContent = '📋 Copier'; }, 2000);
                });
            } catch(e) {}
        };
        // Bouton Enregistrer
        modalElement.querySelector('#wq-edit-save').onclick = () => {
            const identite = (identiteInput?.value || '').trim();
            const n = (nomInput?.value || '').trim();
            const p = (prenomInput?.value || '').trim();
            const ddn = (ddnInput?.value || '').trim();
            const nouveauTexte = (texteInput?.value || '').trim();
            const finalIdentite = identite || [n, p].filter(Boolean).join(' ').trim();
            const finalNom = n || finalIdentite.split(/\s+/)[0] || '';
            const finalPrenom = p || finalIdentite.split(/\s+/).slice(1).join(' ') || '';
            WedaCockpit.modifierObservation(itemId, {
                patientIdentite: finalIdentite,
                patientNom: finalNom,
                patientPrenom: finalPrenom,
                patientDdn: ddn,
                texte: nouveauTexte,
                html: formaterTexteEnHtmlRiche(nouveauTexte)
            });
            fermerModal();
        };
        // Bouton Ranger maintenant
        modalElement.querySelector('#wq-edit-run-now').onclick = () => {
            const identite = (identiteInput?.value || '').trim();
            const n = (nomInput?.value || '').trim();
            const p = (prenomInput?.value || '').trim();
            const ddn = (ddnInput?.value || '').trim();
            const nouveauTexte = (texteInput?.value || '').trim();
            const finalIdentite = identite || [n, p].filter(Boolean).join(' ').trim();
            const finalNom = n || finalIdentite.split(/\s+/)[0] || '';
            const finalPrenom = p || finalIdentite.split(/\s+/).slice(1).join(' ') || '';
            WedaCockpit.modifierObservation(itemId, {
                patientIdentite: finalIdentite,
                patientNom: finalNom,
                patientPrenom: finalPrenom,
                patientDdn: ddn,
                texte: nouveauTexte,
                html: formaterTexteEnHtmlRiche(nouveauTexte)
            });
            fermerModal();
            WedaCockpit.rangerImmediatement(itemId);
        };
    }
    function ouvrirModalEditionIdentite(itemId) {
        ouvrirModalEditionObservation(itemId, 'edit');
    }
    function ouvrirModalVisualisationObservation(itemId) {
        ouvrirModalEditionObservation(itemId, 'view');
    }
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    /************************************************************
     * PROGRAMMATION AUTOMATIQUE DU RANGEMENT DU SOIR À 20H00
     * (POSTE BLEU UNIQUEMENT - 192.168.1.62)
     ************************************************************/
    function verifierProgrammationRangement20h30() {
        // 1. Uniquement sur WEDA sur le poste BLEU (pas sur Heidi, worker ou autre PC)
        if (!IS_WEDA || isWorkerTab() || window !== window.top) return;
        if (!estSurPosteBleu()) return;
        // 2. Option activée (activée par défaut sur tous les PC)
        const autoEnabled = GM_getValue(CLE_WEDA_AUTO_20H30_ENABLED, true);
        if (!autoEnabled) return;
        // 3. Fenêtre d'exécution : à 20h00 (entre 20:00 et 20:15, absorbe le throttling arrière-plan Chrome)
        const now = new Date();
        const heure = now.getHours();
        const minute = now.getMinutes();
        if (heure !== 20 || minute < 0 || minute > 15) return;
        // 4. Exécution unique par jour
        const dateAujourdhui = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const derniereDateExec = GM_getValue(CLE_WEDA_AUTO_20H30_LAST_DATE, '');
        if (derniereDateExec === dateAujourdhui) return;
        // 5. Vérifier qu'un traitement n'est pas déjà en cours
        const engine = getEngineState();
        const mutex = getMutexActif();
        if (engine && engine.running) return;
        if (mutex && (Date.now() - Number(mutex.timestamp || 0)) < 30000) return;
        // 6. Enregistrer immédiatement la date du jour pour verrouiller contre toute concurrence d'onglets
        GM_setValue(CLE_WEDA_AUTO_20H30_LAST_DATE, dateAujourdhui);
        const queue = getDeferredQueue();
        // 7. FILTRAGE STRICT : UNIQUEMENT LES DOCUMENTS NON ENCORE RANGÉS (EXCLUT TOTALEMENT 'termine' ET 'done')
        const nonRanges = queue.filter(it => estObservationPasEncoreRangee(it));
        if (nonRanges.length === 0) {
            console.info('[WEDA AUTO 20H] ⏰ Vérification 20h00 : Tous les dossiers sont déjà rangés. Aucun traitement requis.');
            ajouterAudit('AUTO_RANGEMENT_20H_VIDE', null, 'Vérification 20h00 : 0 dossier en attente (tout est déjà rangé).');
            return;
        }
        // 8. Sélectionner strictement les dossiers valides en attente (ne pas relancer silencieusement les erreurs déjà identifiées)
        let countValides = 0;
        nonRanges.forEach(it => {
            if (it.status === 'erreur' || it.status === 'error') {
                it.selectionne = false;
                return;
            }
            if (estNomMedecinOuSoignant(it.patientIdentite || it.patientNom)) {
                it.selectionne = false;
                it.status = 'erreur';
                it.erreurMessage = '⚠️ Nom du médecin (Dr [NOM]) détecté au lieu du patient. Correction manuelle requise.';
                it.failedAt = Date.now();
            } else {
                it.selectionne = true;
                if (it.status === 'en_cours') {
                    it.status = 'en_attente';
                    delete it.erreurMessage;
                }
                countValides++;
            }
        });
        // 9. Désélectionner impérativement tout ce qui est déjà terminé
        queue.forEach(it => {
            if (!estObservationPasEncoreRangee(it)) {
                it.selectionne = false;
            }
        });
        sauvegarderDeferredQueue(queue);
        if (countValides === 0) {
            console.warn('[WEDA AUTO 20H] ⚠️ Aucun dossier valide à ranger à 20h00 (noms de soignants à corriger).');
            ajouterAudit('AUTO_RANGEMENT_20H_AVORTE', null, 'Rangement auto 20h00 avorté : les dossiers restants contiennent le nom du soignant.');
            return;
        }
        console.info(`[WEDA AUTO 20H] 🚀 Démarrage automatique de 20h00 pour ${countValides} dossier(s) non rangé(s) !`);
        ajouterAudit('AUTO_RANGEMENT_20H_LANCE', null, `🚀 Lancement automatique de 20h00 (${countValides} dossier(s) non rangé(s))`);
        // Lancement silencieux en mode batch (aucun alert modal bloquant le navigateur)
        WedaCockpit.lancerRangementSoir(true);
    }

    /************************************************************
     * PROGRAMMATION AUTOMATIQUE 17H00 : COURRIERS + BIOS (POSTE BLEU)
     ************************************************************/
    function lancerRoutine17hCourriersEtBios(manual = false, opts = { bio: true, courriers: true }) {
        try {
            const doCourriers = opts && opts.courriers !== false;
            const doBio = opts && opts.bio !== false;
            const openTab = (url) => {
                if (typeof GM_openInTab === 'function') {
                    GM_openInTab(url, { active: false, insert: true });
                } else {
                    window.open(url, '_blank');
                }
            };

            if (doCourriers) {
                const launchId = 'courriers17h_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                GM_setValue('auto_hh_launch_' + launchId, {
                    action: 'start_courriers_17h',
                    trigger: 'auto_17h_courriers',
                    patientIdentite: 'LECTURE COURRIER',
                    manualOnly: true,
                    createdAt: Date.now()
                });
                openTab('https://scribe.heidihealth.com/#AUTO_HH_LAUNCH=' + encodeURIComponent(launchId));
            }
            if (doBio) {
                const biosUrl = 'https://secure.weda.fr/FolderMedical/HprimForm.aspx#AUTO_17H_BIOS=1';
                GM_setValue('AUTO_17H_BIOS_JOB', { active: true, ts: Date.now() });
                setTimeout(() => openTab(biosUrl), doCourriers ? 400 : 0);
            }
            const parts = [doBio ? 'Bio' : '', doCourriers ? 'Courriers (Heidi LECTURE COURRIER)' : ''].filter(Boolean).join(' + ');
            ajouterAudit('AUTO_17H_LANCE', null, manual
                ? `📬 Prépa ${parts} déclenchée à la demande en arrière-plan.`
                : `📬 Routine 17h00 sur BLEU : ${parts} lancés en arrière-plan.`);
            return true;
        } catch (e) {
            console.warn('[WEDA AUTO 17H] Erreur lancement routine 17h :', e);
            return false;
        }
    }

    function getActiveProfile17hConfig() {
        let prof = GM_getValue('PONTS_ACTIVE_PROFILE_DATA', null);
        if (typeof prof === 'string') {
            try { prof = JSON.parse(prof); } catch (e) { prof = null; }
        }
        const rem = (prof && typeof prof === 'object' && prof.reminders17h && typeof prof.reminders17h === 'object')
            ? prof.reminders17h
            : {};
        const rawTasks = Array.isArray(rem.customTasks) ? rem.customTasks : [];
        const customTasks = rawTasks
            .map((t, idx) => {
                if (typeof t === 'string') {
                    const lbl = t.trim();
                    return lbl ? { id: 'legacy_' + idx + '_' + lbl.slice(0, 16), label: lbl } : null;
                }
                if (t && typeof t === 'object') {
                    const lbl = String(t.label || '').trim();
                    if (!lbl) return null;
                    return { id: String(t.id || ('task_' + idx + '_' + lbl.slice(0, 16))), label: lbl };
                }
                return null;
            })
            .filter(Boolean);
        return {
            profile: (prof && typeof prof === 'object') ? prof : null,
            profileName: (prof && prof.name) ? String(prof.name) : '',
            bioEnabled: rem.bio !== false,
            courriersEnabled: rem.courriers !== false,
            planifLendemainEnabled: rem.planifLendemain === true,
            importReunionsEnabled: rem.importReunions === true,
            customTasks
        };
    }

    function getDoneCustomTasksToday(dateAujourdhui) {
        let raw = GM_getValue('TM_WEDA_AUTO_17H_DONE_CUSTOM', null);
        if (typeof raw === 'string') {
            try { raw = JSON.parse(raw); } catch (e) { raw = null; }
        }
        if (raw && raw.date === dateAujourdhui && Array.isArray(raw.doneIds)) {
            return new Set(raw.doneIds.map(String));
        }
        return new Set();
    }

    function saveDoneCustomTasksToday(dateAujourdhui, doneSet) {
        GM_setValue('TM_WEDA_AUTO_17H_DONE_CUSTOM', {
            date: dateAujourdhui,
            doneIds: Array.from(doneSet)
        });
    }

    function pushCustomTaskToProfileAndBrice(taskObj) {
        let prof = GM_getValue('PONTS_ACTIVE_PROFILE_DATA', null);
        if (typeof prof === 'string') {
            try { prof = JSON.parse(prof); } catch (e) { prof = null; }
        }
        if (!prof || typeof prof !== 'object') {
            const profName = GM_getValue('PONTS_ACTIVE_PROFILE_NAME', '') || 'Défaut';
            prof = { name: profName, disabledModules: [], reminders17h: { bio: true, courriers: true, customTasks: [] } };
            GM_setValue('PONTS_ACTIVE_PROFILE_NAME', profName);
        }
        if (!prof.reminders17h || typeof prof.reminders17h !== 'object') {
            prof.reminders17h = { bio: true, courriers: true, customTasks: [] };
        }
        if (!Array.isArray(prof.reminders17h.customTasks)) {
            prof.reminders17h.customTasks = [];
        }
        prof.reminders17h.customTasks.push(taskObj);
        prof.updatedAt = Date.now();
        GM_setValue('PONTS_ACTIVE_PROFILE_DATA', prof);

        let allProfiles = GM_getValue('PONTS_USER_PROFILES', {});
        if (typeof allProfiles === 'string') {
            try { allProfiles = JSON.parse(allProfiles); } catch (e) { allProfiles = {}; }
        }
        if (!allProfiles || typeof allProfiles !== 'object') allProfiles = {};
        if (prof.name) {
            allProfiles[prof.name] = prof;
            GM_setValue('PONTS_USER_PROFILES', allProfiles);
        }

        if (prof.name && typeof GM_xmlhttpRequest === 'function') {
            ['http://localhost:8000', 'http://127.0.0.1:8000'].forEach((base, idx) => {
                setTimeout(() => {
                    try {
                        GM_xmlhttpRequest({
                            method: 'POST',
                            url: `${base}/api/user-profiles`,
                            headers: { 'Content-Type': 'application/json' },
                            data: JSON.stringify({ action: 'upsert', name: prof.name, profile: prof }),
                            timeout: 2500
                        });
                    } catch (e) {}
                }, idx * 250);
            });
        }
    }

    function afficherPopupPrepa17h(dateAujourdhui) {
        if (document.getElementById('wq-popup-prepa-17h')) return;
        const snoozeUntil = Number(GM_getValue('TM_WEDA_AUTO_17H_SNOOZE_UNTIL', 0));
        if (Date.now() < snoozeUntil) return;

        let cfg = getActiveProfile17hConfig();
        let bioDone = !cfg.bioEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_BIO', '') === dateAujourdhui;
        let courriersDone = !cfg.courriersEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_COURRIERS', '') === dateAujourdhui;
        let planifDone = !cfg.planifLendemainEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_PLANIF', '') === dateAujourdhui;
        let reunionsDone = !cfg.importReunionsEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_REUNIONS', '') === dateAujourdhui;
        const doneCustomSet = getDoneCustomTasksToday(dateAujourdhui);
        let pendingCustom = cfg.customTasks.filter(t => !doneCustomSet.has(t.id));

        if (bioDone && courriersDone && planifDone && reunionsDone && pendingCustom.length === 0) {
            GM_setValue(CLE_WEDA_AUTO_17H_LAST_DATE, dateAujourdhui);
            return;
        }

        const openTab17h = (url) => {
            if (typeof GM_openInTab === 'function') {
                GM_openInTab(url, { active: true, insert: true });
            } else {
                window.open(url, '_blank');
            }
        };

        const esc17 = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        const popup = document.createElement('div');
        popup.id = 'wq-popup-prepa-17h';
        popup.style.cssText = 'position:fixed; bottom:18px; right:18px; z-index:2147483000; width:380px; max-width:calc(100vw - 24px); background:#0f172a; color:#f8fafc; border:1px solid #38bdf8; border-radius:12px; padding:14px 16px; box-shadow:0 14px 36px rgba(0,0,0,0.45); font-family:system-ui,-apple-system,sans-serif; font-size:12.5px;';

        const renderBody = () => {
            cfg = getActiveProfile17hConfig();
            bioDone = !cfg.bioEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_BIO', '') === dateAujourdhui;
            courriersDone = !cfg.courriersEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_COURRIERS', '') === dateAujourdhui;
            planifDone = !cfg.planifLendemainEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_PLANIF', '') === dateAujourdhui;
            reunionsDone = !cfg.importReunionsEnabled || GM_getValue('TM_WEDA_AUTO_17H_DONE_REUNIONS', '') === dateAujourdhui;
            pendingCustom = cfg.customTasks.filter(t => !doneCustomSet.has(t.id));

            const itemsHtml = [];
            if (!bioDone) {
                itemsHtml.push(`
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#1e293b; border:1px solid #334155; border-radius:8px; margin-bottom:6px;">
                        <span style="font-weight:600; color:#e2e8f0;">🧪 As-tu fait la Bio ?</span>
                        <div style="display:flex; gap:5px; flex-shrink:0;">
                            <button id="wq-17h-bio-run" type="button" style="padding:4px 8px; border:none; border-radius:6px; background:#0284c7; color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">▶ Lancer</button>
                            <button id="wq-17h-bio-done" type="button" style="padding:4px 8px; border:1px solid #10b981; border-radius:6px; background:rgba(16,185,129,0.16); color:#34d399; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Fait</button>
                        </div>
                    </div>
                `);
            }
            if (!courriersDone) {
                itemsHtml.push(`
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#1e293b; border:1px solid #334155; border-radius:8px; margin-bottom:6px;">
                        <span style="font-weight:600; color:#e2e8f0;">📬 As-tu fait les Courriers ?</span>
                        <div style="display:flex; gap:5px; flex-shrink:0;">
                            <button id="wq-17h-cour-run" type="button" style="padding:4px 8px; border:none; border-radius:6px; background:#2563eb; color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">▶ Lancer</button>
                            <button id="wq-17h-cour-done" type="button" style="padding:4px 8px; border:1px solid #10b981; border-radius:6px; background:rgba(16,185,129,0.16); color:#34d399; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Fait</button>
                        </div>
                    </div>
                `);
            }
            if (!planifDone) {
                itemsHtml.push(`
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#1e293b; border:1px solid #334155; border-radius:8px; margin-bottom:6px;">
                        <span style="font-weight:600; color:#e2e8f0;">📅 Planifier la journée du lendemain (sessions Heidi)</span>
                        <div style="display:flex; gap:5px; flex-shrink:0;">
                            <button id="wq-17h-planif-run" type="button" style="padding:4px 8px; border:none; border-radius:6px; background:#7c3aed; color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">▶ Lancer</button>
                            <button id="wq-17h-planif-done" type="button" style="padding:4px 8px; border:1px solid #10b981; border-radius:6px; background:rgba(16,185,129,0.16); color:#34d399; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Fait</button>
                        </div>
                    </div>
                `);
            }
            if (!reunionsDone) {
                itemsHtml.push(`
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#1e293b; border:1px solid #334155; border-radius:8px; margin-bottom:6px;">
                        <span style="font-weight:600; color:#e2e8f0;">🏛️ Importer les réunions (WEDA)</span>
                        <div style="display:flex; gap:5px; flex-shrink:0;">
                            <button id="wq-17h-reunions-run" type="button" style="padding:4px 8px; border:none; border-radius:6px; background:#0d9488; color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">▶ Lancer</button>
                            <button id="wq-17h-reunions-done" type="button" style="padding:4px 8px; border:1px solid #10b981; border-radius:6px; background:rgba(16,185,129,0.16); color:#34d399; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Fait</button>
                        </div>
                    </div>
                `);
            }
            pendingCustom.forEach((task) => {
                itemsHtml.push(`
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#1e293b; border:1px solid #334155; border-radius:8px; margin-bottom:6px;">
                        <span style="font-weight:600; color:#fde68a; word-break:break-word;">📌 ${esc17(task.label)}</span>
                        <button class="wq-17h-custom-done" data-task-id="${esc17(task.id)}" type="button" style="flex-shrink:0; padding:4px 8px; border:1px solid #10b981; border-radius:6px; background:rgba(16,185,129,0.16); color:#34d399; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Fait</button>
                    </div>
                `);
            });

            const profileBadge = cfg.profileName
                ? `<span style="font-size:10.5px; background:rgba(56,189,248,0.18); color:#7dd3fc; padding:2px 7px; border-radius:999px; font-weight:600;">👤 ${esc17(cfg.profileName)}</span>`
                : '';

            popup.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <strong style="color:#38bdf8; font-size:13.5px;">🕔 Point fin de journée (17h)</strong>
                        ${profileBadge}
                    </div>
                    <button id="wq-17h-close" type="button" title="Valider et fermer pour aujourd'hui" style="background:transparent; border:none; color:#94a3b8; font-size:15px; cursor:pointer;">✕</button>
                </div>
                <div style="margin-bottom:8px; max-height:240px; overflow-y:auto;">${itemsHtml.join('')}</div>
                <div style="display:flex; gap:5px; margin-bottom:8px;">
                    <input id="wq-17h-add-input" type="text" placeholder="Ajouter une tâche manuelle 17h..." style="flex:1; min-width:0; padding:5px 8px; border-radius:7px; border:1px solid #334155; background:#1e293b; color:#f8fafc; font-size:11.5px;">
                    <button id="wq-17h-add-btn" type="button" title="Ajouter à mon profil" style="padding:5px 9px; border:1px solid #38bdf8; border-radius:7px; background:rgba(2,132,199,0.22); color:#7dd3fc; font-weight:700; font-size:11.5px; cursor:pointer;">➕</button>
                </div>
                <div style="display:flex; gap:6px; justify-content:space-between;">
                    <button id="wq-17h-later" type="button" style="flex:1; padding:6px 8px; border:1px solid #334155; border-radius:8px; background:transparent; color:#cbd5e1; font-size:11.5px; cursor:pointer;">⏰ Rappeler dans 15 min</button>
                    <button id="wq-17h-all-done" type="button" style="flex:1; padding:6px 8px; border:none; border-radius:8px; background:#059669; color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">✓ Tout valider</button>
                </div>
            `;

            const closeAll = () => {
                if (cfg.bioEnabled) GM_setValue('TM_WEDA_AUTO_17H_DONE_BIO', dateAujourdhui);
                if (cfg.courriersEnabled) GM_setValue('TM_WEDA_AUTO_17H_DONE_COURRIERS', dateAujourdhui);
                if (cfg.planifLendemainEnabled) GM_setValue('TM_WEDA_AUTO_17H_DONE_PLANIF', dateAujourdhui);
                if (cfg.importReunionsEnabled) GM_setValue('TM_WEDA_AUTO_17H_DONE_REUNIONS', dateAujourdhui);
                cfg.customTasks.forEach(t => doneCustomSet.add(t.id));
                saveDoneCustomTasksToday(dateAujourdhui, doneCustomSet);
                GM_setValue(CLE_WEDA_AUTO_17H_LAST_DATE, dateAujourdhui);
                popup.remove();
            };
            const checkAllDone = () => {
                const remPending = cfg.customTasks.filter(t => !doneCustomSet.has(t.id));
                if (bioDone && courriersDone && planifDone && reunionsDone && remPending.length === 0) {
                    GM_setValue(CLE_WEDA_AUTO_17H_LAST_DATE, dateAujourdhui);
                    popup.remove();
                } else {
                    renderBody();
                }
            };

            popup.querySelector('#wq-17h-close')?.addEventListener('click', closeAll);
            popup.querySelector('#wq-17h-all-done')?.addEventListener('click', closeAll);
            popup.querySelector('#wq-17h-later')?.addEventListener('click', () => {
                GM_setValue('TM_WEDA_AUTO_17H_SNOOZE_UNTIL', Date.now() + 15 * 60 * 1000);
                popup.remove();
            });
            popup.querySelector('#wq-17h-bio-run')?.addEventListener('click', () => {
                bioDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_BIO', dateAujourdhui);
                lancerRoutine17hCourriersEtBios(true, { bio: true, courriers: false });
                checkAllDone();
            });
            popup.querySelector('#wq-17h-bio-done')?.addEventListener('click', () => {
                bioDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_BIO', dateAujourdhui);
                checkAllDone();
            });
            popup.querySelector('#wq-17h-cour-run')?.addEventListener('click', () => {
                courriersDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_COURRIERS', dateAujourdhui);
                lancerRoutine17hCourriersEtBios(true, { bio: false, courriers: true });
                checkAllDone();
            });
            popup.querySelector('#wq-17h-cour-done')?.addEventListener('click', () => {
                courriersDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_COURRIERS', dateAujourdhui);
                checkAllDone();
            });
            popup.querySelector('#wq-17h-planif-run')?.addEventListener('click', () => {
                planifDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_PLANIF', dateAujourdhui);
                openTab17h('https://app.caresquad.fr/agenda');
                checkAllDone();
            });
            popup.querySelector('#wq-17h-planif-done')?.addEventListener('click', () => {
                planifDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_PLANIF', dateAujourdhui);
                checkAllDone();
            });
            popup.querySelector('#wq-17h-reunions-run')?.addEventListener('click', () => {
                reunionsDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_REUNIONS', dateAujourdhui);
                openTab17h('https://secure.weda.fr/FolderMedical/ReunionForm2.aspx');
                checkAllDone();
            });
            popup.querySelector('#wq-17h-reunions-done')?.addEventListener('click', () => {
                reunionsDone = true;
                GM_setValue('TM_WEDA_AUTO_17H_DONE_REUNIONS', dateAujourdhui);
                checkAllDone();
            });
            popup.querySelectorAll('.wq-17h-custom-done').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const tid = btn.getAttribute('data-task-id');
                    if (tid) doneCustomSet.add(tid);
                    saveDoneCustomTasksToday(dateAujourdhui, doneCustomSet);
                    checkAllDone();
                });
            });

            const addManualTaskFromPopup = () => {
                const inp = popup.querySelector('#wq-17h-add-input');
                const val = (inp && inp.value || '').trim();
                if (!val) return;
                const taskObj = { id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), label: val, createdAt: Date.now() };
                pushCustomTaskToProfileAndBrice(taskObj);
                GM_setValue(CLE_WEDA_AUTO_17H_LAST_DATE, '');
                renderBody();
            };
            popup.querySelector('#wq-17h-add-btn')?.addEventListener('click', addManualTaskFromPopup);
            popup.querySelector('#wq-17h-add-input')?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addManualTaskFromPopup();
                }
            });
        };

        renderBody();
        document.body.appendChild(popup);
    }

    function verifierProgrammation17hBleu() {
        if (isWorkerTab() || window !== window.top) return;
        const now = new Date();
        const heure = now.getHours();
        const minute = now.getMinutes();
        if (heure < 17) return;

        const autoEnabled = GM_getValue(CLE_WEDA_AUTO_17H_ENABLED, true);
        if (!autoEnabled) return;

        const dateAujourdhui = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const derniereDateExec = GM_getValue(CLE_WEDA_AUTO_17H_LAST_DATE, '');
        if (derniereDateExec === dateAujourdhui) return;

        afficherPopupPrepa17h(dateAujourdhui);
    }

    /************************************************************
     * PILE D'ERREURS DE RANGEMENT WEDA — MISE EN ÉVIDENCE MATINALE SUR BLEU
     ************************************************************/
    function afficherPileErreursMatinBleu(forceOpen = false) {
        if (!IS_WEDA || isWorkerTab() || window !== window.top) return;
        if (!forceOpen && !estSurPosteBleu()) return;

        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (!forceOpen) {
            const h = now.getHours();
            if (h < 7 || h >= 13) return;
            const dismissedDate = GM_getValue('TM_WEDA_ERRORS_MORNING_DISMISSED', '');
            if (dismissedDate === todayStr) return;
        }

        const queue = getDeferredQueue();
        const errorItems = queue.filter(it => it && (it.status === 'erreur' || it.status === 'error'));
        if (errorItems.length === 0) {
            const old = document.getElementById('weda-morning-error-pile-modal');
            if (old) old.remove();
            return;
        }

        if (document.getElementById('weda-morning-error-pile-modal')) return;

        const panel = document.createElement('div');
        panel.id = 'weda-morning-error-pile-modal';
        panel.style.cssText = 'position:fixed;top:64px;right:20px;z-index:2147483645;width:460px;max-width:94vw;max-height:78vh;display:flex;flex-direction:column;background:#ffffff;border:2px solid #dc2626;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,0.28);font-family:system-ui,-apple-system,sans-serif;color:#0f172a;overflow:hidden;';

        const header = document.createElement('div');
        header.style.cssText = 'background:linear-gradient(135deg,#dc2626,#b91c1c);color:#ffffff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:13.5px;';
        header.innerHTML = `<span>⚠️ Pile d'erreurs WEDA (${errorItems.length}) — À corriger</span><button id="weda-err-pile-close" style="background:none;border:none;color:#fff;font-size:16px;cursor:pointer;">✕</button>`;

        const listEl = document.createElement('div');
        listEl.style.cssText = 'padding:10px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;background:#fef2f2;';

        errorItems.forEach((it) => {
            const card = document.createElement('div');
            card.style.cssText = 'background:#ffffff;border:1px solid #fecaca;border-radius:8px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;';

            const meta = document.createElement('div');
            meta.style.cssText = 'display:flex;justify-content:space-between;font-size:11px;color:#64748b;';
            const dStr = it.failedAt || it.createdAt ? new Date(it.failedAt || it.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
            meta.innerHTML = `<span><b>${it.source || 'WEDA'}</b> ${dStr ? '• ' + dStr : ''}</span><span style="color:#dc2626;font-weight:600;">${it.erreurMessage || 'Erreur rangement'}</span>`;

            const rowEdit = document.createElement('div');
            rowEdit.style.cssText = 'display:flex;gap:6px;align-items:center;';
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.value = it.patientIdentite || '';
            inp.placeholder = 'Corriger NOM Prénom...';
            inp.style.cssText = 'flex:1;padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:12.5px;font-weight:600;';

            const btnRetry = document.createElement('button');
            btnRetry.type = 'button';
            btnRetry.textContent = '🔄 Corriger & Relancer';
            btnRetry.style.cssText = 'background:#2563eb;color:#fff;border:none;border-radius:6px;padding:5px 9px;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;';
            btnRetry.onclick = () => {
                const newName = inp.value.trim();
                if (!newName) return;
                const q = getDeferredQueue();
                const target = q.find(x => x && x.id === it.id);
                if (target) {
                    const parts = newName.split(/\s+/).filter(Boolean);
                    target.patientIdentite = newName;
                    target.patientNom = parts[0] || newName;
                    target.patientPrenom = parts.slice(1).join(' ');
                    target.status = 'en_attente';
                    target.selectionne = true;
                    target.debriefOnly = false;
                    delete target.erreurMessage;
                    target.updatedAt = Date.now();
                    sauvegarderDeferredQueue(q);
                    panel.remove();
                    WedaCockpit.rangerImmediatement(target.id);
                }
            };

            const btnIgnore = document.createElement('button');
            btnIgnore.type = 'button';
            btnIgnore.textContent = '🗑️';
            btnIgnore.title = 'Retirer de la pile d\'erreurs';
            btnIgnore.style.cssText = 'background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;border-radius:6px;padding:5px 7px;font-size:11.5px;cursor:pointer;';
            btnIgnore.onclick = () => {
                const q = getDeferredQueue().filter(x => x && x.id !== it.id);
                sauvegarderDeferredQueue(q);
                card.remove();
                if (listEl.children.length === 0) panel.remove();
            };

            rowEdit.appendChild(inp);
            rowEdit.appendChild(btnRetry);
            rowEdit.appendChild(btnIgnore);
            card.appendChild(meta);
            card.appendChild(rowEdit);
            listEl.appendChild(card);
        });

        const footer = document.createElement('div');
        footer.style.cssText = 'padding:10px 12px;background:#ffffff;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;gap:8px;';
        footer.innerHTML = `<button id="weda-err-pile-later" style="padding:6px 10px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#475569;font-size:12px;font-weight:600;cursor:pointer;">Plus tard (aujourd'hui)</button><button id="weda-err-pile-retry-all" style="padding:6px 12px;border-radius:6px;border:none;background:#059669;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">🚀 Tout relancer (${errorItems.length})</button>`;

        panel.appendChild(header);
        panel.appendChild(listEl);
        panel.appendChild(footer);
        document.body.appendChild(panel);

        panel.querySelector('#weda-err-pile-close').onclick = () => panel.remove();
        panel.querySelector('#weda-err-pile-later').onclick = () => {
            GM_setValue('TM_WEDA_ERRORS_MORNING_DISMISSED', todayStr);
            panel.remove();
        };
        panel.querySelector('#weda-err-pile-retry-all').onclick = () => {
            const q = getDeferredQueue();
            q.forEach(x => {
                if (x && (x.status === 'erreur' || x.status === 'error')) {
                    x.status = 'en_attente';
                    x.selectionne = true;
                    x.debriefOnly = false;
                    delete x.erreurMessage;
                    x.updatedAt = Date.now();
                }
            });
            sauvegarderDeferredQueue(q);
            panel.remove();
            WedaCockpit.lancerRangementSoir(false);
        };
    }
    /************************************************************
     * RENDU VISUEL ET ACTUALISATION
     ************************************************************/
    function actualiserWidgetVisuel() {
        if (!document.body || IS_COCKPIT_PAGE) return;
        // Widget flottant déporté vers l'icône de l'extension Chrome (supprimé sur WEDA, Heidi, CareSquad, etc.)
        if (!modalElement) {
            try {
                if (widgetElement) {
                    widgetElement.remove();
                    widgetElement = null;
                }
                const oldW = document.getElementById('weda-cockpit-widget');
                if (oldW) oldW.remove();
            } catch (e) {}
            return;
        }
        creerStylesWidget();
        const mutex = getMutexActif();
        const queue = getDeferredQueue();
        const audit = getAuditLog();
        const engine = getEngineState();
        const enAttente = queue.filter(it => estObservationPasEncoreRangee(it));
        const totalEnAttente = enAttente.length;
        const totalSelectionnes = enAttente.filter(it => it.selectionne).length;
        const totalTermines = queue.filter(it => it.status === 'termine' || it.status === 'done').length;
        const surBleu = estSurPosteBleu();
        const auto20h30Actif = GM_getValue(CLE_WEDA_AUTO_20H30_ENABLED, true);
        const estActif = !!mutex || totalEnAttente > 0 || totalTermines > 0 || engine.running;
        // Le widget reste présent sous forme de pastille même si la file est vide
        // afin que l'utilisateur puisse toujours y accéder et ranger ses notes
        const reduit = getEstReduit();
        // 🚀 OPTIMISATION MAJEURE PERFORMANCES (HEIDI & GLOBAL) :
        // Si l'état n'a pas changé, NE RIEN RECALCULER, AUCUN REFLOW DOM !
        const currentSig = `${reduit}:${totalEnAttente}:${totalSelectionnes}:${totalTermines}:${engine.running}:${surBleu}:${auto20h30Actif}:${mutex ? (mutex.timestamp + mutex.label) : ''}`;
        if (currentSig === lastWidgetSignature && widgetElement && widgetElement.firstElementChild) {
            return;
        }
        lastWidgetSignature = currentSig;
        if (!widgetElement) {
            widgetElement = document.createElement('div');
            widgetElement.id = 'weda-cockpit-widget';
            document.body.appendChild(widgetElement);
            appliquerPositionInitiale(widgetElement);
            attacherDragAndDrop(widgetElement);
        }
        if (reduit) widgetElement.classList.add('wq-minimized');
        else widgetElement.classList.remove('wq-minimized');
        widgetElement.style.opacity = '1';
        widgetElement.style.transform = 'scale(1)';
        // --- PASTILLE RÉDUITE ---
        let pillText = '';
        let pillDot = '<div class="wq-pulse-amber"></div>';
        if (engine.running) {
            pillDot = '<div class="wq-pulse"></div>';
            pillText = `<b>[Rangement]</b> ${engine.currentIndex + 1}/${engine.total} en cours...`;
        } else if (mutex) {
            const ageSec = Math.round((Date.now() - Number(mutex.timestamp || 0)) / 1000);
            pillDot = '<div class="wq-pulse"></div>';
            pillText = `<b>[${mutex.source || 'WEDA'}]</b> ${mutex.label || 'Occupé'} (${ageSec}s)`;
        } else if (totalEnAttente === 0) {
            pillDot = '<div style="width:8px;height:8px;border-radius:50%;background:#10b981;box-shadow:0 0 6px #10b981;"></div>';
            pillText = `📋 Cockpit WEDA (0)`;
        } else if (IS_HEIDI) {
            pillText = `📋 <b>${totalEnAttente}</b> en attente WEDA`;
        } else {
            pillText = `📋 <b>${totalEnAttente} observation(s)</b> prêtes pour ce soir`;
        }
        // 🚀 SI LE WIDGET EST RÉDUIT (PAR DÉFAUT SUR HEIDI) :
        // NE PAS générer les dizaines de cartes, pas d'audit, pas de boutons complexes masqués !
        // Consommation mémoire et DOM quasi nulle sur Heidi.
        if (reduit) {
            widgetElement.innerHTML = `
                <div class="wq-pill-content" title="Cliquer pour déplier le Cockpit d'attente WEDA">
                    ${pillDot}
                    <span>${pillText}</span>
                    <span style="color:#94a3b8; font-size:10px; margin-left:3px; opacity:0.7;">⛶</span>
                </div>
            `;
            return;
        }
        // --- CONTENU ÉTENDU (GÉNÉRÉ UNIQUEMENT SI DÉPLIÉ VOLONTAIREMENT) ---
        let htmlBuffer = '';
        const totalErreurs = enAttente.filter(it => it.status === 'erreur' || it.status === 'error').length;
        enAttente.forEach((it) => {
            let timeStr = '';
            try {
                if (it.createdAt && !isNaN(Number(it.createdAt))) {
                    timeStr = new Date(Number(it.createdAt)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }
            } catch(e) {}
            const isError = it.status === 'erreur' || it.status === 'error';
            const srcStr = String(it.source || 'Heidi').toLowerCase();
            const sourceClass = isError ? 'wq-tag-error' :
                               (srcStr.includes('bio') ? 'wq-tag-bio' :
                               (srcStr.includes('courrier') ? 'wq-tag-courrier' :
                               (srcStr.includes('batch') ? 'wq-tag-batch' : 'wq-tag-heidi')));
            const previewText = (it.texte || '').trim().substring(0, 140);
            const cardBorder = isError ? 'border: 1px solid rgba(239, 68, 68, 0.45); background: rgba(239, 68, 68, 0.08);' : '';
            let tagsLabel = '';
            if (Array.isArray(it.tags) && it.tags.length > 0) {
                tagsLabel = it.tags.join(', ');
            } else if (typeof it.tags === 'string' && it.tags.trim()) {
                tagsLabel = it.tags.trim();
            }
            htmlBuffer += `
                <div class="wq-item-card" data-id="${it.id}" style="${cardBorder}">
                    <div class="wq-card-header">
                        <div class="wq-item-left">
                            <input type="checkbox" class="wq-checkbox wq-item-check" data-id="${it.id}" ${it.selectionne ? 'checked' : ''}>
                            <div class="wq-patient-info" style="cursor: pointer;" title="Cliquer pour voir le détail de l'observation">
                                <span class="wq-patient-nom" style="${isError ? 'color: #fca5a5;' : ''}">${escapeHtml(it.patientIdentite || 'Sans nom')}</span>
                                <div class="wq-patient-sub">
                                    <span class="wq-tag-badge ${sourceClass}">${isError ? '❌ Erreur' : escapeHtml(it.source || 'Heidi')}</span>
                                    <span>${timeStr}</span>
                                    ${tagsLabel ? `<span>• ${escapeHtml(tagsLabel)}</span>` : ''}
                                </div>
                                ${isError ? `<div style="font-size: 10px; color: #f87171; font-weight: 700; margin-top: 2px;">⚠️ ${escapeHtml(it.erreurMessage || 'Patient introuvable dans WEDA')}</div>` : ''}
                            </div>
                        </div>
                        <div class="wq-actions-item">
                            <button class="wq-btn-action wq-btn-edit" data-id="${it.id}" title="Corriger l'identité manuellement">✏️</button>
                            ${isError ? `<button class="wq-btn-action wq-btn-retry" data-id="${it.id}" title="Relancer la procédure pour ce dossier" style="color: #fbbf24;">🔄</button>` : ''}
                            <button class="wq-btn-action wq-btn-run-unit" data-id="${it.id}" title="Ranger maintenant dans WEDA">⚡</button>
                            <button class="wq-btn-action wq-btn-del" data-id="${it.id}" title="Supprimer de la file">🗑️</button>
                        </div>
                    </div>
                    ${previewText ? `<div class="wq-item-preview" data-id="${it.id}" title="Cliquer pour afficher ou modifier l'observation">${escapeHtml(previewText)}...</div>` : ''}
                </div>
            `;
        });
        // Historique récent
        let htmlRecent = '';
        audit.slice(0, 4).forEach((log) => {
            const timeStr = log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            htmlRecent += `
                <div style="font-size: 10px; color: #94a3b8; display: flex; align-items: center; justify-content: space-between; padding: 2px 4px;">
                    <span><b>${log.patientIdentite}</b> : ${log.action}</span>
                    <span>${timeStr}</span>
                </div>
            `;
        });
        widgetElement.innerHTML = `
            <!-- VUE PASTILLE FLOTTANTE (MODE RÉDUIT) -->
            <div class="wq-pill-content">
                ${pillDot}
                <span>${pillText}</span>
                <span style="color:#94a3b8; font-size:11px; margin-left:4px;">⛶</span>
            </div>
            <!-- VUE PANNEAU COCKPIT (MODE ÉTENDU) -->
            <div class="wq-header-full">
                <div class="wq-header-title">
                    <span style="color:#94a3b8; font-size:14px; margin-right:2px;">⋮⋮</span>
                    <span>⚙️ Cockpit Rangement WEDA</span>
                    <span style="background:#0284c7; font-size:10px; padding:1px 6px; border-radius:10px;">${totalEnAttente}</span>
                </div>
                <div class="wq-header-actions">
                    <button class="wq-btn-icon" id="wq-btn-collapse" title="Réduire en pastille">_</button>
                    <button class="wq-btn-icon" id="wq-btn-close" title="Masquer">✕</button>
                </div>
            </div>
            <div class="wq-panel-body">
                <div class="wq-toolbar-row">
                    <label class="wq-toolbar-left">
                        <input type="checkbox" class="wq-checkbox" id="wq-check-all" ${totalSelectionnes === totalEnAttente && totalEnAttente > 0 ? 'checked' : ''}>
                        <span>Tout cocher (${totalSelectionnes}/${totalEnAttente})</span>
                    </label>
                    <div style="display:flex; gap:6px; align-items:center;">
                        ${totalErreurs > 0 && !engine.running ? `
                            <button class="wq-btn-secondary-xs" id="wq-btn-retry-all-errors" title="Remettre tous les dossiers en erreur en attente et relancer la procédure" style="background:rgba(245,158,11,0.15); border:1px solid rgba(245,158,11,0.4); color:#fbbf24; padding:4px 8px; border-radius:5px; font-weight:700; font-size:11px; cursor:pointer;">
                                🔄 Relancer erreurs (${totalErreurs})
                            </button>
                        ` : ''}
                        ${totalTermines > 0 && !engine.running ? `
                            <button class="wq-btn-secondary-xs" id="wq-btn-clear-done" title="Vider les observations rangées en 1 clic pour ne garder que les dossiers à traiter" style="background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; padding:4px 8px; border-radius:5px; font-weight:700; font-size:11px; cursor:pointer;">
                                🧹 Vider rangés (${totalTermines})
                            </button>
                        ` : ''}
                        ${totalSelectionnes > 0 && !engine.running ? `
                            <button class="wq-btn-danger-xs" id="wq-btn-del-sel" title="Supprimer les ${totalSelectionnes} observation(s) sélectionnée(s)">
                                🗑️ Suppr. (${totalSelectionnes})
                            </button>
                        ` : ''}
                        ${queue.length > 0 && !engine.running ? `
                            <button class="wq-btn-secondary-xs" id="wq-btn-del-all" title="Supprimer l'ensemble des observations du buffer" style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.25); color:#f87171; padding:4px 7px; border-radius:5px; font-weight:700; font-size:11px; cursor:pointer;">
                                💥 Tout vider
                            </button>
                        ` : ''}
                        ${engine.running ? `
                            <button class="wq-btn-danger" id="wq-btn-stop-all" style="background:#ef4444; color:white; border:none; padding:5px 12px; border-radius:6px; font-weight:800; cursor:pointer; font-size:12px; box-shadow:0 2px 6px rgba(239,68,68,0.4);">
                                🛑 Interrompre l'import
                            </button>
                        ` : `
                            <button class="wq-btn-primary" id="wq-btn-run-all" ${totalSelectionnes === 0 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
                                ▶️ Ranger ce soir (${totalSelectionnes})
                            </button>
                        `}
                    </div>
                </div>
                <!-- BANDEAU PLANIFICATEUR 20H30 BLEU -->
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(15,23,42,0.85); border:1px solid rgba(255,255,255,0.09); border-radius:6px; padding:5px 9px; margin-bottom:8px; font-size:11px;">
                    <div style="display:flex; align-items:center; gap:6px; overflow:hidden;">
                        <span>⏰</span>
                        <span style="color:#e2e8f0; font-weight:600;">Rangement auto 20h30 :</span>
                        <span style="color:${surBleu ? (auto20h30Actif ? '#34d399' : '#fbbf24') : '#94a3b8'}; font-weight:700;">
                            ${surBleu ? (auto20h30Actif ? '✅ Actif sur BLEU' : '⏸️ Suspendu') : '🔒 Désactivé (Poste secondaire)'}
                        </span>
                    </div>
                    <div style="display:flex; gap:4px; align-items:center;">
                        ${surBleu ? `
                            <button id="wq-btn-toggle-auto20" style="background:${auto20h30Actif ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.1)'}; color:${auto20h30Actif ? '#34d399' : '#cbd5e1'}; border:1px solid ${auto20h30Actif ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.2)'}; padding:2px 7px; border-radius:4px; font-size:10px; cursor:pointer;" title="Suspendre ou réactiver le rangement automatique de 20h30">
                                ${auto20h30Actif ? 'Suspendre' : 'Activer'}
                            </button>
                        ` : `
                            <button id="wq-btn-claim-bleu" style="background:transparent; color:#94a3b8; border:1px solid rgba(255,255,255,0.15); padding:2px 6px; border-radius:4px; font-size:9.5px; cursor:pointer;" title="Cliquer si ce poste est l'ordinateur BLEU (Dr [NOM])">
                                Activer sur ce poste (BLEU)
                            </button>
                        `}
                    </div>
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                    ${htmlBuffer || '<div style="color:#94a3b8; text-align:center; padding:15px;">Toutes les observations sont rangées ! 🎉</div>'}
                </div>
                ${htmlRecent ? `
                    <div style="border-top: 1px solid rgba(255,255,255,0.06); padding-top:6px; margin-top:4px;">
                        <div style="font-size:10px; font-weight:700; color:#64748b; margin-bottom:3px;">JOURNAL D'AUDIT RÉCENT</div>
                        ${htmlRecent}
                    </div>
                ` : ''}
            </div>
            <div class="wq-panel-footer">
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <button class="wq-footer-link" id="wq-btn-open-import" style="color:#a855f7; border-color:rgba(168,85,247,0.4);" title="Coller du texte ou absorber un batch">📥 Importer / Coller</button>
                    ${engine.running ? `<button class="wq-footer-link" id="wq-btn-stop-footer" style="background:#ef4444; color:white; font-weight:700; border:none;">🛑 Interrompre</button>` : ''}
                    <button class="wq-footer-link" id="wq-btn-force-clear" title="Réinitialiser le verrou WEDA">🔓 Débloquer</button>
                    <button class="wq-footer-link" id="wq-btn-open-cockpit" title="Ouvrir le tableau de bord plein écran" style="color:#38bdf8; border-color:rgba(56,189,248,0.3);">⚡ Cockpit plein écran</button>
                </div>
                <span style="font-size:10px; color:#64748b;">${IS_WEDA ? 'WEDA' : (IS_HEIDI ? 'Heidi' : 'Pont')} • v${VERSION_ORCHESTRATEUR}</span>
            </div>
        `;
        // Événements Toolbar & Header
        const btnCollapse = widgetElement.querySelector('#wq-btn-collapse');
        if (btnCollapse) {
            btnCollapse.onclick = (e) => { e.stopPropagation(); setEstReduit(true); actualiserWidgetVisuel(); };
        }
        const btnClose = widgetElement.querySelector('#wq-btn-close');
        if (btnClose) {
            btnClose.onclick = (e) => {
                e.stopPropagation();
                if (widgetElement) {
                    widgetElement.style.opacity = '0';
                    setTimeout(() => { try { widgetElement.remove(); widgetElement = null; } catch(e) {} }, 200);
                }
            };
        }
        const checkAll = widgetElement.querySelector('#wq-check-all');
        if (checkAll) {
            checkAll.onchange = (e) => { WedaCockpit.selectionnerToutes(e.target.checked); };
        }
        const btnToggleAuto20 = widgetElement.querySelector('#wq-btn-toggle-auto20');
        if (btnToggleAuto20) {
            btnToggleAuto20.onclick = (e) => {
                e.stopPropagation();
                const cur = GM_getValue(CLE_WEDA_AUTO_20H30_ENABLED, true);
                GM_setValue(CLE_WEDA_AUTO_20H30_ENABLED, !cur);
                actualiserWidgetVisuel();
            };
        }
        const btnClaimBleu = widgetElement.querySelector('#wq-btn-claim-bleu');
        if (btnClaimBleu) {
            btnClaimBleu.onclick = (e) => {
                e.stopPropagation();
                if (confirm("Confirmer que cet ordinateur est bien le poste BLEU (Dr [NOM]) dédié aux rangements du soir à 20h30 ?")) {
                    GM_setValue(CLE_WEDA_IS_BLEU_HOST, true);
                    GM_setValue(CLE_WEDA_IS_BLEU_HOST + '_MANUEL', true);
                    GM_setValue(CLE_WEDA_AUTO_20H30_ENABLED, true);
                    estHostBleuDetecte = true;
                    actualiserWidgetVisuel();
                }
            };
        }
        const btnRunAll = widgetElement.querySelector('#wq-btn-run-all');
        if (btnRunAll && !engine.running) {
            btnRunAll.onclick = (e) => { e.stopPropagation(); WedaCockpit.lancerRangementSoir(); };
        }
        const btnRetryAllErrors = widgetElement.querySelector('#wq-btn-retry-all-errors');
        if (btnRetryAllErrors && !engine.running) {
            btnRetryAllErrors.onclick = (e) => {
                e.stopPropagation();
                const q = getDeferredQueue();
                let count = 0;
                q.forEach(it => {
                    if (it.status === 'erreur' || it.status === 'error') {
                        it.status = 'en_attente';
                        delete it.erreurMessage;
                        it.selectionne = true;
                        count++;
                    }
                });
                if (count > 0) {
                    sauvegarderDeferredQueue(q);
                    WedaCockpit.lancerRangementSoir();
                }
            };
        }
        const btnStopAll = widgetElement.querySelector('#wq-btn-stop-all');
        if (btnStopAll) {
            btnStopAll.onclick = (e) => { e.stopPropagation(); WedaCockpit.interrompreRangement(); };
        }
        const btnStopFooter = widgetElement.querySelector('#wq-btn-stop-footer');
        if (btnStopFooter) {
            btnStopFooter.onclick = (e) => { e.stopPropagation(); WedaCockpit.interrompreRangement(); };
        }
        const btnOpenImport = widgetElement.querySelector('#wq-btn-open-import');
        if (btnOpenImport) {
            btnOpenImport.onclick = (e) => {
                e.stopPropagation();
                ouvrirModalImportBatch();
            };
        }
        const btnClearDone = widgetElement.querySelector('#wq-btn-clear-done');
        if (btnClearDone) {
            btnClearDone.onclick = (e) => {
                e.stopPropagation();
                WedaCockpit.viderTermines();
            };
        }
        const btnDelSel = widgetElement.querySelector('#wq-btn-del-sel');
        if (btnDelSel) {
            btnDelSel.onclick = (e) => {
                e.stopPropagation();
                if (confirm(`Supprimer les ${totalSelectionnes} observation(s) sélectionnée(s) du buffer ?`)) {
                    WedaCockpit.supprimerSelection();
                }
            };
        }
        const btnDelAll = widgetElement.querySelector('#wq-btn-del-all');
        if (btnDelAll) {
            btnDelAll.onclick = (e) => {
                e.stopPropagation();
                const q = getDeferredQueue();
                if (confirm(`⚠️ Supprimer TOUTES les ${q.length} observations du buffer ?\nCette action va vider complètement la file d'attente.`)) {
                    WedaCockpit.supprimerTout();
                }
            };
        }
        const btnClear = widgetElement.querySelector('#wq-btn-force-clear');
        if (btnClear) {
            btnClear.onclick = (e) => {
                e.stopPropagation();
                if (confirm('Forcer le déblocage du verrou WEDA ?')) WedaCockpit.clearAll();
            };
        }
        const btnOpenCockpit = widgetElement.querySelector('#wq-btn-open-cockpit');
        if (btnOpenCockpit) {
            btnOpenCockpit.onclick = (e) => {
                e.stopPropagation();
                if (window.PontsHub && typeof window.PontsHub.openCockpitTab === 'function') window.PontsHub.openCockpitTab();
                else window.open('http://localhost:8000/cockpit', '_blank');
            };
        }
        // Événements par ligne d'observation
        widgetElement.querySelectorAll('.wq-item-check').forEach(chk => {
            chk.onchange = (e) => {
                e.stopPropagation();
                WedaCockpit.toggleSelection(chk.dataset.id);
            };
        });
        widgetElement.querySelectorAll('.wq-btn-edit').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                ouvrirModalEditionIdentite(btn.dataset.id);
            };
        });
        widgetElement.querySelectorAll('.wq-btn-retry').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const queue = getDeferredQueue();
                const it = queue.find(x => x.id === id);
                if (it) {
                    it.status = 'en_attente';
                    delete it.erreurMessage;
                    it.selectionne = true;
                    sauvegarderDeferredQueue(queue);
                }
                WedaCockpit.rangerImmediatement(id);
            };
        });
        widgetElement.querySelectorAll('.wq-btn-run-unit').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                WedaCockpit.rangerImmediatement(btn.dataset.id);
            };
        });
        widgetElement.querySelectorAll('.wq-btn-del').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                WedaCockpit.supprimerObservation(btn.dataset.id);
            };
        });
        widgetElement.querySelectorAll('.wq-item-preview, .wq-patient-info').forEach(el => {
            el.onclick = (e) => {
                e.stopPropagation();
                const card = el.closest('.wq-item-card');
                if (card && card.dataset.id) {
                    ouvrirModalVisualisationObservation(card.dataset.id);
                }
            };
        });
    }
    /************************************************************
     * SURVEILLANCE TEMPS RÉEL (CHANGE LISTENERS & TIMER)
     ************************************************************/
    if (!IS_HEIDI) {
        try {
            GM_addValueChangeListener(CLE_WEDA_WORKER_MUTEX, actualiserWidgetVisuel);
            GM_addValueChangeListener(CLE_WEDA_DEFERRED_QUEUE, actualiserWidgetVisuel);
            GM_addValueChangeListener(CLE_COCKPIT_ENGINE_STATE, actualiserWidgetVisuel);
        } catch (e) {}
    }
    window.toggleWedaCockpit = function () {
        const reduit = getEstReduit();
        setEstReduit(!reduit);
        actualiserWidgetVisuel();
    };
    function absorberFileLocaleVersGM(eventDetail) {
        try {
            const merged = getDeferredQueue();
            if (eventDetail && typeof eventDetail === 'object' && eventDetail.id && eventDetail.texte !== undefined) {
                const idx = merged.findIndex(it => it && it.id === eventDetail.id);
                if (idx === -1) {
                    merged.unshift(eventDetail);
                } else {
                    merged[idx] = Object.assign({}, merged[idx], eventDetail);
                }
                postToDeferredQueueHub({ action: 'add', item: eventDetail });
            }
            GM_setValue(CLE_WEDA_DEFERRED_QUEUE, merged);
            try { localStorage.setItem(CLE_WEDA_DEFERRED_QUEUE, JSON.stringify(merged)); } catch(e) {}
        } catch(e) {}
    }
    window.addEventListener('storage', function(e) {
        if (e.key === CLE_WEDA_DEFERRED_QUEUE) {
            if (!window.__PONTS_EXTENSION_ACTIVE__) {
                absorberFileLocaleVersGM(null);
            }
            actualiserWidgetVisuel();
        }
    });
    window.addEventListener('AUTO_HH_NOTIF_QUEUE', function(e) {
        const d = e && e.detail ? e.detail : null;
        if (!d || (!d.fromOrchestrator && !d.fromExtensionSync && !d.remote)) {
            absorberFileLocaleVersGM(d);
        }
        actualiserWidgetVisuel();
    });
    window.addEventListener('AUTO_HH_TOGGLE_COCKPIT', function () {
        const reduit = getEstReduit();
        setEstReduit(!reduit);
        actualiserWidgetVisuel();
    });
    try {
        unsafeWindow.toggleWedaCockpit = window.toggleWedaCockpit;
        unsafeWindow.WedaCockpit = WedaCockpit;
    } catch (e) {}
    if (IS_COCKPIT_PAGE) {
        try {
            unsafeWindow.WedaCockpit = WedaCockpit;
            unsafeWindow.getDeferredQueue = getDeferredQueue;
            unsafeWindow.sauvegarderDeferredQueue = WedaCockpit.sauvegarderDeferredQueue;
            unsafeWindow.supprimerObservation = WedaCockpit.supprimerObservation;
            unsafeWindow.supprimerSelection = WedaCockpit.supprimerSelection;
            unsafeWindow.supprimerTout = WedaCockpit.supprimerTout;
            unsafeWindow.viderTermines = WedaCockpit.viderTermines;
            unsafeWindow.modifierObservation = WedaCockpit.modifierObservation;
            unsafeWindow.lancerRangementSoir = WedaCockpit.lancerRangementSoir;
            unsafeWindow.rangerImmediatement = WedaCockpit.rangerImmediatement;
            if (typeof unsafeWindow.rechargerDonnees === 'function') {
                unsafeWindow.rechargerDonnees(true);
            }
            if (typeof unsafeWindow.chargerDonneesReseau === 'function') {
                unsafeWindow.chargerDonneesReseau(true);
            }
        } catch (e) {}
        window.WedaCockpit = WedaCockpit;
        window.addEventListener('message', function(ev) {
            if (!ev.data || typeof ev.data !== 'object') return;
            try {
                if (ev.data.type === 'COCKPIT_SAVE_QUEUE' && Array.isArray(ev.data.items)) {
                    WedaCockpit.sauvegarderDeferredQueue(ev.data.items);
                } else if (ev.data.type === 'COCKPIT_SUPPRIMER_ITEM' && ev.data.id) {
                    WedaCockpit.supprimerObservation(ev.data.id);
                } else if (ev.data.type === 'COCKPIT_SUPPRIMER_SELECTION') {
                    WedaCockpit.supprimerSelection();
                } else if (ev.data.type === 'COCKPIT_SUPPRIMER_TOUT') {
                    WedaCockpit.supprimerTout();
                } else if (ev.data.type === 'COCKPIT_VIDER_TERMINES') {
                    WedaCockpit.viderTermines();
                } else if (ev.data.type === 'COCKPIT_MODIFIER_ITEM' && ev.data.id && ev.data.patch) {
                    WedaCockpit.modifierObservation(ev.data.id, ev.data.patch);
                } else if (ev.data.type === 'COCKPIT_RUN_BATCH') {
                    WedaCockpit.lancerRangementSoir();
                } else if (ev.data.type === 'COCKPIT_RUN_ITEM' && ev.data.id) {
                    WedaCockpit.rangerImmediatement(ev.data.id);
                }
            } catch(e) {
                console.warn('[WEDA COCKPIT] Erreur traitement message cockpit :', e);
            }
        });
        try {
            GM_addValueChangeListener(CLE_WEDA_DEFERRED_QUEUE, (key, oldVal, newVal, remote) => {
                if (!remote) return;
                try {
                    if (typeof unsafeWindow.rechargerDonneesDebounced === 'function') {
                        unsafeWindow.rechargerDonneesDebounced();
                    } else if (typeof unsafeWindow.rechargerDonnees === 'function') {
                        unsafeWindow.rechargerDonnees(false);
                    }
                } catch (e) {}
            });
        } catch (e) {}
        console.info(`[WEDA COCKPIT] Dashboard Plein Écran synchronisé via Tampermonkey sur ${location.href}`);
        return;
    }
    async function extraireEtEnvoyerBiosVersHeidi(grid, isAuto17h = false) {
        if (!grid) return false;
        let texte = "LISTE DES RÉSULTATS DE BIOLOGIE (HPRIM) :\n\n";
        grid.querySelectorAll('tr').forEach((row) => {
            if (row.classList.contains('grid-header')) return;
            const cols = row.querySelectorAll('td');
            if (cols.length >= 7) {
                const dateRes = (cols[0].innerText || cols[0].textContent || '').trim();
                const type = (cols[1].innerText || cols[1].textContent || '').trim();
                const nom = (cols[2].innerText || cols[2].textContent || '').trim();
                const prenom = (cols[3].innerText || cols[3].textContent || '').trim();
                const dateNaiss = (cols[4].innerText || cols[4].textContent || '').trim();
                const praticien = (cols[5].innerText || cols[5].textContent || '').trim();
                const anormalNode = cols[6] ? (cols[6].innerText || cols[6].textContent || '').trim() : '';
                const anormal = anormalNode.includes('AN') ? ' [⚠️ ANORMAL]' : '';
                texte += `- ${nom} ${prenom} (Né(e) le ${dateNaiss}) : ${type} du ${dateRes}${anormal} (Praticien: ${praticien})\n`;
            }
        });

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(texte).catch(() => {});
            }
        } catch (e) {}

        const jobId = 'job_bios17h_' + Date.now();
        const launchId = 'bios17h_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        const job = {
            id: jobId,
            status: 'context_ready',
            patientNom: 'LECTURE',
            patientPrenom: 'Bio',
            contexte: texte,
            timestamp: Date.now()
        };
        GM_setValue('auto_hh_context_job_stable_' + jobId, job);
        const signalData = {
            action: 'start_bios',
            auto17hBio: true,
            patientNom: 'LECTURE',
            patientPrenom: 'Bio',
            patientIdentite: 'LECTURE Bio',
            jobId: jobId,
            launchId: launchId,
            timestamp: Date.now(),
            nonce: Math.random().toString(36).substring(2, 9)
        };
        GM_setValue('auto_hh_signal_stable', signalData);
        GM_setValue('auto_hh_launch_' + launchId, signalData);
        GM_setValue('auto_hh_latest_launch', signalData);

        await sleep(250);
        const urlHeidi = 'https://scribe.heidihealth.com/#AUTO_HH_LAUNCH=' + encodeURIComponent(launchId);
        try {
            if (typeof GM_openInTab === 'function') {
                const tab = GM_openInTab(urlHeidi, { active: !isAuto17h, insert: true });
                if (!tab) window.open(urlHeidi, '_blank');
            } else {
                window.open(urlHeidi, '_blank');
            }
        } catch (e) {
            window.open(urlHeidi, '_blank');
        }
        return true;
    }

    function ajouterBoutonManuelBiosHprimForm() {
        if (!IS_WEDA || window !== window.top) return;
        const pathLow = location.pathname.toLowerCase();
        if (!pathLow.includes('hprimform.aspx') && !pathLow.includes('hprimhistoriqueform.aspx')) return;

        let tries = 0;
        const attempt = () => {
            tries++;
            if (document.getElementById('btn-auto-hh-copie-bios-hprim')) return;
            const grid = document.getElementById('ContentPlaceHolder1_HprimsGrid') || document.querySelector('table[id*="Hprim" i]');
            if (!grid) {
                if (tries < 20) setTimeout(attempt, 400);
                return;
            }
            const btn = document.createElement('button');
            btn.id = 'btn-auto-hh-copie-bios-hprim';
            btn.type = 'button';
            btn.textContent = '🧪 Copier Bios → Heidi (LECTURE Bio)';
            btn.title = 'Copie le tableau HPRIM, ouvre Heidi (LECTURE Bio) et colle la liste dans le Contexte';
            btn.style.cssText = 'background:#E5A910; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:700; margin:6px 0 8px 0; font-size:12.5px; box-shadow:0 2px 4px rgba(0,0,0,0.2); display:inline-flex; align-items:center; gap:6px;';
            btn.onclick = async (e) => {
                e.preventDefault();
                e.stopPropagation();
                btn.disabled = true;
                btn.textContent = '⏳ Envoi vers Heidi...';
                await extraireEtEnvoyerBiosVersHeidi(grid, false);
                btn.textContent = '✅ Envoyé dans Heidi !';
                setTimeout(() => {
                    btn.disabled = false;
                    btn.textContent = '🧪 Copier Bios → Heidi (LECTURE Bio)';
                }, 2500);
            };
            grid.parentElement.insertBefore(btn, grid);
        };
        attempt();
    }

    let routine17hBiosEnCours = false;
    async function verifierEtLancerRoutine17hBiosHprim() {
        if (!IS_WEDA || routine17hBiosEnCours || window !== window.top) return;
        if (!location.pathname.toLowerCase().includes('hprimform.aspx')) return;

        if (window.__PONTS_GM_READY__) {
            try { await window.__PONTS_GM_READY__; } catch (e) {}
        }

        const hasHash = (location.hash || '').includes('AUTO_17H_BIOS=1');
        let job17h = null;
        try { job17h = GM_getValue('AUTO_17H_BIOS_JOB', null); } catch (e) {}
        const jobActif = job17h && job17h.active && (Date.now() - Number(job17h.ts || 0) < 5 * 60 * 1000);
        if (!hasHash && !jobActif) return;

        routine17hBiosEnCours = true;
        try { GM_deleteValue('AUTO_17H_BIOS_JOB'); } catch (e) {}
        if (hasHash) {
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        }

        let grid = null;
        for (let t = 0; t < 20; t++) {
            grid = document.getElementById('ContentPlaceHolder1_HprimsGrid') || document.querySelector('table[id*="Hprim" i]');
            if (grid) break;
            await sleep(500);
        }
        if (!grid) {
            setTimeout(() => { try { window.close(); } catch (e) {} }, 1000);
            return;
        }

        await extraireEtEnvoyerBiosVersHeidi(grid, true);
        setTimeout(() => { try { window.close(); } catch (e) {} }, 1500);
    }

    function actualiserBanniereCollisionBatchWeda() {
        if (!IS_WEDA || isWorkerTab() || !document.body) return;
        const active = estBatchWedaEnCours();
        let banner = document.getElementById('weda-batch-collision-banner');
        if (!active) {
            if (banner) banner.remove();
            return;
        }
        const m = getMutexActif();
        const labelTxt = (m && m.label) ? String(m.label) : 'Batch WEDA en cours';
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'weda-batch-collision-banner';
            banner.style.cssText = 'position:fixed; top:0; left:0; right:0; z-index:2147483646; background:linear-gradient(135deg,#991b1b,#b45309); color:#fff; padding:7px 14px; font-family:system-ui,-apple-system,sans-serif; font-size:12.5px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:12px; box-shadow:0 4px 16px rgba(0,0,0,0.35); border-bottom:2px solid #fde047;';
            const span = document.createElement('span');
            span.id = 'weda-batch-collision-text';
            const stopBtn = document.createElement('button');
            stopBtn.type = 'button';
            stopBtn.textContent = '🛑 Interrompre le batch';
            stopBtn.style.cssText = 'background:#450a0a; color:#fef2f2; border:1px solid #fecaca; border-radius:6px; padding:3px 10px; font-size:11.5px; font-weight:800; cursor:pointer;';
            stopBtn.onclick = () => WedaCockpit.interrompreRangement();
            banner.appendChild(span);
            banner.appendChild(stopBtn);
            document.body.appendChild(banner);
        }
        const txtEl = banner.querySelector('#weda-batch-collision-text');
        if (txtEl) {
            txtEl.textContent = `⚠️ BATCH WEDA EN COURS (${labelTxt}) — Ne pas ouvrir un autre dossier patient dans WEDA pour éviter de mélanger les observations !`;
        }
    }

    if (isWorkerTab()) {
        setInterval(runSequentialEngineTick, 800);
    } else {
        if (!IS_HEIDI) {
            actualiserWidgetVisuel();
            actualiserBanniereCollisionBatchWeda();
            try {
                GM_addValueChangeListener(CLE_WEDA_WORKER_MUTEX, actualiserBanniereCollisionBatchWeda);
                GM_addValueChangeListener(CLE_COCKPIT_ENGINE_STATE, actualiserBanniereCollisionBatchWeda);
            } catch (e) {}
            setInterval(() => {
                surveillerAvancementMoteur();
                actualiserWidgetVisuel();
                actualiserBanniereCollisionBatchWeda();
            }, INTERVALLE_SURVEILLANCE_MS);
            window.addEventListener('focus', synchroniserStatutsDepuisHubReseau);
            setTimeout(synchroniserStatutsDepuisHubReseau, 1500);
            // Détection du poste BLEU (Dr [NOM] - 192.168.1.62)
            verifierSiPosteBleu();
            setInterval(verifierSiPosteBleu, 45000);
            // Programmateur de rangement automatique à 20h00 (tous les PC) + Routine 17h00 sur BLEU
            setInterval(verifierProgrammationRangement20h30, 15000);
            setTimeout(verifierProgrammationRangement20h30, 3000);
            setInterval(verifierProgrammation17hBleu, 15000);
            setTimeout(verifierProgrammation17hBleu, 4000);
            setTimeout(() => afficherPileErreursMatinBleu(false), 3500);
            ajouterBoutonManuelBiosHprimForm();
            verifierEtLancerRoutine17hBiosHprim();
        }
        try {
            if (window.WedaCockpit) {
                window.WedaCockpit.lancerRoutine17h = () => lancerRoutine17hCourriersEtBios(true);
                window.WedaCockpit.afficherPileErreurs = () => afficherPileErreursMatinBleu(true);
            }
        } catch (e) {}
    }
    console.info(`[WEDA COCKPIT] Orchestrateur & Buffer Central v${VERSION_ORCHESTRATEUR} actif sur ${location.hostname}`);
})();
        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Weda_Orchestrateur_Queue :', err);
    }
})();
})();