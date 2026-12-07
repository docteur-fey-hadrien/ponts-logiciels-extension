/**
 * Ponts Logiciels — Moteur Amont (Préparation Journée & Sessions Heidi) & Aval (Concertations Inter-Logiciels)
 * S'exécute dans le monde MAIN sur WEDA, Heidi Health, CareSquad, Idomed et MadeForMed.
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
            _pathLow.includes('popup') ||
            _pathLow.endsWith('.pdf') ||
            _hrefLow.includes('/vitalzen/') ||
            _hrefLow.includes('/foldermedical/dmp')
        ) {
            return;
        }
    } catch (e) {}
    if (window.__PONTS_WORKFLOW_AMONT_AVAL_LOADED__) return;
    window.__PONTS_WORKFLOW_AMONT_AVAL_LOADED__ = true;

    const DAY_PREP_KEY = 'auto_hh_day_prep_queue_v1';
    const CONCERTATION_KEY = 'auto_hh_concertations_aval_v1';
    const ACTIVE_PATIENT_KEY = 'PONTS_ACTIVE_PATIENT';
    const CLE_CONTEXT_PREFIX = 'auto_hh_context_job_stable_';

    const host = (location.hostname || '').toLowerCase();
    const isWeda = host.includes('weda.fr');
    const isHeidi = host.includes('heidihealth.com');
    const isCaresquad = host.includes('caresquad.fr');
    const isIdomed = host.includes('idomed.fr');
    const isMadeformed = host.includes('madeformed.com');
    const isNetsoins = host.includes('korian.cloud');

    function sleep(ms) {
        return new Promise(r => setTimeout(r, ms));
    }

    function normalizeText(str) {
        return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function cleanPatientName(raw) {
        if (!raw) return '';
        return String(raw)
            .replace(/^(?:M\.|Mr|Mme|Madame|Monsieur|Mlle|Dr|Docteur|Pr|Professeur|Enfant)\s+/i, '')
            .replace(/\s*\(\s*\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}\s*\)/g, '')
            .replace(/\s*,\s*\d{1,3}\s*ans/gi, '')
            .replace(/,\s*(?:né|née)\s+le\s+\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/gi, '')
            .replace(/[\r\n\t]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function showFloatingToast(msg, type = 'info', duration = 3800) {
        try {
            let box = document.getElementById('ponts-ext-toast-box');
            if (!box) {
                box = document.createElement('div');
                box.id = 'ponts-ext-toast-box';
                box.style.cssText = 'position:fixed;bottom:22px;right:22px;z-index:2147483647;display:flex;flex-direction:column;gap:8px;pointer-events:none;font-family:system-ui,-apple-system,sans-serif;';
                document.body.appendChild(box);
            }
            const item = document.createElement('div');
            const bg = type === 'success' ? '#059669' : (type === 'error' ? '#dc2626' : (type === 'warning' ? '#d97706' : '#0284c7'));
            item.style.cssText = `background:${bg};color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.3);pointer-events:auto;max-width:420px;line-height:1.4;border:1px solid rgba(255,255,255,0.2);`;
            item.innerHTML = msg;
            box.appendChild(item);
            setTimeout(() => {
                try { item.remove(); } catch (e) {}
            }, duration);
        } catch (e) {}
    }

    // =========================================================================
    // 1. DÉTECTION DU PATIENT ACTIF INTER-LOGICIELS
    // =========================================================================

    let lastPublishedPatientKey = '';
    function publishActivePatientIfChanged(obj) {
        if (!obj || !obj.identite) return;
        const sig = `${obj.identite}|${obj.patDk || ''}|${obj.source || ''}`;
        if (sig === lastPublishedPatientKey) return;
        lastPublishedPatientKey = sig;
        GM_setValue(ACTIVE_PATIENT_KEY, obj);
    }

    function detectAndPublishActivePatient() {
        if (document.hidden || isHeidi) return;
        try {
            if (isWeda) {
                const nomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"]');
                const prenomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom, span[id*="LabelPatientPrenom"]');
                const ddnEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientJeuneFille, span[id*="LabelPatientNaissance"], span[id*="DateNaissance"]');
                if (nomEl) {
                    const nom = (nomEl.textContent || '').trim();
                    const prenom = prenomEl ? (prenomEl.textContent || '').trim() : '';
                    const full = `${nom} ${prenom}`.trim();
                    if (full.length >= 2) {
                        const ddnMatch = (document.body.innerText || '').match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
                        const urlMatch = location.href.match(/PatDk=([^&]+)/i);
                        publishActivePatientIfChanged({
                            identite: full,
                            nom,
                            prenom,
                            ddn: ddnEl ? ddnEl.textContent.trim() : (ddnMatch ? ddnMatch[1] : ''),
                            patDk: urlMatch ? urlMatch[1] : null,
                            wedaUrl: location.href,
                            source: 'WEDA',
                            updatedAt: Date.now()
                        });
                    }
                }
            } else if (isHeidi) {
                const idInput = document.querySelector('input[placeholder*="identifiant" i], textarea[placeholder*="identifiant" i]');
                const headerBtn = document.querySelector('button.text-xl.font-medium');
                const headerText = headerBtn ? (headerBtn.innerText || headerBtn.textContent || '').trim() : '';
                const isPlaceholderTitle = !headerText || /^(?:nouvelle session|new session|ajouter|patient sans nom|untitled|sans titre)/i.test(headerText);
                const sessionPat = sessionStorage.getItem('AUTO_HH_ASSOCIATED_PATIENT_IDENTITY')
                    || (idInput ? idInput.value.trim() : '')
                    || (!isPlaceholderTitle ? headerText : '');
                if (sessionPat && sessionPat.length >= 2) {
                    const clean = cleanPatientName(sessionPat.replace(/^\d{1,2}[:h]\d{2}\s*[-–—]?\s*/, ''));
                    const parts = clean.split(' ');
                    GM_setValue(ACTIVE_PATIENT_KEY, {
                        identite: clean,
                        nom: parts[0] || '',
                        prenom: parts.slice(1).join(' ') || '',
                        source: 'Heidi',
                        updatedAt: Date.now()
                    });
                }
            } else if (isMadeformed) {
                const headerNom = document.querySelector('.user-identity .nom, .user-identity .user-name, .profile-header .nom');
                if (headerNom && headerNom.textContent.trim().length >= 2) {
                    const clean = cleanPatientName(headerNom.textContent);
                    const parts = clean.split(' ');
                    GM_setValue(ACTIVE_PATIENT_KEY, {
                        identite: clean,
                        nom: parts[0] || '',
                        prenom: parts.slice(1).join(' ') || '',
                        source: 'MadeForMed',
                        updatedAt: Date.now()
                    });
                }
            } else if (isNetsoins) {
                const bannerEl = document.querySelector('#resident_bandeau, .resident_bandeau, .bandeau_resident, [id*="bandeau"][id*="resident" i], [class*="resident"][class*="bandeau" i], #fiche_resident');
                let bannerTxt = bannerEl ? (bannerEl.innerText || bannerEl.textContent || '') : '';
                if (!bannerTxt) {
                    const candidate = Array.from(document.querySelectorAll('header, .header, div, table')).find(el => {
                        const t = (el.innerText || '');
                        return t.length > 15 && t.length < 400 && /\bCh\.\s*\d+/i.test(t) && /\bGIR\b/i.test(t);
                    });
                    if (candidate) bannerTxt = candidate.innerText || '';
                }
                if (bannerTxt) {
                    const mName = bannerTxt.match(/(?:M\.|Mme|Monsieur|Madame)\s+([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ\s\-']{1,40}\s+[A-Za-zÀ-ÿ\-']{2,30})/);
                    const mDdn = bannerTxt.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
                    if (mName && mName[1]) {
                        const clean = cleanPatientName(mName[1]);
                        if (clean.length >= 2) {
                            const parts = clean.split(' ');
                            GM_setValue(ACTIVE_PATIENT_KEY, {
                                identite: clean,
                                nom: parts[0] || '',
                                prenom: parts.slice(1).join(' ') || '',
                                ddn: mDdn ? mDdn[1] : '',
                                source: 'NetSoins',
                                updatedAt: Date.now()
                            });
                        }
                    }
                }
            }
        } catch (e) {}
    }

    if (!isHeidi) {
        setInterval(detectAndPublishActivePatient, 4000);
        setTimeout(detectAndPublishActivePatient, 800);
    }

    // =========================================================================
    // 2. ASPIRATION DE L'AGENDA DU JOUR (MADEFORMED / CARESQUAD / WEDA)
    // =========================================================================

    function scrapeMadeformedAgenda() {
        const patients = [];
        const seen = new Set();

        const rdvCards = document.querySelectorAll('#agenda .rdv, .rdv.slot, .rdv[data-user-id]');
        rdvCards.forEach((rdv) => {
            // Vérifier visibilité
            const rect = rdv.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) return;

            let name = '';
            const nomEl = rdv.querySelector('.nom.truncate, .nom, [class*="nom"]');
            if (nomEl && nomEl.textContent.trim()) {
                name = cleanPatientName(nomEl.textContent);
            }
            if (!name) {
                const userInfos = rdv.querySelector('.user-infos');
                if (userInfos) {
                    name = cleanPatientName(userInfos.getAttribute('data-original-title') || userInfos.getAttribute('title') || '');
                }
            }
            if (!name || name.length < 2) return;

            const fullText = (rdv.innerText || rdv.textContent || '').replace(/\s+/g, ' ').trim();
            const timeMatch = fullText.match(/\b([012]?\d[:h][0-5]\d)\b/);
            const rdvTime = timeMatch ? timeMatch[1].replace('h', ':').padStart(5, '0') : '';

            // Motif éventuel
            let motif = '';
            const motifEl = rdv.querySelector('.motif, .type, .comment, .rdv-motif, .description');
            if (motifEl) {
                motif = motifEl.textContent.trim();
            }

            const key = `${rdvTime}_${name.toUpperCase()}`;
            if (seen.has(key)) return;
            seen.add(key);

            const parts = name.split(' ');
            patients.push({
                identite: name,
                nom: parts[0] || '',
                prenom: parts.slice(1).join(' ') || '',
                heure: rdvTime,
                motif: motif || 'Consultation Agenda MFM',
                source: 'MadeForMed'
            });
        });

        // Trier par heure
        patients.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
        return { patients, source: 'MadeForMed' };
    }

    function scrapeCaresquadAgenda() {
        const patients = [];
        const seen = new Set();

        // Cartes RDV CareSquad (MUI + Emotion) :
        // - Vue Jour (/calendar/d/...) : main .MuiPaper-root.MuiPaper-elevation0 (h6.MuiTypography-h6 + span.MuiTypography-caption)
        // - Vue Semaine (/calendar/w/...) : main .MuiPaper-root.MuiPaper-elevation1 (span.MuiTypography-caption "HH:MM · Prénom NOM")
        const eventEls = document.querySelectorAll('main .MuiPaper-root.MuiPaper-elevation0, main .MuiPaper-root.MuiPaper-elevation1, .fc-event, [class*="CalendarEvent"], [class*="AppointmentCard"]');
        eventEls.forEach((el) => {
            // Ignorer les blocs de disponibilité (data-availability-block="1")
            if (el.hasAttribute('data-availability-block') || el.closest('[data-availability-block="1"]')) return;

            const txt = (el.innerText || el.textContent || '').trim();
            if (!txt || txt.length < 4 || txt.length > 500) return;

            // Ignorer les RDV annulés ("ANNULÉ" en vue Jour, "ANN" en vue Semaine)
            const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            if (lines.some(l => l === 'ANNULÉ' || l === 'ANN')) return;

            let candidateName = '';
            let heure = '';
            let motif = '';

            // 1. Extraction structurée Vue Jour (h6 = patient, caption = "HH:MM - HH:MM", body2 = motif)
            const h6El = el.querySelector('h6.MuiTypography-h6');
            const captions = Array.from(el.querySelectorAll('span.MuiTypography-caption')).map(s => (s.textContent || '').trim()).filter(Boolean);
            if (h6El) {
                const rawH6 = (h6El.textContent || '').trim();
                const timeCap = captions.find(c => /\b([012]?\d:[0-5]\d)\b/.test(c));
                const tm = timeCap ? timeCap.match(/\b([012]?\d:[0-5]\d)\b/) : null;
                if (tm) heure = tm[1].padStart(5, '0');
                if (rawH6 && !/^(?:RCP|Réunion|Pause|Indisponible|Bloc)/i.test(rawH6)) {
                    candidateName = cleanPatientName(rawH6);
                }
                const body2El = el.querySelector('p.MuiTypography-body2');
                if (body2El) motif = (body2El.textContent || '').trim();
            }

            // 2. Extraction structurée Vue Semaine ("08:00 · Jean DUPONT" + 2e caption = motif)
            if (!candidateName && captions.length > 0) {
                const firstCap = captions[0];
                const weekMatch = firstCap.match(/\b([012]?\d:[0-5]\d)\s*[·•\-]\s*(.+)$/);
                if (weekMatch) {
                    heure = weekMatch[1].padStart(5, '0');
                    candidateName = cleanPatientName(weekMatch[2].trim());
                    if (captions[1]) motif = captions[1];
                }
            }

            // 3. Repli générique sur les lignes texte
            const timeMatch = txt.match(/\b([012]?\d:[0-5]\d)\b/);
            if (!heure && timeMatch) heure = timeMatch[1].padStart(5, '0');
            if (!candidateName) {
                for (const line of lines) {
                    if (/^\d{1,2}:\d{2}/.test(line)) continue;
                    if (/^(?:Visite|Consultation|Réévaluation|Planification|Renouvellement|Urgence|RDV|RCP)/i.test(line)) continue;
                    if (line.length >= 4 && line.length <= 45 && /[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}/.test(line)) {
                        candidateName = cleanPatientName(line);
                        break;
                    }
                }
            }
            if (!candidateName) return;

            const key = `${heure}_${candidateName.toUpperCase()}`;
            if (seen.has(key)) return;
            seen.add(key);

            const parts = candidateName.split(' ');
            patients.push({
                identite: candidateName,
                nom: parts[0] || '',
                prenom: parts.slice(1).join(' ') || '',
                heure,
                motif: motif || lines.find(l => l !== candidateName && !l.includes(heure)) || 'RDV CareSquad',
                source: 'CareSquad'
            });
        });

        patients.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
        return { patients, source: 'CareSquad' };
    }

    function scrapeWedaCurrentPatient() {
        const patients = [];
        const nomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"]');
        const prenomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom, span[id*="LabelPatientPrenom"]');
        if (nomEl) {
            const nom = (nomEl.textContent || '').trim();
            const prenom = prenomEl ? (prenomEl.textContent || '').trim() : '';
            const identite = `${nom} ${prenom}`.trim();
            if (identite) {
                const urlMatch = location.href.match(/PatDk=([^&]+)/i);
                patients.push({
                    identite,
                    nom,
                    prenom,
                    heure: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    motif: 'Dossier WEDA ouvert',
                    patDk: urlMatch ? urlMatch[1] : null,
                    wedaUrl: location.href,
                    source: 'WEDA'
                });
            }
        }
        return { patients, source: 'WEDA' };
    }

    window.__PONTS_SCRAPE_LOCAL_AGENDA__ = function () {
        if (isMadeformed) return scrapeMadeformedAgenda();
        if (isCaresquad) return scrapeCaresquadAgenda();
        if (isWeda) return scrapeWedaCurrentPatient();
        return { patients: [], source: host };
    };

    // Fonction pour ajouter des patients dans la file de Préparation Amont du Cockpit
    function ajouterPatientsDansPrepaAmont(rawPatients) {
        if (!Array.isArray(rawPatients) || rawPatients.length === 0) return 0;
        let prepQueue = GM_getValue(DAY_PREP_KEY, []);
        if (!Array.isArray(prepQueue)) prepQueue = [];

        let addedCount = 0;
        rawPatients.forEach((p) => {
            const identite = (p.identite || `${p.nom || ''} ${p.prenom || ''}`).trim();
            if (!identite) return;
            const exists = prepQueue.some(item =>
                item && item.identite && item.identite.toLowerCase() === identite.toLowerCase()
            );
            if (!exists) {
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
                    wedaStatus: p.wedaContext ? 'ready' : 'pending', // 'pending' | 'loading' | 'ready' | 'error'
                    wedaContext: p.wedaContext || '',
                    heidiStatus: 'pending', // 'pending' | 'loading' | 'ready' | 'error'
                    heidiSessionUrl: null,
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                addedCount++;
            }
        });

        // Trier par heure de RDV
        prepQueue.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
        GM_setValue(DAY_PREP_KEY, prepQueue);
        return addedCount;
    }

    // Bouton flottant discret sur MadeForMed pour aspirer l'agenda vers la Préparation Heidi en 1 clic
    if (isMadeformed) {
        function injectMadeformedPrepButton() {
            if (document.getElementById('ponts-mfm-prep-day-btn')) return;
            const btn = document.createElement('button');
            btn.id = 'ponts-mfm-prep-day-btn';
            btn.type = 'button';
            btn.innerHTML = '☀️ Prépa Journée Heidi';
            btn.title = "Aspirer tous les RDV visibles de l'agenda MadeForMed vers le Cockpit pour préparer les contextes WEDA et sessions Heidi en amont";
            btn.style.cssText = `
                position: fixed; bottom: 18px; left: 18px; z-index: 999990;
                background: linear-gradient(135deg, #0284c7, #6366f1); color: #fff;
                border: 1px solid rgba(255,255,255,0.25); border-radius: 10px;
                padding: 8px 14px; font-size: 12.5px; font-weight: 700;
                cursor: pointer; box-shadow: 0 4px 16px rgba(2, 132, 199, 0.4);
                display: flex; align-items: center; gap: 6px;
                font-family: system-ui, -apple-system, sans-serif;
            `;
            btn.onclick = () => {
                const res = scrapeMadeformedAgenda();
                if (!res.patients || res.patients.length === 0) {
                    showFloatingToast('⚠️ Aucun créneau RDV détecté sur la vue actuelle. Ouvrez l\'agenda Made for Med.', 'warning');
                    return;
                }
                const added = ajouterPatientsDansPrepaAmont(res.patients);
                showFloatingToast(`☀️ <b>${res.patients.length} RDV</b> aspirés (${added} nouveaux) dans la Préparation Journée Heidi !`, 'success');
                if (window.PontsHub && typeof window.PontsHub.openCockpitTab === 'function') {
                    window.PontsHub.openCockpitTab('prep');
                }
            };
            document.body.appendChild(btn);
        }
        setInterval(injectMadeformedPrepButton, 2000);
        setTimeout(injectMadeformedPrepButton, 800);
    }

    // =========================================================================
    // 3. SURVEILLANCE DES JOBS CONTEXTE WEDA POUR LA PRÉPARATION AMONT
    // =========================================================================

    function checkPendingDayPrepContextJobs() {
        if (document.hidden) return;
        try {
            const prepQueue = GM_getValue(DAY_PREP_KEY, []);
            if (!Array.isArray(prepQueue) || prepQueue.length === 0) return;

            let changed = false;
            for (const item of prepQueue) {
                if (item && item.wedaJobId && item.wedaStatus === 'loading') {
                    const job = GM_getValue(CLE_CONTEXT_PREFIX + item.wedaJobId, null);
                    if (job) {
                        if (job.status === 'context_ready' && job.contexte) {
                            item.wedaStatus = 'ready';
                            item.wedaContext = job.contexte;
                            if (job.patientNom) item.nom = job.patientNom;
                            if (job.patientPrenom) item.prenom = job.patientPrenom;
                            if (job.patientIdentite) item.identite = job.patientIdentite;
                            const ddnMatch = job.contexte.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
                            if (ddnMatch && !item.ddn) item.ddn = ddnMatch[1];
                            item.updatedAt = Date.now();
                            changed = true;
                        } else if (job.status === 'error') {
                            item.wedaStatus = 'error';
                            item.wedaError = job.message || 'Erreur extraction WEDA';
                            item.updatedAt = Date.now();
                            changed = true;
                        }
                    }
                }
            }

            if (changed) {
                GM_setValue(DAY_PREP_KEY, prepQueue);
            }
        } catch (e) {}
    }

    if (isWeda) {
        setInterval(checkPendingDayPrepContextJobs, 2500);
    }

    // =========================================================================
    // 4. AUTOMATISATION HEIDI EN AMONT : CRÉATION DE SESSION + CONTEXTE + TOPO
    // =========================================================================

    function isVisible(el) {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    }

    async function waitForSelector(getterFn, timeoutMs = 12000, intervalMs = 150) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            try {
                const res = getterFn();
                if (res) return res;
            } catch (e) {}
            await sleep(intervalMs);
        }
        return null;
    }

    function isAmontAborted(startedAt) {
        try {
            const stopTs = Number(GM_getValue('AUTO_HH_EMERGENCY_STOP_TS', 0) || 0);
            if (stopTs && startedAt && stopTs >= startedAt) return true;
        } catch (e) {}
        return false;
    }

    async function preparerSessionHeidiEnAmont(prepItem, runTopo = false) {
        if (!isHeidi || !prepItem) return false;
        const startedAt = Date.now();
        if (isAmontAborted(startedAt)) return false;
        const procAmont = (typeof window.AUTO_HH_BEGIN_PROC === 'function') ? window.AUTO_HH_BEGIN_PROC('Préparation amont Heidi') : null;

        try {
            showFloatingToast(`☀️ Préparation session Heidi en amont : <b>${prepItem.identite}</b>...`, 'info', 4500);

            // 1. Cliquer sur "Nouvelle session" (Cartographie Heidi + sélecteurs Toolbar)
            const btnNew = await waitForSelector(() => {
                if (isAmontAborted(startedAt)) return null;
                const candidates = document.querySelectorAll(
                    '[data-testid="create-session-button"], [data-testid="session-toolbar-cta-main"], [data-testid="sessions-list"] button[aria-label*="Nouvelle session" i], aside[data-testid="sessions-list-pane"] button[aria-label*="Nouvelle session" i], button[data-testid="sessions-panel-action-new-session"], [data-testid="session-toolbar-cta"] button'
                );
                for (const c of candidates) {
                    if (isVisible(c) && !c.disabled) return c;
                }
                // Fallback par texte (inclut les boutons dans [data-testid="sessions-list"])
                const allBtns = document.querySelectorAll('[data-testid="sessions-list"] button, button, [role="button"]');
                for (const b of allBtns) {
                    const t = (b.innerText || b.textContent || '').trim().toLowerCase();
                    if ((t === 'nouvelle session' || t === 'new session' || t === 'créer') && isVisible(b) && !b.disabled) return b;
                }
                return null;
            }, 10000);
            if (isAmontAborted(startedAt)) return false;

            if (btnNew) {
                btnNew.click();
                await sleep(1100);
            }
            if (isAmontAborted(startedAt)) return false;

            // 2. Renseigner strictement "NOM Prénom" en haut de la session Heidi pour la lier au dossier patient Heidi
            const cleanHeidiPatientName = ([prepItem.nom, prepItem.prenom].filter(Boolean).join(' ') || prepItem.identite || '')
                .replace(/^\d{1,2}[:h]\d{2}\s*[-–—]?\s*/i, '')
                .replace(/\s*\([^)]*\)\s*$/g, '')
                .trim();

            sessionStorage.setItem('AUTO_HH_ASSOCIATED_PATIENT_NOM', prepItem.nom || '');
            sessionStorage.setItem('AUTO_HH_ASSOCIATED_PATIENT_PRENOM', prepItem.prenom || '');
            sessionStorage.setItem('AUTO_HH_ASSOCIATED_PATIENT_IDENTITY', cleanHeidiPatientName);
            if (prepItem.patDk) sessionStorage.setItem('AUTO_HH_ASSOCIATED_PAT_DK', prepItem.patDk);

            let inputPatient = await waitForSelector(() => {
                const el = document.querySelector('input[placeholder*="identifiant" i], textarea[placeholder*="identifiant" i], input[placeholder*="patient" i]');
                return (el && isVisible(el)) ? el : null;
            }, 1800);
            if (isAmontAborted(startedAt)) return false;

            // Cartographie Heidi §4 : si le champ n'est pas directement visible, cliquer sur button.text-xl.font-medium pour l'ouvrir
            if (!inputPatient) {
                const headerPatientBtn = document.querySelector('button.text-xl.font-medium');
                if (headerPatientBtn && isVisible(headerPatientBtn)) {
                    headerPatientBtn.click();
                    await sleep(300);
                    if (isAmontAborted(startedAt)) return false;
                    inputPatient = await waitForSelector(() => {
                        const el = document.querySelector('input[placeholder*="identifiant" i], textarea[placeholder*="identifiant" i], input[placeholder*="patient" i], [role="dialog"] input[type="text"], [data-radix-popper-content-wrapper] input');
                        return (el && isVisible(el)) ? el : null;
                    }, 3000);
                }
            }
            if (isAmontAborted(startedAt)) return false;

            if (inputPatient && cleanHeidiPatientName) {
                inputPatient.focus();
                const proto = Object.getPrototypeOf(inputPatient);
                const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set ||
                               Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                if (setter) {
                    setter.call(inputPatient, cleanHeidiPatientName);
                } else {
                    inputPatient.value = cleanHeidiPatientName;
                }
                inputPatient.dispatchEvent(new Event('input', { bubbles: true }));
                inputPatient.dispatchEvent(new Event('change', { bubbles: true }));
                await sleep(450);
                if (isAmontAborted(startedAt)) return false;

                // Si Heidi propose le dossier patient existant dans sa liste déroulante d'autocomplétion, le sélectionner pour lier la session au dossier Heidi
                try {
                    const normTarget = normalizeText(cleanHeidiPatientName);
                    const dropdownOptions = document.querySelectorAll(
                        '[role="option"], [cmdk-item], [data-radix-popper-content-wrapper] [role="option"], [data-testid*="patient-option"], [role="listbox"] li, [role="listbox"] button'
                    );
                    for (const opt of dropdownOptions) {
                        if (!isVisible(opt)) continue;
                        const optText = normalizeText(opt.innerText || opt.textContent || '');
                        if (optText && (optText === normTarget || optText.includes(normTarget))) {
                            opt.click();
                            await sleep(250);
                            break;
                        }
                    }
                } catch (e) {}
            }
            if (isAmontAborted(startedAt)) return false;

            // 3. Ouvrir l'onglet "Contexte" d'Heidi et injecter le contexte WEDA pré-chargé (Cartographie Heidi §5.A)
            if (prepItem.wedaContext && prepItem.wedaContext.trim().length > 10) {
                const tabContext = await waitForSelector(() => {
                    const tabsList = document.querySelectorAll('div[role="tablist"] [role="tab"], button[role="tab"]');
                    for (const t of tabsList) {
                        const txt = (t.innerText || t.textContent || '').trim().toLowerCase();
                        if ((txt.includes('contexte') || txt.includes('context')) && isVisible(t)) return t;
                    }
                    const btn = document.querySelector('button[data-testid="session-tab-context"], [data-testid*="tab-context"], button[aria-label*="contexte" i]');
                    if (btn && isVisible(btn)) return btn;
                    const allTabs = document.querySelectorAll('button');
                    for (const t of allTabs) {
                        const txt = (t.innerText || t.textContent || '').trim().toLowerCase();
                        if ((txt === 'contexte' || txt === 'context') && isVisible(t)) return t;
                    }
                    return null;
                }, 8000);
                if (isAmontAborted(startedAt)) return false;

                if (tabContext) {
                    tabContext.click();
                    await sleep(500);
                }
                if (isAmontAborted(startedAt)) return false;

                const editorContext = await waitForSelector(() => {
                    const priorityEd = document.querySelector(
                        '[data-testid="context-tab-editor"] .tiptap.ProseMirror[contenteditable="true"], ' +
                        'div[data-testid="context-tab-block-editor"] [contenteditable="true"], ' +
                        'div[data-testid*="context"] .tiptap.ProseMirror[contenteditable="true"], ' +
                        'div[data-testid*="context"] [contenteditable="true"]'
                    );
                    if (priorityEd && isVisible(priorityEd)) return priorityEd;
                    // Exclure explicitement la barre Ask Heidi en bas
                    const allPm = document.querySelectorAll('.tiptap.ProseMirror[contenteditable="true"], [contenteditable="true"]');
                    for (const ed of allPm) {
                        if (!isVisible(ed)) continue;
                        const ph = (ed.getAttribute('data-placeholder') || ed.getAttribute('placeholder') || ed.innerText || '').toLowerCase();
                        if (ph.includes('demandez à heidi') || ph.includes('ask heidi')) continue;
                        return ed;
                    }
                    return null;
                }, 8000);
                if (isAmontAborted(startedAt)) return false;

                if (editorContext) {
                    editorContext.focus();
                    editorContext.click();
                    await sleep(100);
                    if (isAmontAborted(startedAt)) return false;

                    // Déclencher la macro /PLAN si configurée
                    document.execCommand('insertText', false, '/PLAN');
                    editorContext.dispatchEvent(new InputEvent('input', { data: '/PLAN', inputType: 'insertText', bubbles: true }));
                    await sleep(450);
                    if (isAmontAborted(startedAt)) return false;
                    editorContext.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    editorContext.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    await sleep(550);
                    if (isAmontAborted(startedAt)) return false;

                    const motifHeader = prepItem.motif ? `🎯 MOTIF DU RDV (${prepItem.heure || 'Jour'}) : ${prepItem.motif}\n\n` : '';
                    const fullContextText = `\n\n${motifHeader}=== CONTEXTE DOSSIER WEDA (${prepItem.identite}) ===\n${prepItem.wedaContext}`;

                    try {
                        const dt = new DataTransfer();
                        dt.setData('text/plain', fullContextText);
                        const pasteEvt = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
                        editorContext.dispatchEvent(pasteEvt);
                    } catch (e) {
                        document.execCommand('insertText', false, fullContextText);
                    }
                    editorContext.dispatchEvent(new Event('input', { bubbles: true }));
                    sessionStorage.setItem('AUTO_HH_CONTEXT_INJECTED_SESSION', 'true');
                    await sleep(500);
                }
            } else {
                // Si pas encore de contexte WEDA pré-chargé, déclencher l'aspiration WEDA en direct
                if (isAmontAborted(startedAt)) return false;
                if (typeof window.AUTO_HH_FORCE_TRIGGER_CONTEXT === 'function') {
                    window.AUTO_HH_FORCE_TRIGGER_CONTEXT({
                        action: 'import_context',
                        timestamp: Date.now(),
                        patientNom: prepItem.nom,
                        patientPrenom: prepItem.prenom,
                        patientIdentite: prepItem.identite,
                        patDk: prepItem.patDk,
                        wedaUrl: prepItem.wedaUrl,
                        trigger: 'day_prep_amont'
                    });
                }
            }

            if (isAmontAborted(startedAt)) return false;

            // 4. Optionnel : Lancer le Topo Opérationnel dans Ask Heidi
            if (runTopo) {
                await sleep(800);
                if (isAmontAborted(startedAt)) return false;
                window.dispatchEvent(new CustomEvent('AUTO_HH_OPEN_PROMPTS', {
                    detail: { promptTitle: 'Topo Opérationnel (Dossier)', autoRun: true }
                }));
            }

            // 5. Mettre à jour le statut dans la file de préparation amont
            const prepQueue = GM_getValue(DAY_PREP_KEY, []);
            if (Array.isArray(prepQueue)) {
                const target = prepQueue.find(it => it && it.id === prepItem.id);
                if (target) {
                    target.heidiStatus = 'ready';
                    target.heidiSessionUrl = location.href;
                    target.heidiPreparedAt = Date.now();
                    target.updatedAt = Date.now();
                    GM_setValue(DAY_PREP_KEY, prepQueue);
                }
            }

            showFloatingToast(`✅ Session Heidi prête en amont pour <b>${prepItem.identite}</b> !`, 'success', 4000);
            return true;
        } catch (err) {
            console.error('[Ponts Amont] Erreur préparation session Heidi :', err);
            showFloatingToast(`❌ Erreur préparation Heidi pour ${prepItem.identite}`, 'error');
            return false;
        } finally {
            if (procAmont && typeof window.AUTO_HH_END_PROC === 'function') window.AUTO_HH_END_PROC(procAmont);
        }
    }

    // =========================================================================
    // 5. RÉCEPTION DES CONCERTATIONS EN AVAL (IDOMED & CARESQUAD)
    // =========================================================================

    async function injecterConcertationDansIdomed(payload) {
        if (!isIdomed || !payload) return;
        const message = payload.formattedMessage || `Concernant ${payload.patientIdentite || 'Patient'}${payload.patientDdn ? ' (né(e) le ' + payload.patientDdn + ')' : ''} : ${payload.consigne || ''}`;

        // Copier dans le presse-papier en sécurité
        try { GM_setClipboard(message); } catch (e) {}

        // Chercher la zone de saisie Idomed (Cartographie Idomed §5 : textarea#typebar-text prioritaire)
        const inputEl = await waitForSelector(() => {
            const typebar = document.querySelector('textarea#typebar-text, textarea[placeholder*="Votre message" i]');
            if (typebar && isVisible(typebar)) return typebar;
            const candidates = document.querySelectorAll('textarea, [contenteditable="true"], input[type="text"][placeholder*="message" i], input[placeholder*="écrire" i]');
            for (const c of candidates) {
                if (isVisible(c)) return c;
            }
            return null;
        }, 8000);

        if (inputEl) {
            inputEl.focus();
            if (inputEl.tagName === 'TEXTAREA' || inputEl.tagName === 'INPUT') {
                const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set
                    || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
                    || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(inputEl), 'value')?.set;
                const currentVal = inputEl.value ? inputEl.value + '\n' : '';
                const nextVal = currentVal + message;
                if (setter) setter.call(inputEl, nextVal);
                else inputEl.value = nextVal;
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                inputEl.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
                document.execCommand('insertText', false, message);
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            }
            showFloatingToast(`💬 Concertation injectée dans Idomed pour <b>${payload.patientIdentite}</b> (et copiée dans le presse-papier) !`, 'success', 4500);
        } else {
            showFloatingToast(`📋 Concertation copiée pour <b>${payload.patientIdentite}</b> ! Ouvrez la discussion Idomed et faites Ctrl+V.`, 'info', 5500);
        }
    }

    function afficherBandeauConcertationCaresquad(payload) {
        if (!isCaresquad || !payload) return;
        const formatted = `${payload.patientIdentite || ''}${payload.patientDdn ? ' (' + payload.patientDdn + ')' : ''} — ${payload.motifLabel || ''} : ${payload.consigne || ''}`.trim();
        try { GM_setClipboard(formatted); } catch (e) {}

        let banner = document.getElementById('ponts-cs-concertation-banner');
        if (banner) banner.remove();

        banner = document.createElement('div');
        banner.id = 'ponts-cs-concertation-banner';
        banner.style.cssText = `
            position: fixed; top: 16px; right: 16px; z-index: 2147483646;
            background: linear-gradient(135deg, #0f172a, #1e293b); color: #f8fafc;
            border: 2px solid #38bdf8; border-radius: 14px; padding: 16px 18px;
            width: 390px; max-width: 92vw; box-shadow: 0 14px 34px rgba(0,0,0,0.45);
            font-family: system-ui, -apple-system, sans-serif; font-size: 13px;
        `;

        banner.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <div style="font-weight:700;font-size:14px;color:#38bdf8;display:flex;align-items:center;gap:6px;">
                    <span>🤝</span> Concertation Aval (Cockpit)
                </div>
                <button id="ponts-cs-banner-close" style="background:transparent;border:none;color:#94a3b8;cursor:pointer;font-size:16px;">✕</button>
            </div>
            <div style="background:rgba(255,255,255,0.06);padding:10px 12px;border-radius:8px;margin-bottom:10px;">
                <div style="font-weight:700;font-size:14px;color:#fff;">👤 ${payload.patientIdentite || 'Patient'} ${payload.patientDdn ? `<span style="color:#94a3b8;font-size:12px;">(${payload.patientDdn})</span>` : ''}</div>
                ${payload.motifLabel ? `<div style="color:#fbbf24;font-size:12px;font-weight:600;margin-top:3px;">📅 Motif : ${payload.motifLabel}</div>` : ''}
                <div style="color:#cbd5e1;font-size:12.5px;margin-top:6px;white-space:pre-wrap;max-height:110px;overflow-y:auto;">${payload.consigne || 'Aucune consigne précisée'}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="ponts-cs-btn-search" style="flex:1;background:#0284c7;color:#fff;border:none;border-radius:8px;padding:7px 10px;font-weight:600;font-size:12px;cursor:pointer;">🔍 Chercher Patient</button>
                <button id="ponts-cs-btn-copy" style="flex:1;background:#334155;color:#fff;border:none;border-radius:8px;padding:7px 10px;font-weight:600;font-size:12px;cursor:pointer;">📋 Copier Consigne</button>
            </div>
        `;

        document.body.appendChild(banner);
        banner.querySelector('#ponts-cs-banner-close').onclick = () => banner.remove();
        banner.querySelector('#ponts-cs-btn-copy').onclick = () => {
            GM_setClipboard(payload.consigne || formatted);
            showFloatingToast('📋 Consigne copiée dans le presse-papier !', 'success');
        };
        banner.querySelector('#ponts-cs-btn-search').onclick = async () => {
            const findVisibleSearchInput = () => {
                const searchInputs = document.querySelectorAll(
                    'input[placeholder*="Rechercher un contact" i], input[placeholder*="Nom, téléphone" i], input[type="search"], input[placeholder*="Rechercher" i], input[placeholder*="patient" i], input.MuiInputBase-input'
                );
                for (const inp of searchInputs) {
                    if (isVisible(inp)) return inp;
                }
                return null;
            };

            let targetInp = findVisibleSearchInput();
            // Cartographie CareSquad §1.1 : si aucun champ ouvert, cliquer sur "Rechercher un patient" dans header.banner / [role="banner"]
            if (!targetInp) {
                const headerScope = document.querySelector('header.banner, [role="banner"], header') || document;
                const headerBtns = headerScope.querySelectorAll('button, [role="button"]');
                for (const b of headerBtns) {
                    const txt = (b.innerText || b.textContent || b.getAttribute('aria-label') || '').trim().toLowerCase();
                    if (txt.includes('rechercher un patient') && isVisible(b)) {
                        b.click();
                        await sleep(250);
                        targetInp = findVisibleSearchInput();
                        break;
                    }
                }
            }

            if (targetInp) {
                targetInp.focus();
                const proto = Object.getPrototypeOf(targetInp);
                const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
                    || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                if (setter) setter.call(targetInp, payload.patientIdentite || '');
                else targetInp.value = payload.patientIdentite || '';
                targetInp.dispatchEvent(new Event('input', { bubbles: true }));
                targetInp.dispatchEvent(new Event('change', { bubbles: true }));
                showFloatingToast(`🔍 Recherche de <b>${payload.patientIdentite}</b> lancée`, 'info');
            } else {
                showFloatingToast(`⚠️ Champ recherche CareSquad introuvable (utilisez Ctrl+K)`, 'warning');
            }
        };
    }

    // Écoute des commandes inter-logiciels envoyées depuis le Cockpit ou le Service Worker
    window.addEventListener('__PONTS_SOFTWARE_ACTION__', (ev) => {
        const msg = ev && ev.detail ? ev.detail : null;
        if (!msg) return;
        const payload = msg.payload || {};

        if (isHeidi && payload.action === 'PREP_SESSION_AMONT' && payload.item) {
            preparerSessionHeidiEnAmont(payload.item, !!payload.runTopo);
        } else if (isIdomed && payload.action === 'INJECT_IDOMED_CONCERTATION') {
            injecterConcertationDansIdomed(payload);
        } else if (isCaresquad && payload.action === 'INJECT_CARESQUAD_CONCERTATION') {
            afficherBandeauConcertationCaresquad(payload);
        }
    });

})();
