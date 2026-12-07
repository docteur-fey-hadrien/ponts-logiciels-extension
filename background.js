/**
 * Ponts Logiciels — Service Worker Central (Manifest V3)
 * Unifie la mémoire (chrome.storage.local), le bus de messages inter-onglets (WEDA, Heidi, CareSquad, Idomed, MFM, Cockpit),
 * le proxy réseau sans CORS/PNA vers le serveur central Brice (http://localhost:8000 / 127.0.0.1:8000),
 * la préparation des journées en amont (Sessions Heidi) et les concertations en aval.
 */

const QUEUE_KEY = 'auto_hh_weda_deferred_queue_v2';
const DELETED_IDS_KEY = 'auto_hh_weda_deleted_ids_v2';
const DAY_PREP_KEY = 'auto_hh_day_prep_queue_v1';
const CONCERTATION_KEY = 'auto_hh_concertations_aval_v1';

// Map entre tabHandleId (généré par GM_openInTab) et le vrai tab.id Chrome
const openedTabHandles = new Map();

// Configuration du Side Panel Chrome
try {
    if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
        chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
    }
} catch (e) {}

// =========================================================================
// 1. BADGE DYNAMIQUE SUR L'ICÔNE DE L'EXTENSION
// =========================================================================

async function updateExtensionBadge() {
    try {
        const data = await chrome.storage.local.get([QUEUE_KEY, DELETED_IDS_KEY, DAY_PREP_KEY]);
        let queue = data[QUEUE_KEY];
        if (typeof queue === 'string') {
            try { queue = JSON.parse(queue); } catch (e) { queue = []; }
        }
        if (!Array.isArray(queue)) queue = [];

        let deletedArr = data[DELETED_IDS_KEY];
        if (typeof deletedArr === 'string') {
            try { deletedArr = JSON.parse(deletedArr); } catch (e) { deletedArr = []; }
        }
        const deletedSet = new Set(Array.isArray(deletedArr) ? deletedArr : []);
        const validQueue = queue.filter(it => it && it.id && !deletedSet.has(it.id));

        const pending = validQueue.filter(it => it.status === 'en_attente' || it.status === 'pending' || it.status === 'en_cours').length;
        const errors = validQueue.filter(it => it.status === 'erreur' || it.status === 'error').length;
        const done = validQueue.filter(it => it.status === 'termine' || it.status === 'done').length;

        let prepList = data[DAY_PREP_KEY];
        if (typeof prepList === 'string') {
            try { prepList = JSON.parse(prepList); } catch (e) { prepList = []; }
        }
        if (!Array.isArray(prepList)) prepList = [];
        const prepPending = prepList.filter(p => p && p.heidiStatus !== 'ready').length;

        if (errors > 0) {
            await chrome.action.setBadgeText({ text: String(errors) });
            await chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
            await chrome.action.setTitle({ title: `Ponts Logiciels — ⚠️ ${errors} erreur(s), ${pending} en attente dans le Cockpit` });
        } else if (pending > 0) {
            await chrome.action.setBadgeText({ text: String(pending) });
            await chrome.action.setBadgeBackgroundColor({ color: '#0284c7' });
            await chrome.action.setTitle({ title: `Ponts Logiciels — ⏳ ${pending} dossier(s) en attente de rangement WEDA` });
        } else if (prepPending > 0) {
            await chrome.action.setBadgeText({ text: `P${prepPending}` });
            await chrome.action.setBadgeBackgroundColor({ color: '#8b5cf6' });
            await chrome.action.setTitle({ title: `Ponts Logiciels — ☀️ ${prepPending} session(s) Heidi à préparer en amont` });
        } else if (done > 0) {
            await chrome.action.setBadgeText({ text: '✓' });
            await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
            await chrome.action.setTitle({ title: `Ponts Logiciels — ✅ Tous les dossiers (${done}) sont rangés` });
        } else {
            await chrome.action.setBadgeText({ text: '' });
            await chrome.action.setTitle({ title: 'Ponts Logiciels — Cockpit Clinique (WEDA × Heidi × CareSquad × Idomed × MFM)' });
        }
    } catch (e) {
        console.warn('[Ponts BG] Erreur mise à jour badge :', e);
    }
}

const DOMAIN_BUNDLE_GROUPS = [
    { id: 'weda', hosts: ['weda.fr'], hasStart: true, hasIdle: true, includeWorkflow: true },
    { id: 'heidi', hosts: ['heidihealth.com'], hasStart: false, hasIdle: true, includeWorkflow: true },
    { id: 'caresquad', hosts: ['caresquad.fr', 'caresquad.com'], hasStart: true, hasIdle: true, includeWorkflow: true },
    { id: 'idomed', hosts: ['idomed.fr'], hasStart: false, hasIdle: true, includeWorkflow: true },
    { id: 'madeformed', hosts: ['madeformed.com'], hasStart: true, hasIdle: true, includeWorkflow: true },
    { id: 'korian', hosts: ['korian.cloud'], hasStart: false, hasIdle: true, includeWorkflow: false },
    { id: 'sante_ameli', hosts: ['sante.fr', 'ameli.fr', 'secu-sante.fr', 'monespacesante.fr', 'esante.gouv.fr', 'sante.gouv.fr'], hasStart: false, hasIdle: true, includeWorkflow: false },
    { id: 'localhost', hosts: ['localhost', '127.0.0.1', 'localhost', '127.0.0.1'], hasStart: false, hasIdle: true, includeWorkflow: false }
];

function getDomainBundleFilesForUrl(url) {
    let host = '';
    try { host = new URL(url).hostname.toLowerCase(); } catch (e) { return null; }
    const grp = DOMAIN_BUNDLE_GROUPS.find(g => g.hosts.some(h => host === h || host.endsWith('.' + h)));
    if (!grp) return null;
    const files = ['gm_shim_main.js'];
    if (grp.hasStart) files.push(`scripts_start_${grp.id}.js`);
    if (grp.hasIdle) files.push(`scripts_idle_${grp.id}.js`);
    if (grp.includeWorkflow) files.push('workflow_amont_aval.js');
    return files;
}

async function injectScriptsIntoExistingTabs() {
    try {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
            if (!tab.id || !tab.url) continue;
            const u = tab.url.toLowerCase();
            if (!u.startsWith('http://') && !u.startsWith('https://')) continue;
            const mainFiles = getDomainBundleFilesForUrl(tab.url);
            if (!mainFiles) continue;

            try {
                const probeRes = await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    world: 'MAIN',
                    func: () => !!window.__PONTS_GM_SHIM_INITIALIZED__
                });
                if (probeRes && probeRes[0] && probeRes[0].result) continue;

                await chrome.scripting.executeScript({
                    target: { tabId: tab.id, allFrames: false },
                    files: ['gm_bridge_isolated.js'],
                    world: 'ISOLATED'
                });
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id, allFrames: false },
                    files: mainFiles,
                    world: 'MAIN'
                });
            } catch (e) {}
        }
    } catch (e) {}
}

// Garbage collector mémoire & chrome.storage.local (évite l'accumulation des jobs éphémères dans tous les onglets)
async function cleanupEphemeralStorage() {
    try {
        const all = await chrome.storage.local.get(null);
        const now = Date.now();
        const MAX_EPHEMERAL_AGE_MS = 2 * 60 * 60 * 1000; // 2 heures
        const MAX_DONE_QUEUE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours pour les items terminés
        const keysToRemove = [];
        const updates = {};

        for (const [k, v] of Object.entries(all)) {
            if (
                k.startsWith('cs_job_') ||
                k.startsWith('auto_hh_context_job_') ||
                k.startsWith('auto_hh_job_') ||
                k.startsWith('auto_hh_transfer_job_stable_') ||
                k.startsWith('auto_hh_launch_') ||
                k.startsWith('weda_batch_note_') ||
                k.startsWith('AUTO_HH_PING_') ||
                k.startsWith('AUTO_HH_PONG_') ||
                k.startsWith('auto_hh_heidi_heartbeat_')
            ) {
                const ts = (v && (v.updatedAt || v.createdAt || v.timestamp || v.ts)) || 0;
                const matchTs = k.match(/_(1\d{12})(?:_|$)/);
                const keyTs = matchTs ? Number(matchTs[1]) : 0;
                const effTs = Math.max(Number(ts) || 0, keyTs);
                if (!effTs || (now - effTs) > MAX_EPHEMERAL_AGE_MS) {
                    keysToRemove.push(k);
                }
            }
        }

        // Plafonner deleted_ids_v2 aux 300 plus récents
        if (Array.isArray(all[DELETED_IDS_KEY]) && all[DELETED_IDS_KEY].length > 300) {
            updates[DELETED_IDS_KEY] = all[DELETED_IDS_KEY].slice(-300);
        }

        // Plafonner le journal d'audit aux 150 dernières entrées et les empreintes à 300
        let auditArr = all['auto_hh_weda_audit_log_v2'];
        if (typeof auditArr === 'string') {
            try { auditArr = JSON.parse(auditArr); } catch (e) { auditArr = null; }
        }
        if (Array.isArray(auditArr) && auditArr.length > 150) {
            updates['auto_hh_weda_audit_log_v2'] = auditArr.slice(0, 150);
        }
        let fpArr = all['auto_hh_weda_ranged_fingerprints_v1'];
        if (typeof fpArr === 'string') {
            try { fpArr = JSON.parse(fpArr); } catch (e) { fpArr = null; }
        }
        if (Array.isArray(fpArr) && fpArr.length > 300) {
            updates['auto_hh_weda_ranged_fingerprints_v1'] = fpArr.slice(-300);
        }

        // Purger les items déjà terminés > 7 jours (jamais les erreurs ni les éléments en attente)
        if (Array.isArray(all[QUEUE_KEY])) {
            const cleanedQueue = all[QUEUE_KEY].filter((it) => {
                if (!it) return false;
                const st = String(it.status || '').toLowerCase();
                if (st === 'termine' || st === 'done') {
                    const ts = Number(it.updatedAt || it.createdAt || 0);
                    if (ts > 0 && (now - ts) > MAX_DONE_QUEUE_AGE_MS) return false;
                }
                return true;
            });
            if (cleanedQueue.length !== all[QUEUE_KEY].length) {
                updates[QUEUE_KEY] = cleanedQueue;
            }
        }

        if (keysToRemove.length > 0) {
            await chrome.storage.local.remove(keysToRemove);
        }
        if (Object.keys(updates).length > 0) {
            await chrome.storage.local.set(updates);
        }
    } catch (e) {}
}

try {
    chrome.tabs.onRemoved.addListener((closedTabId) => {
        for (const [handleId, tabId] of openedTabHandles.entries()) {
            if (tabId === closedTabId) openedTabHandles.delete(handleId);
        }
    });
} catch (e) {}

chrome.runtime.onInstalled.addListener(() => {
    updateExtensionBadge();
    injectScriptsIntoExistingTabs();
    cleanupEphemeralStorage();
    chrome.alarms.create('ponts_keepalive_check', { periodInMinutes: 1 });
    chrome.alarms.create('ponts_gc_alarm', { periodInMinutes: 30 });
});

chrome.runtime.onStartup.addListener(() => {
    updateExtensionBadge();
    injectScriptsIntoExistingTabs();
    cleanupEphemeralStorage();
    chrome.alarms.create('ponts_gc_alarm', { periodInMinutes: 30 });
});

try {
    chrome.alarms.onAlarm.addListener((alarm) => {
        if (alarm && alarm.name === 'ponts_gc_alarm') {
            cleanupEphemeralStorage();
        }
    });
} catch (e) {}

async function checkAutoRangement20h() {
    try {
        const now = new Date();
        if (now.getHours() !== 20 || now.getMinutes() > 15) return;

        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const data = await chrome.storage.local.get([
            QUEUE_KEY,
            DELETED_IDS_KEY,
            'TM_WEDA_AUTO_20H30_ENABLED',
            'TM_WEDA_AUTO_20H30_LAST_DATE',
            'PONTS_AUTO_20H_BG_TAB_DATE'
        ]);
        if (data.TM_WEDA_AUTO_20H30_ENABLED === false) return;
        if (data.TM_WEDA_AUTO_20H30_LAST_DATE === todayStr) return;
        if (data.PONTS_AUTO_20H_BG_TAB_DATE === todayStr) return;

        let queue = data[QUEUE_KEY];
        if (typeof queue === 'string') {
            try { queue = JSON.parse(queue); } catch (e) { queue = []; }
        }
        if (!Array.isArray(queue)) return;

        let deletedArr = data[DELETED_IDS_KEY];
        if (typeof deletedArr === 'string') {
            try { deletedArr = JSON.parse(deletedArr); } catch (e) { deletedArr = []; }
        }
        const deletedSet = new Set(Array.isArray(deletedArr) ? deletedArr : []);
        const hasPending = queue.some(it =>
            it && it.id && !deletedSet.has(it.id) &&
            !it.debriefOnly &&
            it.status !== 'termine' && it.status !== 'done' &&
            it.status !== 'erreur' && it.status !== 'error'
        );
        if (!hasPending) return;

        const wedaTabs = await chrome.tabs.query({ url: ['https://*.weda.fr/*', 'https://secure.weda.fr/*'] });
        if (wedaTabs && wedaTabs.length > 0) return;

        await chrome.storage.local.set({ PONTS_AUTO_20H_BG_TAB_DATE: todayStr });
        await chrome.tabs.create({
            url: 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx',
            active: false
        });
    } catch (e) {}
}

async function checkAuto17hBleu() {
    try {
        const now = new Date();
        if (now.getHours() !== 17 || now.getMinutes() > 30) return;

        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const data = await chrome.storage.local.get([
            'TM_WEDA_AUTO_17H_POSTE_BLEU',
            'TM_WEDA_AUTO_17H_ENABLED',
            'TM_WEDA_AUTO_17H_LAST_DATE',
            'PONTS_AUTO_17H_BG_TAB_DATE'
        ]);
        if (data.TM_WEDA_AUTO_17H_POSTE_BLEU !== true) return;
        if (data.TM_WEDA_AUTO_17H_ENABLED === false) return;
        if (data.TM_WEDA_AUTO_17H_LAST_DATE === todayStr) return;
        if (data.PONTS_AUTO_17H_BG_TAB_DATE === todayStr) return;

        const wedaTabs = await chrome.tabs.query({ url: ['https://*.weda.fr/*', 'https://secure.weda.fr/*'] });
        if (wedaTabs && wedaTabs.length > 0) return;

        await chrome.storage.local.set({ PONTS_AUTO_17H_BG_TAB_DATE: todayStr });
        await chrome.tabs.create({
            url: 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx',
            active: false
        });
    } catch (e) {}
}

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'ponts_keepalive_check') {
        updateExtensionBadge();
        checkAutoRangement20h();
        checkAuto17hBleu();
    }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
        if (changes[QUEUE_KEY] || changes[DELETED_IDS_KEY] || changes[DAY_PREP_KEY]) {
            updateExtensionBadge();
        }
    }
});

// =========================================================================
// 2. PROXY HTTP SANS CORS NI BLOCAGE PNA (AVEC BASCULE AUTO BRICE -> IP)
// =========================================================================

async function executeBackgroundFetch(options) {
    const method = (options.method || 'GET').toUpperCase();
    let url = options.url;
    const headers = new Headers();

    if (options.headers && typeof options.headers === 'object') {
        for (const [k, v] of Object.entries(options.headers)) {
            try { headers.set(k, v); } catch (e) {}
        }
    }

    const fetchOpts = {
        method,
        headers,
        credentials: options.anonymous ? 'omit' : 'include',
        cache: 'no-store'
    };

    if (method !== 'GET' && method !== 'HEAD' && options.data !== undefined && options.data !== null) {
        fetchOpts.body = options.data;
    }

    const timeoutMs = options.timeout && options.timeout > 0 ? options.timeout : 15000;

    async function tryFetchUrl(targetUrl) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const resp = await fetch(targetUrl, { ...fetchOpts, signal: controller.signal });
            clearTimeout(timer);
            const responseText = await resp.text();
            const rawHeaders = [];
            resp.headers.forEach((val, key) => {
                rawHeaders.push(`${key}: ${val}`);
            });
            return {
                ok: true,
                status: resp.status,
                statusText: resp.statusText || '',
                responseText,
                responseHeaders: rawHeaders.join('\r\n'),
                finalUrl: resp.url || targetUrl
            };
        } catch (err) {
            clearTimeout(timer);
            throw err;
        }
    }

    try {
        return await tryFetchUrl(url);
    } catch (firstErr) {
        // Fallback automatique si http://localhost:8000 n'est pas résolu par DNS local -> http://127.0.0.1:8000
        if (typeof url === 'string' && url.includes('://brice:8000')) {
            const fallbackUrl = url.replace('://brice:8000', '://127.0.0.1:8000');
            try {
                return await tryFetchUrl(fallbackUrl);
            } catch (secondErr) {
                // ignore, throw original
            }
        }
        const isTimeout = firstErr && (firstErr.name === 'AbortError' || String(firstErr).includes('timeout'));
        return {
            ok: false,
            isTimeout,
            error: firstErr ? (firstErr.message || String(firstErr)) : 'Network Error'
        };
    }
}

// =========================================================================
// 3. GESTIONNAIRE CENTRAL DES MESSAGES (STORAGE, TABS, XHR, WORKFLOWS)
// =========================================================================

async function broadcastToAllTabs(message, excludeTabId = null) {
    try {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
            if (tab.id && tab.id !== excludeTabId) {
                chrome.tabs.sendMessage(tab.id, message).catch(() => {});
            }
        }
    } catch (e) {}
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return false;

    const senderTabId = sender && sender.tab ? sender.tab.id : null;

    // A. Lecture initiale complète du storage
    if (msg.type === 'PONTS_BG_STORAGE_GET_ALL') {
        chrome.storage.local.get(null).then((allData) => {
            sendResponse({ ok: true, data: allData || {} });
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err), data: {} });
        });
        return true;
    }

    // B. Écriture d'une clé dans le storage unifié (chrome.storage.onChanged notifie tous les onglets)
    if (msg.type === 'PONTS_BG_STORAGE_SET') {
        const { key, value } = msg;
        chrome.storage.local.set({ [key]: value }).then(() => {
            sendResponse({ ok: true });
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err) });
        });
        return true;
    }

    // C. Suppression d'une clé dans le storage unifié
    if (msg.type === 'PONTS_BG_STORAGE_DEL') {
        const { key } = msg;
        chrome.storage.local.remove([key]).then(() => {
            sendResponse({ ok: true });
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err) });
        });
        return true;
    }

    // D. Proxy GM_xmlhttpRequest (sans CORS ni PNA)
    if (msg.type === 'PONTS_BG_XHR') {
        executeBackgroundFetch(msg.options || {}).then((res) => {
            sendResponse(res);
        });
        return true;
    }

    // E. Ouverture d'onglet (GM_openInTab) avec support de fermeture par handle
    if (msg.type === 'PONTS_BG_OPEN_TAB') {
        const { url, active, insert, tabHandleId } = msg;
        const createProperties = {
            url,
            active: active !== undefined ? !!active : true
        };
        if (sender && sender.tab && sender.tab.id) {
            createProperties.openerTabId = sender.tab.id;
            if (insert && typeof sender.tab.index === 'number') {
                createProperties.index = sender.tab.index + 1;
            }
        }
        chrome.tabs.create(createProperties).then((createdTab) => {
            if (createdTab && createdTab.id) {
                if (tabHandleId) openedTabHandles.set(tabHandleId, createdTab.id);
                if (createProperties.active === false) {
                    chrome.tabs.update(createdTab.id, { autoDiscardable: false }).catch(() => {});
                }
            }
            sendResponse({ ok: true, tabId: createdTab ? createdTab.id : null });
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err) });
        });
        return true;
    }

    // F. Fermeture d'un onglet ouvert via GM_openInTab ou auto-fermeture d'un worker WEDA
    if (msg.type === 'PONTS_BG_CLOSE_TAB') {
        const targetTabId = msg.tabHandleId ? openedTabHandles.get(msg.tabHandleId) : (msg.tabId || senderTabId);
        if (targetTabId) {
            if (msg.tabHandleId) openedTabHandles.delete(msg.tabHandleId);
            chrome.tabs.remove(targetTabId).then(() => {
                sendResponse({ ok: true });
            }).catch(() => {
                sendResponse({ ok: false });
            });
        } else {
            sendResponse({ ok: false });
        }
        return true;
    }

    // G. Téléchargement de fichier (GM_download pour Courriers WEDA)
    if (msg.type === 'PONTS_BG_DOWNLOAD') {
        const { url, name, saveAs } = msg;
        chrome.downloads.download({
            url,
            filename: name || undefined,
            saveAs: !!saveAs
        }, (downloadId) => {
            if (chrome.runtime.lastError || !downloadId) {
                sendResponse({ ok: false, error: chrome.runtime.lastError?.message || 'Download failed' });
                return;
            }
            // Surveiller la fin du téléchargement (max 30s)
            let resolved = false;
            const listener = (delta) => {
                if (delta.id === downloadId && delta.state) {
                    if (delta.state.current === 'complete') {
                        chrome.downloads.onChanged.removeListener(listener);
                        if (!resolved) {
                            resolved = true;
                            sendResponse({ ok: true, downloadId });
                        }
                    } else if (delta.state.current === 'interrupted') {
                        chrome.downloads.onChanged.removeListener(listener);
                        if (!resolved) {
                            resolved = true;
                            sendResponse({ ok: false, error: 'Download interrupted' });
                        }
                    }
                }
            };
            chrome.downloads.onChanged.addListener(listener);
            setTimeout(() => {
                chrome.downloads.onChanged.removeListener(listener);
                if (!resolved) {
                    resolved = true;
                    sendResponse({ ok: true, downloadId, timeoutAssumedOk: true });
                }
            }, 15000);
        });
        return true;
    }

    // H. Notification système (GM_notification)
    if (msg.type === 'PONTS_BG_NOTIFY') {
        const { title, text, image } = msg;
        chrome.notifications.create({
            type: 'basic',
            iconUrl: image || chrome.runtime.getURL('icons/icon128.png'),
            title: title || 'Ponts Logiciels',
            message: text || ''
        }, (notifId) => {
            sendResponse({ ok: true, notifId });
        });
        return true;
    }

    // I. Ouvrir le Cockpit en Plein Écran (ou réactiver l'onglet existant)
    if (msg.type === 'PONTS_OPEN_COCKPIT_TAB') {
        const cockpitUrl = chrome.runtime.getURL('cockpit.html') + (msg.view ? `?view=${encodeURIComponent(msg.view)}` : '');
        chrome.tabs.query({}).then(async (tabs) => {
            const existing = tabs.find(t => t.url && t.url.startsWith(chrome.runtime.getURL('cockpit.html')));
            if (existing && existing.id) {
                await chrome.tabs.update(existing.id, { active: true });
                if (existing.windowId) {
                    await chrome.windows.update(existing.windowId, { focused: true }).catch(() => {});
                }
                if (msg.view) {
                    chrome.tabs.sendMessage(existing.id, { type: 'PONTS_SWITCH_COCKPIT_VIEW', view: msg.view }).catch(() => {});
                }
                sendResponse({ ok: true, tabId: existing.id, reused: true });
            } else {
                const created = await chrome.tabs.create({ url: cockpitUrl, active: true });
                sendResponse({ ok: true, tabId: created.id, reused: false });
            }
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err) });
        });
        return true;
    }

    // J. Ouvrir le Side Panel Chrome natif
    if (msg.type === 'PONTS_OPEN_SIDEPANEL') {
        const winId = (sender && sender.tab && sender.tab.windowId) || msg.windowId;
        if (chrome.sidePanel && chrome.sidePanel.open) {
            const openParams = winId ? { windowId: winId } : {};
            chrome.sidePanel.open(openParams).then(() => {
                sendResponse({ ok: true });
            }).catch((err) => {
                // Fallback en onglet si Chrome refuse l'ouverture sans geste direct
                const cockpitUrl = chrome.runtime.getURL('cockpit.html');
                chrome.tabs.create({ url: cockpitUrl, active: true });
                sendResponse({ ok: false, fallbackTab: true, error: String(err) });
            });
        } else {
            const cockpitUrl = chrome.runtime.getURL('cockpit.html');
            chrome.tabs.create({ url: cockpitUrl, active: true });
            sendResponse({ ok: true, fallbackTab: true });
        }
        return true;
    }

    // K. Aspiration de l'Agenda du jour depuis un onglet MadeForMed ou CareSquad ouvert
    if (msg.type === 'PONTS_ASPIRER_AGENDA_OUVERT') {
        chrome.tabs.query({}).then(async (tabs) => {
            const agendaTabs = tabs.filter(t => t.url && (
                t.url.includes('madeformed.com') ||
                t.url.includes('caresquad.fr') ||
                t.url.includes('weda.fr')
            ));

            let collectedPatients = [];
            let sources = [];

            for (const t of agendaTabs) {
                try {
                    const res = await chrome.tabs.sendMessage(t.id, { type: 'PONTS_SCRAPE_AGENDA_NOW' });
                    if (res && Array.isArray(res.patients) && res.patients.length > 0) {
                        collectedPatients.push(...res.patients);
                        if (res.source && !sources.includes(res.source)) {
                            sources.push(res.source);
                        }
                    }
                } catch (e) {}
            }

            sendResponse({
                ok: true,
                patients: collectedPatients,
                sources,
                scannedTabsCount: agendaTabs.length
            });
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err), patients: [] });
        });
        return true;
    }

let ocrOffscreenIdleTimer = null;
let ocrOffscreenCreating = null;

async function hasOcrOffscreenDocument() {
    const offscreenUrl = chrome.runtime.getURL('ocr_offscreen.html');
    if (chrome.runtime && typeof chrome.runtime.getContexts === 'function') {
        const contexts = await chrome.runtime.getContexts({
            contextTypes: ['OFFSCREEN_DOCUMENT'],
            documentUrls: [offscreenUrl]
        });
        return contexts.length > 0;
    }
    const matchedClients = await self.clients.matchAll();
    return matchedClients.some(c => c.url === offscreenUrl);
}

function scheduleOcrOffscreenAutoClose() {
    if (ocrOffscreenIdleTimer) clearTimeout(ocrOffscreenIdleTimer);
    ocrOffscreenIdleTimer = setTimeout(async () => {
        ocrOffscreenIdleTimer = null;
        try {
            if (chrome.offscreen && typeof chrome.offscreen.closeDocument === 'function' && await hasOcrOffscreenDocument()) {
                await chrome.offscreen.closeDocument();
            }
        } catch (e) {}
    }, 90000);
}

async function ensureOcrOffscreenDocument() {
    if (await hasOcrOffscreenDocument()) {
        scheduleOcrOffscreenAutoClose();
        return;
    }
    if (ocrOffscreenCreating) {
        await ocrOffscreenCreating;
        scheduleOcrOffscreenAutoClose();
        return;
    }
    ocrOffscreenCreating = chrome.offscreen.createDocument({
        url: 'ocr_offscreen.html',
        reasons: ['WORKERS'],
        justification: 'OCR local PDF et images pour classement des documents scannes WEDA'
    });
    try {
        await ocrOffscreenCreating;
    } finally {
        ocrOffscreenCreating = null;
    }
    scheduleOcrOffscreenAutoClose();
}

    // L. Cibler ou ouvrir un logiciel métier (Heidi, Idomed, CareSquad, MadeForMed, WEDA) et lui envoyer une action
    if (msg.type === 'PONTS_DISPATCH_TO_SOFTWARE') {
        const { targetSoftware, targetUrl, payload, reuseTab, activateTab } = msg;
        const domainPatterns = {
            'heidi': 'heidihealth.com',
            'idomed': 'idomed.fr',
            'caresquad': 'caresquad.fr',
            'madeformed': 'madeformed.com',
            'weda': 'weda.fr'
        };
        const pattern = domainPatterns[targetSoftware] || '';

        chrome.tabs.query({}).then(async (tabs) => {
            let targetTab = null;
            if (reuseTab !== false && pattern) {
                targetTab = tabs.find(t => t.url && t.url.includes(pattern));
            }

            if (targetTab && targetTab.id) {
                if (activateTab !== false) {
                    await chrome.tabs.update(targetTab.id, { active: true });
                    if (targetTab.windowId) {
                        await chrome.windows.update(targetTab.windowId, { focused: true }).catch(() => {});
                    }
                }
                if (targetUrl && msg.forceNavigate) {
                    await chrome.tabs.update(targetTab.id, { url: targetUrl });
                }
                if (payload) {
                    setTimeout(() => {
                        chrome.tabs.sendMessage(targetTab.id, {
                            type: 'PONTS_SOFTWARE_ACTION',
                            targetSoftware,
                            payload
                        }).catch(() => {});
                    }, msg.forceNavigate ? 1800 : 150);
                }
                sendResponse({ ok: true, tabId: targetTab.id, reused: true });
            } else if (targetUrl) {
                const created = await chrome.tabs.create({
                    url: targetUrl,
                    active: activateTab !== false
                });
                if (payload && created && created.id) {
                    setTimeout(() => {
                        chrome.tabs.sendMessage(created.id, {
                            type: 'PONTS_SOFTWARE_ACTION',
                            targetSoftware,
                            payload
                        }).catch(() => {});
                    }, 2200);
                }
                sendResponse({ ok: true, tabId: created ? created.id : null, reused: false });
            } else {
                sendResponse({ ok: false, error: 'Aucun onglet ouvert ni URL cible fournie' });
            }
        }).catch((err) => {
            sendResponse({ ok: false, error: String(err) });
        });
        return true;
    }

    // M. Analyse OCR / extraction texte PDF 100 % locale via Offscreen Document MV3
    if (msg.type === 'PONTS_BG_OCR_ANALYZE') {
        ensureOcrOffscreenDocument().then(() => {
            return chrome.runtime.sendMessage({
                type: 'PONTS_OFFSCREEN_OCR_RUN',
                payload: msg.payload || {}
            });
        }).then((res) => {
            scheduleOcrOffscreenAutoClose();
            sendResponse(res || { ok: false, error: 'Aucune réponse OCR' });
        }).catch((err) => {
            sendResponse({ ok: false, error: err ? (err.message || String(err)) : String(err) });
        });
        return true;
    }

    return false;
});
