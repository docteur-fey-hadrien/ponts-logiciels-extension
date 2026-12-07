/**
 * Ponts Logiciels — Shim GM_* & Synchroniseur Temps Réel Inter-Domaines (MAIN World)
 * Fournit l'intégralité de l'API Tampermonkey (GM_*, GM.*, GM_info) dans un espace mémoire unifié entre tous les scripts
 * et synchronise automatiquement les files d'attente localStorage entre WEDA, Heidi, CareSquad, Idomed, MFM, NetSoins et Cockpit.
 * Canal cross-world synchrone par attribut DOM + fallback window.postMessage.
 */
(function () {
    'use strict';

    if (window.top !== window.self) return;
    try {
        const _pathLow = (location.pathname || '').toLowerCase();
        if (
            _pathLow.includes('binarydata.aspx') ||
            _pathLow.includes('popupviewbinary') ||
            _pathLow.includes('popupevenement') ||
            _pathLow.endsWith('.pdf')
        ) {
            return;
        }
    } catch (e) {}

    if (window.__PONTS_GM_SHIM_INITIALIZED__) return;
    window.__PONTS_GM_SHIM_INITIALIZED__ = true;
    window.__PONTS_EXTENSION_ACTIVE__ = true;

    const EVT_FROM_MAIN = '__PONTS_MAIN_TO_ISO__';
    const EVT_TO_MAIN = '__PONTS_ISO_TO_MAIN__';
    const ATTR_M2I = 'data-ponts-m2i';
    const ATTR_I2M = 'data-ponts-i2m';
    const ATTR_INIT_SNAPSHOT = 'data-ponts-init-snapshot';
    const MIRROR_STORAGE_KEY = '__PONTS_GM_MIRROR_V1__';

    const processedMsgIds = new Set();
    let msgSeq = 0;

    function markProcessed(msgId) {
        if (!msgId) return true;
        if (processedMsgIds.has(msgId)) return false;
        processedMsgIds.add(msgId);
        if (processedMsgIds.size > 2000) {
            const oldest = processedMsgIds.values().next().value;
            processedMsgIds.delete(oldest);
        }
        return true;
    }

    // =========================================================================
    // 1. CACHE MÉMOIRE UNIFIÉ & PRÉ-HYDRATATION SYNCHRONE (0ms)
    // =========================================================================

    const GM_CACHE = Object.create(null);
    const VALUE_LISTENERS = new Map(); // listenerId -> { key, callback }
    let nextListenerId = 1;
    let isInternalLocalStorageWrite = false;

    const PENDING_XHR = new Map();
    const PENDING_DOWNLOADS = new Map();
    const PENDING_AGENDA = new Map();
    const PENDING_DISPATCH = new Map();
    const PENDING_OCR = new Map();

    function isSharedLocalStorageKey(key) {
        if (!key || typeof key !== 'string') return false;
        return (
            key.startsWith('auto_hh_') ||
            key.startsWith('AUTO_HH_') ||
            key.startsWith('TM_') ||
            key.startsWith('weda_') ||
            key.startsWith('WEDA_') ||
            key.startsWith('cs_') ||
            key.startsWith('CARESQUAD_') ||
            key.startsWith('IDOMED_') ||
            key.startsWith('CS_') ||
            key.startsWith('PONTS_')
        );
    }

    function safeJsonParse(raw, fallback) {
        if (raw === null || raw === undefined) return fallback;
        if (typeof raw !== 'string') return raw;
        const trimmed = raw.trim();
        if ((trimmed.startsWith('{') && trimmed.endsWith('}')) ||
            (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
            trimmed === 'true' || trimmed === 'false' ||
            (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
            try { return JSON.parse(raw); } catch (e) { return raw; }
        }
        return raw;
    }

    // Pré-hydratation synchrone depuis le miroir localStorage et les clés partagées de l'origine courante
    try {
        const rawMirror = window.localStorage.getItem(MIRROR_STORAGE_KEY);
        if (rawMirror) {
            const parsedMirror = JSON.parse(rawMirror);
            if (parsedMirror && typeof parsedMirror === 'object') {
                for (const [k, v] of Object.entries(parsedMirror)) {
                    GM_CACHE[k] = v;
                }
            }
        }
        for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (isSharedLocalStorageKey(k) && !(k in GM_CACHE)) {
                const rawVal = window.localStorage.getItem(k);
                GM_CACHE[k] = safeJsonParse(rawVal, rawVal);
            }
        }
    } catch (e) {}

    let mirrorPersistTimer = null;
    function isEphemeralMirrorKey(k) {
        return !k ||
            k.startsWith('auto_hh_context_job_') ||
            k.startsWith('cs_job_') ||
            k.startsWith('cs_sms_job_') ||
            k.startsWith('auto_hh_job_') ||
            k.startsWith('auto_hh_transfer_job_stable_') ||
            k.startsWith('auto_hh_launch_') ||
            k.startsWith('weda_batch_note_') ||
            k.startsWith('AUTO_HH_PING_') ||
            k.startsWith('AUTO_HH_PONG_') ||
            k.startsWith('auto_hh_heidi_heartbeat_') ||
            k === 'auto_hh_heidi_active_tab_info' ||
            k === 'auto_hh_signal_stable' ||
            k === 'auto_hh_context_signal_stable' ||
            k === 'auto_hh_notification_globale' ||
            k === 'SC_COORD_TABLE_CACHE_V1' ||
            k === 'SC_COORD_ATCD_CACHE_V1' ||
            k === 'SC_COORD_BATCH_WEDA_V1' ||
            k === 'SC_COORD_BATCH_CS_V1' ||
            k === 'auto_hh_weda_ranged_fingerprints_v1' ||
            k === 'auto_hh_weda_audit_log_v2';
    }
    function persistMirrorCacheImmediate() {
        try {
            isInternalLocalStorageWrite = true;
            const compact = {};
            for (const [k, v] of Object.entries(GM_CACHE)) {
                if (!isEphemeralMirrorKey(k)) {
                    try {
                        const s = JSON.stringify(v);
                        if (!s || s.length <= 150000) {
                            compact[k] = v;
                        }
                    } catch (e) {}
                }
            }
            window.localStorage.setItem(MIRROR_STORAGE_KEY, JSON.stringify(compact));
        } catch (e) {
        } finally {
            isInternalLocalStorageWrite = false;
        }
    }
    function persistMirrorCache() {
        if (mirrorPersistTimer) clearTimeout(mirrorPersistTimer);
        mirrorPersistTimer = setTimeout(() => {
            mirrorPersistTimer = null;
            persistMirrorCacheImmediate();
        }, 1500);
    }
    try {
        window.addEventListener('pagehide', persistMirrorCacheImmediate);
        window.addEventListener('beforeunload', persistMirrorCacheImmediate);
    } catch (e) {}

    function writeSharedKeyToLocalStorage(key, value, deleted = false) {
        if (!isSharedLocalStorageKey(key) || isEphemeralMirrorKey(key)) return;
        try {
            isInternalLocalStorageWrite = true;
            if (deleted || value === undefined || value === null) {
                window.localStorage.removeItem(key);
            } else {
                const serialized = typeof value === 'string' ? value : JSON.stringify(value);
                window.localStorage.setItem(key, serialized);
            }
        } catch (e) {
        } finally {
            isInternalLocalStorageWrite = false;
        }
    }

    function sendToIsolated(payload) {
        const msgId = 'm2i_' + (++msgSeq) + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const envelope = { msgId, payload };
        let consumedSync = false;
        const root = document.documentElement;

        if (root) {
            try {
                const raw = root.getAttribute(ATTR_M2I);
                let arr = [];
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) arr = parsed;
                }
                arr.push(envelope);
                root.setAttribute(ATTR_M2I, JSON.stringify(arr));
                window.dispatchEvent(new Event(EVT_FROM_MAIN));

                const afterRaw = root.getAttribute(ATTR_M2I);
                if (!afterRaw) {
                    consumedSync = true;
                } else {
                    try {
                        const afterArr = JSON.parse(afterRaw);
                        if (Array.isArray(afterArr) && !afterArr.some(it => it && it.msgId === msgId)) {
                            consumedSync = true;
                        }
                    } catch (e) {}
                }
            } catch (e) {}
        }

        if (!consumedSync) {
            try {
                window.postMessage({ __ponts_bridge__: EVT_FROM_MAIN, msgId, payload }, '*');
            } catch (e) {}
        }
    }

    function hasValueListenerForKey(key) {
        if (key === 'auto_hh_weda_deferred_queue_v2' || key === 'auto_hh_day_prep_queue_v1') return true;
        for (const entry of VALUE_LISTENERS.values()) {
            if (entry.key === key && typeof entry.callback === 'function') return true;
        }
        return false;
    }

    function notifyValueListeners(key, oldVal, newVal, remote) {
        for (const entry of VALUE_LISTENERS.values()) {
            if (entry.key === key && typeof entry.callback === 'function') {
                try {
                    entry.callback(key, oldVal, newVal, !!remote);
                } catch (err) {
                    console.warn('[Ponts GM] Erreur listener sur clé', key, err);
                }
            }
        }
        // Si la file d'attente différée change à distance, notifier les écouteurs DOM du Cockpit & Orchestrateur
        if (remote && (key === 'auto_hh_weda_deferred_queue_v2' || key === 'auto_hh_day_prep_queue_v1')) {
            try {
                window.dispatchEvent(new CustomEvent('AUTO_HH_NOTIF_QUEUE', {
                    detail: { fromExtensionSync: true, fromOrchestrator: true, remote: true, key }
                }));
            } catch (e) {}
            try {
                if (typeof window.rechargerDonneesDebounced === 'function') {
                    window.rechargerDonneesDebounced();
                } else if (typeof window.rechargerDonnees === 'function') {
                    window.rechargerDonnees(false);
                }
            } catch (e) {}
        }
    }

    // Promesse de synchronisation initiale avec chrome.storage.local
    let resolveReady;
    let isReadyResolved = false;
    window.__PONTS_GM_IS_READY__ = false;
    window.__PONTS_GM_READY__ = new Promise((resolve) => {
        resolveReady = () => {
            if (!isReadyResolved) {
                isReadyResolved = true;
                window.__PONTS_GM_IS_READY__ = true;
                resolve();
            }
        };
        // Fallback de sécurité à 150ms pour ne jamais bloquer un script
        setTimeout(resolveReady, 150);
    });

    function hydrateFromInitData(rawData) {
        const data = (rawData && typeof rawData === 'object') ? { ...rawData } : {};
        try {
            const localQueueRaw = window.localStorage.getItem('auto_hh_weda_deferred_queue_v2');
            if (localQueueRaw && (!data['auto_hh_weda_deferred_queue_v2'] || (Array.isArray(data['auto_hh_weda_deferred_queue_v2']) && data['auto_hh_weda_deferred_queue_v2'].length === 0))) {
                const parsedLocalQ = safeJsonParse(localQueueRaw, []);
                if (Array.isArray(parsedLocalQ) && parsedLocalQ.length > 0) {
                    data['auto_hh_weda_deferred_queue_v2'] = parsedLocalQ;
                    sendToIsolated({ action: 'STORAGE_SET', key: 'auto_hh_weda_deferred_queue_v2', value: parsedLocalQ });
                }
            }
        } catch (e) {}

        for (const [k, v] of Object.entries(data)) {
            const oldVal = GM_CACHE[k];
            GM_CACHE[k] = v;
            writeSharedKeyToLocalStorage(k, v, false);
            if (JSON.stringify(oldVal) !== JSON.stringify(v)) {
                notifyValueListeners(k, oldVal, v, true);
            }
        }
        persistMirrorCache();
        if (resolveReady) resolveReady();
    }

    // =========================================================================
    // 2. RÉCEPTION DES ÉVÉNEMENTS DU MONDE ISOLATED
    // =========================================================================

    function handleIsolatedMessage(msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'INIT_STORAGE') {
            hydrateFromInitData(msg.data || {});
            return;
        }

        if (msg.type === 'REMOTE_STORAGE_CHANGE') {
            const { key, oldValue, newValue, deleted } = msg;
            const prevInCache = GM_CACHE[key];
            if (deleted || newValue === undefined) {
                delete GM_CACHE[key];
                writeSharedKeyToLocalStorage(key, undefined, true);
            } else {
                GM_CACHE[key] = newValue;
                writeSharedKeyToLocalStorage(key, newValue, false);
            }
            if (!isEphemeralMirrorKey(key)) {
                persistMirrorCache();
            }
            if (hasValueListenerForKey(key) && JSON.stringify(prevInCache) !== JSON.stringify(newValue)) {
                notifyValueListeners(key, prevInCache !== undefined ? prevInCache : oldValue, newValue, true);
            }
            return;
        }

        if (msg.type === 'XHR_RESPONSE') {
            const pending = PENDING_XHR.get(msg.reqId);
            if (!pending) return;
            PENDING_XHR.delete(msg.reqId);
            const res = msg.response || {};
            if (res.ok) {
                if (typeof pending.onload === 'function') {
                    let parsedResponse = res.responseText;
                    if (pending.responseType === 'json') {
                        try { parsedResponse = JSON.parse(res.responseText); } catch (e) {}
                    }
                    try {
                        pending.onload({
                            status: res.status,
                            statusText: res.statusText || '',
                            responseText: res.responseText || '',
                            response: parsedResponse,
                            responseHeaders: res.responseHeaders || '',
                            finalUrl: res.finalUrl || pending.url,
                            readyState: 4
                        });
                    } catch (e) {
                        console.error('[Ponts GM] Erreur dans callback onload XHR :', e);
                    }
                }
            } else if (res.isTimeout) {
                if (typeof pending.ontimeout === 'function') {
                    try { pending.ontimeout(new Error(res.error || 'Timeout')); } catch (e) {}
                } else if (typeof pending.onerror === 'function') {
                    try { pending.onerror(new Error(res.error || 'Timeout')); } catch (e) {}
                }
            } else {
                if (typeof pending.onerror === 'function') {
                    try { pending.onerror(new Error(res.error || 'XHR Error')); } catch (e) {}
                }
            }
            return;
        }

        if (msg.type === 'DOWNLOAD_RESPONSE') {
            const pendingDl = PENDING_DOWNLOADS.get(msg.dlId);
            if (!pendingDl) return;
            PENDING_DOWNLOADS.delete(msg.dlId);
            const res = msg.response || {};
            if (res.ok) {
                if (typeof pendingDl.onload === 'function') {
                    try { pendingDl.onload(res); } catch (e) {}
                }
            } else {
                if (typeof pendingDl.onerror === 'function') {
                    try { pendingDl.onerror(new Error(res.error || 'Download failed')); } catch (e) {}
                }
            }
            return;
        }

        if (msg.type === 'AGENDA_RESPONSE') {
            const cb = PENDING_AGENDA.get(msg.reqId);
            if (cb) {
                PENDING_AGENDA.delete(msg.reqId);
                cb(msg.response || { ok: false, patients: [] });
            }
            return;
        }

        if (msg.type === 'DISPATCH_RESPONSE') {
            const cb = PENDING_DISPATCH.get(msg.reqId);
            if (cb) {
                PENDING_DISPATCH.delete(msg.reqId);
                cb(msg.response || { ok: false });
            }
            return;
        }

        if (msg.type === 'OCR_RESPONSE') {
            const cb = PENDING_OCR.get(msg.reqId);
            if (cb) {
                PENDING_OCR.delete(msg.reqId);
                cb(msg.result || { ok: false, error: 'Réponse OCR vide' });
            }
            return;
        }

        if (msg.type === 'SCRAPE_AGENDA_NOW') {
            let result = { patients: [], source: location.hostname };
            try {
                if (typeof window.__PONTS_SCRAPE_LOCAL_AGENDA__ === 'function') {
                    result = window.__PONTS_SCRAPE_LOCAL_AGENDA__();
                }
            } catch (e) {}
            sendToIsolated({
                action: 'SCRAPE_AGENDA_RESULT',
                reqId: msg.reqId,
                result
            });
            return;
        }

        if (msg.type === 'SOFTWARE_ACTION') {
            try {
                window.dispatchEvent(new CustomEvent('__PONTS_SOFTWARE_ACTION__', {
                    detail: msg.data
                }));
            } catch (e) {}
            return;
        }
    }

    function drainIsolatedQueue() {
        const root = document.documentElement;
        if (!root) return;
        const raw = root.getAttribute(ATTR_I2M);
        if (!raw) return;
        root.removeAttribute(ATTR_I2M);
        try {
            const arr = JSON.parse(raw);
            if (!Array.isArray(arr)) return;
            for (const env of arr) {
                if (env && markProcessed(env.msgId)) {
                    handleIsolatedMessage(env.payload);
                }
            }
        } catch (e) {}
    }

    window.addEventListener(EVT_TO_MAIN, drainIsolatedQueue);

    window.addEventListener('message', (event) => {
        if (event.source !== window || !event.data || event.data.__ponts_bridge__ !== EVT_TO_MAIN) return;
        if (markProcessed(event.data.msgId)) {
            handleIsolatedMessage(event.data.payload);
        }
    });

    // Hydratation immédiate depuis le snapshot si ISOLATED l'a déjà écrit
    if (document.documentElement) {
        const snapshotRaw = document.documentElement.getAttribute(ATTR_INIT_SNAPSHOT);
        if (snapshotRaw) {
            try {
                const parsedSnap = JSON.parse(snapshotRaw);
                hydrateFromInitData(parsedSnap);
            } catch (e) {}
            try { document.documentElement.removeAttribute(ATTR_INIT_SNAPSHOT); } catch (e) {}
        }
    }

    drainIsolatedQueue();

    // Demander immédiatement l'état initial au cas où gm_bridge_isolated était prêt avant
    sendToIsolated({ action: 'REQUEST_INIT' });

    const WORKER_SESSION_KEYS = new Set([
        'AUTO_HH_IS_WORKER',
        'AUTO_HH_IS_CONTEXT_WORKER',
        'AUTO_HH_IS_BATCH_WORKER',
        'WEDA_ORCHESTRATEUR_WORKER',
        'WEDA_ORCHESTRATEUR_BATCH',
        'WEDA_ORCHESTRATEUR_JOB_ID',
        'TM_WEDA_IS_RANGER_WORKER_TAB',
        'AUTO_HH_OBSERVATION_SAVED',
        'WEDA_TRANSITION_NEXT_BATCH',
        'WEDA_ITEM_JUST_SAVED',
        'SC_COORD_IS_WORKER_TAB',
        'WEDA_DIRECT_IMPORT_ACTIVE',
        'WEDA_ATCD_BG_CLOSE_AFTER_EXIT',
        'auto_hh_weda_worker_job_stable',
        'auto_hh_weda_context_worker_job_stable',
        'auto_hh_active_transfer_job_v1',
        'auto_hh_active_context_job_v2'
    ]);
    const STICKY_WORKER_KEY = '__PONTS_IS_WEDA_WORKER_TAB__';
    let isKnownWorkerTab = false;
    let unthrottledTimersInstalled = false;

    function installUnthrottledWorkerTimers() {
        if (unthrottledTimersInstalled) return;
        try {
            if (typeof Worker !== 'function' || typeof Blob !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
                return;
            }
            const workerSrc = `
                const timers = new Map();
                self.onmessage = function(e) {
                    const d = e.data;
                    if (!d) return;
                    if (d.cmd === 'setTimeout') {
                        const tid = setTimeout(() => {
                            timers.delete(d.id);
                            self.postMessage({ cmd: 'fire', id: d.id, once: true });
                        }, d.delay);
                        timers.set(d.id, { kind: 'timeout', tid });
                    } else if (d.cmd === 'setInterval') {
                        const tid = setInterval(() => {
                            self.postMessage({ cmd: 'fire', id: d.id, once: false });
                        }, d.delay);
                        timers.set(d.id, { kind: 'interval', tid });
                    } else if (d.cmd === 'clear') {
                        const entry = timers.get(d.id);
                        if (entry) {
                            if (entry.kind === 'timeout') clearTimeout(entry.tid);
                            else clearInterval(entry.tid);
                            timers.delete(d.id);
                        }
                    }
                };
            `;
            const nativeSetTimeout = window.setTimeout.bind(window);
            const nativeClearTimeout = window.clearTimeout.bind(window);
            const nativeSetInterval = window.setInterval.bind(window);
            const nativeClearInterval = window.clearInterval.bind(window);

            const blob = new Blob([workerSrc], { type: 'application/javascript' });
            const blobUrl = URL.createObjectURL(blob);
            const timerWorker = new Worker(blobUrl);
            nativeSetTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }, 5000);

            let nextId = 1;
            const callbacks = new Map();

            timerWorker.onmessage = function (e) {
                const d = e.data;
                if (!d || d.cmd !== 'fire') return;
                const entry = callbacks.get(d.id);
                if (!entry) return;
                if (d.once) callbacks.delete(d.id);
                try {
                    if (typeof entry.fn === 'function') {
                        entry.fn.apply(window, entry.args);
                    } else if (typeof entry.fn === 'string') {
                        (0, eval)(entry.fn);
                    }
                } catch (err) {
                    setTimeout(() => { throw err; }, 0);
                }
            };

            timerWorker.onerror = function () {
                unthrottledTimersInstalled = false;
                window.__PONTS_UNTHROTTLED_TIMERS_ACTIVE__ = false;
                window.setTimeout = nativeSetTimeout;
                window.clearTimeout = nativeClearTimeout;
                window.setInterval = nativeSetInterval;
                window.clearInterval = nativeClearInterval;
                try {
                    const pending = Array.from(callbacks.values());
                    callbacks.clear();
                    pending.forEach(entry => {
                        try {
                            if (entry.kind === 'interval') {
                                nativeSetInterval(entry.fn, entry.delay, ...(entry.args || []));
                            } else {
                                nativeSetTimeout(entry.fn, entry.delay, ...(entry.args || []));
                            }
                        } catch (e2) {}
                    });
                } catch (e) {}
            };

            window.setTimeout = function (fn, delay, ...args) {
                const id = nextId++;
                const ms = Math.max(0, Number(delay) || 0);
                callbacks.set(id, { kind: 'timeout', delay: ms, fn, args });
                timerWorker.postMessage({ cmd: 'setTimeout', id, delay: ms });
                return id;
            };
            window.clearTimeout = function (id) {
                if (callbacks.has(id)) {
                    callbacks.delete(id);
                    timerWorker.postMessage({ cmd: 'clear', id });
                } else {
                    nativeClearTimeout(id);
                }
            };
            window.setInterval = function (fn, delay, ...args) {
                const id = nextId++;
                const ms = Math.max(10, Number(delay) || 10);
                callbacks.set(id, { kind: 'interval', delay: ms, fn, args });
                timerWorker.postMessage({ cmd: 'setInterval', id, delay: ms });
                return id;
            };
            window.clearInterval = function (id) {
                if (callbacks.has(id)) {
                    callbacks.delete(id);
                    timerWorker.postMessage({ cmd: 'clear', id });
                } else {
                    nativeClearInterval(id);
                }
            };

            unthrottledTimersInstalled = true;
            window.__PONTS_UNTHROTTLED_TIMERS_ACTIVE__ = true;
        } catch (e) {}
    }

    function detectAndPersistWorkerFlag() {
        try {
            const host = String(location.hostname || '').toLowerCase();
            if (!host.includes('weda.fr') && !host.includes('caresquad.fr')) return false;
            const hash = String(location.hash || '');
            const hasWorkerHash = (
                hash.includes('WEDA_WORKER') ||
                hash.includes('AUTO_HH_WEDA_WORKER') ||
                hash.includes('WEDA_QUEUE_WORKER') ||
                hash.includes('auto_range_notes') ||
                hash.includes('cs_job') ||
                hash.includes('SC_COORD_WORKER') ||
                hash.includes('AUTO_IMPORT_ROUTE=weda_atcd') ||
                hash.includes('AUTO_DMP_JOB')
            );
            let hasWorkerSession = false;
            try {
                if (window.sessionStorage.getItem(STICKY_WORKER_KEY) === 'true') {
                    hasWorkerSession = true;
                } else {
                    for (const k of WORKER_SESSION_KEYS) {
                        if (window.sessionStorage.getItem(k)) {
                            hasWorkerSession = true;
                            break;
                        }
                    }
                }
            } catch (e) {}
            if (hasWorkerHash || hasWorkerSession) {
                isKnownWorkerTab = true;
                try { window.sessionStorage.setItem(STICKY_WORKER_KEY, 'true'); } catch (e) {}
                installUnthrottledWorkerTimers();
            }
            return isKnownWorkerTab;
        } catch (e) {
            return false;
        }
    }
    detectAndPersistWorkerFlag();
    try { window.addEventListener('hashchange', detectAndPersistWorkerFlag); } catch (e) {}

    // =========================================================================
    // 3. INTERCEPTION TRANSPARENTE DE LOCALSTORAGE POUR SYNCHRO CROSS-ORIGINE
    // =========================================================================

    try {
        const origSetItem = Storage.prototype.setItem;
        const origRemoveItem = Storage.prototype.removeItem;

        Storage.prototype.setItem = function (key, value) {
            origSetItem.call(this, key, value);
            if (this === window.sessionStorage && WORKER_SESSION_KEYS.has(key) && value && location.hostname.includes('weda.fr')) {
                isKnownWorkerTab = true;
                try { origSetItem.call(window.sessionStorage, STICKY_WORKER_KEY, 'true'); } catch (e) {}
            }
            if (!isInternalLocalStorageWrite && this === window.localStorage && isSharedLocalStorageKey(key)) {
                const parsed = safeJsonParse(value, value);
                const hadKey = key in GM_CACHE;
                const oldVal = GM_CACHE[key];
                if (hadKey && JSON.stringify(oldVal) === JSON.stringify(parsed)) {
                    return;
                }
                GM_CACHE[key] = parsed;
                if (!isEphemeralMirrorKey(key)) {
                    persistMirrorCache();
                }
                sendToIsolated({ action: 'STORAGE_SET', key, value: parsed });
                if (!hadKey || JSON.stringify(oldVal) !== JSON.stringify(parsed)) {
                    notifyValueListeners(key, oldVal, parsed, false);
                }
            }
        };

        Storage.prototype.removeItem = function (key) {
            origRemoveItem.call(this, key);
            if (!isInternalLocalStorageWrite && this === window.localStorage && isSharedLocalStorageKey(key)) {
                const oldVal = GM_CACHE[key];
                delete GM_CACHE[key];
                if (!isEphemeralMirrorKey(key)) {
                    persistMirrorCache();
                }
                sendToIsolated({ action: 'STORAGE_DEL', key });
                if (oldVal !== undefined) {
                    notifyValueListeners(key, oldVal, undefined, false);
                }
            }
        };
    } catch (e) {}

    // =========================================================================
    // 4. IMPLÉMENTATION COMPLÈTE DES FONCTIONS GM_* & GM.* SUR WINDOW
    // =========================================================================

    window.unsafeWindow = window;

    window.GM_info = {
        script: {
            name: 'Ponts Logiciels Extension',
            version: '4.3.3'
        },
        version: '4.3.3',
        scriptHandler: 'PontsExtension'
    };

    function cloneCacheValue(val) {
        if (!val || typeof val !== 'object') return val;
        if (typeof structuredClone === 'function') {
            try { return structuredClone(val); } catch (e) {}
        }
        try { return JSON.parse(JSON.stringify(val)); } catch (e) { return val; }
    }

    window.GM_getValue = function (key, defaultValue) {
        if (key in GM_CACHE && GM_CACHE[key] !== undefined) {
            return cloneCacheValue(GM_CACHE[key]);
        }
        try {
            const raw = window.localStorage.getItem(key);
            if (raw !== null) {
                const parsed = safeJsonParse(raw, raw);
                GM_CACHE[key] = parsed;
                return parsed;
            }
        } catch (e) {}
        return defaultValue;
    };

    window.GM_setValue = function (key, value) {
        const oldVal = GM_CACHE[key];
        if ((typeof value !== 'object' || value === null) && key in GM_CACHE && oldVal === value) {
            return;
        }
        const clonedVal = cloneCacheValue(value);
        GM_CACHE[key] = clonedVal;
        writeSharedKeyToLocalStorage(key, clonedVal, false);
        if (!isEphemeralMirrorKey(key)) {
            persistMirrorCache();
        }
        sendToIsolated({ action: 'STORAGE_SET', key, value: clonedVal });
        notifyValueListeners(key, oldVal, clonedVal, false);
    };

    window.GM_deleteValue = function (key) {
        const oldVal = GM_CACHE[key];
        delete GM_CACHE[key];
        writeSharedKeyToLocalStorage(key, undefined, true);
        if (!isEphemeralMirrorKey(key)) {
            persistMirrorCache();
        }
        sendToIsolated({ action: 'STORAGE_DEL', key });
        if (oldVal !== undefined) {
            notifyValueListeners(key, oldVal, undefined, false);
        }
    };

    window.GM_listValues = function () {
        const keys = new Set(Object.keys(GM_CACHE));
        try {
            for (let i = 0; i < window.localStorage.length; i++) {
                const k = window.localStorage.key(i);
                if (k && k !== MIRROR_STORAGE_KEY) keys.add(k);
            }
        } catch (e) {}
        return Array.from(keys);
    };

    window.GM_addValueChangeListener = function (key, callback) {
        const id = nextListenerId++;
        VALUE_LISTENERS.set(id, { key, callback });
        return id;
    };

    window.GM_removeValueChangeListener = function (listenerId) {
        VALUE_LISTENERS.delete(listenerId);
    };

    const IS_HEIDI_HOST = Boolean(location && location.hostname && location.hostname.toLowerCase().includes('heidihealth.com'));
    let cachedPageCspNonce = '';
    let nonceLastCheckAt = 0;

    function getPageCspNonce() {
        if (IS_HEIDI_HOST) return '';
        if (cachedPageCspNonce) return cachedPageCspNonce;
        const now = Date.now();
        if (now - nonceLastCheckAt < 10000) return '';
        nonceLastCheckAt = now;
        try {
            const nodes = document.querySelectorAll('script[nonce], style[nonce], link[nonce]');
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i].nonce || nodes[i].getAttribute('nonce') || '';
                if (n) {
                    cachedPageCspNonce = n;
                    return n;
                }
            }
        } catch (e) {}
        return '';
    }

    function shouldEnforceCspStyleShim() {
        if (IS_HEIDI_HOST) return false;
        try {
            return Boolean(getPageCspNonce() || (location && location.hostname && location.hostname.includes('caresquad.fr')));
        } catch (e) {
            return false;
        }
    }

    function splitCssDeclarations(cssText) {
        const src = String(cssText || '');
        if (!src) return [];
        if (src.indexOf('(') === -1 && src.indexOf('"') === -1 && src.indexOf("'") === -1) {
            const parts = src.split(';');
            const out = [];
            for (let i = 0; i < parts.length; i++) {
                const t = parts[i].trim();
                if (t) out.push(t);
            }
            return out;
        }
        const declarations = [];
        let current = '';
        let parenDepth = 0;
        let quoteChar = '';
        for (let i = 0; i < src.length; i++) {
            const ch = src[i];
            if (quoteChar) {
                current += ch;
                if (ch === quoteChar && src[i - 1] !== '\\') quoteChar = '';
                continue;
            }
            if (ch === '"' || ch === "'") {
                quoteChar = ch;
                current += ch;
                continue;
            }
            if (ch === '(') parenDepth++;
            else if (ch === ')' && parenDepth > 0) parenDepth--;
            if (ch === ';' && parenDepth === 0) {
                if (current.trim()) declarations.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
        if (current.trim()) declarations.push(current.trim());
        return declarations;
    }

    function applyCssRulesToStyleDeclaration(styleDecl, cssText, clearExisting = true) {
        if (!styleDecl || typeof styleDecl.setProperty !== 'function') return;
        if (clearExisting && styleDecl.length > 0) {
            try {
                const existing = [];
                for (let i = 0; i < styleDecl.length; i++) existing.push(styleDecl[i]);
                for (let i = 0; i < existing.length; i++) styleDecl.removeProperty(existing[i]);
            } catch (e) {}
        }
        const decls = splitCssDeclarations(cssText);
        for (let i = 0; i < decls.length; i++) {
            const part = decls[i];
            const colonIdx = part.indexOf(':');
            if (colonIdx <= 0) continue;
            const prop = part.slice(0, colonIdx).trim();
            let val = part.slice(colonIdx + 1).trim();
            let priority = '';
            if (/!important\s*$/i.test(val)) {
                val = val.replace(/!important\s*$/i, '').trim();
                priority = 'important';
            }
            if (!prop || !val) continue;
            try { styleDecl.setProperty(prop, val, priority); } catch (e) {}
        }
    }

    function shouldTransformHtmlString(el, html) {
        if (!shouldEnforceCspStyleShim() || typeof html !== 'string' || html.indexOf('style') === -1) {
            return false;
        }
        try {
            if (el && el.id && /^ctl00_/i.test(el.id)) return false;
            if (el && el.tagName && el.tagName.toLowerCase() === 'mat-dialog-container' && !/(?:ponts-|weda-ordo)/i.test(html)) {
                return false;
            }
            if ((window.__PONTS_BUNDLE_EXEC_DEPTH__ || 0) === 0 && html.length > 15000) {
                if (!/(?:weda-|ponts-|tm-|cp-|auto-hh|auto_hh|cs-|heidi-)/i.test(html)) {
                    return false;
                }
            }
        } catch (e) {}
        return /\sstyle\s*=/i.test(html);
    }

    function transformHtmlInlineStyles(html) {
        if (typeof html !== 'string' || html.indexOf('style') === -1) return html;
        return html.replace(/(<[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^>]*?)?\s)style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, function (_m, prefix, dq, sq) {
            const rawCss = dq !== undefined ? dq : (sq || '');
            const quote = dq !== undefined ? '"' : "'";
            return prefix + 'data-ponts-inline-style=' + quote + rawCss + quote;
        });
    }

    function hydrateDeferredInlineStyles(root) {
        if (!root) return;
        try {
            if (root.nodeType === 1 && root.hasAttribute && root.hasAttribute('data-ponts-inline-style')) {
                const css = root.getAttribute('data-ponts-inline-style');
                root.removeAttribute('data-ponts-inline-style');
                applyCssRulesToStyleDeclaration(root.style, css, false);
            }
            if (typeof root.querySelectorAll === 'function') {
                const nodes = root.querySelectorAll('[data-ponts-inline-style]');
                for (let i = 0; i < nodes.length; i++) {
                    const node = nodes[i];
                    const css = node.getAttribute('data-ponts-inline-style');
                    node.removeAttribute('data-ponts-inline-style');
                    applyCssRulesToStyleDeclaration(node.style, css, false);
                }
            }
        } catch (e) {}
    }

    if (!IS_HEIDI_HOST) {
        try {
            const origCreateElement = Document.prototype.createElement;
            Document.prototype.createElement = function (tagName, options) {
                const el = origCreateElement.call(this, tagName, options);
                if (tagName && String(tagName).toLowerCase() === 'style') {
                    const nonce = getPageCspNonce();
                    if (nonce) {
                        try { el.setAttribute('nonce', nonce); el.nonce = nonce; } catch (e) {}
                    }
                }
                return el;
            };
        } catch (e) {}

        try {
            const innerHtmlDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
            if (innerHtmlDesc && typeof innerHtmlDesc.set === 'function') {
                Object.defineProperty(Element.prototype, 'innerHTML', {
                    get: innerHtmlDesc.get,
                    set: function (val) {
                        if (shouldTransformHtmlString(this, val)) {
                            const transformed = transformHtmlInlineStyles(val);
                            innerHtmlDesc.set.call(this, transformed);
                            if (transformed !== val) {
                                hydrateDeferredInlineStyles(this);
                            }
                        } else {
                            innerHtmlDesc.set.call(this, val);
                        }
                    },
                    configurable: true
                });
            }
        } catch (e) {}

        try {
            const origInsertAdjacentHTML = Element.prototype.insertAdjacentHTML;
            if (typeof origInsertAdjacentHTML === 'function') {
                Element.prototype.insertAdjacentHTML = function (position, html) {
                    if (shouldTransformHtmlString(this, html)) {
                        const transformed = transformHtmlInlineStyles(html);
                        origInsertAdjacentHTML.call(this, position, transformed);
                        if (transformed !== html) {
                            const posLower = String(position || '').toLowerCase();
                            const root = (posLower === 'beforebegin' || posLower === 'afterend') ? (this.parentNode || document) : this;
                            hydrateDeferredInlineStyles(root);
                        }
                        return;
                    }
                    return origInsertAdjacentHTML.call(this, position, html);
                };
            }
        } catch (e) {}

        try {
            const origSetAttr = Element.prototype.setAttribute;
            if (typeof origSetAttr === 'function') {
                Element.prototype.setAttribute = function (name, value) {
                    if ((name === 'style' || name === 'STYLE' || (typeof name === 'string' && name.toLowerCase() === 'style')) && shouldEnforceCspStyleShim() && this.style) {
                        applyCssRulesToStyleDeclaration(this.style, String(value ?? ''), true);
                        return;
                    }
                    return origSetAttr.call(this, name, value);
                };
            }
        } catch (e) {}

        try {
            const cssTextDesc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'cssText');
            if (cssTextDesc && typeof cssTextDesc.set === 'function') {
                Object.defineProperty(CSSStyleDeclaration.prototype, 'cssText', {
                    get: cssTextDesc.get,
                    set: function (val) {
                        if (shouldEnforceCspStyleShim()) {
                            applyCssRulesToStyleDeclaration(this, String(val ?? ''), true);
                            return;
                        }
                        cssTextDesc.set.call(this, val);
                    },
                    configurable: true
                });
            }
        } catch (e) {}
    }

    window.GM_addStyle = function (css) {
        try {
            const style = document.createElement('style');
            style.setAttribute('data-ponts-ext-style', 'true');
            const nonce = getPageCspNonce();
            if (nonce) {
                try { style.setAttribute('nonce', nonce); style.nonce = nonce; } catch (e) {}
            }
            style.textContent = css || '';
            (document.head || document.documentElement).appendChild(style);
            return style;
        } catch (e) {
            return null;
        }
    };

    window.GM_setClipboard = function (data, _info) {
        const text = String(data || '');
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).catch(() => {
                fallbackCopyText(text);
            });
        } else {
            fallbackCopyText(text);
        }
    };

    function fallbackCopyText(text) {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
            (document.body || document.documentElement).appendChild(ta);
            ta.focus();
            ta.select();
            document.execCommand('copy');
            ta.remove();
        } catch (e) {}
    }

    window.GM_xmlhttpRequest = function (details) {
        if (!details || !details.url) return { abort: () => {} };
        const reqId = 'xhr_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        PENDING_XHR.set(reqId, details);
        sendToIsolated({
            action: 'XHR',
            reqId,
            options: {
                method: details.method || 'GET',
                url: details.url,
                headers: details.headers || {},
                data: details.data,
                timeout: details.timeout || 15000,
                responseType: details.responseType || 'text',
                anonymous: !!details.anonymous
            }
        });
        return {
            abort: () => {
                PENDING_XHR.delete(reqId);
            }
        };
    };

    window.GM_openInTab = function (url, optionsOrBoolean) {
        const tabHandleId = 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        let active = true;
        let insert = true;
        if (typeof optionsOrBoolean === 'boolean') {
            active = !optionsOrBoolean;
        } else if (optionsOrBoolean && typeof optionsOrBoolean === 'object') {
            if (optionsOrBoolean.active !== undefined) active = !!optionsOrBoolean.active;
            if (optionsOrBoolean.loadInBackground !== undefined) active = !optionsOrBoolean.loadInBackground;
            if (optionsOrBoolean.insert !== undefined) insert = !!optionsOrBoolean.insert;
        }
        sendToIsolated({
            action: 'OPEN_TAB',
            tabHandleId,
            url,
            active,
            insert
        });
        return {
            closed: false,
            close: function () {
                this.closed = true;
                sendToIsolated({
                    action: 'CLOSE_TAB',
                    tabHandleId
                });
            }
        };
    };

    window.GM_download = function (detailsOrUrl, name) {
        const details = typeof detailsOrUrl === 'string' ? { url: detailsOrUrl, name } : (detailsOrUrl || {});
        if (!details.url) return;
        const dlId = 'dl_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        PENDING_DOWNLOADS.set(dlId, details);
        sendToIsolated({
            action: 'DOWNLOAD',
            dlId,
            url: details.url,
            name: details.name || name || 'document.pdf',
            saveAs: !!details.saveAs
        });
    };

    window.GM_notification = function (detailsOrText, title, image, onclick) {
        let opts = {};
        if (typeof detailsOrText === 'string') {
            opts = { text: detailsOrText, title: title || 'Ponts Logiciels', image, onclick };
        } else if (detailsOrText && typeof detailsOrText === 'object') {
            opts = detailsOrText;
        }
        sendToIsolated({
            action: 'NOTIFY',
            title: opts.title || 'Ponts Logiciels',
            text: opts.text || '',
            image: opts.image || null
        });
    };

    // API moderne GM.* (Promesses)
    window.GM = {
        info: window.GM_info,
        getValue: async (key, defaultValue) => window.GM_getValue(key, defaultValue),
        setValue: async (key, value) => window.GM_setValue(key, value),
        deleteValue: async (key) => window.GM_deleteValue(key),
        listValues: async () => window.GM_listValues(),
        addValueChangeListener: async (key, cb) => window.GM_addValueChangeListener(key, cb),
        removeValueChangeListener: async (id) => window.GM_removeValueChangeListener(id),
        addStyle: async (css) => window.GM_addStyle(css),
        setClipboard: async (data, info) => window.GM_setClipboard(data, info),
        xmlHttpRequest: (details) => window.GM_xmlhttpRequest(details),
        openInTab: (url, opts) => window.GM_openInTab(url, opts),
        download: (detailsOrUrl, name) => window.GM_download(detailsOrUrl, name),
        notification: (detailsOrText, title, image, onclick) => window.GM_notification(detailsOrText, title, image, onclick)
    };

    // Fiabilisation de window.close() pour les onglets workers WEDA temporaires
    try {
        const origClose = window.close;
        window.close = function () {
            const isWeda = location.hostname.includes('weda.fr');
            const isWorker = isWeda && (detectAndPersistWorkerFlag() || (
                sessionStorage.getItem('AUTO_HH_IS_WORKER') === 'true' ||
                sessionStorage.getItem('AUTO_HH_IS_CONTEXT_WORKER') === 'true' ||
                sessionStorage.getItem('WEDA_ORCHESTRATEUR_WORKER') === 'true' ||
                sessionStorage.getItem('TM_WEDA_IS_RANGER_WORKER_TAB') === 'true' ||
                Boolean(sessionStorage.getItem('WEDA_ORCHESTRATEUR_JOB_ID')) ||
                Boolean(sessionStorage.getItem('auto_hh_weda_worker_job_stable')) ||
                Boolean(sessionStorage.getItem('auto_hh_weda_context_worker_job_stable')) ||
                location.hash.includes('WEDA_WORKER') ||
                location.hash.includes('WEDA_QUEUE_WORKER') ||
                location.hash.includes('auto_range_notes') ||
                location.hash.includes('cs_job')
            ));
            if (isWorker) {
                if (window.opener != null) {
                    try { origClose.call(window); } catch (e) {}
                }
                sendToIsolated({ action: 'CLOSE_TAB' });
                setTimeout(() => {
                    sendToIsolated({ action: 'CLOSE_TAB' });
                }, 150);
                return;
            }
            if (window.opener != null || location.protocol === 'chrome-extension:') {
                try { origClose.call(window); } catch (e) {}
            }
        };
    } catch (e) {}

    // =========================================================================
    // 5. CAPSULE PATIENT UNIFIÉE WEDA & API GLOBALE PONTSHUB
    // =========================================================================

    window.getOrCreateWedaPatientCapsule = function (targetDoc) {
        try {
            const doc = targetDoc || document;
            if (!doc || !doc.body) return null;
            const host = (doc.defaultView && doc.defaultView.location && doc.defaultView.location.hostname) || location.hostname || '';
            if (!host.includes('weda.fr')) return null;

            const anchor = doc.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"], #etat_civil_nom, .nom_patient');
            if (!anchor) return null;
            const parentEl = anchor.closest('td') || anchor.parentElement;
            if (!parentEl) return null;

            if (!doc.getElementById('weda-unified-capsule-styles')) {
                const st = doc.createElement('style');
                st.id = 'weda-unified-capsule-styles';
                st.textContent = `
                    #weda-unified-patient-capsule {
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                        margin-left: 8px;
                        padding: 2px 5px;
                        background: rgba(15, 23, 42, 0.06);
                        border: 1px solid rgba(148, 163, 184, 0.35);
                        border-radius: 999px;
                        position: relative;
                        vertical-align: middle;
                        z-index: auto;
                        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                    }
                    #weda-capsule-primary {
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                    }
                    #weda-unified-patient-capsule .weda-cap-icon-btn {
                        width: 24px !important;
                        height: 24px !important;
                        min-width: 24px !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        border-radius: 6px !important;
                        display: inline-flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        font-size: 13px !important;
                        line-height: 1 !important;
                        color: #ffffff !important;
                        border: 1px solid rgba(0, 0, 0, 0.14) !important;
                        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.14) !important;
                        cursor: pointer !important;
                        text-decoration: none !important;
                        transition: transform 0.12s ease, filter 0.12s ease !important;
                    }
                    #weda-unified-patient-capsule .weda-cap-icon-btn:hover {
                        transform: translateY(-1px);
                        filter: brightness(1.15);
                    }
                    #weda-capsule-more-wrap {
                        position: relative;
                        display: inline-flex;
                        align-items: center;
                    }
                    #weda-capsule-more-btn {
                        height: 24px;
                        padding: 0 7px;
                        border-radius: 6px;
                        border: 1px solid #cbd5e1;
                        background: #ffffff;
                        color: #334155;
                        font-size: 11px;
                        font-weight: 700;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 3px;
                        line-height: 1;
                        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
                    }
                    #weda-capsule-more-btn:hover {
                        background: #f1f5f9;
                        border-color: #94a3b8;
                    }
                    #weda-capsule-drawer {
                        display: none;
                        position: absolute;
                        top: calc(100% + 5px);
                        left: 0;
                        z-index: 999999;
                        background: #ffffff;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        padding: 6px;
                        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.22);
                        flex-wrap: wrap;
                        gap: 5px;
                        width: 244px;
                    }
                    #weda-capsule-drawer.open {
                        display: flex;
                    }
                    #weda-capsule-drawer .weda-cap-drawer-btn {
                        display: inline-flex !important;
                        align-items: center !important;
                        gap: 4px !important;
                        height: 26px !important;
                        padding: 0 8px !important;
                        margin: 0 !important;
                        border-radius: 6px !important;
                        font-size: 11.5px !important;
                        font-weight: 600 !important;
                        color: #ffffff !important;
                        border: 1px solid rgba(0, 0, 0, 0.12) !important;
                        cursor: pointer !important;
                        white-space: nowrap !important;
                        text-decoration: none !important;
                        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12) !important;
                    }
                    #weda-capsule-drawer .weda-cap-drawer-btn:hover {
                        filter: brightness(1.12);
                    }
                `;
                (doc.head || doc.documentElement).appendChild(st);
            }

            let capsule = doc.getElementById('weda-unified-patient-capsule');
            if (!capsule) {
                capsule = doc.createElement('span');
                capsule.id = 'weda-unified-patient-capsule';

                const primary = doc.createElement('span');
                primary.id = 'weda-capsule-primary';

                const moreWrap = doc.createElement('span');
                moreWrap.id = 'weda-capsule-more-wrap';

                const moreBtn = doc.createElement('button');
                moreBtn.id = 'weda-capsule-more-btn';
                moreBtn.type = 'button';
                moreBtn.textContent = '⚡ •••';
                moreBtn.title = 'Plus d’actions patient (SMS, Mail, Tâche, DJ, RCP, Ameli, DMP)';

                const drawer = doc.createElement('div');
                drawer.id = 'weda-capsule-drawer';

                let closeTimer = null;
                const openDrawer = () => {
                    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
                    drawer.classList.add('open');
                    try {
                        const rect = moreBtn.getBoundingClientRect();
                        const winW = (doc.defaultView && doc.defaultView.innerWidth) || window.innerWidth || 1200;
                        if (rect.left + 260 > winW) {
                            drawer.style.left = 'auto';
                            drawer.style.right = '0';
                        } else {
                            drawer.style.left = '0';
                            drawer.style.right = 'auto';
                        }
                    } catch (e) {}
                };
                const scheduleClose = () => {
                    if (closeTimer) clearTimeout(closeTimer);
                    closeTimer = setTimeout(() => { drawer.classList.remove('open'); }, 280);
                };

                moreWrap.addEventListener('mouseenter', openDrawer);
                moreWrap.addEventListener('mouseleave', scheduleClose);
                drawer.addEventListener('mouseenter', openDrawer);
                drawer.addEventListener('mouseleave', scheduleClose);
                moreBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (drawer.classList.contains('open')) drawer.classList.remove('open');
                    else openDrawer();
                });

                moreWrap.appendChild(moreBtn);
                moreWrap.appendChild(drawer);
                capsule.appendChild(primary);
                capsule.appendChild(moreWrap);

                const prenomEl = parentEl.querySelector('span[id*="LabelPatientPrenom"]');
                if (prenomEl && prenomEl.parentElement === parentEl && prenomEl.nextSibling) {
                    parentEl.insertBefore(capsule, prenomEl.nextSibling);
                } else {
                    parentEl.appendChild(capsule);
                }
            }

            const primaryEl = doc.getElementById('weda-capsule-primary');
            const drawerEl = doc.getElementById('weda-capsule-drawer');

            const insertSorted = (container, btn, order, cls) => {
                if (!container || !btn) return btn;
                if (btn.id) {
                    const dup = doc.getElementById(btn.id);
                    if (dup && dup !== btn && !container.contains(dup)) dup.remove();
                }
                if (cls && !btn.classList.contains(cls)) btn.classList.add(cls);
                btn.dataset.capsuleOrder = String(order !== undefined ? order : 99);
                if (btn.parentElement !== container) {
                    container.appendChild(btn);
                }
                const kids = Array.from(container.children);
                kids.sort((a, b) => Number(a.dataset.capsuleOrder || 99) - Number(b.dataset.capsuleOrder || 99));
                kids.forEach(k => container.appendChild(k));
                return btn;
            };

            return {
                capsule,
                primary: primaryEl,
                drawer: drawerEl,
                insertPrimary: (btn, order) => insertSorted(primaryEl, btn, order, 'weda-cap-icon-btn'),
                insertDrawer: (btn, order) => insertSorted(drawerEl, btn, order, 'weda-cap-drawer-btn')
            };
        } catch (e) {
            return null;
        }
    };

    window.__PONTS_IS_MODULE_ENABLED__ = function (moduleId) {
        const val = window.GM_getValue('__EXT_MOD_' + moduleId, true);
        return val !== false;
    };

    window.__PONTS_OCR_ANALYZE__ = function (payload) {
        return new Promise((resolve) => {
            const reqId = 'ocr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
            PENDING_OCR.set(reqId, resolve);
            sendToIsolated({
                action: 'OCR_ANALYZE',
                reqId,
                payload: payload || {}
            });
            setTimeout(() => {
                if (PENDING_OCR.has(reqId)) {
                    PENDING_OCR.delete(reqId);
                    resolve({ ok: false, error: 'Timeout OCR local (45s)' });
                }
            }, 45000);
        });
    };

    window.PontsHub = {
        version: '4.3.3',
        isExtension: true,
        openCockpitTab: function (view = null) {
            sendToIsolated({ action: 'OPEN_COCKPIT_TAB', view });
        },
        openSidePanel: function () {
            sendToIsolated({ action: 'OPEN_SIDEPANEL' });
        },
        aspirerAgendaOuvert: function () {
            return new Promise((resolve) => {
                const reqId = 'ag_' + Date.now() + '_' + Math.random().toString(36).slice(2);
                PENDING_AGENDA.set(reqId, resolve);
                sendToIsolated({ action: 'ASPIRER_AGENDA_OUVERT', reqId });
                setTimeout(() => {
                    if (PENDING_AGENDA.has(reqId)) {
                        PENDING_AGENDA.delete(reqId);
                        resolve({ ok: false, patients: [] });
                    }
                }, 3500);
            });
        },
        dispatchToSoftware: function (options) {
            return new Promise((resolve) => {
                const reqId = 'disp_' + Date.now() + '_' + Math.random().toString(36).slice(2);
                PENDING_DISPATCH.set(reqId, resolve);
                sendToIsolated({
                    action: 'DISPATCH_TO_SOFTWARE',
                    reqId,
                    targetSoftware: options.targetSoftware,
                    targetUrl: options.targetUrl,
                    payload: options.payload,
                    reuseTab: options.reuseTab !== false,
                    activateTab: options.activateTab !== false,
                    forceNavigate: !!options.forceNavigate
                });
                setTimeout(() => {
                    if (PENDING_DISPATCH.has(reqId)) {
                        PENDING_DISPATCH.delete(reqId);
                        resolve({ ok: false });
                    }
                }, 4000);
            });
        }
    };
    // --- Bouton "Préparer le document" dans la capsule patient WEDA ---
    if (location.hostname.includes('weda.fr')) {
        const PREP_DOC_PENDING_KEY = 'WEDA_PREP_DOC_PENDING_JOB';
        const PREP_DOC_WORKER_GM_KEY = 'WEDA_PREP_DOC_WORKER_JOB';
        const PREP_DOC_MAX_SUITE_CLICKS = 25;
        const PREP_DOC_DELAY_SUITE_MS = 1800;
        const PREP_DOC_MAX_CHARS = 120000;
        const PREP_DOC_JOB_TTL_MS = 120000;
        let prepDocRunning = false;

        function sleepPrepDoc(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        function normaliserTextePrepDoc(str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .trim();
        }

        function isVisiblePrepDoc(el) {
            if (!el || !el.isConnected) return false;
            try {
                const win = (el.ownerDocument && el.ownerDocument.defaultView) || window;
                const style = win.getComputedStyle(el);
                if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
                const rect = el.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
            } catch (e) {
                return false;
            }
        }

        function collecterDocumentsPrepDoc(rootDoc = document, visited = new Set()) {
            const out = [];
            if (!rootDoc || visited.has(rootDoc)) return out;
            visited.add(rootDoc);
            out.push(rootDoc);
            try {
                const frames = rootDoc.querySelectorAll('iframe, frame');
                for (const fr of frames) {
                    try {
                        const childDoc = fr.contentDocument || (fr.contentWindow && fr.contentWindow.document);
                        if (childDoc && !visited.has(childDoc)) {
                            out.push(...collecterDocumentsPrepDoc(childDoc, visited));
                        }
                    } catch (e) {}
                }
            } catch (e) {}
            return out;
        }

        function getBoutonSuiteWedaPrepDoc() {
            const docs = collecterDocumentsPrepDoc(document);
            for (const doc of docs) {
                try {
                    const direct = doc.querySelector('#ContentPlaceHolder1_HistoriqueUCForm1_ButtonSuiteWeda');
                    if (direct && isVisiblePrepDoc(direct)) return direct;
                } catch (e) {}
            }
            for (const doc of docs) {
                try {
                    const candidats = Array.from(doc.querySelectorAll('input, button, a'));
                    const match = candidats.find(el => {
                        if (!isVisiblePrepDoc(el)) return false;
                        const id = String(el.id || '');
                        const name = String(el.getAttribute('name') || '');
                        const title = normaliserTextePrepDoc(el.getAttribute('title') || '');
                        const val = normaliserTextePrepDoc(el.getAttribute('value') || el.value || '');
                        const txt = normaliserTextePrepDoc(el.innerText || el.textContent || '');
                        return (
                            id.includes('ButtonSuiteWeda') ||
                            name.includes('ButtonSuiteWeda') ||
                            title.includes('suite des documents weda') ||
                            val === 'suite' ||
                            txt === 'suite' ||
                            txt.includes('suite des documents')
                        );
                    });
                    if (match) return match;
                } catch (e) {}
            }
            return null;
        }

        function extraireContexteEtenduWedaPrepDoc() {
            const docs = collecterDocumentsPrepDoc(document);
            const blocs = [];
            for (const doc of docs) {
                try {
                    const ctxRoot = doc.querySelector('#ContentPlaceHolder1, #ctl00_ContentPlaceHolder1, #ContentPlaceHolder1_UpdatePanelDossier, #dossierMedical, .dossier-medical, main') || doc.body;
                    if (!ctxRoot) continue;
                    const clone = ctxRoot.cloneNode(true);
                    clone.querySelectorAll(
                        'script, style, noscript, input[type="hidden"], select, .weda-reunion-bar, #weda-prep-doc-wrap, #weda-prep-doc-toast, #weda-fin-consult-pill, #weda-fin-consult-widget, [id*="MenuNavigate"], [id*="MenuPeripherique"], [id*="MenuPrint"], [id*="SkipLink"]'
                    ).forEach(n => n.remove());
                    const txt = (clone.innerText || clone.textContent || '')
                        .replace(/\r/g, '')
                        .replace(/[ \t]+\n/g, '\n')
                        .replace(/\n{3,}/g, '\n\n')
                        .trim();
                    if (txt && !blocs.includes(txt)) blocs.push(txt);
                } catch (e) {}
            }
            return blocs.join('\n\n').slice(0, PREP_DOC_MAX_CHARS);
        }

        function afficherToastPrepDoc(msg, tone = 'info') {
            if (!document.body) return;
            let toast = document.getElementById('weda-prep-doc-toast');
            if (!toast) {
                toast = document.createElement('div');
                toast.id = 'weda-prep-doc-toast';
                document.body.appendChild(toast);
            }
            const palette = tone === 'success'
                ? { bg: '#065f46', border: '#6ee7b7' }
                : (tone === 'warning'
                    ? { bg: '#b45309', border: '#fcd34d' }
                    : { bg: '#0369a1', border: '#7dd3fc' });
            toast.textContent = msg;
            toast.style.cssText = `position:fixed;top:16px;right:16px;z-index:2147483647;background:${palette.bg};color:#ffffff;border:1px solid ${palette.border};border-radius:10px;padding:9px 14px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.28);max-width:360px;pointer-events:none;transition:opacity 0.2s ease;opacity:1;`;
            if (toast._hideTimer) clearTimeout(toast._hideTimer);
            if (tone === 'success' || tone === 'warning') {
                toast._hideTimer = setTimeout(() => {
                    if (toast && toast.isConnected) {
                        toast.style.opacity = '0';
                        setTimeout(() => { if (toast && toast.isConnected) toast.remove(); }, 220);
                    }
                }, 4000);
            }
        }

        async function attendrePostbackPrepDoc(timeoutMs = 3500) {
            const t0 = Date.now();
            await sleepPrepDoc(250);
            while (Date.now() - t0 < timeoutMs) {
                try {
                    const prm = window.Sys && window.Sys.WebForms && window.Sys.WebForms.PageRequestManager && window.Sys.WebForms.PageRequestManager.getInstance();
                    if (prm && prm.get_isInAsyncPostBack && prm.get_isInAsyncPostBack()) {
                        await sleepPrepDoc(150);
                        continue;
                    }
                } catch (e) {}
                return true;
            }
            return false;
        }

        function uint8ArrayToBase64PrepDoc(bytes) {
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
                binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            return btoa(binary);
        }

        async function collecterPdfsPiecesJointesPrepDoc(maxCount = 8) {
            const out = [];
            const docs = collecterDocumentsPrepDoc(document);
            const seenUrls = new Set();
            for (const doc of docs) {
                const container = doc.querySelector('#ContentPlaceHolder1_HistoriqueUCForm1_UpdatePanelLiteralAfficheWeda') || doc;
                const tables = container.querySelectorAll('div.pjm div.pja table.pjii[onclick*="OpenViewBinaryForm"], table.pjii[onclick*="OpenViewBinaryForm"], [onclick*="OpenViewBinaryForm("]');
                for (const tbl of tables) {
                    if (out.length >= maxCount) break;
                    const oc = tbl.getAttribute('onclick') || '';
                    const m = oc.match(/OpenViewBinaryForm\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]*)['"]/i);
                    if (!m) continue;
                    const qParams = new URLSearchParams(m[1]);
                    const filId = qParams.get('Fil') || qParams.get('fil') || '';
                    const acdb = qParams.get('acdb') || '0';
                    const crypt = m[2] || '';
                    if (!filId) continue;
                    const binUrl = `${location.origin}/BinaryData.aspx?id=${encodeURIComponent(filId)}&l=False&i=False&acdb=${encodeURIComponent(acdb)}&jsp=False&dupli=False&highlightDocument=False&crypt=${encodeURIComponent(crypt)}`;
                    if (seenUrls.has(binUrl)) continue;
                    seenUrls.add(binUrl);
                    const rawTitle = (tbl.innerText || tbl.textContent || `PJ_${filId}`).replace(/\s+/g, ' ').trim().slice(0, 70);
                    try {
                        const resp = await fetch(binUrl, { credentials: 'include' });
                        if (!resp.ok) continue;
                        const ct = (resp.headers.get('content-type') || '').toLowerCase();
                        const buf = await resp.arrayBuffer();
                        const bytes = new Uint8Array(buf);
                        const isPdfMagic = bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
                        if (!isPdfMagic && !ct.includes('pdf')) continue;
                        if (bytes.length > 6 * 1024 * 1024) continue;
                        out.push({
                            id: filId,
                            name: rawTitle.replace(/[^\w.\-]+/g, '_') + '.pdf',
                            label: rawTitle,
                            mimeType: 'application/pdf',
                            size: bytes.length,
                            base64: uint8ArrayToBase64PrepDoc(bytes)
                        });
                    } catch (e) {}
                }
            }
            return out;
        }

        function setBoutonsPrepDocBusy(isBusy, labelText) {
            const saveBtn = document.getElementById('weda-prep-doc-save');
            const execBtn = document.getElementById('weda-prep-doc-exec');
            if (saveBtn) {
                saveBtn.disabled = !!isBusy;
                saveBtn.textContent = isBusy ? (labelText || 'En cours...') : '📥 Envoyer au Cockpit';
            }
            if (execBtn) {
                execBtn.disabled = !!isBusy;
                execBtn.textContent = isBusy ? '⏳...' : '⚡ Exécuter maintenant';
            }
        }

        async function finaliserSauvegardePrepDoc(job, contexte, pdfs = []) {
            const jobId = job.id || ('doc_' + Date.now());
            const item = {
                id: jobId,
                patientIdentite: job.patientIdentite || 'Patient WEDA',
                patientNom: job.patientNom || '',
                patientPrenom: job.patientPrenom || '',
                patientDdn: job.patientDdn || '',
                patDk: job.patDk || '',
                consigne: job.consigne || '',
                contexte: contexte || '',
                docType: job.docType || 'Autre',
                complexMode: !!job.complexMode,
                pdfCount: Array.isArray(pdfs) ? pdfs.length : 0,
                status: job.immediate ? 'executed' : 'en_attente',
                createdAt: job.createdAt || Date.now()
            };

            if (Array.isArray(pdfs) && pdfs.length > 0 && typeof GM_setValue === 'function') {
                try { GM_setValue('WEDA_PREP_DOC_PDFS_' + jobId, pdfs); } catch (e) {}
            }

            try {
                const prev = JSON.parse(localStorage.getItem('ponts_prepared_docs_v1') || '[]');
                prev.unshift(item);
                localStorage.setItem('ponts_prepared_docs_v1', JSON.stringify(prev));
            } catch (e) {}
            if (typeof GM_setValue === 'function') {
                try {
                    const prevGm = GM_getValue('ponts_prepared_docs_v1', []);
                    GM_setValue('ponts_prepared_docs_v1', [item, ...(Array.isArray(prevGm) ? prevGm : [])]);
                } catch (e) {}
            }
            for (const base of ['http://localhost:8000', 'http://127.0.0.1:8000']) {
                try {
                    await fetch(base + '/api/prepared-docs', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'add', item })
                    });
                    break;
                } catch (e) {}
            }

            if (job.immediate) {
                try {
                    if (typeof GM_setValue === 'function') {
                        GM_setValue('HEIDI_PREPARED_DOC_TASK', Object.assign({}, item, { status: 'pending', ts: Date.now() }));
                    }
                    const heidiUrl = 'https://scribe.heidihealth.com/fr-FR/scribe/sessions/new';
                    if (typeof GM_openInTab === 'function') {
                        GM_openInTab(heidiUrl, { active: true, insert: true });
                    } else {
                        window.open(heidiUrl, '_blank');
                    }
                } catch (e) {}
            }

            try { sessionStorage.removeItem(PREP_DOC_PENDING_KEY); } catch (e) {}
            prepDocRunning = false;

            const statusEl = document.getElementById('weda-prep-doc-status');
            if (statusEl) statusEl.textContent = `✅ ${job.immediate ? 'Heidi lancé' : 'Cockpit OK'} (${item.contexte.length} car.${pdfs.length ? `, ${pdfs.length} PDF` : ''})`;
            const consigneEl = document.getElementById('weda-prep-doc-consigne');
            if (consigneEl) consigneEl.value = '';
            setBoutonsPrepDocBusy(false);

            afficherToastPrepDoc(
                job.immediate
                    ? `⚡ Exécution Heidi lancée (${item.contexte.length} car.${pdfs.length ? `, ${pdfs.length} PDF` : ''}) !`
                    : `✅ Préparer doc ajouté au Cockpit (${item.contexte.length} car.${pdfs.length ? `, ${pdfs.length} PDF` : ''}) !`,
                'success'
            );
            const pop = document.getElementById('weda-prep-doc-pop');
            if (pop) {
                setTimeout(() => {
                    pop.style.display = 'none';
                    if (statusEl) statusEl.textContent = '';
                }, 1200);
            }

            if (job.isWorkerTab) {
                setTimeout(() => {
                    try { window.close(); } catch (e) {}
                }, 800);
            }
        }

        async function deplierSuitePrepDocBoucle(job, statusEl) {
            while (job.suiteClicks < PREP_DOC_MAX_SUITE_CLICKS) {
                const btnSuite = getBoutonSuiteWedaPrepDoc();
                if (!btnSuite) break;

                const lenBefore = extraireContexteEtenduWedaPrepDoc().length;
                job.suiteClicks += 1;
                job.ts = Date.now();
                try { sessionStorage.setItem(PREP_DOC_PENDING_KEY, JSON.stringify(job)); } catch (e) {}

                const msg = `⏳ Préparer doc : dépliage (${job.suiteClicks})...`;
                afficherToastPrepDoc(msg, 'info');
                if (statusEl) statusEl.textContent = msg;

                try { btnSuite.scrollIntoView({ block: 'center', inline: 'center' }); } catch (e) {}
                try { btnSuite.click(); } catch (e) {}

                await sleepPrepDoc(PREP_DOC_DELAY_SUITE_MS);
                await attendrePostbackPrepDoc(3000);

                const lenAfter = extraireContexteEtenduWedaPrepDoc().length;
                if (job.suiteClicks > 1 && lenAfter <= lenBefore + 20) break;
            }
        }

        async function executerDepliageEtSauvegardePrepDoc(job) {
            if (prepDocRunning) return;
            prepDocRunning = true;
            try {
                job.suiteClicks = Number(job.suiteClicks || 0);
                const statusEl = document.getElementById('weda-prep-doc-status');
                setBoutonsPrepDocBusy(true, job.complexMode ? 'Dossier complexe...' : 'Dépliage...');

                if (!job.complexMode) {
                    await deplierSuitePrepDocBoucle(job, statusEl);
                    await sleepPrepDoc(600);
                    const contexte = extraireContexteEtenduWedaPrepDoc();
                    await finaliserSauvegardePrepDoc(job, contexte, []);
                    return;
                }

                // Mode Dossier Complexe multi-phases : Consultations -> Résultats -> Pièces jointes PDF
                job.phase = job.phase || 'obs';
                const savePending = () => {
                    job.ts = Date.now();
                    try { sessionStorage.setItem(PREP_DOC_PENDING_KEY, JSON.stringify(job)); } catch (e) {}
                };

                if (job.phase === 'obs') {
                    const btnConsult = document.getElementById('ContentPlaceHolder1_ButtonConsultation');
                    if (btnConsult && !job._obsClicked) {
                        job._obsClicked = true;
                        savePending();
                        try { btnConsult.click(); } catch (e) {}
                        await attendrePostbackPrepDoc(3500);
                    }
                    await deplierSuitePrepDocBoucle(job, statusEl);
                    job.collectedObs = extraireContexteEtenduWedaPrepDoc();
                    job.phase = 'res';
                    job.suiteClicks = 0;
                    savePending();

                    const btnRes = document.getElementById('ContentPlaceHolder1_ButtonResultatExamen');
                    if (btnRes) {
                        afficherToastPrepDoc('📊 Dossier complexe : bascule vers Résultats / Examens...', 'info');
                        try { btnRes.click(); } catch (e) {}
                        await attendrePostbackPrepDoc(4000);
                    }
                }

                if (job.phase === 'res') {
                    try {
                        if (typeof window.showAll === 'function') window.showAll();
                        else {
                            const showAllImg = document.querySelector('img.filtre[onclick*="showAll"], [onclick*="showAll()"]');
                            if (showAllImg) showAllImg.click();
                        }
                        await attendrePostbackPrepDoc(2500);
                    } catch (e) {}
                    await deplierSuitePrepDocBoucle(job, statusEl);
                    job.collectedRes = extraireContexteEtenduWedaPrepDoc();
                    job.phase = 'pdf';
                    job.suiteClicks = 0;
                    savePending();

                    const btnPj = document.getElementById('ButtonDocumentJointAction')
                        || document.querySelector('#ContentPlaceHolder1_ButtonDocumentJoint, [onclick*="SelectMenuDocumentJoint"]');
                    if (btnPj) {
                        afficherToastPrepDoc('📎 Dossier complexe : ouverture des Pièces jointes PDF...', 'info');
                        try { btnPj.click(); } catch (e) {}
                        await attendrePostbackPrepDoc(4000);
                    }
                }

                let pdfs = [];
                if (job.phase === 'pdf') {
                    afficherToastPrepDoc('📥 Dossier complexe : récupération des PDFs...', 'info');
                    pdfs = await collecterPdfsPiecesJointesPrepDoc(8);
                }

                const sections = [];
                if (job.collectedObs) sections.push(`=== OBSERVATIONS & CONSULTATIONS ===\n${job.collectedObs}`);
                if (job.collectedRes && job.collectedRes !== job.collectedObs) sections.push(`=== RÉSULTATS & EXAMENS ===\n${job.collectedRes}`);
                if (pdfs.length > 0) {
                    sections.push(`=== PIÈCES JOINTES PDF EXTRAITES (${pdfs.length}) ===\n` + pdfs.map((p, i) => `- PJ ${i + 1} : ${p.label || p.name}`).join('\n'));
                }
                const combined = sections.join('\n\n').slice(0, PREP_DOC_MAX_CHARS) || extraireContexteEtenduWedaPrepDoc();
                await finaliserSauvegardePrepDoc(job, combined, pdfs);
            } catch (e) {
                prepDocRunning = false;
                try { sessionStorage.removeItem(PREP_DOC_PENDING_KEY); } catch (err) {}
                setBoutonsPrepDocBusy(false);
                afficherToastPrepDoc('⚠️ Erreur dépliage Préparer doc : ' + (e && e.message ? e.message : e), 'warning');
            }
        }

        function reprendrePrepDocSiEnCours() {
            const params = new URLSearchParams(location.search || '');
            const currentPatDk = params.get('PatDk') || params.get('pat_dk') || '';
            const isWorkerUrl = params.get('prep_doc_worker') === '1';

            let job = null;
            if (isWorkerUrl && typeof GM_getValue === 'function') {
                try {
                    const gmJob = GM_getValue(PREP_DOC_WORKER_GM_KEY, null);
                    if (gmJob && gmJob.ts && (Date.now() - Number(gmJob.ts) < PREP_DOC_JOB_TTL_MS)) {
                        if (!currentPatDk || !gmJob.patDk || String(currentPatDk) === String(gmJob.patDk)) {
                            job = gmJob;
                            if (typeof GM_setValue === 'function') GM_setValue(PREP_DOC_WORKER_GM_KEY, null);
                            try { sessionStorage.setItem(PREP_DOC_PENDING_KEY, JSON.stringify(job)); } catch (e) {}
                        }
                    }
                } catch (e) {}
            }

            if (!job) {
                try {
                    const raw = sessionStorage.getItem(PREP_DOC_PENDING_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && parsed.ts && (Date.now() - Number(parsed.ts) < PREP_DOC_JOB_TTL_MS)) {
                            if (!currentPatDk || !parsed.patDk || String(currentPatDk) === String(parsed.patDk)) {
                                job = parsed;
                            }
                        } else {
                            sessionStorage.removeItem(PREP_DOC_PENDING_KEY);
                        }
                    }
                } catch (e) {}
            }

            if (job) {
                executerDepliageEtSauvegardePrepDoc(job);
            }
        }

        const injectPrepDocBtn = () => {
            if (typeof window.getOrCreateWedaPatientCapsule !== 'function') return;
            const cap = window.getOrCreateWedaPatientCapsule(document);
            if (!cap || document.getElementById('weda-prep-doc-btn')) return;

            const oldWrap = document.getElementById('weda-prep-doc-wrap');
            if (oldWrap) oldWrap.remove();

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'weda-prep-doc-btn';
            btn.title = 'Préparer un document pour Heidi (visible d’emblée dans la capsule)';
            btn.innerHTML = '📝';
            btn.style.cssText = 'background:#e0f2fe;color:#0369a1;border:1px solid #0284c7;border-radius:999px;font-size:13px;cursor:pointer;';
            cap.insertPrimary(btn, 3);

            let pop = document.getElementById('weda-prep-doc-pop');
            if (!pop) {
                pop = document.createElement('div');
                pop.id = 'weda-prep-doc-pop';
                pop.style.cssText = 'display:none;position:fixed;top:52px;left:18px;width:345px;background:#fff;border:1px solid #0284c7;border-radius:12px;padding:12px;box-shadow:0 12px 32px rgba(0,0,0,0.24);z-index:2147483646;color:#0f172a;font-family:system-ui,sans-serif;';
                pop.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
                        <div style="font-weight:800;font-size:12.5px;color:#0369a1;">📝 Préparer le document (Heidi)</div>
                        <button type="button" id="weda-prep-doc-close" style="background:transparent;border:none;color:#64748b;cursor:pointer;font-size:14px;">✕</button>
                    </div>
                    <textarea id="weda-prep-doc-consigne" rows="3" placeholder="Consigne précise (ex: courrier rhumato, IRM genou gauche, arrêt...)" style="width:100%;box-sizing:border-box;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font-size:12px;resize:vertical;"></textarea>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;font-size:11.5px;align-items:center;">
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Courrier" checked> Courrier</label>
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Courrier Complexe"> Complexe</label>
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Imagerie"> Imagerie</label>
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Kiné"> Kiné</label>
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Paramédical"> Paraméd</label>
                        <label style="display:inline-flex;align-items:center;gap:3px;cursor:pointer;"><input type="radio" name="weda_prep_doc_type" value="Autre"> Autre</label>
                    </div>
                    <label style="display:flex;align-items:center;gap:6px;padding:6px 8px;margin-bottom:8px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:7px;font-size:11.5px;color:#0c4a6e;cursor:pointer;">
                        <input type="checkbox" id="weda-prep-doc-complex" style="accent-color:#0284c7;">
                        <span><b>📚 Dossier complexe</b> (Consultations + Résultats + PDF PJ)</span>
                    </label>
                    <div id="weda-prep-doc-status" style="font-size:11px;color:#15803d;min-height:14px;margin-bottom:6px;"></div>
                    <div style="display:flex;gap:6px;justify-content:space-between;">
                        <button type="button" id="weda-prep-doc-save" style="flex:1;padding:6px 8px;border:1px solid #0284c7;border-radius:7px;background:#e0f2fe;color:#0369a1;font-weight:700;font-size:11.5px;cursor:pointer;">📥 Envoyer au Cockpit</button>
                        <button type="button" id="weda-prep-doc-exec" style="flex:1;padding:6px 8px;border:none;border-radius:7px;background:#0284c7;color:#fff;font-weight:700;font-size:11.5px;cursor:pointer;">⚡ Exécuter maintenant</button>
                    </div>
                `;
                document.body.appendChild(pop);
            }

            const positionnerPopover = () => {
                const r = btn.getBoundingClientRect();
                pop.style.top = Math.min(window.innerHeight - 310, Math.max(10, r.bottom + 8)) + 'px';
                pop.style.left = Math.min(window.innerWidth - 360, Math.max(10, r.left)) + 'px';
            };
            btn.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                if (pop.style.display === 'none') {
                    positionnerPopover();
                    pop.style.display = 'block';
                    const ta = pop.querySelector('#weda-prep-doc-consigne');
                    if (ta) setTimeout(() => ta.focus(), 50);
                } else {
                    pop.style.display = 'none';
                }
            });
            pop.querySelector('#weda-prep-doc-close').addEventListener('click', () => {
                pop.style.display = 'none';
            });

            const declencherPrepDocAction = async (immediate) => {
                if (prepDocRunning) return;
                const consigne = (pop.querySelector('#weda-prep-doc-consigne').value || '').trim();
                const typeEl = pop.querySelector('input[name="weda_prep_doc_type"]:checked');
                const docType = typeEl ? typeEl.value : 'Autre';
                const complexChecked = !!pop.querySelector('#weda-prep-doc-complex')?.checked || docType === 'Courrier Complexe';
                const statusEl = pop.querySelector('#weda-prep-doc-status');
                const elNom = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"]');
                const elPrenom = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom, span[id*="LabelPatientPrenom"]');
                const nom = (elNom ? (elNom.innerText || elNom.textContent || '') : '').trim().toUpperCase();
                const prenom = (elPrenom ? (elPrenom.innerText || elPrenom.textContent || '') : '').trim();
                let patientIdentite = [nom, prenom].filter(Boolean).join(' ').trim();
                if (!patientIdentite) {
                    const patEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1, #etat_civil_nom');
                    patientIdentite = (patEl ? (patEl.innerText || '') : document.title || 'Patient WEDA').split('\n')[0].replace(/\s+/g, ' ').trim();
                }
                const etatCivilEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1, [id*="EtatCivilUCForm1"]');
                const ecText = etatCivilEl ? (etatCivilEl.innerText || etatCivilEl.textContent || '') : '';
                const ddnMatch = ecText.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
                const patientDdn = ddnMatch ? ddnMatch[1] : '';
                const patDk = new URLSearchParams(location.search).get('PatDk') || new URLSearchParams(location.search).get('pat_dk') || '';
                const now = Date.now();
                const job = {
                    id: 'doc_' + now,
                    patientIdentite,
                    patientNom: nom,
                    patientPrenom: prenom,
                    patientDdn,
                    patDk,
                    consigne,
                    docType,
                    complexMode: complexChecked,
                    immediate: !!immediate,
                    phase: 'obs',
                    createdAt: now,
                    ts: now,
                    suiteClicks: 0,
                    isWorkerTab: false
                };

                const pathLow = (location.pathname || '').toLowerCase();
                const hasSuiteBtn = Boolean(getBoutonSuiteWedaPrepDoc());
                if (!pathLow.includes('patientviewform') && !hasSuiteBtn && patDk) {
                    const workerJob = Object.assign({}, job, { isWorkerTab: true });
                    if (typeof GM_setValue === 'function') {
                        try { GM_setValue(PREP_DOC_WORKER_GM_KEY, workerJob); } catch (e) {}
                    }
                    const targetUrl = `https://secure.weda.fr/FolderMedical/PatientViewForm.aspx?PatDk=${encodeURIComponent(patDk)}&prep_doc_worker=1`;
                    window.open(targetUrl, '_blank');
                    if (statusEl) statusEl.textContent = '⏳ Ouverture dossier pour extraction...';
                    afficherToastPrepDoc('⏳ Préparer doc : ouverture dossier patient pour dépliage étendu...', 'info');
                    pop.querySelector('#weda-prep-doc-consigne').value = '';
                    setTimeout(() => { pop.style.display = 'none'; if (statusEl) statusEl.textContent = ''; }, 1500);
                    return;
                }

                try {
                    sessionStorage.setItem(PREP_DOC_PENDING_KEY, JSON.stringify(job));
                } catch (e) {}
                if (statusEl) statusEl.textContent = complexChecked ? '⏳ Extraction Dossier Complexe...' : '⏳ Dépliage WEDA...';
                await executerDepliageEtSauvegardePrepDoc(job);
            };

            pop.querySelector('#weda-prep-doc-save').addEventListener('click', () => declencherPrepDocAction(false));
            pop.querySelector('#weda-prep-doc-exec').addEventListener('click', () => declencherPrepDocAction(true));
        };
        setTimeout(reprendrePrepDocSiEnCours, 700);
        setInterval(injectPrepDocBtn, 1500);
    }
})();
