/**
 * Ponts Logiciels — Bridge ISOLATED World (Manifest V3)
 * Connecte le monde MAIN de la page avec chrome.storage.local et le Service Worker background.js.
 * Utilise un canal synchrone par attribut DOM (document.documentElement) + fallback window.postMessage
 * (évite le bug Chromium où CustomEvent.detail vaut null entre les mondes ISOLATED et MAIN).
 */
(function () {
    'use strict';

    if (window.top !== window.self) return;
    try {
        const _hrefLow = (location.href || '').toLowerCase();
        const _pathLow = (location.pathname || '').toLowerCase();
        if (
            _pathLow.includes('binarydata.aspx') ||
            _pathLow.includes('popupviewbinary') ||
            _pathLow.includes('popupevenement') ||
            _pathLow.endsWith('.pdf') ||
            _hrefLow.includes('/vitalzen/')
        ) {
            return;
        }
    } catch (e) {}

    if (window.__PONTS_BRIDGE_ISOLATED_LOADED__) return;
    window.__PONTS_BRIDGE_ISOLATED_LOADED__ = true;

    const EVT_FROM_MAIN = '__PONTS_MAIN_TO_ISO__';
    const EVT_TO_MAIN = '__PONTS_ISO_TO_MAIN__';
    const ATTR_M2I = 'data-ponts-m2i';
    const ATTR_I2M = 'data-ponts-i2m';
    const ATTR_INIT_SNAPSHOT = 'data-ponts-init-snapshot';

    const processedMsgIds = new Set();
    const lastRemoteSigByKey = new Map();
    let msgSeq = 0;

    function shouldExposeKeyToCurrentHost(key) {
        if (!key) return false;
        const host = (location.hostname || '').toLowerCase();
        if (key === 'SC_COORD_TABLE_CACHE_V1' || key === 'SC_COORD_ATCD_CACHE_V1') {
            return host.includes('weda.fr') || host.includes('caresquad.');
        }
        if (host.includes('heidihealth.com')) {
            if (
                key.startsWith('SC_COORD_') ||
                key.startsWith('TM_CS_') ||
                key.startsWith('cs_sms_') ||
                key.startsWith('cs_job_') ||
                key.startsWith('WEDA_OCR_') ||
                key.startsWith('WEDA_ORDO_NUM_') ||
                key.startsWith('TM_WEDA_AUTO_17H_') ||
                key.startsWith('TM_WEDA_AUTO_20H30_') ||
                key === 'auto_hh_weda_audit_log_v2' ||
                key === 'auto_hh_weda_ranged_fingerprints_v1' ||
                key === 'auto_hh_weda_deleted_ids_v2' ||
                key === 'auto_hh_concertations_aval_v1'
            ) {
                return false;
            }
        }
        return true;
    }

    function computeCompactSignature(value, deleted) {
        if (deleted) return '__DELETED__';
        let str = '';
        try {
            str = JSON.stringify(value);
        } catch (e) {
            str = String(Date.now());
        }
        if (typeof str !== 'string') return 'u:0';
        let h = 2166136261;
        const step = str.length > 2048 ? Math.ceil(str.length / 512) : 1;
        for (let i = 0; i < str.length; i += step) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return `${str.length}:${h >>> 0}`;
    }

    function forwardRemoteStorageChange(key, oldValue, newValue, deleted) {
        if (!shouldExposeKeyToCurrentHost(key)) return;
        const sig = computeCompactSignature(newValue, deleted);
        const now = Date.now();
        const prev = lastRemoteSigByKey.get(key);
        if (prev && prev.sig === sig && (now - prev.ts) < 2000) {
            return;
        }
        lastRemoteSigByKey.set(key, { sig, ts: now });
        if (lastRemoteSigByKey.size > 300) {
            const firstKey = lastRemoteSigByKey.keys().next().value;
            lastRemoteSigByKey.delete(firstKey);
        }
        sendToMain({
            type: 'REMOTE_STORAGE_CHANGE',
            key,
            oldValue,
            newValue,
            deleted: !!deleted
        });
    }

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

    async function sendToBackground(message) {
        try {
            return await chrome.runtime.sendMessage(message);
        } catch (e) {
            return { ok: false, error: e ? (e.message || String(e)) : 'Background unavailable' };
        }
    }

    function sendToMain(payload) {
        const msgId = 'i2m_' + (++msgSeq) + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const envelope = { msgId, payload };
        let consumedSync = false;
        const root = document.documentElement;

        if (root) {
            try {
                const raw = root.getAttribute(ATTR_I2M);
                let arr = [];
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) arr = parsed;
                }
                arr.push(envelope);
                root.setAttribute(ATTR_I2M, JSON.stringify(arr));
                window.dispatchEvent(new Event(EVT_TO_MAIN));

                const afterRaw = root.getAttribute(ATTR_I2M);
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
                window.postMessage({ __ponts_bridge__: EVT_TO_MAIN, msgId, payload }, '*');
            } catch (e) {}
        }
    }

    // 1. Hydratation initiale immédiate depuis chrome.storage.local
    async function pushInitialStorageToMain() {
        try {
            const items = await chrome.storage.local.get(null);
            const raw = items || {};
            const data = {};
            for (const [k, v] of Object.entries(raw)) {
                if (shouldExposeKeyToCurrentHost(k)) {
                    data[k] = v;
                }
            }
            if (document.documentElement) {
                try {
                    document.documentElement.setAttribute(ATTR_INIT_SNAPSHOT, JSON.stringify(data));
                } catch (e) {}
            }
            sendToMain({ type: 'INIT_STORAGE', data });
            if (document.documentElement) {
                try {
                    document.documentElement.removeAttribute(ATTR_INIT_SNAPSHOT);
                } catch (e) {}
            }
        } catch (e) {
            sendToMain({ type: 'INIT_STORAGE', data: {} });
        }
    }

    pushInitialStorageToMain();

    // 2. Traitement des requêtes venant du monde MAIN (GM_setValue, GM_xmlhttpRequest, GM_openInTab, etc.)
    const pendingScrapeResolvers = new Map();

    async function handleMainMessage(msg) {
        if (!msg || typeof msg !== 'object' || !msg.action) return;

        if (msg.action === 'REQUEST_INIT') {
            await pushInitialStorageToMain();
            return;
        }

        if (msg.action === 'STORAGE_SET') {
            try {
                lastRemoteSigByKey.set(msg.key, { sig: JSON.stringify(msg.value), ts: Date.now() });
            } catch (e) {}
            const res = await sendToBackground({
                type: 'PONTS_BG_STORAGE_SET',
                key: msg.key,
                value: msg.value
            });
            if (!res || !res.ok) {
                try { await chrome.storage.local.set({ [msg.key]: msg.value }); } catch (_) {}
            }
            return;
        }

        if (msg.action === 'STORAGE_DEL') {
            lastRemoteSigByKey.set(msg.key, { sig: '__DELETED__', ts: Date.now() });
            const res = await sendToBackground({
                type: 'PONTS_BG_STORAGE_DEL',
                key: msg.key
            });
            if (!res || !res.ok) {
                try { await chrome.storage.local.remove([msg.key]); } catch (_) {}
            }
            return;
        }

        if (msg.action === 'XHR') {
            const res = await sendToBackground({
                type: 'PONTS_BG_XHR',
                options: msg.options
            });
            sendToMain({
                type: 'XHR_RESPONSE',
                reqId: msg.reqId,
                response: res || { ok: false, error: 'No response from SW' }
            });
            return;
        }

        if (msg.action === 'OPEN_TAB') {
            const res = await sendToBackground({
                type: 'PONTS_BG_OPEN_TAB',
                url: msg.url,
                active: msg.active,
                insert: msg.insert,
                tabHandleId: msg.tabHandleId
            });
            sendToMain({
                type: 'OPEN_TAB_RESPONSE',
                tabHandleId: msg.tabHandleId,
                response: res || { ok: false }
            });
            return;
        }

        if (msg.action === 'CLOSE_TAB') {
            await sendToBackground({
                type: 'PONTS_BG_CLOSE_TAB',
                tabHandleId: msg.tabHandleId || null
            });
            return;
        }

        if (msg.action === 'DOWNLOAD') {
            const res = await sendToBackground({
                type: 'PONTS_BG_DOWNLOAD',
                url: msg.url,
                name: msg.name,
                saveAs: msg.saveAs
            });
            sendToMain({
                type: 'DOWNLOAD_RESPONSE',
                dlId: msg.dlId,
                response: res || { ok: false }
            });
            return;
        }

        if (msg.action === 'NOTIFY') {
            await sendToBackground({
                type: 'PONTS_BG_NOTIFY',
                title: msg.title,
                text: msg.text,
                image: msg.image
            });
            return;
        }

        if (msg.action === 'OPEN_COCKPIT_TAB') {
            await sendToBackground({
                type: 'PONTS_OPEN_COCKPIT_TAB',
                view: msg.view || null
            });
            return;
        }

        if (msg.action === 'OPEN_SIDEPANEL') {
            await sendToBackground({
                type: 'PONTS_OPEN_SIDEPANEL'
            });
            return;
        }

        if (msg.action === 'ASPIRER_AGENDA_OUVERT') {
            const res = await sendToBackground({
                type: 'PONTS_ASPIRER_AGENDA_OUVERT'
            });
            sendToMain({
                type: 'AGENDA_RESPONSE',
                reqId: msg.reqId,
                response: res || { ok: false, patients: [] }
            });
            return;
        }

        if (msg.action === 'DISPATCH_TO_SOFTWARE') {
            const res = await sendToBackground({
                type: 'PONTS_DISPATCH_TO_SOFTWARE',
                targetSoftware: msg.targetSoftware,
                targetUrl: msg.targetUrl,
                payload: msg.payload,
                reuseTab: msg.reuseTab,
                activateTab: msg.activateTab,
                forceNavigate: msg.forceNavigate
            });
            if (msg.reqId) {
                sendToMain({
                    type: 'DISPATCH_RESPONSE',
                    reqId: msg.reqId,
                    response: res || { ok: false }
                });
            }
            return;
        }

        if (msg.action === 'OCR_ANALYZE') {
            const res = await sendToBackground({
                type: 'PONTS_BG_OCR_ANALYZE',
                payload: msg.payload || {}
            });
            sendToMain({
                type: 'OCR_RESPONSE',
                reqId: msg.reqId,
                result: res || { ok: false, error: 'OCR indisponible' }
            });
            return;
        }

        if (msg.action === 'SCRAPE_AGENDA_RESULT' && msg.reqId) {
            const resolver = pendingScrapeResolvers.get(msg.reqId);
            if (resolver) {
                pendingScrapeResolvers.delete(msg.reqId);
                resolver(msg.result || { patients: [] });
            }
        }
    }

    function drainMainQueue() {
        const root = document.documentElement;
        if (!root) return;
        const raw = root.getAttribute(ATTR_M2I);
        if (!raw) return;
        root.removeAttribute(ATTR_M2I);
        try {
            const arr = JSON.parse(raw);
            if (!Array.isArray(arr)) return;
            for (const env of arr) {
                if (env && markProcessed(env.msgId)) {
                    handleMainMessage(env.payload);
                }
            }
        } catch (e) {}
    }

    window.addEventListener(EVT_FROM_MAIN, drainMainQueue);

    window.addEventListener('message', (event) => {
        if (event.source !== window || !event.data || event.data.__ponts_bridge__ !== EVT_FROM_MAIN) return;
        if (markProcessed(event.data.msgId)) {
            handleMainMessage(event.data.payload);
        }
    });

    drainMainQueue();

    // 3. Écoute des changements chrome.storage.onChanged (autres onglets / popup / sidepanel)
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, areaName) => {
            if (areaName !== 'local') return;
            for (const [key, change] of Object.entries(changes)) {
                forwardRemoteStorageChange(key, change.oldValue, change.newValue, !('newValue' in change));
            }
        });
    }

    // 4. Écoute des messages directs du Service Worker (commandes inter-logiciels, scrape agenda, etc.)
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
            if (!msg || typeof msg !== 'object') return false;

            if (msg.type === 'PONTS_TAB_STORAGE_SYNC') {
                forwardRemoteStorageChange(msg.key, msg.oldValue, msg.newValue, !!msg.deleted);
                return false;
            }

            if (msg.type === 'PONTS_SCRAPE_AGENDA_NOW') {
                const reqId = 'scrape_' + Date.now() + '_' + Math.random().toString(36).slice(2);
                (async () => {
                    const result = await new Promise((resolve) => {
                        const timer = setTimeout(() => {
                            pendingScrapeResolvers.delete(reqId);
                            resolve({ patients: [] });
                        }, 2500);
                        pendingScrapeResolvers.set(reqId, (res) => {
                            clearTimeout(timer);
                            resolve(res);
                        });
                        sendToMain({ type: 'SCRAPE_AGENDA_NOW', reqId });
                    });
                    sendResponse(result);
                })();
                return true;
            }

            if (msg.type === 'PONTS_SOFTWARE_ACTION' || msg.type === 'PONTS_SWITCH_COCKPIT_VIEW') {
                sendToMain({
                    type: 'SOFTWARE_ACTION',
                    data: msg
                });
                sendResponse({ ok: true });
                return false;
            }

            return false;
        });
    }
})();
