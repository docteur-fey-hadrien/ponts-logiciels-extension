/**
 * Ponts Logiciels — Contrôleur Popup (Manifest V3)
 */
(function () {
    'use strict';

    const QUEUE_KEY = 'auto_hh_weda_deferred_queue_v2';
    const DELETED_IDS_KEY = 'auto_hh_weda_deleted_ids_v2';
    const DAY_PREP_KEY = 'auto_hh_day_prep_queue_v1';
    const ACTIVE_PATIENT_KEY = 'PONTS_ACTIVE_PATIENT';
    const ORDO_ACTION_KEY = 'WEDA_ORDO_NUM_ACTION';
    const ORDO_EXPIRES_KEY = 'WEDA_ORDO_NUM_EXPIRES_AT';
    const ORDO_DURATION_MS = 4 * 60 * 60 * 1000;
    const PROFILES_MAP_KEY = 'PONTS_USER_PROFILES';
    const ACTIVE_PROFILE_NAME_KEY = 'PONTS_ACTIVE_PROFILE_NAME';
    const ACTIVE_PROFILE_DATA_KEY = 'PONTS_ACTIVE_PROFILE_DATA';
    const START_CONSULT_OPTS_KEY = 'auto_hh_start_opts';
    const BRICE_PROFILES_URLS = [
        'http://localhost:8000/api/user-profiles',
        'http://127.0.0.1:8000/api/user-profiles'
    ];

    const DEFAULT_CS_MESSAGES = {
        semaine: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Je suis l'assistante virtuelle du cabinet, je peux vous aider à prendre rendez-vous ou laisser un message à l'assistante médicale. Dans tous les cas, je ferais un retour de notre appel au Dr Fè et son assistante [Prénom]. Que puis-je faire pour vous ?",
        weekend: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Le cabinet est fermé pour le week-end. En cas d'urgence médicale, y compris le samedi matin, il n'y a plus de permanence au cabinet : veuillez contacter le 15. Je suis l'assistante virtuelle du cabinet, je peux vous aider à prendre rendez-vous ou enregistrer votre message, dont l'assistante et l'équipe prendront connaissance dès le prochain jour d'ouverture. Que puis-je faire pour vous ?",
        vacances: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Veuillez noter que {ABSENTS} seront absents du {DEBUT} au {FIN} inclus. {REMPLACEMENT}Les consultations habituelles de l'équipe reprendront le {REPRISE}. {RELAIS} Vous pouvez me laisser votre message, dont l'équipe prendra connaissance dès son retour. Que puis-je faire pour vous ?"
    };

    const MODULES = [
        { id: 'Weda_Orchestrateur_Queue', name: 'WEDA - Orchestrateur & File d\'Attente', version: '1.12.0' },
        { id: 'Connecteur_Heidi_WEDA_Cockpit', name: 'Connecteur Heidi Health ↔ WEDA (Bouclier)', version: '3.22.0' },
        { id: 'Widget_Prompts_Heidi', name: 'Widget Prompts Ask Heidi', version: '1.33.0' },
        { id: 'Pont_WEDA_Batch_Notes_Dossier', name: 'Pont WEDA Batch Notes Dossier', version: '3.11.11' },
        { id: 'Script_1_Courriers', name: 'WEDA - Gestionnaire de Courriers (PDF)', version: '3.6.1' },
        { id: 'Cockpit_Clinique_V12', name: 'WEDA × MFM × SISRA - Cockpit Clinique V12', version: '12.15.0' },
        { id: 'Weda_Module_Reunion', name: 'WEDA - Module Réunion & Concertation (DJ / RCP)', version: '2.2.0' },
        { id: 'Pont_WEDA_x_Caresquad', name: 'Pont WEDA ↔ CareSquad', version: '2.21.0' },
        { id: 'Sync_Coordonnees_WEDA_Caresquad', name: 'Sync Coordonnées WEDA ↔ CareSquad', version: '1.10.0' },
        { id: 'weda_caresquad_sms', name: 'WEDA - CareSquad SMS Bridge', version: '2.11.13' },
        { id: 'caresquad_tampermonkey', name: 'CareSquad Universal Planner', version: '2.15.1' },
        { id: 'CareSquad_Bascule_Astreinte_Conges', name: 'CareSquad - Bascule Astreinte & Congés / SAS', version: '1.5.8' },
        { id: 'Pont_WEDA_x_Idomed', name: 'Pont WEDA ↔ Idomed', version: '1.8.1' },
        { id: 'Pont_Idomed_x_Caresquad', name: 'Pont Idomed ↔ CareSquad', version: '1.1.6' },
        { id: 'Pont_WEDA_x_Madeformed', name: 'Pont WEDA ↔ Made for Med', version: '1.8.0' },
        { id: 'Pont_Madeformed_x_Caresquad', name: 'Pont Made for Med ↔ CareSquad', version: '2.0.2' },
        { id: 'Weda_Decocher_Ordonnance_Numerique', name: 'WEDA - Ordonnance Numérique (Choix 4h)', version: '2.6.4' },
        { id: 'Weda_Import_Documents_Scannes', name: 'WEDA - Import Documents Scannés (OCR Local)', version: '1.0.0' },
        { id: 'Nettoyeur_SConnect', name: 'Nettoyeur Anti-Pollution SConnect', version: '1.1.3' },
        { id: 'NetSoins_Batch_Observations', name: 'NetSoins - Batch Observations Korian', version: '1.2.0' }
    ];

    let activePatient = null;

    function showToast(msg) {
        const el = document.getElementById('pop-toast');
        if (!el) return;
        el.textContent = msg;
        el.style.display = 'block';
        setTimeout(() => { el.style.display = 'none'; }, 3000);
    }

    async function refreshPopupData() {
        const all = await chrome.storage.local.get(null);

        let queue = all[QUEUE_KEY];
        if (typeof queue === 'string') {
            try { queue = JSON.parse(queue); } catch (e) { queue = []; }
        }
        if (!Array.isArray(queue)) queue = [];

        let deletedArr = all[DELETED_IDS_KEY];
        if (typeof deletedArr === 'string') {
            try { deletedArr = JSON.parse(deletedArr); } catch (e) { deletedArr = []; }
        }
        const deletedSet = new Set(Array.isArray(deletedArr) ? deletedArr : []);
        const validQueue = queue.filter(it => it && it.id && !deletedSet.has(it.id));

        const pending = validQueue.filter(it => !it.debriefOnly && it.status !== 'termine' && it.status !== 'done' && it.status !== 'erreur' && it.status !== 'error').length;
        const errorsCount = validQueue.filter(it => it.status === 'erreur' || it.status === 'error').length;
        const done = validQueue.filter(it => it.status === 'termine' || it.status === 'done').length;

        const errBanner = document.getElementById('pop-errors-banner');
        const errCountEl = document.getElementById('pop-errors-count');
        if (errBanner && errCountEl) {
            if (errorsCount > 0) {
                errCountEl.textContent = errorsCount;
                errBanner.style.display = 'block';
                errBanner.onclick = () => {
                    chrome.tabs.create({ url: chrome.runtime.getURL('cockpit.html') });
                    window.close();
                };
            } else {
                errBanner.style.display = 'none';
            }
        }

        let prepList = all[DAY_PREP_KEY];
        if (typeof prepList === 'string') {
            try { prepList = JSON.parse(prepList); } catch (e) { prepList = []; }
        }
        if (!Array.isArray(prepList)) prepList = [];
        const prepCount = prepList.length;

        document.getElementById('pop-pending').textContent = pending;
        const pendingBtnCount = document.getElementById('pop-pending-btn-count');
        if (pendingBtnCount) pendingBtnCount.textContent = pending;
        document.getElementById('pop-prep').textContent = prepCount;
        document.getElementById('pop-done').textContent = done;

        // Statut Ordonnance Numérique (4h)
        const ordoAction = all[ORDO_ACTION_KEY];
        const ordoExp = Number(all[ORDO_EXPIRES_KEY] || 0);
        const ordoActive = Boolean(ordoAction && ordoExp > Date.now());
        const ordoStatusEl = document.getElementById('pop-ordo-status');
        const btnOrdoUncheck = document.getElementById('btn-ordo-uncheck');
        const btnOrdoKeep = document.getElementById('btn-ordo-keep');
        if (btnOrdoUncheck) btnOrdoUncheck.classList.toggle('active', ordoActive && ordoAction === 'UNCHECK');
        if (btnOrdoKeep) btnOrdoKeep.classList.toggle('active', ordoActive && ordoAction === 'KEEP');
        if (ordoStatusEl) {
            if (ordoActive) {
                const diffMins = Math.max(0, Math.floor((ordoExp - Date.now()) / 60000));
                const h = Math.floor(diffMins / 60);
                const m = diffMins % 60;
                const remStr = h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m}m`;
                if (ordoAction === 'UNCHECK') {
                    ordoStatusEl.textContent = `🟢 Décochée (${remStr})`;
                    ordoStatusEl.style.background = 'rgba(16, 185, 129, 0.2)';
                    ordoStatusEl.style.color = '#34d399';
                } else {
                    ordoStatusEl.textContent = `⚪ Cochée (${remStr})`;
                    ordoStatusEl.style.background = 'rgba(148, 163, 184, 0.22)';
                    ordoStatusEl.style.color = '#e2e8f0';
                }
            } else {
                ordoStatusEl.textContent = '🟠 Non défini';
                ordoStatusEl.style.background = 'rgba(245, 158, 11, 0.2)';
                ordoStatusEl.style.color = '#fbbf24';
            }
        }

        // Statut CareSquad Mode & SAS
        const csMode = all.cs_current_mode || 'semaine';
        const csModeEl = document.getElementById('pop-cs-mode');
        const btnSem = document.getElementById('btn-cs-semaine');
        const btnWk = document.getElementById('btn-cs-weekend');
        const btnVac = document.getElementById('btn-cs-vacances');
        if (btnSem) btnSem.classList.toggle('active', csMode === 'semaine');
        if (btnWk) btnWk.classList.toggle('active', csMode === 'weekend' || csMode === 'garde');
        if (btnVac) btnVac.classList.toggle('active', csMode === 'vacances');
        if (csModeEl) {
            if (csMode === 'weekend' || csMode === 'garde') {
                csModeEl.textContent = '🌙 Week-end';
                csModeEl.style.background = 'rgba(59, 130, 246, 0.22)';
                csModeEl.style.color = '#93c5fd';
            } else if (csMode === 'vacances') {
                csModeEl.textContent = '🟠 Vacances';
                csModeEl.style.background = 'rgba(245, 158, 11, 0.22)';
                csModeEl.style.color = '#fcd34d';
            } else {
                csModeEl.textContent = '🟢 Semaine';
                csModeEl.style.background = 'rgba(16, 185, 129, 0.2)';
                csModeEl.style.color = '#34d399';
            }
        }

        activePatient = all[ACTIVE_PATIENT_KEY] || null;
        const patNameEl = document.getElementById('active-pat-name');
        const patSrcEl = document.getElementById('active-pat-source');

        if (activePatient && activePatient.identite) {
            patNameEl.textContent = `👤 ${activePatient.identite}` + (activePatient.ddn ? ` (${activePatient.ddn})` : '');
            patSrcEl.textContent = activePatient.source || 'Actif';
        } else {
            patNameEl.textContent = 'Aucun patient actif détecté';
            patSrcEl.textContent = '—';
        }

        // Rendu des modules
        const container = document.getElementById('mods-container');
        container.innerHTML = '';
        let enabledCount = 0;

        MODULES.forEach((mod) => {
            const key = '__EXT_MOD_' + mod.id;
            const isEnabled = all[key] !== false;
            if (isEnabled) enabledCount++;

            const row = document.createElement('div');
            row.className = 'mod-row';
            row.innerHTML = `
                <div class="mod-info">
                    <span class="mod-name">${mod.name}</span>
                    <span class="mod-ver">v${mod.version}</span>
                </div>
            `;
            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.checked = isEnabled;
            chk.style.cursor = 'pointer';
            chk.onchange = async () => {
                await chrome.storage.local.set({ [key]: chk.checked });
                await captureCurrentChoicesIntoActiveProfile(true);
                showToast(`${mod.name} : ${chk.checked ? 'Activé ✅' : 'Désactivé ⏸️'}`);
                refreshPopupData();
            };
            row.appendChild(chk);
            container.appendChild(row);
        });

        const headerLabel = document.querySelector('#toggle-mods-btn span:first-child');
        const activeProfHeader = String(all[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        if (headerLabel) {
            headerLabel.textContent = activeProfHeader
                ? `🧩 ${enabledCount}/${MODULES.length} Modules Actifs (Profil : ${activeProfHeader})`
                : `🧩 ${enabledCount}/${MODULES.length} Modules Médicaux Actifs`;
        }

        const profModsSummary = document.getElementById('profile-mods-summary');
        if (profModsSummary) {
            profModsSummary.textContent = activeProfHeader
                ? `🧩 Modules enregistrés : ${enabledCount}/${MODULES.length} actifs`
                : `🧩 Modules actifs : ${enabledCount}/${MODULES.length}`;
        }

        renderProfilesSection(all);
    }

    function setProfileSyncBadge(text, ok) {
        const el = document.getElementById('profile-sync-status');
        if (!el) return;
        el.textContent = text;
        if (ok === true) {
            el.style.background = 'rgba(16, 185, 129, 0.2)';
            el.style.color = '#34d399';
        } else if (ok === false) {
            el.style.background = 'rgba(245, 158, 11, 0.2)';
            el.style.color = '#fbbf24';
        } else {
            el.style.background = 'rgba(148, 163, 184, 0.16)';
            el.style.color = '#cbd5e1';
        }
    }

    function normalizeProfileObj(name, raw) {
        const rem = (raw && typeof raw.reminders17h === 'object' && raw.reminders17h) ? raw.reminders17h : {};
        const tasks = Array.isArray(rem.customTasks)
            ? rem.customTasks.map((t, idx) => {
                if (typeof t === 'string') {
                    const lbl = t.trim();
                    return lbl ? { id: 'task_' + idx + '_' + lbl.slice(0, 12), label: lbl, createdAt: Date.now() } : null;
                }
                if (t && typeof t === 'object' && String(t.label || '').trim()) {
                    return { id: String(t.id || ('task_' + idx)), label: String(t.label).trim(), createdAt: t.createdAt || Date.now() };
                }
                return null;
            }).filter(Boolean)
            : [];

        const rawModsObj = (raw && raw.modules && typeof raw.modules === 'object') ? raw.modules : null;
        const hasDisabledArr = Array.isArray(raw && raw.disabledModules);
        const hasEnabledArr = Array.isArray(raw && raw.enabledModules);
        const disabledIn = new Set(hasDisabledArr ? raw.disabledModules.map(String) : []);
        const enabledIn = new Set(hasEnabledArr ? raw.enabledModules.map(String) : []);

        const modulesMap = {};
        const enabledModules = [];
        const disabledModules = [];

        MODULES.forEach((m) => {
            let active = true;
            if (rawModsObj && Object.prototype.hasOwnProperty.call(rawModsObj, m.id)) {
                active = rawModsObj[m.id] !== false;
            } else if (hasDisabledArr) {
                active = !disabledIn.has(m.id);
            } else if (hasEnabledArr) {
                active = enabledIn.has(m.id);
            }
            modulesMap[m.id] = active;
            if (active) enabledModules.push(m.id);
            else disabledModules.push(m.id);
        });

        return {
            name: String(name || (raw && raw.name) || '').trim(),
            modules: modulesMap,
            enabledModules,
            disabledModules,
            reminders17h: {
                bio: rem.bio !== false,
                courriers: rem.courriers !== false,
                planifLendemain: Boolean(rem.planifLendemain === true),
                importReunions: Boolean(rem.importReunions === true),
                customTasks: tasks
            },
            autoSyncCoordsWeda: Boolean(raw && raw.autoSyncCoordsWeda === true),
            autoTopoOnConsultOpen: (raw && typeof raw.autoTopoOnConsultOpen === 'boolean') ? raw.autoTopoOnConsultOpen : true,
            finDeConsultEnabled: (raw && typeof raw.finDeConsultEnabled === 'boolean') ? raw.finDeConsultEnabled : true,
            updatedAt: Number((raw && raw.updatedAt) || Date.now())
        };
    }

    function parseObjStore(val, fallback) {
        if (!val) return fallback;
        if (typeof val === 'object') return val;
        try { return JSON.parse(val); } catch (e) { return fallback; }
    }

    async function fetchBriceProfiles() {
        for (const baseUrl of BRICE_PROFILES_URLS) {
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 1400);
                const resp = await fetch(`${baseUrl}?t=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
                clearTimeout(timer);
                if (resp && resp.ok) {
                    const data = await resp.json();
                    if (data && typeof data.profiles === 'object') {
                        return data.profiles;
                    }
                }
            } catch (e) {}
        }
        return null;
    }

    async function pushProfileToBrice(actionPayload) {
        for (const baseUrl of BRICE_PROFILES_URLS) {
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 1800);
                const resp = await fetch(baseUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(actionPayload),
                    signal: ctrl.signal
                });
                clearTimeout(timer);
                if (resp && resp.ok) {
                    setProfileSyncBadge('🟢 Sync BRICE', true);
                    return await resp.json();
                }
            } catch (e) {}
        }
        setProfileSyncBadge('🟠 Local (BRICE hors ligne)', false);
        return null;
    }

    async function getCurrentModulesStateFromStorage() {
        const keys = MODULES.map(m => '__EXT_MOD_' + m.id);
        const all = await chrome.storage.local.get(keys);
        const modulesMap = {};
        const enabledModules = [];
        const disabledModules = [];
        MODULES.forEach((m) => {
            const active = all['__EXT_MOD_' + m.id] !== false;
            modulesMap[m.id] = active;
            if (active) enabledModules.push(m.id);
            else disabledModules.push(m.id);
        });
        return { modulesMap, enabledModules, disabledModules };
    }

    async function applyProfileToLocalStorage(profile) {
        const norm = normalizeProfileObj(profile.name, profile);
        const stStart = await chrome.storage.local.get([START_CONSULT_OPTS_KEY]);
        const curStart = parseObjStore(stStart[START_CONSULT_OPTS_KEY], {});
        const toSet = {
            [ACTIVE_PROFILE_NAME_KEY]: norm.name,
            [ACTIVE_PROFILE_DATA_KEY]: norm,
            [START_CONSULT_OPTS_KEY]: {
                transcrire: curStart.transcrire !== false,
                contexte: curStart.contexte !== false,
                topo: norm.autoTopoOnConsultOpen !== false
            }
        };
        MODULES.forEach((m) => {
            toSet['__EXT_MOD_' + m.id] = norm.modules[m.id] !== false;
        });
        await chrome.storage.local.set(toSet);
        return norm;
    }

    async function captureCurrentChoicesIntoActiveProfile(syncToBrice = false) {
        const all = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_NAME_KEY, ACTIVE_PROFILE_DATA_KEY, START_CONSULT_OPTS_KEY]);
        let profilesMap = parseObjStore(all[PROFILES_MAP_KEY], {});
        let activeName = String(all[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        let activeData = parseObjStore(all[ACTIVE_PROFILE_DATA_KEY], null);
        const curStart = parseObjStore(all[START_CONSULT_OPTS_KEY], {});

        const modState = await getCurrentModulesStateFromStorage();
        const bioChk = document.getElementById('prof-rem-bio');
        const courChk = document.getElementById('prof-rem-courriers');
        const planifChk = document.getElementById('prof-rem-planif-lendemain');
        const reunionsChk = document.getElementById('prof-rem-reunions');
        const autoSyncChk = document.getElementById('prof-auto-sync-coords');
        const autoTopoChk = document.getElementById('prof-auto-topo-dossier');
        const finConsultChk = document.getElementById('prof-fin-consult-enabled');
        const autoTopoVal = autoTopoChk
            ? Boolean(autoTopoChk.checked)
            : ((activeData && typeof activeData.autoTopoOnConsultOpen === 'boolean') ? activeData.autoTopoOnConsultOpen : true);
        const finConsultVal = finConsultChk
            ? Boolean(finConsultChk.checked)
            : ((activeData && typeof activeData.finDeConsultEnabled === 'boolean') ? activeData.finDeConsultEnabled : true);
        const existingTasks = (activeData && activeData.reminders17h && Array.isArray(activeData.reminders17h.customTasks))
            ? activeData.reminders17h.customTasks
            : [];

        const updated = normalizeProfileObj(activeName || 'Défaut', {
            name: activeName || 'Défaut',
            modules: modState.modulesMap,
            enabledModules: modState.enabledModules,
            disabledModules: modState.disabledModules,
            reminders17h: {
                bio: bioChk ? bioChk.checked : true,
                courriers: courChk ? courChk.checked : true,
                planifLendemain: planifChk ? Boolean(planifChk.checked) : Boolean(activeData && activeData.reminders17h && activeData.reminders17h.planifLendemain === true),
                importReunions: reunionsChk ? Boolean(reunionsChk.checked) : Boolean(activeData && activeData.reminders17h && activeData.reminders17h.importReunions === true),
                customTasks: existingTasks
            },
            autoSyncCoordsWeda: autoSyncChk ? Boolean(autoSyncChk.checked) : Boolean(activeData && activeData.autoSyncCoordsWeda === true),
            autoTopoOnConsultOpen: autoTopoVal,
            finDeConsultEnabled: finConsultVal,
            updatedAt: Date.now()
        });

        await chrome.storage.local.set({
            [ACTIVE_PROFILE_DATA_KEY]: updated,
            [START_CONSULT_OPTS_KEY]: {
                transcrire: curStart.transcrire !== false,
                contexte: curStart.contexte !== false,
                topo: autoTopoVal
            }
        });
        if (activeName) {
            profilesMap[activeName] = updated;
            await chrome.storage.local.set({ [PROFILES_MAP_KEY]: profilesMap });
            if (syncToBrice) {
                await pushProfileToBrice({ action: 'upsert', name: activeName, profile: updated });
            }
        }
        return updated;
    }

    function renderProfilesSection(all) {
        const sel = document.getElementById('profile-select');
        const bioChk = document.getElementById('prof-rem-bio');
        const courChk = document.getElementById('prof-rem-courriers');
        const planifChk = document.getElementById('prof-rem-planif-lendemain');
        const reunionsChk = document.getElementById('prof-rem-reunions');
        const autoSyncChk = document.getElementById('prof-auto-sync-coords');
        const autoTopoChk = document.getElementById('prof-auto-topo-dossier');
        const finConsultChk = document.getElementById('prof-fin-consult-enabled');
        const tasksListEl = document.getElementById('profile-custom-tasks-list');
        if (!sel || !bioChk || !courChk || !tasksListEl) return;

        const profilesMap = parseObjStore(all[PROFILES_MAP_KEY], {});
        const activeName = String(all[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        const activeData = normalizeProfileObj(activeName, parseObjStore(all[ACTIVE_PROFILE_DATA_KEY], profilesMap[activeName] || {}));
        const startOpts = parseObjStore(all[START_CONSULT_OPTS_KEY], null);

        sel.innerHTML = '';
        const optNone = document.createElement('option');
        optNone.value = '';
        optNone.textContent = '— Sélectionner / créer un profil —';
        sel.appendChild(optNone);

        Object.keys(profilesMap).sort((a, b) => a.localeCompare(b)).forEach((pName) => {
            const opt = document.createElement('option');
            opt.value = pName;
            opt.textContent = pName;
            sel.appendChild(opt);
        });
        if (activeName && profilesMap[activeName]) {
            sel.value = activeName;
        } else {
            sel.value = '';
        }

        bioChk.checked = activeData.reminders17h.bio !== false;
        courChk.checked = activeData.reminders17h.courriers !== false;
        if (planifChk) planifChk.checked = activeData.reminders17h.planifLendemain === true;
        if (reunionsChk) reunionsChk.checked = activeData.reminders17h.importReunions === true;
        if (autoSyncChk) autoSyncChk.checked = activeData.autoSyncCoordsWeda === true;
        if (autoTopoChk) {
            autoTopoChk.checked = (startOpts && typeof startOpts.topo === 'boolean')
                ? startOpts.topo
                : (activeData.autoTopoOnConsultOpen !== false);
        }
        if (finConsultChk) {
            finConsultChk.checked = activeData.finDeConsultEnabled !== false;
        }

        tasksListEl.innerHTML = '';
        activeData.reminders17h.customTasks.forEach((task) => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:6px; padding:4px 7px; border-radius:6px; background:rgba(255,255,255,0.05); font-size:11.5px;';
            const span = document.createElement('span');
            span.textContent = '📌 ' + task.label;
            span.style.cssText = 'overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:#fde68a;';
            const delBtn = document.createElement('button');
            delBtn.textContent = '✕';
            delBtn.title = 'Supprimer cette tâche';
            delBtn.style.cssText = 'border:none; background:transparent; color:#f87171; cursor:pointer; font-size:12px; font-weight:700; padding:0 3px;';
            delBtn.onclick = async () => {
                const st = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_NAME_KEY, ACTIVE_PROFILE_DATA_KEY]);
                const pMap = parseObjStore(st[PROFILES_MAP_KEY], {});
                const curName = String(st[ACTIVE_PROFILE_NAME_KEY] || '').trim();
                const modState = await getCurrentModulesStateFromStorage();
                const curData = normalizeProfileObj(curName || 'Défaut', parseObjStore(st[ACTIVE_PROFILE_DATA_KEY], pMap[curName] || {}));
                curData.modules = modState.modulesMap;
                curData.enabledModules = modState.enabledModules;
                curData.disabledModules = modState.disabledModules;
                curData.reminders17h.customTasks = curData.reminders17h.customTasks.filter(t => t.id !== task.id);
                curData.updatedAt = Date.now();
                await chrome.storage.local.set({ [ACTIVE_PROFILE_DATA_KEY]: curData });
                if (curName) {
                    pMap[curName] = curData;
                    await chrome.storage.local.set({ [PROFILES_MAP_KEY]: pMap });
                    await pushProfileToBrice({ action: 'upsert', name: curName, profile: curData });
                }
                await refreshPopupData();
            };
            row.appendChild(span);
            row.appendChild(delBtn);
            tasksListEl.appendChild(row);
        });
    }

    async function syncProfilesWithBriceOnOpen() {
        const remoteProfiles = await fetchBriceProfiles();
        const st = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_NAME_KEY, ACTIVE_PROFILE_DATA_KEY]);
        let localMap = parseObjStore(st[PROFILES_MAP_KEY], {});
        const activeName = String(st[ACTIVE_PROFILE_NAME_KEY] || '').trim();

        if (remoteProfiles) {
            const merged = Object.assign({}, localMap);
            Object.keys(remoteProfiles).forEach((pName) => {
                const rProf = normalizeProfileObj(pName, remoteProfiles[pName]);
                const lProf = localMap[pName] ? normalizeProfileObj(pName, localMap[pName]) : null;
                if (!lProf || (rProf.updatedAt >= lProf.updatedAt)) {
                    merged[pName] = rProf;
                }
            });
            await chrome.storage.local.set({ [PROFILES_MAP_KEY]: merged });
            if (activeName && merged[activeName]) {
                await applyProfileToLocalStorage(merged[activeName]);
            }
            setProfileSyncBadge('🟢 Sync BRICE', true);
            await refreshPopupData();
        } else {
            setProfileSyncBadge('🟠 Mode local', false);
        }
    }

    document.getElementById('btn-open-cockpit').onclick = () => {
        chrome.runtime.sendMessage({ type: 'PONTS_OPEN_COCKPIT_TAB' }, () => {
            window.close();
        });
    };

    document.getElementById('btn-open-sidepanel').onclick = async () => {
        try {
            const win = await chrome.windows.getCurrent();
            if (chrome.sidePanel && chrome.sidePanel.open && win && win.id) {
                await chrome.sidePanel.open({ windowId: win.id });
                window.close();
                return;
            }
        } catch (e) {}
        chrome.runtime.sendMessage({ type: 'PONTS_OPEN_SIDEPANEL' }, () => {
            window.close();
        });
    };

    document.getElementById('btn-open-prep').onclick = () => {
        chrome.runtime.sendMessage({ type: 'PONTS_OPEN_COCKPIT_TAB', view: 'prep' }, () => {
            window.close();
        });
    };

    document.getElementById('btn-open-concert').onclick = () => {
        chrome.runtime.sendMessage({ type: 'PONTS_OPEN_COCKPIT_TAB', view: 'concertation' }, () => {
            window.close();
        });
    };

    document.getElementById('btn-open-reunion').onclick = async () => {
        let targetUrl = chrome.runtime.getURL('reunion.html');
        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 1200);
            const resp = await fetch('http://localhost:8000/api/reunion?t=' + Date.now(), { signal: ctrl.signal, cache: 'no-store' });
            clearTimeout(timer);
            if (resp && resp.ok) {
                targetUrl = 'http://localhost:8000/reunion';
            }
        } catch (e) {}
        await chrome.tabs.create({ url: targetUrl, active: true });
        window.close();
    };

    document.getElementById('btn-scrape-agenda').onclick = () => {
        chrome.runtime.sendMessage({ type: 'PONTS_ASPIRER_AGENDA_OUVERT' }, async (res) => {
            if (!res || !Array.isArray(res.patients) || res.patients.length === 0) {
                showToast('⚠️ Aucun RDV détecté. Ouvrez l\'agenda MadeForMed ou CareSquad.');
                return;
            }
            const store = await chrome.storage.local.get([DAY_PREP_KEY]);
            let prepQueue = store[DAY_PREP_KEY];
            if (!Array.isArray(prepQueue)) prepQueue = [];

            let added = 0;
            res.patients.forEach((p) => {
                const identite = (p.identite || '').trim();
                if (!identite) return;
                if (!prepQueue.some(it => it && it.identite && it.identite.toLowerCase() === identite.toLowerCase())) {
                    const parts = identite.split(/\s+/);
                    prepQueue.push({
                        id: 'prep_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                        identite,
                        nom: p.nom || parts[0] || '',
                        prenom: p.prenom || parts.slice(1).join(' ') || '',
                        ddn: p.ddn || '',
                        heure: p.heure || '',
                        motif: p.motif || '',
                        patDk: p.patDk || null,
                        wedaUrl: p.wedaUrl || null,
                        source: p.source || 'Agenda',
                        wedaStatus: 'pending',
                        wedaContext: '',
                        heidiStatus: 'pending',
                        createdAt: Date.now(),
                        updatedAt: Date.now()
                    });
                    added++;
                }
            });
            prepQueue.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
            await chrome.storage.local.set({ [DAY_PREP_KEY]: prepQueue });
            showToast(`☀️ ${res.patients.length} RDV trouvés (${added} ajoutés en Prépa Heidi) !`);
            await refreshPopupData();
        });
    };

    // Boutons de saut rapide pour le Patient Actif
    document.getElementById('jump-weda').onclick = () => {
        if (!activePatient || !activePatient.identite) return showToast('Aucun patient actif détecté');
        const url = activePatient.patDk
            ? `https://secure.weda.fr/FolderMedical/PatientViewForm.aspx?PatDk=${encodeURIComponent(activePatient.patDk)}`
            : `https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#mfm_weda_pat=${encodeURIComponent(activePatient.identite)}`;
        chrome.tabs.create({ url, active: true });
    };

    document.getElementById('jump-heidi').onclick = () => {
        if (!activePatient || !activePatient.identite) return showToast('Aucun patient actif détecté');
        chrome.runtime.sendMessage({
            type: 'PONTS_DISPATCH_TO_SOFTWARE',
            targetSoftware: 'heidi',
            targetUrl: 'https://scribe.heidihealth.com/',
            payload: {
                action: 'PREP_SESSION_AMONT',
                item: {
                    id: 'quick_' + Date.now(),
                    identite: activePatient.identite,
                    nom: activePatient.nom,
                    prenom: activePatient.prenom,
                    ddn: activePatient.ddn || '',
                    patDk: activePatient.patDk || null,
                    wedaUrl: activePatient.wedaUrl || null
                }
            }
        });
    };

    document.getElementById('jump-cs').onclick = () => {
        if (!activePatient || !activePatient.identite) return showToast('Aucun patient actif détecté');
        chrome.runtime.sendMessage({
            type: 'PONTS_DISPATCH_TO_SOFTWARE',
            targetSoftware: 'caresquad',
            targetUrl: 'https://app.caresquad.fr/tasks',
            payload: {
                action: 'INJECT_CARESQUAD_CONCERTATION',
                patientIdentite: activePatient.identite,
                patientDdn: activePatient.ddn || '',
                consigne: ''
            }
        });
    };

    document.getElementById('jump-idomed').onclick = () => {
        if (!activePatient || !activePatient.identite) return showToast('Aucun patient actif détecté');
        const msg = `Concernant ${activePatient.identite}${activePatient.ddn ? ' (né(e) le ' + activePatient.ddn + ')' : ''} : `;
        chrome.runtime.sendMessage({
            type: 'PONTS_DISPATCH_TO_SOFTWARE',
            targetSoftware: 'idomed',
            targetUrl: 'https://web.idomed.fr/threads/Xx9pBZ8hLqWvbFC41WwSpbxsNG3vIozF7hn9BxD2PQYnefq1HYj32Q',
            payload: {
                action: 'INJECT_IDOMED_CONCERTATION',
                patientIdentite: activePatient.identite,
                patientDdn: activePatient.ddn || '',
                formattedMessage: msg
            }
        });
    };

    document.getElementById('jump-mfm').onclick = () => {
        if (!activePatient || !activePatient.identite) return showToast('Aucun patient actif détecté');
        chrome.tabs.create({
            url: `https://pro.madeformed.com/#mfm_patient=${encodeURIComponent(activePatient.identite)}`,
            active: true
        });
    };

    function getTodayISO() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function formatDisplayDateFR(isoStr) {
        const parts = String(isoStr || '').split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoStr;
    }

    function getParsedCsConfig(raw) {
        if (!raw) return {};
        if (typeof raw === 'object') return raw;
        try { return JSON.parse(raw); } catch (e) { return {}; }
    }

    async function applyCareSquadModeFromPopup(mode) {
        const all = await chrome.storage.local.get(['cs_planning_config']);
        const cfg = getParsedCsConfig(all.cs_planning_config);
        const msgs = cfg.messages || {};
        let messageText = msgs.semaine || DEFAULT_CS_MESSAGES.semaine;
        let label = 'Accueil Semaine';

        if (mode === 'weekend' || mode === 'garde') {
            label = 'Week-end (Urgences 15)';
            messageText = msgs.weekend || msgs.samedi || DEFAULT_CS_MESSAGES.weekend;
        } else if (mode === 'vacances') {
            label = 'Vacances';
            const vac = (Array.isArray(cfg.vacances) && (cfg.vacances.find(v => v.praticien && v.praticien.includes('Fey')) || cfg.vacances[0])) || {};
            const tpl = msgs.vacances || DEFAULT_CS_MESSAGES.vacances;
            messageText = tpl
                .replace(/\{ABSENTS\}/g, vac.absents || "l'équipe du Dr [NOM]")
                .replace(/\{REMPLACEMENT\}/g, vac.remplacement ? (vac.remplacement.trim() + ' ') : '')
                .replace(/\{DEBUT\}/g, formatDisplayDateFR(vac.debut) || 'date')
                .replace(/\{FIN\}/g, formatDisplayDateFR(vac.fin) || 'date')
                .replace(/\{REPRISE\}/g, vac.reprise || 'la date de réouverture')
                .replace(/\{RELAIS\}/g, (vac.relais && vac.relais.trim()) ? vac.relais.trim() : "En cas d'urgence médicale, contactez le 15.");
        }

        await chrome.storage.local.set({
            cs_pending_action: {
                mode,
                label,
                message: messageText,
                timestamp: Date.now()
            }
        });
        showToast(`🚀 Envoi mode ${label} vers CareSquad...`);
        await chrome.tabs.create({ url: 'https://app.caresquad.fr/settings/agent#cs_auto_close=1', active: true });
        window.close();
    }

    async function launchSasFromPopup(actionType) {
        const todayISO = getTodayISO();
        const all = await chrome.storage.local.get(['cs_planning_config']);
        const cfg = getParsedCsConfig(all.cs_planning_config);
        const sasUser = cfg.sas || {};
        const payload = actionType === 'close_today'
            ? { action: 'close_today', date: todayISO, timestamp: Date.now() }
            : {
                action: 'open_today',
                date: todayISO,
                from: sasUser.heure_debut || '14:00',
                to: sasUser.heure_fin || '17:00',
                nb_patients: sasUser.nb_patients !== undefined ? Number(sasUser.nb_patients) : 15,
                modalites: Object.assign({ cabinet: true, teleconsultation: false, domicile: false }, sasUser.modalites || {}),
                timestamp: Date.now()
            };

        await chrome.storage.local.set({
            cs_sas_dismissed_date: todayISO,
            cs_sas_pending_action: JSON.stringify(payload)
        });
        showToast(actionType === 'close_today' ? '🚫 Ouverture SAS pour fermer le jour...' : '🩺 Ouverture du SAS...');
        await chrome.tabs.create({ url: 'https://sas.sante.fr/sas/dashboard', active: true });
        window.close();
    }

    document.getElementById('btn-run-weda-now').onclick = async () => {
        const data = await chrome.storage.local.get([QUEUE_KEY, DELETED_IDS_KEY]);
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

        const eligibles = queue.filter((it) => {
            if (!it || !it.id || deletedSet.has(it.id)) return false;
            if (it.debriefOnly || it.type === 'debrief' || (it.source && String(it.source).includes('Flash'))) return false;
            return it.status !== 'termine' && it.status !== 'done' && it.status !== 'erreur' && it.status !== 'error';
        });
        const selection = eligibles.filter(it => it.selectionne !== false);
        const aTraiter = selection.length > 0 ? selection : eligibles;

        if (aTraiter.length === 0) {
            showToast('ℹ️ Aucune observation en attente à ranger.');
            return;
        }

        aTraiter.forEach((it) => {
            if (it.status !== 'en_attente') it.status = 'en_attente';
        });
        const first = aTraiter[0];
        first.status = 'en_cours';
        first.updatedAt = Date.now();

        const jobId = 'job_' + String(first.id).replace(/^job_/, '');
        const jobData = {
            jobId,
            status: 'pending',
            createdAt: Date.now(),
            patDk: first.patDk || null,
            patientNom: first.patientNom || '',
            patientPrenom: first.patientPrenom || '',
            patientIdentite: first.patientIdentite || '',
            texte: first.texte || '',
            html: first.html || '',
            tagsToApply: first.tags || [],
            isBatch: true
        };
        const mutexData = {
            owner: jobId,
            source: 'Popup Batch',
            label: `Rangement : ${first.patientIdentite}`,
            timestamp: Date.now()
        };
        const engineState = {
            running: true,
            startTime: Date.now(),
            updatedAt: Date.now(),
            currentIndex: 0,
            total: aTraiter.length,
            currentId: first.id
        };

        await chrome.storage.local.set({
            [QUEUE_KEY]: queue,
            ['auto_hh_transfer_job_stable_' + jobId]: jobData,
            'auto_hh_weda_worker_mutex_stable': mutexData,
            'auto_hh_cockpit_engine_state_v2': engineState
        });

        await chrome.tabs.create({
            url: 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#WEDA_QUEUE_WORKER=' + encodeURIComponent(jobId) + '&batch=1',
            active: true
        });
        window.close();
    };

    document.getElementById('btn-ordo-uncheck').onclick = async () => {
        await chrome.storage.local.set({
            [ORDO_ACTION_KEY]: 'UNCHECK',
            [ORDO_EXPIRES_KEY]: Date.now() + ORDO_DURATION_MS
        });
        showToast('⬜ Ordo Numérique : Auto-décochée + Anti-CPS (4h)');
        await refreshPopupData();
    };

    document.getElementById('btn-ordo-keep').onclick = async () => {
        await chrome.storage.local.set({
            [ORDO_ACTION_KEY]: 'KEEP',
            [ORDO_EXPIRES_KEY]: Date.now() + ORDO_DURATION_MS
        });
        showToast('☑️ Ordo Numérique : Laissée cochée (4h)');
        await refreshPopupData();
    };

    document.getElementById('btn-cs-semaine').onclick = () => applyCareSquadModeFromPopup('semaine');
    document.getElementById('btn-cs-weekend').onclick = () => applyCareSquadModeFromPopup('weekend');
    document.getElementById('btn-cs-vacances').onclick = () => applyCareSquadModeFromPopup('vacances');
    document.getElementById('btn-sas-open').onclick = () => launchSasFromPopup('open_today');
    document.getElementById('btn-sas-close').onclick = () => launchSasFromPopup('close_today');

    document.getElementById('btn-open-sync-coords').onclick = async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const url = (tab && tab.url) || '';
        if (/weda\.fr|caresquad\.fr/i.test(url)) {
            await chrome.storage.local.set({ SC_COORD_OPEN_TRIGGER_V1: Date.now() });
            window.close();
        } else {
            showToast('ℹ️ Ouvrez un onglet WEDA ou CareSquad pour lancer Sync Coordonnées.');
        }
    };

    document.getElementById('toggle-mods-btn').onclick = () => {
        const list = document.getElementById('mods-container');
        const arrow = document.getElementById('toggle-mods-arrow');
        const isOpen = list.classList.toggle('open');
        arrow.textContent = isOpen ? '▴' : '▾';
    };

    document.getElementById('btn-profile-open-mods').onclick = () => {
        const list = document.getElementById('mods-container');
        const arrow = document.getElementById('toggle-mods-arrow');
        if (list && !list.classList.contains('open')) {
            list.classList.add('open');
            if (arrow) arrow.textContent = '▴';
        }
        document.querySelector('.modules-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Gestion des Profils Utilisateur (Sync BRICE + modules actifs + rappels 17h)
    document.getElementById('profile-select').onchange = async (e) => {
        const selectedName = String(e.target.value || '').trim();
        if (!selectedName) {
            await chrome.storage.local.set({ [ACTIVE_PROFILE_NAME_KEY]: '' });
            await refreshPopupData();
            return;
        }
        const st = await chrome.storage.local.get([PROFILES_MAP_KEY]);
        const profilesMap = parseObjStore(st[PROFILES_MAP_KEY], {});
        if (profilesMap[selectedName]) {
            const applied = await applyProfileToLocalStorage(profilesMap[selectedName]);
            showToast(`👤 Profil "${selectedName}" activé (${applied.enabledModules.length}/${MODULES.length} modules)`);
            await refreshPopupData();
        }
    };

    document.getElementById('btn-profile-new').onclick = () => {
        const row = document.getElementById('profile-new-row');
        const inp = document.getElementById('profile-new-name-input');
        if (row) row.style.display = row.style.display === 'flex' ? 'none' : 'flex';
        if (inp && row.style.display === 'flex') inp.focus();
    };

    document.getElementById('btn-profile-new-cancel').onclick = () => {
        const row = document.getElementById('profile-new-row');
        const inp = document.getElementById('profile-new-name-input');
        if (row) row.style.display = 'none';
        if (inp) inp.value = '';
    };

    const createProfileFromInput = async () => {
        const inp = document.getElementById('profile-new-name-input');
        const row = document.getElementById('profile-new-row');
        const newName = String(inp ? inp.value : '').trim();
        if (!newName) return;

        const modState = await getCurrentModulesStateFromStorage();
        const bioChk = document.getElementById('prof-rem-bio');
        const courChk = document.getElementById('prof-rem-courriers');
        const planifChk = document.getElementById('prof-rem-planif-lendemain');
        const reunionsChk = document.getElementById('prof-rem-reunions');
        const autoSyncChk = document.getElementById('prof-auto-sync-coords');
        const autoTopoChk = document.getElementById('prof-auto-topo-dossier');
        const finConsultChk = document.getElementById('prof-fin-consult-enabled');
        const st = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_DATA_KEY]);
        const profilesMap = parseObjStore(st[PROFILES_MAP_KEY], {});
        const curData = parseObjStore(st[ACTIVE_PROFILE_DATA_KEY], null);
        const customTasks = (curData && curData.reminders17h && Array.isArray(curData.reminders17h.customTasks))
            ? curData.reminders17h.customTasks
            : [];

        const newProfile = normalizeProfileObj(newName, {
            name: newName,
            modules: modState.modulesMap,
            enabledModules: modState.enabledModules,
            disabledModules: modState.disabledModules,
            reminders17h: {
                bio: bioChk ? bioChk.checked : true,
                courriers: courChk ? courChk.checked : true,
                planifLendemain: planifChk ? Boolean(planifChk.checked) : false,
                importReunions: reunionsChk ? Boolean(reunionsChk.checked) : false,
                customTasks
            },
            autoSyncCoordsWeda: autoSyncChk ? Boolean(autoSyncChk.checked) : false,
            autoTopoOnConsultOpen: autoTopoChk ? Boolean(autoTopoChk.checked) : true,
            finDeConsultEnabled: finConsultChk ? Boolean(finConsultChk.checked) : true,
            updatedAt: Date.now()
        });
        profilesMap[newName] = newProfile;
        await chrome.storage.local.set({
            [PROFILES_MAP_KEY]: profilesMap,
            [ACTIVE_PROFILE_NAME_KEY]: newName,
            [ACTIVE_PROFILE_DATA_KEY]: newProfile
        });
        await pushProfileToBrice({ action: 'upsert', name: newName, profile: newProfile });
        if (inp) inp.value = '';
        if (row) row.style.display = 'none';
        showToast(`👤 Profil "${newName}" créé (${newProfile.enabledModules.length}/${MODULES.length} modules) & envoyé sur BRICE !`);
        await refreshPopupData();
    };
    document.getElementById('btn-profile-new-confirm').onclick = createProfileFromInput;
    document.getElementById('profile-new-name-input').onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            createProfileFromInput();
        }
    };

    document.getElementById('btn-profile-save').onclick = async () => {
        const st = await chrome.storage.local.get([ACTIVE_PROFILE_NAME_KEY]);
        const activeName = String(st[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        if (!activeName) {
            document.getElementById('btn-profile-new').click();
            showToast('ℹ️ Créez ou sélectionnez un profil pour le synchroniser.');
            return;
        }
        await captureCurrentChoicesIntoActiveProfile(true);
        showToast(`💾 Profil "${activeName}" sauvegardé sur BRICE !`);
        await refreshPopupData();
    };

    document.getElementById('btn-profile-del').onclick = async () => {
        const st = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_NAME_KEY]);
        const profilesMap = parseObjStore(st[PROFILES_MAP_KEY], {});
        const activeName = String(st[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        if (!activeName || !profilesMap[activeName]) {
            showToast('ℹ️ Aucun profil actif à supprimer.');
            return;
        }
        delete profilesMap[activeName];
        await chrome.storage.local.set({
            [PROFILES_MAP_KEY]: profilesMap,
            [ACTIVE_PROFILE_NAME_KEY]: ''
        });
        await pushProfileToBrice({ action: 'delete', name: activeName });
        showToast(`🗑️ Profil "${activeName}" supprimé.`);
        await refreshPopupData();
    };

    const onReminderToggleChange = async () => {
        await captureCurrentChoicesIntoActiveProfile(true);
        await chrome.storage.local.set({ TM_WEDA_AUTO_17H_LAST_DATE: '' });
        showToast('⏰ Préférences de rappels 17h enregistrées !');
    };
    document.getElementById('prof-rem-bio').onchange = onReminderToggleChange;
    document.getElementById('prof-rem-courriers').onchange = onReminderToggleChange;
    const planifLendemainChk = document.getElementById('prof-rem-planif-lendemain');
    if (planifLendemainChk) planifLendemainChk.onchange = onReminderToggleChange;
    const importReunionsChk = document.getElementById('prof-rem-reunions');
    if (importReunionsChk) importReunionsChk.onchange = onReminderToggleChange;

    const autoSyncCoordsChk = document.getElementById('prof-auto-sync-coords');
    if (autoSyncCoordsChk) {
        autoSyncCoordsChk.onchange = async () => {
            await captureCurrentChoicesIntoActiveProfile(true);
            showToast(autoSyncCoordsChk.checked
                ? '📇 Sync auto coordonnées (WEDA + CareSquad) activée pour ce profil !'
                : '📇 Sync auto coordonnées (WEDA + CareSquad) désactivée pour ce profil.');
        };
    }

    const autoTopoChk = document.getElementById('prof-auto-topo-dossier');
    if (autoTopoChk) {
        autoTopoChk.onchange = async () => {
            const stStart = await chrome.storage.local.get([START_CONSULT_OPTS_KEY]);
            const curStart = parseObjStore(stStart[START_CONSULT_OPTS_KEY], {});
            await chrome.storage.local.set({
                [START_CONSULT_OPTS_KEY]: {
                    transcrire: curStart.transcrire !== false,
                    contexte: curStart.contexte !== false,
                    topo: Boolean(autoTopoChk.checked)
                }
            });
            await captureCurrentChoicesIntoActiveProfile(true);
            showToast(autoTopoChk.checked
                ? '✨ Injection auto du prompt Topo activée (ouverture dossier).'
                : '⏸️ Boucle ouverture dossier arrêtée avant le prompt Topo (mode PC lent).');
        };
    }

    const finConsultEnabledChk = document.getElementById('prof-fin-consult-enabled');
    if (finConsultEnabledChk) {
        finConsultEnabledChk.onchange = async () => {
            await captureCurrentChoicesIntoActiveProfile(true);
            showToast(finConsultEnabledChk.checked
                ? '🏁 Pastille & widget Fin de consult activés pour ce profil.'
                : '🏁 Pastille & widget Fin de consult masqués pour ce profil.');
        };
    }

    const addCustom17hTask = async () => {
        const inp = document.getElementById('profile-new-task-input');
        const label = String(inp ? inp.value : '').trim();
        if (!label) return;
        const st = await chrome.storage.local.get([PROFILES_MAP_KEY, ACTIVE_PROFILE_NAME_KEY, ACTIVE_PROFILE_DATA_KEY]);
        const profilesMap = parseObjStore(st[PROFILES_MAP_KEY], {});
        const activeName = String(st[ACTIVE_PROFILE_NAME_KEY] || '').trim();
        const modState = await getCurrentModulesStateFromStorage();
        const curData = normalizeProfileObj(activeName || 'Défaut', parseObjStore(st[ACTIVE_PROFILE_DATA_KEY], profilesMap[activeName] || {}));
        curData.modules = modState.modulesMap;
        curData.enabledModules = modState.enabledModules;
        curData.disabledModules = modState.disabledModules;
        curData.reminders17h.bio = document.getElementById('prof-rem-bio')?.checked !== false;
        curData.reminders17h.courriers = document.getElementById('prof-rem-courriers')?.checked !== false;
        curData.reminders17h.planifLendemain = document.getElementById('prof-rem-planif-lendemain')?.checked === true;
        curData.reminders17h.importReunions = document.getElementById('prof-rem-reunions')?.checked === true;
        curData.autoSyncCoordsWeda = document.getElementById('prof-auto-sync-coords')?.checked === true;
        curData.autoTopoOnConsultOpen = document.getElementById('prof-auto-topo-dossier')?.checked !== false;
        curData.finDeConsultEnabled = document.getElementById('prof-fin-consult-enabled')?.checked !== false;
        curData.reminders17h.customTasks.push({
            id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            label,
            createdAt: Date.now()
        });
        curData.updatedAt = Date.now();
        await chrome.storage.local.set({
            [ACTIVE_PROFILE_DATA_KEY]: curData,
            TM_WEDA_AUTO_17H_LAST_DATE: ''
        });
        if (activeName) {
            profilesMap[activeName] = curData;
            await chrome.storage.local.set({ [PROFILES_MAP_KEY]: profilesMap });
            await pushProfileToBrice({ action: 'upsert', name: activeName, profile: curData });
        }
        if (inp) inp.value = '';
        showToast(`📌 Tâche 17h ajoutée : "${label}"`);
        await refreshPopupData();
    };
    document.getElementById('btn-profile-add-task').onclick = addCustom17hTask;
    document.getElementById('profile-new-task-input').onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addCustom17hTask();
        }
    };

    refreshPopupData();
    syncProfilesWithBriceOnOpen();
})();
