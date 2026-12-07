// PONTS LOGICIELS — BUNDLE DOCUMENT_IDLE (idomed)
(async function() {
    try { if (window.__PONTS_GM_READY__) await window.__PONTS_GM_READY__; } catch (e) {}

/* ============================================================================
 * MODULE : CareSquad_Bascule_Astreinte_Conges (CareSquad_Bascule_Astreinte_Conges.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('CareSquad_Bascule_Astreinte_Conges')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["caresquad.fr", "weda.fr", "idomed.fr", "sas.sante.fr", "seconnecter.sante.fr", "sante.fr"];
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
// @name         CareSquad - Bascule Message Astreinte & Congés
// @namespace    http://tampermonkey.net/
// @version      1.5.8
// @description  Bascule automatique/semi-automatique du message d'accueil de CareSquad (Garde samedi, Congés, Semaine) avec détection automatique sur le site de la MSP Polliat, planning local, alerte & ouverture SAS et widget déplaçable.
// @match        https://app.caresquad.fr/*
// @match        https://*.weda.fr/*
// @match        https://secure.weda.fr/*
// @match        https://web.idomed.fr/*
// @match        https://*.idomed.fr/*
// @match        https://scribe.heidihealth.com/*
// @match        https://*.heidihealth.com/*
// @match        https://sas.sante.fr/*
// @match        https://seconnecter.sante.fr/*
// @connect      maisondesante-polliat.fr
// @connect      www.exemple-cabinet.fr
// @connect      brice
// @connect      127.0.0.1
// @connect      brice
// @connect      *
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_openInTab
// @updateURL    http://localhost:8000/CareSquad_Bascule_Astreinte_Conges.user.js
// @downloadURL  http://localhost:8000/CareSquad_Bascule_Astreinte_Conges.user.js
// ==/UserScript==

(function() {
    'use strict';

    const SCRIPT_VERSION = '1.5.8';
    const LOCAL_SERVER_JSON_URL = 'http://localhost:8000/planning_caresquad.json';
    const CARESQUAD_SETTINGS_URL = 'https://app.caresquad.fr/settings/agent';
    const SAS_DASHBOARD_URL = 'https://sas.sante.fr/sas/dashboard';

    // =========================================================================
    // 1. CONFIGURATION PAR DÉFAUT (FALLBACK SI FICHIER SERVEUR INACCESSIBLE)
    // =========================================================================
    const DEFAULT_CONFIG = {
        confreres: [
            "Dr [NOM]",
            "Dr Lou Silvente",
            "Dr Eva Henry",
            "Dr Peducasse Aurélie",
            "Dr Charton",
            "Dr Bernabeu-Brulé",
            "Dr Piza",
            "Dr Potrel"
        ],
        heure_bascule_soir: "18:30",
        heure_reprise_matin: "08:00",
        sas: {
            actif: true,
            heure_alerte_matin: "08:00",
            heure_alerte_midi: "12:10",
            heure_debut: "14:00",
            heure_fin: "17:00",
            nb_patients: 15,
            modalites: {
                cabinet: true,
                teleconsultation: false,
                domicile: false
            }
        },
        gardes_samedi: {},
        vacances: [
            {
                titre: "Vacances de Noël 2026",
                praticien: "Dr [NOM]",
                debut: "2026-12-23",
                depart: "2026-12-22 18:30",
                fin: "2026-12-30",
                reprise: "jeudi 31 décembre 2026",
                absents: "le Dr [NOM], les internes et [Prénom]",
                remplacement: "",
                relais: "En cas d'urgence médicale, contactez le 15."
            }
        ],
        messages: {
            semaine: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Je suis l'assistante virtuelle du cabinet, je peux vous aider à prendre rendez-vous ou laisser un message à l'assistante médicale. Dans tous les cas, je ferais un retour de notre appel au Dr Fè et son assistante [Prénom]. Que puis-je faire pour vous ?",
            samedi: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Le cabinet est fermé pour le week-end. En cas d'urgence médicale, y compris le samedi matin, il n'y a plus de permanence au cabinet : veuillez contacter le 15. Je suis l'assistante virtuelle du cabinet, je peux vous aider à prendre rendez-vous ou enregistrer votre message, dont l'assistante et l'équipe prendront connaissance dès le prochain jour d'ouverture. Que puis-je faire pour vous ?",
            weekend: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Le cabinet est fermé pour le week-end. En cas d'urgence médicale, y compris le samedi matin, il n'y a plus de permanence au cabinet : veuillez contacter le 15. Je suis l'assistante virtuelle du cabinet, je peux vous aider à prendre rendez-vous ou enregistrer votre message, dont l'assistante et l'équipe prendront connaissance dès le prochain jour d'ouverture. Que puis-je faire pour vous ?",
            vacances: "Bienvenue au cabinet médical de l'équipe du docteur Fè. Veuillez noter que {ABSENTS} seront absents du {DEBUT} au {FIN} inclus. {REMPLACEMENT}Les consultations habituelles de l'équipe reprendront le {REPRISE}. {RELAIS} Vous pouvez me laisser votre message, dont l'équipe prendra connaissance dès son retour. Que puis-je faire pour vous ?"
        }
    };

    // =========================================================================
    // 2. GESTION DU PLANNING ET DE LA MÉMOIRE LOCALE
    // =========================================================================
    function getStoredConfig() {
        try {
            const raw = GM_getValue("cs_planning_config", null);
            if (raw) return JSON.parse(raw);
        } catch (e) {
            console.warn("[CareSquad Auto] Erreur lecture config locale :", e);
        }
        return DEFAULT_CONFIG;
    }

    function saveStoredConfig(cfg) {
        GM_setValue("cs_planning_config", JSON.stringify(cfg));
    }

    function syncConfigFromServer(callback) {
        if (typeof GM_xmlhttpRequest !== 'function') {
            if (callback) callback(getStoredConfig());
            return;
        }

        GM_xmlhttpRequest({
            method: 'GET',
            url: LOCAL_SERVER_JSON_URL + '?t=' + Date.now(),
            timeout: 3000,
            onload: function(res) {
                if (res.status === 200) {
                    try {
                        const parsed = JSON.parse(res.responseText);
                        saveStoredConfig(parsed);
                        console.log("[CareSquad Auto] Configuration synchronisée depuis le serveur local.");
                        if (callback) callback(parsed);
                        return;
                    } catch (err) {
                        console.warn("[CareSquad Auto] Erreur parsing JSON serveur :", err);
                    }
                }
                if (callback) callback(getStoredConfig());
            },
            onerror: function() {
                console.log("[CareSquad Auto] Serveur local non joignable, utilisation de la config locale.");
                if (callback) callback(getStoredConfig());
            }
        });
    }

    const MSP_PLANNING_URL = 'https://www.exemple-cabinet.fr/1961/planning-medecin-samedi';

    function fetchMspSaturdayPlanning(callback) {
        if (typeof GM_xmlhttpRequest !== 'function') {
            if (callback) callback(null);
            return;
        }

        console.log("[CareSquad Auto] Recherche du planning en direct sur le site de la MSP Polliat...");

        GM_xmlhttpRequest({
            method: 'GET',
            url: MSP_PLANNING_URL + '?t=' + Date.now(),
            timeout: 6000,
            onload: function(res) {
                if (res.status === 200) {
                    try {
                        const html = res.responseText;
                        const parser = new DOMParser();
                        const doc = parser.parseFromString(html, 'text/html');
                        const rows = doc.querySelectorAll('table tr');
                        const results = {};

                        rows.forEach(tr => {
                            const cells = tr.querySelectorAll('td');
                            if (cells.length >= 2) {
                                const dateText = cells[0].textContent.trim();
                                const docText = cells[1].textContent.trim();
                                const matchDate = dateText.match(/(\d{2})\/(\d{2})\/(\d{4})/);
                                if (matchDate && docText) {
                                    const isoDate = `${matchDate[3]}-${matchDate[2]}-${matchDate[1]}`;
                                    let cleanDoc = docText.replace(/\s+/g, ' ').trim();
                                    // Harmonisation du nom
                                    if (!cleanDoc.toLowerCase().startsWith('dr')) {
                                        cleanDoc = 'Dr ' + cleanDoc;
                                    }
                                    results[isoDate] = cleanDoc;
                                }
                            }
                        });

                        if (Object.keys(results).length > 0) {
                            console.log("[CareSquad Auto] Planning samedis récupéré en direct de la MSP :", results);
                            const cfg = getStoredConfig();
                            cfg.gardes_samedi = Object.assign(cfg.gardes_samedi || {}, results);
                            saveStoredConfig(cfg);
                            if (callback) callback(results);
                            return;
                        }
                    } catch (e) {
                        console.warn("[CareSquad Auto] Erreur lors du parsing du planning MSP :", e);
                    }
                }
                if (callback) callback(null);
            },
            onerror: function(err) {
                console.warn("[CareSquad Auto] Erreur connexion site MSP Polliat :", err);
                if (callback) callback(null);
            },
            ontimeout: function() {
                if (callback) callback(null);
            }
        });
    }

    // =========================================================================
    // 3. LOGIQUE TEMPORELLE (CALCUL DES ÉTATS ET DATES)
    // =========================================================================
    function formatDateISO(d) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function getNextSaturdayISO(refDate) {
        const d = new Date(refDate.getTime());
        const day = d.getDay(); // 0 = Dim, 5 = Ven, 6 = Sam
        let diff = (6 - day + 7) % 7;
        if (diff === 0 && day !== 6) diff = 7;
        d.setDate(d.getDate() + diff);
        return formatDateISO(d);
    }

    // Jours fériés français (fixes + Pâques/Ascension/Pentecôte)
    function getJoursFeriesFrance(year) {
        const feries = new Set([
            `${year}-01-01`, `${year}-05-01`, `${year}-05-08`, `${year}-07-14`,
            `${year}-08-15`, `${year}-11-01`, `${year}-11-11`, `${year}-12-25`
        ]);
        // Algorithme de Butcher-Meeus pour Pâques
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        const easter = new Date(year, month - 1, day);
        const addDaysISO = (base, delta) => {
            const dt = new Date(base.getTime());
            dt.setDate(dt.getDate() + delta);
            return formatDateISO(dt);
        };
        feries.add(addDaysISO(easter, 1));  // Lundi de Pâques
        feries.add(addDaysISO(easter, 39)); // Jeudi de l'Ascension
        feries.add(addDaysISO(easter, 50)); // Lundi de Pentecôte
        return feries;
    }

    function isJourFerieFrance(dateObj) {
        return getJoursFeriesFrance(dateObj.getFullYear()).has(formatDateISO(dateObj));
    }

    function isJourPontFrance(dateObj) {
        const dow = dateObj.getDay();
        const addDays = (delta) => {
            const dt = new Date(dateObj.getTime());
            dt.setDate(dt.getDate() + delta);
            return dt;
        };
        // Lundi pont si mardi férié ; Vendredi pont si jeudi férié (ex: Ascension)
        if (dow === 1 && isJourFerieFrance(addDays(1))) return true;
        if (dow === 5 && isJourFerieFrance(addDays(-1))) return true;
        return false;
    }

    function isJourFermetureWeekendOuFerie(dateObj) {
        const dow = dateObj.getDay();
        return dow === 0 || dow === 6 || isJourFerieFrance(dateObj) || isJourPontFrance(dateObj);
    }

    function parseHeureMinutes(hhmm, defH, defM) {
        if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return [defH, defM];
        const [h, m] = hhmm.split(':').map(n => parseInt(n, 10));
        return [Number.isFinite(h) ? h : defH, Number.isFinite(m) ? m : defM];
    }

    function formatDisplayDate(isoStr) {
        if (!isoStr) return '';
        const parts = isoStr.split('-');
        if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
        return isoStr;
    }

    function evaluateTemporalStatus(cfg) {
        const now = new Date();
        const todayISO = formatDateISO(now);
        const dayOfWeek = now.getDay(); // 1 = Lun, 5 = Ven, 6 = Sam, 0 = Dim
        const currentHour = now.getHours();

        const currentMode = GM_getValue("cs_current_mode", "semaine");
        const dismissedKey = GM_getValue("cs_dismissed_alert", "");

        // 1. Vérification des vacances (priorité aux congés du Dr [NOM])
        if (cfg.vacances && Array.isArray(cfg.vacances)) {
            const feyVacances = cfg.vacances.filter(v => !v.praticien || v.praticien.toLowerCase().includes('fey'));
            const listeAtester = feyVacances.length > 0 ? feyVacances : cfg.vacances;

            for (const v of listeAtester) {
                // Détection de la veille ou de l'heure de départ anticipée (ex: 18h / 18h30)
                let isDepartAnticipe = false;
                if (v.depart) {
                    const departDate = v.depart.split(' ')[0];
                    const departH = v.depart.includes(' ') ? parseInt(v.depart.split(' ')[1].split(':')[0], 10) : 18;
                    const departM = (v.depart.includes(' ') && v.depart.split(' ')[1].includes(':')) ? parseInt(v.depart.split(' ')[1].split(':')[1], 10) : 0;
                    const currentMinutes = now.getMinutes();
                    if (todayISO === departDate && (currentHour > departH || (currentHour === departH && currentMinutes >= departM))) {
                        isDepartAnticipe = true;
                    }
                } else if (v.debut) {
                    const [y, m, d] = v.debut.split('-').map(Number);
                    const veille = new Date(y, m - 1, d);
                    veille.setDate(veille.getDate() - 1);
                    const veilleISO = formatDateISO(veille);
                    if (todayISO === veilleISO && currentHour >= 18) {
                        isDepartAnticipe = true;
                    }
                }

                // Si aujourd'hui est le départ anticipé ou dans la période de vacances
                if (isDepartAnticipe || (todayISO >= v.debut && todayISO <= v.fin)) {
                    if (currentMode !== 'vacances' && dismissedKey !== `vacances_${v.debut}`) {
                        const alertMsg = isDepartAnticipe
                            ? `🏖️ Départ en vacances ce soir : Activer dès maintenant le message de fermeture du cabinet ?`
                            : `🏖️ Début des congés du Dr [NOM] (${formatDisplayDate(v.debut)} au ${formatDisplayDate(v.fin)}). Activer le message de fermeture ?`;
                        return {
                            type: 'trigger_vacances',
                            auto: true,
                            autoKey: `auto_vacances_${v.debut}`,
                            vacance: v,
                            message: alertMsg
                        };
                    }
                }
                // Reprise automatique le lendemain de v.fin (strictement > v.fin)
                if (todayISO > v.fin && currentMode === 'vacances' && dismissedKey !== `reprise_${todayISO}`) {
                    return {
                        type: 'trigger_reprise_vacances',
                        auto: true,
                        autoKey: `auto_reprise_vacances_${v.fin}`,
                        vacance: v,
                        message: "☀️ Reprise des consultations : Rétablissement automatique du message standard de l'équipe."
                    };
                }
            }
        }

        // 2. Bascule AUTOMATIQUE Week-end / Jour férié / Pont à heure précise
        const [soirH, soirM] = parseHeureMinutes(cfg.heure_bascule_soir || '18:30', 18, 30);
        const [matinH, matinM] = parseHeureMinutes(cfg.heure_reprise_matin || '08:00', 8, 0);
        const curTotalMin = currentHour * 60 + now.getMinutes();
        const soirTotalMin = soirH * 60 + soirM;
        const matinTotalMin = matinH * 60 + matinM;

        const tomorrow = new Date(now.getTime());
        tomorrow.setDate(tomorrow.getDate() + 1);

        const isFermetureAujourdhui = isJourFermetureWeekendOuFerie(now);
        const isVeilleFermeture = !isFermetureAujourdhui && isJourFermetureWeekendOuFerie(tomorrow) && curTotalMin >= soirTotalMin;

        if ((isVeilleFermeture || isFermetureAujourdhui) && currentMode === 'semaine') {
            const periodKey = isVeilleFermeture ? formatDateISO(tomorrow) : todayISO;
            const autoKey = `auto_weekend_${periodKey}`;
            const reasonLabel = (isJourFerieFrance(now) || isJourFerieFrance(tomorrow) || isJourPontFrance(now) || isJourPontFrance(tomorrow))
                ? "Jour férié / Pont"
                : "Week-end";
            if (dismissedKey !== `weekend_${periodKey}` && dismissedKey !== `garde_${periodKey}`) {
                return {
                    type: 'trigger_weekend',
                    auto: true,
                    autoKey: autoKey,
                    dateSamedi: periodKey,
                    message: `🌙 ${reasonLabel} : Activation automatique du message de fermeture (15 y compris samedi matin).`
                };
            }
        }

        // 3. Retour AUTOMATIQUE au message standard le matin du prochain jour ouvré (hors week-end, férié, pont)
        if (!isFermetureAujourdhui && curTotalMin >= matinTotalMin && (currentMode === 'garde' || currentMode === 'weekend') && dismissedKey !== `reprise_lundi_${todayISO}`) {
            return {
                type: 'trigger_reprise_lundi',
                auto: true,
                autoKey: `auto_reprise_${todayISO}`,
                message: "☀️ Jour ouvré : Rétablissement automatique du message d'accueil standard."
            };
        }

        return null;
    }

    // Générateur de message final formaté
    function buildMessage(mode, cfg, options = {}) {
        if (mode === 'garde' || mode === 'weekend') {
            const msg = cfg.messages.weekend || cfg.messages.samedi || DEFAULT_CONFIG.messages.weekend;
            return msg.includes('{MEDECIN}') ? DEFAULT_CONFIG.messages.weekend : msg;
        }
        if (mode === 'vacances') {
            const vac = options.vacance || (cfg.vacances && (cfg.vacances.find(v => v.praticien && v.praticien.includes('Fey')) || cfg.vacances[0])) || { debut: '', fin: '', reprise: '', relais: '', absents: '', remplacement: '' };
            const absentsText = vac.absents || "l'équipe du Dr [NOM]";
            const remplacementText = vac.remplacement ? (vac.remplacement.trim() + " ") : "";
            const relaisText = (vac.relais && vac.relais.trim()) ? vac.relais.trim() : "En cas d'urgence médicale, contactez le 15 ou le secrétariat de la Maison de santé au 04 74 30 40 20.";
            return (cfg.messages.vacances || DEFAULT_CONFIG.messages.vacances)
                .replace(/\{ABSENTS\}/g, absentsText)
                .replace(/\{REMPLACEMENT\}/g, remplacementText)
                .replace(/\{DEBUT\}/g, formatDisplayDate(vac.debut) || 'date')
                .replace(/\{FIN\}/g, formatDisplayDate(vac.fin) || 'date')
                .replace(/\{REPRISE\}/g, vac.reprise || 'la date de réouverture')
                .replace(/\{RELAIS\}/g, relaisText);
        }
        return cfg.messages.semaine || DEFAULT_CONFIG.messages.semaine;
    }

    // =========================================================================
    // 4. INJECTION DOM DIRECTE DANS CARESQUAD (https://app.caresquad.fr/settings/agent)
    // =========================================================================
    function runCareSquadAutomation() {
        if (!location.href.includes('caresquad.fr/settings/agent')) return;

        const pending = GM_getValue("cs_pending_action", null);
        if (!pending) return;

        // Si l'action en attente a plus de 2 minutes, on l'annule pour éviter des actions fantômes
        if (Date.now() - pending.timestamp > 120000) {
            console.log("[CareSquad Auto] Action en attente expirée, suppression.");
            GM_setValue("cs_pending_action", null);
            return;
        }

        showStatusToast(`🤖 Injection du message en cours : Mode [${pending.mode.toUpperCase()}]...`, 15000);

        function findPhraseAccueilBlock() {
            // 1. Recherche par texte exact "Phrase d'accueil"
            const allElements = Array.from(document.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, div'));
            for (let el of allElements) {
                if (el.children.length === 0 && (el.textContent || '').trim().toLowerCase() === "phrase d'accueil") {
                    // Conteneur direct par classe MUI du bloc Phrase d'accueil
                    const ymevvc = el.closest('.css-ymevvc');
                    if (ymevvc) return ymevvc;

                    // Remontée hiérarchique jusqu'au bloc complet
                    let cur = el.parentElement;
                    while (cur && cur !== document.body) {
                        if (cur.classList.contains('css-ymevvc') || (cur.children.length >= 2 && (cur.querySelector('button') || cur.querySelector('textarea')))) {
                            return cur;
                        }
                        cur = cur.parentElement;
                    }
                    return el.closest('.MuiBox-root') || el.parentElement;
                }
            }

            // 2. Recherche par classe css directe
            const directClass = document.querySelector('.css-ymevvc');
            if (directClass) return directClass;

            return null;
        }

        let attempts = 0;
        const maxAttempts = 30; // 15 secondes
        let isEditing = false;

        const timer = setInterval(() => {
            attempts++;
            if (attempts > maxAttempts) {
                clearInterval(timer);
                showStatusToast("❌ Délai dépassé : impossible de trouver le bloc 'Phrase d'accueil' CareSquad.", 6000, true);
                GM_setValue("cs_pending_action", null);
                return;
            }

            // Ciblage strict du bloc "Phrase d'accueil"
            const block = findPhraseAccueilBlock();
            if (!block) {
                console.log("[CareSquad Auto] En attente du chargement du bloc 'Phrase d'accueil'...");
                return;
            }

            // 1. Recherche du bouton Édition (Crayon) spécifique à ce bloc
            const crayonSvg = block.querySelector('button svg path[d^="M3 17.25"]');
            const textarea = block.querySelector('textarea') || document.querySelector('textarea[placeholder*="Phrase prononcée par l\'assistant"]');

            if (crayonSvg && !textarea) {
                console.log("[CareSquad Auto] Clic sur le bouton Crayon du bloc 'Phrase d'accueil'...");
                const btnEdit = crayonSvg.closest('button');
                if (btnEdit) {
                    btnEdit.click();
                    return;
                }
            }

            // 2. Si le textarea est présent, suppression intégrale du texte précédent et injection du nouveau
            if (textarea && !isEditing) {
                isEditing = true;
                console.log("[CareSquad Auto] Bloc 'Phrase d'accueil' en mode édition : Nettoyage et injection...");

                try { textarea.focus(); } catch(e) {}

                // A. Sélection et suppression totale du texte précédent
                try {
                    textarea.select();
                    textarea.setSelectionRange(0, textarea.value.length);
                } catch(e) {}

                const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;

                // Vider d'abord le champ pour que React/MUI détecte la suppression
                if (nativeSetter) {
                    nativeSetter.call(textarea, "");
                } else {
                    textarea.value = "";
                }
                textarea.dispatchEvent(new Event('input', { bubbles: true }));
                textarea.dispatchEvent(new Event('change', { bubbles: true }));

                // B. Simulation d'effacement et insertion propre via document.execCommand
                let execOk = false;
                try {
                    execOk = document.execCommand('insertText', false, pending.message);
                } catch(e) {
                    execOk = false;
                }

                // C. Si execCommand n'a pas appliqué le texte ou partiellement
                if (!execOk || textarea.value !== pending.message) {
                    if (nativeSetter) {
                        nativeSetter.call(textarea, pending.message);
                    } else {
                        textarea.value = pending.message;
                    }
                    textarea.dispatchEvent(new Event('input', { bubbles: true }));
                    textarea.dispatchEvent(new Event('change', { bubbles: true }));
                }

                // 3. Clic sur le bouton Validation (Coche / Enregistrer)
                setTimeout(() => {
                    const checkSvg = block.querySelector('button svg path[d^="M9 16.17"]')
                                  || document.querySelector('button svg path[d^="M9 16.17"]');

                    let btnCheck = checkSvg ? checkSvg.closest('button') : null;

                    if (!btnCheck) {
                        btnCheck = block.querySelector('.css-1ckgrw9 button, button[type="submit"]')
                                || Array.from(block.querySelectorAll('button')).find(b => {
                                    const t = (b.textContent || '').toLowerCase();
                                    return t.includes('enregistrer') || t.includes('valider') || t.includes('sauvegarder');
                                });
                    }

                    if (btnCheck) {
                        btnCheck.click();
                        console.log("[CareSquad Auto] Clic sur le bouton de validation du bloc 'Phrase d'accueil' effectué !");

                        clearInterval(timer);
                        GM_setValue("cs_current_mode", pending.mode);
                        GM_setValue("cs_current_label", pending.label || pending.mode);
                        GM_setValue("cs_pending_action", null);

                        showStatusToast(`✅ Phrase d'accueil CareSquad mise à jour avec succès (${pending.label || pending.mode}) !`, 5000);

                        // Si l'onglet a été ouvert automatiquement pour la mise à jour, on le ferme après 2 secondes
                        if (location.hash.includes('cs_auto_close=1')) {
                            setTimeout(() => {
                                window.close();
                            }, 2000);
                        }
                    } else {
                        isEditing = false;
                    }
                }, 500);
            }
        }, 500);
    }

    // =========================================================================
    // 5. DÉCLENCHEMENT D'UNE MISE À JOUR DEPUIS N'IMPORTE QUEL ONGLET
    // =========================================================================
    function triggerApplyMessage(mode, customOptions = {}) {
        const cfg = getStoredConfig();
        const messageText = buildMessage(mode, cfg, customOptions);
        let label = "Accueil Semaine";
        if (mode === 'garde' || mode === 'weekend') label = 'Week-end (Urgences 15)';
        if (mode === 'vacances') label = `Vacances`;

        const action = {
            mode: mode,
            label: label,
            message: messageText,
            timestamp: Date.now()
        };

        GM_setValue("cs_pending_action", action);

        // Si nous sommes déjà sur la page des paramètres CareSquad
        if (location.href.includes('caresquad.fr/settings/agent')) {
            runCareSquadAutomation();
        } else {
            // Ouvrir l'onglet CareSquad pour exécuter l'injection
            showStatusToast(`🚀 Envoi vers CareSquad (${label})...`, 4000);
            window.open(CARESQUAD_SETTINGS_URL + '#cs_auto_close=1', '_blank');
        }
    }

    // =========================================================================
    // 5b. AUTOMATISATION SAS (https://sas.sante.fr/sas/dashboard + e-CPS)
    // =========================================================================
    function getSasConfig(cfg) {
        const base = DEFAULT_CONFIG.sas;
        const user = (cfg && cfg.sas) || {};
        return {
            actif: user.actif !== false,
            heure_alerte_matin: user.heure_alerte_matin || (cfg && cfg.heure_reprise_matin) || base.heure_alerte_matin,
            heure_alerte_midi: user.heure_alerte_midi || base.heure_alerte_midi,
            heure_debut: user.heure_debut || base.heure_debut,
            heure_fin: user.heure_fin || base.heure_fin,
            nb_patients: (user.nb_patients !== undefined && user.nb_patients !== null) ? Number(user.nb_patients) : base.nb_patients,
            modalites: Object.assign({}, base.modalites, user.modalites || {})
        };
    }

    function getSasAlertSlot(sasCfg, now = new Date()) {
        const [matinH, matinM] = parseHeureMinutes(sasCfg && sasCfg.heure_alerte_matin, 8, 0);
        const [midiH, midiM] = parseHeureMinutes(sasCfg && sasCfg.heure_alerte_midi, 12, 10);
        const [finH, finM] = parseHeureMinutes(sasCfg && sasCfg.heure_fin, 17, 0);
        const curMin = now.getHours() * 60 + now.getMinutes();
        const matinMin = matinH * 60 + matinM;
        const midiMin = midiH * 60 + midiM;
        const finMin = finH * 60 + finM;
        const inWindow = curMin >= matinMin && curMin < finMin;
        const isMidi = curMin >= midiMin;
        return {
            inWindow,
            isMidi,
            dismissKey: isMidi ? 'cs_sas_dismissed_midi_date' : 'cs_sas_dismissed_date',
            snoozeKey: isMidi ? 'cs_sas_snooze_midi_until' : 'cs_sas_snooze_until'
        };
    }

    function launchSasOpening(sasCfg) {
        const now = new Date();
        const todayISO = formatDateISO(now);
        const slot = getSasAlertSlot(sasCfg, now);
        const payload = {
            action: 'open_today',
            date: todayISO,
            from: sasCfg.heure_debut,
            to: sasCfg.heure_fin,
            nb_patients: sasCfg.nb_patients,
            modalites: sasCfg.modalites,
            timestamp: Date.now()
        };
        GM_setValue(slot.dismissKey, todayISO);
        GM_setValue('cs_sas_pending_action', JSON.stringify(payload));
        showStatusToast(`🩺 Ouverture du SAS (${sasCfg.heure_debut} - ${sasCfg.heure_fin})...`, 5000);
        if (typeof GM_openInTab === 'function') {
            GM_openInTab(SAS_DASHBOARD_URL, { active: true });
        } else {
            window.open(SAS_DASHBOARD_URL, '_blank');
        }
    }

    function launchSasClosingToday() {
        const now = new Date();
        const todayISO = formatDateISO(now);
        const slot = getSasAlertSlot(getSasConfig(getStoredConfig()), now);
        const payload = {
            action: 'close_today',
            date: todayISO,
            timestamp: Date.now()
        };
        GM_setValue(slot.dismissKey, todayISO);
        GM_setValue('cs_sas_pending_action', JSON.stringify(payload));
        showStatusToast(`🚫 Fermeture des plages SAS du jour (${formatDisplayDate(todayISO)})...`, 5000);
        if (typeof GM_openInTab === 'function') {
            GM_openInTab(SAS_DASHBOARD_URL, { active: true });
        } else {
            window.open(SAS_DASHBOARD_URL, '_blank');
        }
    }

    try {
        window.PontsSas = {
            openToday: () => launchSasOpening(getSasConfig(getStoredConfig())),
            closeToday: () => launchSasClosingToday()
        };
    } catch (e) {}

    function showSasBanner(text, bgColor = '#0f172a', durationMs = 0) {
        if (!document.body) return;
        let banner = document.getElementById('cs-sas-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'cs-sas-banner';
            Object.assign(banner.style, {
                position: 'fixed',
                top: '16px',
                right: '16px',
                zIndex: '9999999',
                maxWidth: '400px',
                padding: '12px 16px',
                borderRadius: '10px',
                color: '#ffffff',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '13px',
                fontWeight: '600',
                lineHeight: '1.4',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
            });
            document.body.appendChild(banner);
        }
        banner.style.background = bgColor;
        banner.textContent = text;
        if (durationMs > 0) {
            setTimeout(() => {
                const el = document.getElementById('cs-sas-banner');
                if (el) el.remove();
            }, durationMs);
        }
    }

    function setNativeInputValue(el, value) {
        if (!el) return;
        const proto = el.tagName === 'TEXTAREA'
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
        if (descriptor && descriptor.set) {
            descriptor.set.call(el, value);
        } else {
            el.value = value;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.dispatchEvent(new Event('blur', { bubbles: true }));
    }

    function setCheckboxState(el, checked) {
        if (!el) return;
        if (Boolean(el.checked) !== Boolean(checked)) {
            el.click();
        }
    }

    function runSasAutomation() {
        const raw = GM_getValue('cs_sas_pending_action', '');
        if (!raw) return;

        let pending = null;
        try {
            pending = typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch (e) {
            GM_setValue('cs_sas_pending_action', '');
            return;
        }
        if (!pending || (pending.action !== 'open_today' && pending.action !== 'close_today')) return;

        // Expiration à 30 minutes (laisse le temps de faire l'authentification e-CPS)
        if (Date.now() - (pending.timestamp || 0) > 30 * 60 * 1000) {
            GM_setValue('cs_sas_pending_action', '');
            return;
        }

        const host = location.hostname;
        const path = location.pathname;

        // 1. Page d'authentification Pro Santé Connect / e-CPS : attendre la connexion manuelle
        if (host.includes('seconnecter.sante.fr') || path.includes('/login') || path.includes('/auth')) {
            const showWaiting = () => showSasBanner(
                "🩺 SAS Auto : En attente de votre connexion manuelle (e-CPS)... L'ouverture des créneaux reprendra automatiquement après connexion.",
                '#1d4ed8'
            );
            if (document.body) showWaiting();
            else window.addEventListener('DOMContentLoaded', showWaiting);
            return;
        }

        if (!host.includes('sas.sante.fr')) return;

        // 2. Tableau de bord SAS (/sas/dashboard) -> naviguer vers l'édition des disponibilités (/sas-snp/...)
        if (path.includes('/sas/dashboard')) {
            showSasBanner("🩺 SAS Auto : Connexion détectée, ouverture de la page des disponibilités...", '#0369a1');
            let attempts = 0;
            const dashTimer = setInterval(() => {
                attempts++;
                const editLink = document.querySelector('a[data-cy="acccess-availability-edition-button"], a[data-cy="access-availability-edition-button"], a[href*="/sas-snp"], a[href*="/sassnp"]');
                if (editLink && editLink.href) {
                    clearInterval(dashTimer);
                    window.location.href = editLink.href;
                } else if (attempts > 40) {
                    clearInterval(dashTimer);
                    showSasBanner("⚠️ SAS Auto : Bouton d'édition des disponibilités introuvable sur le dashboard.", '#b91c1c', 8000);
                }
            }, 500);
            return;
        }

        // 3. Page d'édition des disponibilités (/sas-snp/... ou /sassnp...)
        if (path.includes('/sas-snp') || path.includes('/sassnp')) {
            const getDateTokens = (targetDateISO) => {
                const [yStr, mStr, dStr] = String(targetDateISO || formatDateISO(new Date())).split('-');
                const dt = new Date(Number(yStr), Number(mStr) - 1, Number(dStr));
                const dayNum = dt.getDate();
                const dowIdx = dt.getDay();
                const dowShort = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'][dowIdx];
                const dowFull = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][dowIdx];
                const dowCap = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'][dowIdx];
                const monthFr = ['jan', 'fév', 'fev', 'mar', 'avr', 'mai', 'juin', 'juil', 'aoû', 'aou', 'sep', 'oct', 'nov', 'déc', 'dec'][dt.getMonth()] || '';
                return { dayNum, dowShort, dowFull, dowCap, monthFr };
            };

            const findTodaySlotsOnSnpTable = (targetDateISO) => {
                const { dayNum, dowShort, dowFull } = getDateTokens(targetDateISO);
                const candidatesSet = new Set();

                // A. Conteneurs explicites data-date
                document.querySelectorAll(`[data-date="${targetDateISO}"] [data-slot-id], [data-date="${targetDateISO}"] .sas-slot-hour-wrapper, [data-date="${targetDateISO}"] [data-cy="time-window"], [data-date="${targetDateISO}"] button`).forEach((el) => {
                    if (el.offsetParent !== null && !el.closest('.ui-dialog, [role="dialog"]')) candidatesSet.add(el);
                });

                // B. Détection de la colonne exacte d'aujourd'hui dans la grille hebdomadaire
                const headers = Array.from(document.querySelectorAll('table th, [role="columnheader"], .agenda-column .col-header, .day-header'));
                const headerRx = new RegExp(`(?:^|\\s)(?:${dowShort}|${dowFull})\\.?\\s+0?${dayNum}(?:\\b|$)`, 'i');
                const todayHeader = headers.find((th) => {
                    if (th.getAttribute('data-date') === targetDateISO || th.classList.contains('today') || th.classList.contains('is-today')) return true;
                    const txt = (th.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
                    return headerRx.test(txt);
                });

                if (todayHeader) {
                    const hRect = todayHeader.getBoundingClientRect();
                    const hRowCells = todayHeader.closest('tr') ? todayHeader.closest('tr').children.length : 0;
                    const hCellIdx = (typeof todayHeader.cellIndex === 'number' && todayHeader.cellIndex >= 0) ? todayHeader.cellIndex : -1;

                    const allSlotEls = Array.from(document.querySelectorAll(
                        'main table button, main table [data-slot-id], main table [data-cy="time-window"], main table .sas-slot-hour-wrapper, ' +
                        '.availabilities-calendar button, .availabilities-calendar [data-slot-id], .availabilities-calendar [data-cy="time-window"]'
                    ));

                    for (const el of allSlotEls) {
                        if (!el || el.offsetParent === null) continue;
                        if (el.closest('thead, th, .ui-dialog, [role="dialog"]')) continue;
                        if (el.id === 'open-modal-add-or-update-dispo' || el.classList.contains('btn-cancel')) continue;

                        const txt = (el.textContent || '').trim();
                        const looksLikeSlot = /\d{1,2}\s*[h:]\s*\d{2}/i.test(txt) || el.hasAttribute('data-slot-id') || el.getAttribute('data-cy') === 'time-window' || el.classList.contains('sas-slot-hour-wrapper');
                        if (!looksLikeSlot) continue;

                        const sRect = el.getBoundingClientRect();
                        if (sRect.width <= 0 || sRect.height <= 0) continue;

                        let inTodayColumn = false;
                        if (hRect.width > 0) {
                            const centerX = sRect.left + sRect.width / 2;
                            inTodayColumn = (centerX >= hRect.left - 3 && centerX <= hRect.right + 3 && sRect.top >= hRect.bottom - 6);
                        } else if (hCellIdx >= 0) {
                            const td = el.closest('td');
                            const tr = td ? td.closest('tr') : null;
                            if (td && tr && tr.children.length === hRowCells && td.cellIndex === hCellIdx) {
                                inTodayColumn = true;
                            }
                        }

                        if (inTodayColumn) candidatesSet.add(el);
                    }
                }

                // Déduplication (préférer les éléments cliquables internes aux wrappers parents)
                const rawList = Array.from(candidatesSet);
                return rawList.filter((el) => !rawList.some((other) => other !== el && el.contains(other)));
            };

            const findVisibleModal = () => {
                const modal = document.getElementById('modal-add-or-update-dispo');
                if (modal && modal.offsetParent !== null) return modal.closest('.ui-dialog') || modal;
                const dialogs = Array.from(document.querySelectorAll('.ui-dialog, [role="dialog"], [id*="modal-add-or-update"]'));
                return dialogs.find((d) => d && d.offsetParent !== null && getComputedStyle(d).display !== 'none') || null;
            };

            // MODE FERMETURE DES PLAGES DU JOUR (Clic sur "Non")
            if (pending.action === 'close_today') {
                const targetISO = pending.date || formatDateISO(new Date());
                const { dowCap } = getDateTokens(targetISO);
                showSasBanner(`🚫 SAS Auto : Recherche des créneaux du jour (${formatDisplayDate(targetISO)}) à fermer...`, '#b45309');

                const pageLoadAt = Date.now();
                let phase = 'idle'; // 'idle' | 'modal_open' | 'confirm_wait' | 'unavail_open' | 'done'
                let phaseAt = Date.now();
                let closedCount = 0;
                let loops = 0;
                let lastSignature = '';
                let hoverSlotSig = '';
                let hoverStartedAt = 0;

                const closeTimer = setInterval(() => {
                    loops++;
                    if (loops > 80 || closedCount >= 8) {
                        clearInterval(closeTimer);
                        GM_setValue('cs_sas_pending_action', '');
                        showSasBanner(
                            closedCount > 0
                                ? `✅ SAS Auto : ${closedCount} plage(s) du jour fermée(s).`
                                : `⚠️ SAS Auto : Délai dépassé lors de la fermeture des plages du jour.`,
                            closedCount > 0 ? '#15803d' : '#b91c1c',
                            8000
                        );
                        return;
                    }

                    const modal = findVisibleModal();

                    if (phase === 'idle') {
                        const tableReady = Boolean(document.querySelector('table th, [role="columnheader"]'));
                        if (!tableReady) return;

                        const slots = findTodaySlotsOnSnpTable(targetISO);
                        if (slots.length === 0) {
                            // Attendre 3.2s au chargement initial pour laisser l'agenda charger ses créneaux AJAX
                            if (closedCount === 0 && (Date.now() - pageLoadAt) < 3200) return;
                            clearInterval(closeTimer);
                            GM_setValue('cs_sas_pending_action', '');
                            showSasBanner(
                                closedCount > 0
                                    ? `✅ ${closedCount} plage(s) SAS d'aujourd'hui fermée(s) avec succès !`
                                    : `ℹ️ Aucune plage SAS ouverte aujourd'hui (${formatDisplayDate(targetISO)}).`,
                                '#15803d',
                                8000
                            );
                            return;
                        }

                        const targetSlot = slots[0];
                        const sig = `${slots.length}:${(targetSlot.textContent || '').trim()}:${targetSlot.getAttribute('data-slot-id') || ''}`;
                        if (sig === lastSignature && sig !== hoverSlotSig && (Date.now() - phaseAt) < 1200) return;
                        lastSignature = sig;

                        if (sig !== hoverSlotSig) {
                            hoverSlotSig = sig;
                            hoverStartedAt = Date.now();
                        }

                        // Survoler la plage (.slotBox) pour faire apparaître .wrapper-slot-options et cibler directement la corbeille
                        try {
                            targetSlot.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                            targetSlot.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
                        } catch (e) {}

                        const directTrashIcon = targetSlot.querySelector('.wrapper-slot-options [data-cy="deletion-button"], .wrapper-slot-options i.sas-icon-trash, [data-cy="deletion-button"], i.sas-icon-trash');
                        const directTrashBtn = directTrashIcon ? (directTrashIcon.closest('button') || directTrashIcon) : null;
                        if (directTrashBtn) {
                            hoverSlotSig = '';
                            directTrashBtn.click();
                            phase = 'confirm_wait';
                            phaseAt = Date.now();
                            return;
                        }

                        // Laisser jusqu'à 800 ms au survol pour injecter .wrapper-slot-options avant de cliquer la plage
                        if (Date.now() - hoverStartedAt < 800) return;

                        hoverSlotSig = '';
                        targetSlot.click();
                        phase = 'modal_open';
                        phaseAt = Date.now();
                        return;
                    }

                    if (phase === 'modal_open') {
                        if (!modal) {
                            if (Date.now() - phaseAt > 3000) phase = 'idle';
                            return;
                        }

                        const editDate = modal.querySelector('#edit-date, input[name="date"]');
                        if (editDate && editDate.value && editDate.value !== targetISO) {
                            const cancelBtn = modal.querySelector('.btn-cancel, .js-btn-cancel, .ui-dialog-titlebar-close');
                            if (cancelBtn) cancelBtn.click();
                            clearInterval(closeTimer);
                            GM_setValue('cs_sas_pending_action', '');
                            showSasBanner(`⚠️ SAS Auto : Sécurité — la modale ouverte ciblait le ${editDate.value} au lieu du ${targetISO}.`, '#b91c1c', 8000);
                            return;
                        }

                        // 1. Priorité absolue : cliquer sur la petite poubelle en haut à droite dans la plage en question
                        const isTrashBtn = (el) => {
                            if (!el || el.offsetParent === null) return false;
                            if (el.classList.contains('btn-cancel') || el.classList.contains('js-btn-cancel') || el.classList.contains('ui-dialog-titlebar-close')) return false;
                            const attrs = [
                                el.getAttribute('data-cy') || '',
                                el.getAttribute('title') || '',
                                el.getAttribute('aria-label') || '',
                                el.className || '',
                                el.id || ''
                            ].join(' ').toLowerCase();
                            const txt = (el.textContent || '').trim().toLowerCase();
                            if (/\b(?:supprimer|retirer|effacer)\b/.test(txt) || /(?:delete|trash|poubelle|corbeille|suppr)/.test(attrs)) return true;
                            if (el.querySelector('i[class*="trash" i], i[class*="delete" i], svg[class*="trash" i], svg[data-icon*="trash" i], [class*="fa-trash" i], [class*="bi-trash" i], [class*="mdi-delete" i]')) return true;
                            return false;
                        };

                        const trashCandidates = Array.from(modal.querySelectorAll('button, a, [role="button"]')).filter(isTrashBtn);
                        let trashBtn = null;
                        if (trashCandidates.length > 0) {
                            // Privilégier la poubelle la plus en haut à droite de la plage
                            trashCandidates.sort((a, b) => {
                                const ra = a.getBoundingClientRect();
                                const rb = b.getBoundingClientRect();
                                if (Math.abs(ra.top - rb.top) > 12) return ra.top - rb.top;
                                return rb.right - ra.right;
                            });
                            trashBtn = trashCandidates[0];
                        }

                        if (trashBtn) {
                            trashBtn.click();
                            phase = 'confirm_wait';
                            phaseAt = Date.now();
                            return;
                        }

                        // 2. Repli : si c'est une récurrence hebdomadaire multi-jours sans poubelle, décocher uniquement le jour courant
                        const allDowIds = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
                        const checkedDows = allDowIds.filter((id) => {
                            const cb = modal.querySelector('#' + id);
                            return cb && cb.checked;
                        });
                        const todayDowCb = modal.querySelector('#' + dowCap);
                        if (todayDowCb && todayDowCb.checked && checkedDows.length > 1) {
                            todayDowCb.click();
                            const saveBtn = modal.querySelector('button[data-cy="save-button"], button.form-submit');
                            if (saveBtn) {
                                saveBtn.click();
                                closedCount++;
                                phase = 'idle';
                                phaseAt = Date.now();
                                return;
                            }
                        }

                        // 3. Repli : fermer la modale et programmer une indisponibilité sur la journée du jour
                        const cancelBtn = modal.querySelector('.btn-cancel, .js-btn-cancel, .ui-dialog-titlebar-close');
                        if (cancelBtn) cancelBtn.click();
                        phase = 'unavail_open';
                        phaseAt = Date.now();
                        return;
                    }

                    if (phase === 'confirm_wait') {
                        if (Date.now() - phaseAt < 350) return;

                        const allVisibleDialogs = Array.from(document.querySelectorAll('.ui-dialog, [role="dialog"], .modal.show, .modal.in'))
                            .filter((d) => d.offsetParent !== null && getComputedStyle(d).display !== 'none');

                        // S'assurer que l'option "Supprimer cette occurrence uniquement" est sélectionnée (déjà prévalidée sur SAS)
                        for (const dlg of allVisibleDialogs) {
                            const radios = Array.from(dlg.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
                            for (const r of radios) {
                                if (r.offsetParent === null) continue;
                                const lbl = (r.closest('label')?.textContent || dlg.querySelector(`label[for="${r.id}"]`)?.textContent || r.parentElement?.textContent || '').trim().toLowerCase();
                                if (/(?:cette occurrence|uniquement cette|ce créneau uniquement|cette disponibilité)/i.test(lbl)) {
                                    if (!r.checked) r.click();
                                    break;
                                }
                            }
                        }

                        const confirmButtons = allVisibleDialogs.flatMap((d) => Array.from(d.querySelectorAll('button, a, input[type="submit"], input[type="button"]')))
                            .filter((b) => b.offsetParent !== null && !b.classList.contains('btn-cancel') && !b.classList.contains('js-btn-cancel') && !b.classList.contains('ui-dialog-titlebar-close'));

                        // Priorité au bouton "Enregistrer" (après prévalidation de "Supprimer cette occurrence uniquement")
                        const saveBtn = confirmButtons.find((b) => {
                            const cy = (b.getAttribute('data-cy') || '').toLowerCase();
                            const t = (b.textContent || b.value || b.getAttribute('aria-label') || '').trim().toLowerCase();
                            return cy.includes('save') || b.classList.contains('form-submit') || /\benregistrer\b/.test(t);
                        });
                        const dayOnlyBtn = confirmButtons.find((b) => /(?:uniquement|cette occurrence|ce créneau|cette disponibilité|aujourd'hui)/i.test((b.textContent || '').trim()));
                        const genericConfirmBtn = confirmButtons.find((b) => /^(?:confirmer|oui|valider)$/i.test((b.textContent || b.value || '').trim()))
                            || (allVisibleDialogs.length > 1
                                ? Array.from(allVisibleDialogs[allVisibleDialogs.length - 1].querySelectorAll('button, a')).find((b) => b.offsetParent !== null && /\b(?:enregistrer|supprimer|confirmer|oui|valider)\b/i.test((b.textContent || '').trim()))
                                : null);

                        const targetActionBtn = saveBtn || dayOnlyBtn || genericConfirmBtn;
                        if (targetActionBtn) {
                            targetActionBtn.click();
                            closedCount++;
                            phase = 'idle';
                            phaseAt = Date.now();
                            return;
                        }

                        if (!modal || Date.now() - phaseAt > 1500) {
                            closedCount++;
                            phase = 'idle';
                            phaseAt = Date.now();
                        }
                        return;
                    }

                    if (phase === 'unavail_open') {
                        const unavailTrigger = document.querySelector('button[data-target="#modal-add-or-update-unavailabilities"], button.btn-secondary[data-toggle="modal"]');
                        const activeDialog = findVisibleModal();
                        const d1 = activeDialog ? activeDialog.querySelector('input[data-cy="start-time-date-picker"], #edit-date') : null;
                        const d2 = activeDialog ? activeDialog.querySelector('input[data-cy="end-time-date-picker"], #edit-date2') : null;
                        if (activeDialog && d1 && d2) {
                            setNativeInputValue(d1, targetISO);
                            setNativeInputValue(d2, targetISO);
                            const saveUnavail = activeDialog.querySelector('button[data-cy="save-button"], button.form-submit');
                            if (saveUnavail) {
                                saveUnavail.click();
                                clearInterval(closeTimer);
                                GM_setValue('cs_sas_pending_action', '');
                                showSasBanner(`✅ Journée du ${formatDisplayDate(targetISO)} marquée indisponible sur le SAS !`, '#15803d', 8000);
                            }
                            return;
                        }
                        if (unavailTrigger && Date.now() - phaseAt > 300) {
                            unavailTrigger.click();
                            phaseAt = Date.now();
                        }
                    }
                }, 450);
                return;
            }

            // MODE OUVERTURE / MISE À JOUR DU CRÉNEAU DU JOUR
            showSasBanner(`🩺 SAS Auto : Mise à jour du créneau du jour (${pending.from} - ${pending.to}, ${pending.nb_patients} patients)...`, '#0369a1');
            let modalOpened = false;
            let formFilled = false;
            let attempts = 0;

            const findTodaySlotEditTrigger = (targetDateISO) => {
                const slots = findTodaySlotsOnSnpTable(targetDateISO);
                if (slots.length > 0) {
                    return slots[0].querySelector('button, a, [data-target="#modal-add-or-update-dispo"]') || slots[0];
                }
                return null;
            };

            const snpTimer = setInterval(() => {
                attempts++;
                if (attempts > 50) {
                    clearInterval(snpTimer);
                    showSasBanner("⚠️ SAS Auto : Délai dépassé lors de la mise à jour du créneau SAS.", '#b91c1c', 8000);
                    return;
                }

                const modal = document.getElementById('modal-add-or-update-dispo');
                const dateInput = document.getElementById('edit-date');

                if (!modalOpened) {
                    const existingTrigger = findTodaySlotEditTrigger(pending.date);
                    const openBtn = existingTrigger || document.querySelector('#open-modal-add-or-update-dispo, button[data-target="#modal-add-or-update-dispo"]');
                    if (openBtn) {
                        if (existingTrigger) {
                            showSasBanner(`🩺 SAS Auto : Créneau du jour détecté, modification (${pending.from} - ${pending.to})...`, '#0369a1');
                        }
                        openBtn.click();
                        modalOpened = true;
                    }
                    return;
                }

                if (!formFilled && modal && dateInput && modal.offsetParent !== null) {
                    formFilled = true;
                    const fromInput = document.getElementById('from');
                    const toInput = document.getElementById('to');
                    const radioAll = document.getElementById('radio-visibility-all');
                    const radioNb = document.getElementById('radio-visibility-nb-patient');
                    const amountInput = document.getElementById('patient-amount-field');
                    const cbCabinet = document.getElementById('consultation_modality_physical');
                    const cbTele = document.getElementById('consultation_modality_teleconsultation');
                    const cbDomicile = document.getElementById('consultation_modality_home');

                    setNativeInputValue(dateInput, pending.date);
                    setNativeInputValue(fromInput, pending.from);
                    setNativeInputValue(toInput, pending.to);

                    const nb = Number(pending.nb_patients);
                    if (nb > 0 && radioNb) {
                        radioNb.click();
                        setTimeout(() => {
                            const amt = document.getElementById('patient-amount-field');
                            if (amt) setNativeInputValue(amt, String(nb));
                        }, 150);
                    } else if (radioAll) {
                        radioAll.click();
                    }

                    const mod = pending.modalites || {};
                    setCheckboxState(cbCabinet, mod.cabinet !== false);
                    setCheckboxState(cbTele, mod.teleconsultation === true);
                    setCheckboxState(cbDomicile, mod.domicile === true);

                    setTimeout(() => {
                        const saveBtn = modal.querySelector('button[data-cy="save-button"]');
                        if (saveBtn) {
                            clearInterval(snpTimer);
                            GM_setValue('cs_sas_pending_action', '');
                            saveBtn.click();
                            showSasBanner(`✅ Créneau SAS ouvert pour aujourd'hui (${pending.from} - ${pending.to}, ${nb > 0 ? nb + ' patients' : 'plage entière'}) !`, '#15803d', 8000);
                        } else {
                            clearInterval(snpTimer);
                            showSasBanner("⚠️ SAS Auto : Bouton Enregistrer introuvable dans la modale.", '#b91c1c', 8000);
                        }
                    }, 450);
                }
            }, 500);
        }
    }

    // =========================================================================
    // 6. INTERFACE GRAPHIQUE COMMUNE (Pastille, Pop-ups & Modale)
    // =========================================================================
    function injectStyles() {
        if (location.hostname.includes('caresquad.fr') || location.hostname.includes('heidihealth.com')) return;
        GM_addStyle(`
            /* Point de synchro minimaliste & déplaçable (mode fermé) */
            #cs-bridge-dot {
                position: fixed;
                width: 18px;
                height: 18px;
                border-radius: 50%;
                z-index: 9999999;
                cursor: grab;
                box-shadow: 0 0 0 2.5px rgba(255, 255, 255, 0.95), 0 3px 10px rgba(0, 0, 0, 0.35);
                transition: transform 0.15s ease, box-shadow 0.2s ease;
                user-select: none;
                touch-action: none;
            }
            #cs-bridge-dot:active {
                cursor: grabbing;
                transform: scale(1.15);
            }
            #cs-bridge-dot:hover {
                transform: scale(1.3);
                box-shadow: 0 0 0 3.5px rgba(255, 255, 255, 1), 0 5px 14px rgba(0, 0, 0, 0.45);
            }
            .cs-dot-semaine {
                background: #10b981;
                box-shadow: 0 0 0 2.5px #ffffff, 0 0 10px rgba(16, 185, 129, 0.75);
            }
            .cs-dot-garde {
                background: #3b82f6;
                box-shadow: 0 0 0 2.5px #ffffff, 0 0 10px rgba(59, 130, 246, 0.75);
            }
            .cs-dot-vacances {
                background: #f59e0b;
                box-shadow: 0 0 0 2.5px #ffffff, 0 0 10px rgba(245, 158, 11, 0.75);
            }

            /* Menu contextuel déployé */
            #cs-bridge-menu {
                position: fixed;
                z-index: 99999999;
                background: white;
                color: #1f2937;
                border-radius: 14px;
                padding: 12px;
                width: 290px;
                box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
                border: 1px solid #e5e7eb;
                display: none;
                flex-direction: column;
                gap: 6px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                animation: csFadeIn 0.2s ease-out;
            }
            #cs-bridge-menu.visible { display: flex; }
            .cs-menu-header {
                font-size: 13px;
                font-weight: 700;
                color: #0f172a;
                padding: 2px 6px 6px 6px;
                border-bottom: 1px solid #f1f5f9;
                margin-bottom: 4px;
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .cs-menu-title {
                font-size: 11px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #6b7280;
                font-weight: 700;
                padding: 2px 6px;
            }
            .cs-menu-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 10px;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
                transition: background 0.15s;
                font-weight: 500;
            }
            .cs-menu-item:hover { background: #f3f4f6; }
            .cs-menu-divider { height: 1px; background: #e5e7eb; margin: 4px 0; }

            /* Pop-up d'alerte temporelle */
            #cs-alert-popup {
                position: fixed;
                top: 25px;
                right: 25px;
                z-index: 99999999;
                width: 360px;
                background: white;
                border-radius: 16px;
                box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
                border: 2px solid #3b82f6;
                padding: 18px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                display: flex;
                flex-direction: column;
                gap: 12px;
                animation: csSlideDown 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            .cs-alert-header { display: flex; justify-content: space-between; align-items: center; }
            .cs-alert-title { font-size: 15px; font-weight: 700; color: #1e3a8a; margin: 0; }
            .cs-alert-close { cursor: pointer; color: #9ca3af; font-size: 18px; border: none; background: none; }
            .cs-alert-body { font-size: 13px; color: #374151; line-height: 1.4; }
            .cs-alert-select {
                width: 100%;
                padding: 8px 10px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 13px;
                outline: none;
                margin-top: 4px;
            }
            .cs-alert-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 6px; }
            .cs-btn-primary {
                background: #2563eb;
                color: white;
                border: none;
                padding: 8px 14px;
                border-radius: 8px;
                font-weight: 600;
                font-size: 13px;
                cursor: pointer;
            }
            .cs-btn-primary:hover { background: #1d4ed8; }
            .cs-btn-secondary {
                background: #f3f4f6;
                color: #4b5563;
                border: 1px solid #d1d5db;
                padding: 8px 12px;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
            }
            .cs-btn-secondary:hover { background: #e5e7eb; }

            /* Toast de notification */
            #cs-toast-notify {
                position: fixed;
                bottom: 70px;
                right: 20px;
                z-index: 999999999;
                background: #111827;
                color: white;
                padding: 12px 18px;
                border-radius: 10px;
                font-size: 13px;
                font-weight: 500;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                display: none;
                align-items: center;
                gap: 10px;
                animation: csFadeIn 0.2s;
            }

            /* Modale Configuration & Planning */
            #cs-config-modal {
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(4px);
                z-index: 999999999;
                display: none;
                justify-content: center;
                align-items: center;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #cs-config-modal.visible { display: flex; }
            .cs-modal-box {
                background: white;
                border-radius: 16px;
                width: 620px;
                max-width: 95vw;
                max-height: 85vh;
                display: flex;
                flex-direction: column;
                box-shadow: 0 20px 50px rgba(0,0,0,0.3);
                overflow: hidden;
            }
            .cs-modal-header {
                padding: 16px 20px;
                background: #f8fafc;
                border-bottom: 1px solid #e2e8f0;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .cs-modal-header h3 { margin: 0; font-size: 16px; color: #0f172a; }
            .cs-modal-body {
                padding: 20px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 16px;
                font-size: 13px;
            }
            .cs-form-group { display: flex; flex-direction: column; gap: 6px; }
            .cs-form-group label { font-weight: 600; color: #334155; }
            .cs-form-textarea {
                width: 100%;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 8px 10px;
                font-size: 12px;
                font-family: monospace;
                min-height: 120px;
                box-sizing: border-box;
            }
            .cs-modal-footer {
                padding: 14px 20px;
                border-top: 1px solid #e2e8f0;
                background: #f8fafc;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            @keyframes csSlideDown {
                from { opacity: 0; transform: translateY(-20px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes csFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
        `);
    }

    function showStatusToast(message, duration = 4000, isError = false) {
        let toast = document.getElementById('cs-toast-notify');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'cs-toast-notify';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.style.background = isError ? '#dc2626' : '#111827';
        toast.style.display = 'flex';

        setTimeout(() => {
            if (toast) toast.style.display = 'none';
        }, duration);
    }

    function positionMenu(dot, menu) {
        const rect = dot.getBoundingClientRect();
        const menuWidth = 290;
        const menuHeight = 240;

        let left = rect.left - menuWidth + 20;
        let top = rect.top - menuHeight - 10;

        // Si trop près du bord gauche
        if (left < 10) left = rect.right + 10;
        // Si trop près du haut
        if (top < 10) top = rect.bottom + 10;
        // Si dépasse à droite
        if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;
        // Si dépasse en bas
        if (top + menuHeight > window.innerHeight - 10) top = window.innerHeight - menuHeight - 10;

        menu.style.left = left + 'px';
        menu.style.top = top + 'px';
        menu.style.bottom = 'auto';
        menu.style.right = 'auto';
    }

    function renderUI() {
        if (location.hostname.includes('caresquad.fr') || location.hostname.includes('heidihealth.com')) return;
        injectStyles();

        // Pastille Samedi / CareSquad déportée vers l'icône de l'extension Chrome
        try {
            const oldDot = document.getElementById('cs-bridge-dot');
            if (oldDot) oldDot.remove();
            const oldMenu = document.getElementById('cs-bridge-menu');
            if (oldMenu) oldMenu.remove();
        } catch (e) {}

        // Conserver la modale de configuration pour l'édition éventuelle
        buildConfigModal();
    }

    function _unusedLegacyRenderDotUI() {
        const currentMode = GM_getValue("cs_current_mode", "semaine");
        const currentLabel = GM_getValue("cs_current_label", "Semaine");

        // 1. Point de synchro minimaliste (mode fermé)
        const dot = document.createElement('div');
        dot.id = 'cs-bridge-dot';
        dot.className = `cs-dot-${currentMode}`;
        dot.title = `CareSquad : ${currentLabel}\n(Clic pour ouvrir, glisser pour déplacer)`;

        // Position mémorisée ou bas-droite par défaut
        const savedPos = GM_getValue("cs_widget_pos", null);
        if (savedPos && typeof savedPos.top === 'number' && typeof savedPos.left === 'number') {
            dot.style.top = Math.max(5, Math.min(window.innerHeight - 25, savedPos.top)) + 'px';
            dot.style.left = Math.max(5, Math.min(window.innerWidth - 25, savedPos.left)) + 'px';
            dot.style.bottom = 'auto';
            dot.style.right = 'auto';
        } else {
            dot.style.bottom = '20px';
            dot.style.right = '20px';
            dot.style.top = 'auto';
            dot.style.left = 'auto';
        }

        document.body.appendChild(dot);

        // 2. Menu contextuel déployé
        const menu = document.createElement('div');
        menu.id = 'cs-bridge-menu';
        menu.innerHTML = `
            <div class="cs-menu-header">
                <span>🤖</span> <span>CareSquad : ${currentLabel}</span>
            </div>
            <div class="cs-menu-title">Changer de mode :</div>
            <div class="cs-menu-item" id="cs-menu-semaine">
                <span>🟢</span> <span>Semaine (Accueil standard)</span>
            </div>
            <div class="cs-menu-item" id="cs-menu-garde">
                <span>🌙</span> <span>Week-end (Urgences = 15, y compris samedi matin)</span>
            </div>
            <div class="cs-menu-item" id="cs-menu-vacances">
                <span>🟠</span> <span>Vacances (Message fermeture)</span>
            </div>
            <div class="cs-menu-divider"></div>
            <div class="cs-menu-item" id="cs-menu-sas">
                <span>🩺</span> <span>Ouvrir le SAS aujourd'hui</span>
            </div>
            <div class="cs-menu-divider"></div>
            <div class="cs-menu-item" id="cs-menu-config">
                <span>⚙️</span> <span>Planning & Paramètres</span>
            </div>
            <div class="cs-menu-item" id="cs-menu-refresh">
                <span>🔄</span> <span>Recharger config serveur</span>
            </div>
        `;
        document.body.appendChild(menu);

        // Logique de Drag & Drop avec distinction Drag vs Clic
        let isDragging = false;
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;
        let hasMoved = false;

        dot.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            isDragging = true;
            hasMoved = false;
            startX = e.clientX;
            startY = e.clientY;

            const rect = dot.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;

            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                hasMoved = true;
                menu.classList.remove('visible');
            }

            let newLeft = initialLeft + dx;
            let newTop = initialTop + dy;

            newLeft = Math.max(5, Math.min(newLeft, window.innerWidth - 25));
            newTop = Math.max(5, Math.min(newTop, window.innerHeight - 25));

            dot.style.left = newLeft + 'px';
            dot.style.top = newTop + 'px';
            dot.style.bottom = 'auto';
            dot.style.right = 'auto';
        });

        document.addEventListener('mouseup', () => {
            if (!isDragging) return;
            isDragging = false;
            if (hasMoved) {
                const rect = dot.getBoundingClientRect();
                GM_setValue("cs_widget_pos", { top: rect.top, left: rect.left });
            }
        });

        dot.addEventListener('click', (e) => {
            if (hasMoved) return; // Si l'utilisateur déplaçait le point, ne pas ouvrir le menu
            e.stopPropagation();
            const isVisible = menu.classList.contains('visible');
            if (isVisible) {
                menu.classList.remove('visible');
            } else {
                positionMenu(dot, menu);
                menu.classList.add('visible');
            }
        });

        document.addEventListener('click', (e) => {
            if (!menu.contains(e.target) && e.target !== dot) {
                menu.classList.remove('visible');
            }
        });

        // Clics menu
        document.getElementById('cs-menu-semaine').addEventListener('click', () => {
            menu.classList.remove('visible');
            triggerApplyMessage('semaine');
        });

        document.getElementById('cs-menu-garde').addEventListener('click', () => {
            menu.classList.remove('visible');
            triggerApplyMessage('weekend');
        });

        document.getElementById('cs-menu-vacances').addEventListener('click', () => {
            menu.classList.remove('visible');
            triggerApplyMessage('vacances');
        });

        document.getElementById('cs-menu-sas').addEventListener('click', () => {
            menu.classList.remove('visible');
            launchSasOpening(getSasConfig(getStoredConfig()));
        });

        document.getElementById('cs-menu-config').addEventListener('click', () => {
            menu.classList.remove('visible');
            showConfigModal();
        });

        document.getElementById('cs-menu-refresh').addEventListener('click', () => {
            menu.classList.remove('visible');
            syncConfigFromServer((cfg) => {
                showStatusToast("✅ Configuration rechargée avec succès !");
            });
        });

        // 3. Modale Configuration
        buildConfigModal();
    }

    // Pop-up pour choisir/valider le médecin de garde du prochain samedi
    function showGardeSelectionPopup(preselectedDoctor = null) {
        const cfg = getStoredConfig();
        const now = new Date();
        const satISO = getNextSaturdayISO(now);
        const satDisplay = formatDisplayDate(satISO);

        // Si aucun médecin n'est passé en paramètre, on le cherche automatiquement dans le planning
        let detectedDoctor = preselectedDoctor || (cfg.gardes_samedi && cfg.gardes_samedi[satISO]) || null;

        // Si le praticien n'est pas dans la liste des confrères, on l'ajoute temporairement pour le select
        const allDocs = [...cfg.confreres];
        if (detectedDoctor && !allDocs.some(d => d.toLowerCase().includes(detectedDoctor.toLowerCase().replace('dr ', '')))) {
            allDocs.unshift(detectedDoctor);
        }

        const popup = document.createElement('div');
        popup.id = 'cs-alert-popup';
        popup.innerHTML = `
            <div class="cs-alert-header">
                <h4 class="cs-alert-title">🏥 Permanence Samedi ${satDisplay}</h4>
                <button class="cs-alert-close" id="cs-popup-close">✕</button>
            </div>
            <div class="cs-alert-body">
                <div id="cs-garde-detection-info" style="margin-bottom: 10px; font-size: 13px; line-height: 1.4;">
                    ${detectedDoctor 
                        ? `<span style="color: #059669; font-weight: 600;">🎯 Détecté dans le planning : <u>${detectedDoctor}</u></span>` 
                        : `<span style="color: #d97706; font-weight: 500;">⏳ Aucun médecin pré-enregistré pour le ${satDisplay}.</span>`}
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label style="font-size: 12px; font-weight: 600; color: #4b5563;">Médecin assurant l'astreinte :</label>
                    <button id="cs-btn-scrape-msp" style="background: none; border: none; color: #2563eb; font-size: 11px; cursor: pointer; text-decoration: underline; padding: 0;">
                        🔄 Vérifier sur le site MSP
                    </button>
                </div>
                <select class="cs-alert-select" id="cs-select-doctor">
                    ${allDocs.map(doc => `<option value="${doc}" ${doc === detectedDoctor ? 'selected' : ''}>${doc}</option>`).join('')}
                    <option value="autre">Autre remplaçant (saisie libre)...</option>
                </select>
                <input type="text" id="cs-input-custom-doctor" placeholder="Nom du remplaçant (ex: Dr Dupuis)" class="cs-alert-select" style="display:none; margin-top:6px;" />
            </div>
            <div class="cs-alert-actions">
                <button class="cs-btn-secondary" id="cs-popup-cancel">Annuler</button>
                <button class="cs-btn-primary" id="cs-popup-validate">Appliquer sur CareSquad</button>
            </div>
        `;
        document.body.appendChild(popup);

        const select = popup.querySelector('#cs-select-doctor');
        const customInput = popup.querySelector('#cs-input-custom-doctor');
        const infoDiv = popup.querySelector('#cs-garde-detection-info');
        const btnScrape = popup.querySelector('#cs-btn-scrape-msp');

        select.addEventListener('change', () => {
            customInput.style.display = (select.value === 'autre') ? 'block' : 'none';
        });

        popup.querySelector('#cs-popup-close').addEventListener('click', () => popup.remove());
        popup.querySelector('#cs-popup-cancel').addEventListener('click', () => popup.remove());

        // Bouton de vérification en direct sur maisondesante-polliat.fr
        btnScrape.addEventListener('click', () => {
            btnScrape.textContent = "⏳ Recherche en cours...";
            btnScrape.disabled = true;

            fetchMspSaturdayPlanning((mspResults) => {
                btnScrape.textContent = "🔄 Vérifier sur le site MSP";
                btnScrape.disabled = false;

                if (mspResults && mspResults[satISO]) {
                    const foundDoc = mspResults[satISO];
                    infoDiv.innerHTML = `<span style="color: #059669; font-weight: 600;">✅ Trouvé en direct sur le site MSP : <u>${foundDoc}</u></span>`;
                    
                    // Sélectionner dans le menu déroulant
                    let exists = false;
                    for (let opt of select.options) {
                        if (opt.value.toLowerCase().includes(foundDoc.toLowerCase().replace('dr ', ''))) {
                            opt.selected = true;
                            exists = true;
                            break;
                        }
                    }
                    if (!exists) {
                        const newOpt = new Option(foundDoc, foundDoc, true, true);
                        select.add(newOpt, 0);
                    }
                    showStatusToast(`🎯 Médecin détecté pour le ${satDisplay} : ${foundDoc}`);
                } else {
                    infoDiv.innerHTML = `<span style="color: #dc2626;">❌ Date non trouvée dans le tableau publié sur maisondesante-polliat.fr</span>`;
                }
            });
        });

        // Si le médecin n'était pas trouvé dans le JSON au départ, on lance la recherche automatiquement en tâche de fond !
        if (!detectedDoctor) {
            btnScrape.click();
        }

        popup.querySelector('#cs-popup-validate').addEventListener('click', () => {
            const chosenDoctor = (select.value === 'autre') ? (customInput.value.trim() || 'Dr [NOM]') : select.value;
            popup.remove();
            triggerApplyMessage('garde', { medecin: chosenDoctor });
        });
    }

    // Pop-up matinale SAS ("Est-ce qu'on ouvre au SAS ?")
    function checkAndShowSasMorningAlert(cfg) {
        if (location.hostname.includes('caresquad.fr') || location.hostname.includes('heidihealth.com') || location.hostname.includes('sas.sante.fr') || location.hostname.includes('seconnecter.sante.fr')) return;
        if (document.getElementById('cs-alert-popup')) return;

        const sasCfg = getSasConfig(cfg);
        if (!sasCfg.actif) return;

        const now = new Date();
        const todayISO = formatDateISO(now);

        // Ne pas afficher les jours de fermeture (week-end, férié, pont) ni pendant les vacances du Dr [NOM]
        if (isJourFermetureWeekendOuFerie(now)) return;
        if (cfg.vacances && Array.isArray(cfg.vacances)) {
            const enVacances = cfg.vacances.some(v => v.debut && v.fin && todayISO >= v.debut && todayISO <= v.fin);
            if (enVacances) return;
        }

        // Fenêtre horaire : matin (08:00) puis second rappel (12:10) jusqu'à heure_fin (17:00)
        const slot = getSasAlertSlot(sasCfg, now);
        if (!slot.inWindow) return;

        // Déjà répondu sur ce créneau aujourd'hui ("Non" ou "Ouvrir au SAS")
        if (GM_getValue(slot.dismissKey, '') === todayISO) return;

        // Snooze ("Plus tard" = 30 min)
        const snoozeUntil = Number(GM_getValue(slot.snoozeKey, 0));
        if (Date.now() < snoozeUntil) return;

        const popup = document.createElement('div');
        popup.id = 'cs-alert-popup';
        const modList = [];
        if (sasCfg.modalites.cabinet !== false) modList.push('Cabinet');
        if (sasCfg.modalites.teleconsultation) modList.push('Téléconsultation');
        if (sasCfg.modalites.domicile) modList.push('Domicile');
        const nbText = sasCfg.nb_patients > 0 ? `${sasCfg.nb_patients} patients` : 'Plage entière';
        const titrePopup = slot.isMidi
            ? `🩺 Ouverture au SAS ? (${sasCfg.heure_alerte_midi.replace(':', 'h')})`
            : '🩺 Ouverture au SAS ?';

        popup.innerHTML = `
            <div class="cs-alert-header">
                <h4 class="cs-alert-title">${titrePopup}</h4>
                <button class="cs-alert-close" id="cs-sas-dismiss-x" title="Non pour ce créneau">✕</button>
            </div>
            <div class="cs-alert-body">
                <div><strong>Est-ce qu'on ouvre au SAS aujourd'hui ?</strong></div>
                <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:8px; align-items:center; font-size:12px; color:#334155;">
                    <label>De <input type="time" id="cs-sas-from" value="${sasCfg.heure_debut}" style="padding:2px 4px; border:1px solid #cbd5e1; border-radius:4px; font-size:12px;"></label>
                    <label>À <input type="time" id="cs-sas-to" value="${sasCfg.heure_fin}" style="padding:2px 4px; border:1px solid #cbd5e1; border-radius:4px; font-size:12px;"></label>
                    <label>Patients <input type="number" id="cs-sas-nb" min="0" max="99" value="${sasCfg.nb_patients}" style="width:54px; padding:2px 4px; border:1px solid #cbd5e1; border-radius:4px; font-size:12px;" title="0 = plage entière"></label>
                </div>
                <div style="margin-top:6px; display:flex; gap:10px; font-size:11.5px; color:#475569;">
                    <label style="cursor:pointer;"><input type="checkbox" id="cs-sas-cab" ${sasCfg.modalites.cabinet !== false ? 'checked' : ''}> Cabinet</label>
                    <label style="cursor:pointer;"><input type="checkbox" id="cs-sas-tele" ${sasCfg.modalites.teleconsultation ? 'checked' : ''}> Téléconsult</label>
                    <label style="cursor:pointer;"><input type="checkbox" id="cs-sas-dom" ${sasCfg.modalites.domicile ? 'checked' : ''}> Domicile</label>
                </div>
                <div style="margin-top:8px;">
                    <a href="${SAS_DASHBOARD_URL}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration:underline; font-weight:600; font-size:12px;">
                        🔗 Accéder au service SAS (${SAS_DASHBOARD_URL})
                    </a>
                </div>
            </div>
            <div class="cs-alert-actions">
                <button class="cs-btn-secondary" id="cs-sas-dismiss" title="Ouvrir le SAS et fermer/supprimer les créneaux d'aujourd'hui">Non (Fermer plages du jour)</button>
                <button class="cs-btn-secondary" id="cs-sas-later">Plus tard</button>
                <button class="cs-btn-primary" style="background:#0284c7;" id="cs-sas-confirm">Oui, ouvrir au SAS</button>
            </div>
        `;
        document.body.appendChild(popup);

        const dismissToday = () => {
            GM_setValue(slot.dismissKey, todayISO);
            popup.remove();
        };
        popup.querySelector('#cs-sas-dismiss-x').addEventListener('click', dismissToday);
        popup.querySelector('#cs-sas-dismiss').addEventListener('click', () => {
            popup.remove();
            launchSasClosingToday();
        });
        popup.querySelector('#cs-sas-later').addEventListener('click', () => {
            GM_setValue(slot.snoozeKey, Date.now() + 30 * 60 * 1000);
            popup.remove();
        });
        popup.querySelector('#cs-sas-confirm').addEventListener('click', () => {
            const updatedSasCfg = {
                ...sasCfg,
                heure_debut: popup.querySelector('#cs-sas-from').value || sasCfg.heure_debut,
                heure_fin: popup.querySelector('#cs-sas-to').value || sasCfg.heure_fin,
                nb_patients: Math.max(0, parseInt(popup.querySelector('#cs-sas-nb').value || '0', 10) || 0),
                modalites: {
                    cabinet: popup.querySelector('#cs-sas-cab').checked,
                    teleconsultation: popup.querySelector('#cs-sas-tele').checked,
                    domicile: popup.querySelector('#cs-sas-dom').checked
                }
            };
            const latestCfg = getStoredConfig();
            latestCfg.sas = updatedSasCfg;
            saveStoredConfig(latestCfg);
            GM_setValue(slot.dismissKey, formatDateISO(new Date()));
            popup.remove();
            showStatusToast('✅ SAS confirmé : rien à faire, les plages sont ouvertes par défaut.', 4000);
        });
    }

    // Pop-up "As-tu fait... ?" temporelle (Week-end, Vacances, Reprise) sur toutes les pages
    function checkAndShowTemporalAlert() {
        if (location.hostname.includes('sas.sante.fr') || location.hostname.includes('seconnecter.sante.fr')) return;
        if (location.hostname.includes('caresquad.fr') && (location.hash.includes('cs_bascule=') || sessionStorage.getItem('cs_bascule_running'))) return;
        const cfg = getStoredConfig();
        const trigger = evaluateTemporalStatus(cfg);
        if (!trigger) {
            checkAndShowSasMorningAlert(cfg);
            return;
        }

        const snoozeUntil = Number(GM_getValue('cs_temporal_snooze_until', 0));
        if (Date.now() < snoozeUntil) return;
        if (document.getElementById('cs-alert-popup')) return;

        const todayISO = formatDateISO(new Date());
        let title = '📅 Bascule CareSquad';
        let question = 'As-tu effectué la bascule du message CareSquad ?';
        let dismissKey = `reprise_${todayISO}`;
        let actionLabel = '▶ Déclencher';
        let actionColor = '#0284c7';
        let applyFn = () => triggerApplyMessage('semaine');

        if (trigger.type === 'trigger_weekend' || trigger.type === 'trigger_garde_samedi') {
            title = '🌙 Message Week-end CareSquad';
            question = 'As-tu activé le message Week-end CareSquad ?';
            dismissKey = `weekend_${trigger.dateSamedi}`;
            actionLabel = '▶ Activer Week-end';
            applyFn = () => triggerApplyMessage('weekend');
        } else if (trigger.type === 'trigger_vacances') {
            title = '🏖️ Message Vacances CareSquad';
            question = 'As-tu activé le message Vacances CareSquad ?';
            dismissKey = `vacances_${trigger.vacance.debut}`;
            actionLabel = '▶ Activer Congés';
            actionColor = '#d97706';
            applyFn = () => triggerApplyMessage('vacances', { vacance: trigger.vacance });
        } else if (trigger.type === 'trigger_reprise_lundi' || trigger.type === 'trigger_reprise_vacances') {
            title = '☀️ Message Semaine CareSquad';
            question = 'As-tu rétabli le message Semaine CareSquad ?';
            dismissKey = (trigger.type === 'trigger_reprise_lundi') ? `reprise_lundi_${todayISO}` : `reprise_${todayISO}`;
            actionLabel = '▶ Rétablir Semaine';
            actionColor = '#10b981';
            applyFn = () => triggerApplyMessage('semaine');
        }

        if (GM_getValue('cs_dismissed_alert', '') === dismissKey) return;

        const popup = document.createElement('div');
        popup.id = 'cs-alert-popup';
        popup.innerHTML = `
            <div class="cs-alert-header">
                <h4 class="cs-alert-title">${title}</h4>
                <button class="cs-alert-close" id="cs-alert-dismiss-x" title="Valider comme fait">✕</button>
            </div>
            <div class="cs-alert-body">
                <div style="font-weight:700; margin-bottom:4px;">${question}</div>
                <div style="font-size:12px; color:#475569;">${trigger.message || ''}</div>
            </div>
            <div class="cs-alert-actions">
                <button class="cs-btn-secondary" id="cs-alert-later">⏰ 15 min</button>
                <button class="cs-btn-secondary" id="cs-alert-dismiss">✓ Fait</button>
                <button class="cs-btn-primary" style="background:${actionColor};" id="cs-alert-confirm">${actionLabel}</button>
            </div>
        `;
        document.body.appendChild(popup);

        const markDoneAndClose = () => {
            GM_setValue('cs_dismissed_alert', dismissKey);
            popup.remove();
        };
        popup.querySelector('#cs-alert-dismiss-x').addEventListener('click', markDoneAndClose);
        popup.querySelector('#cs-alert-dismiss').addEventListener('click', markDoneAndClose);
        popup.querySelector('#cs-alert-later').addEventListener('click', () => {
            GM_setValue('cs_temporal_snooze_until', Date.now() + 15 * 60 * 1000);
            popup.remove();
        });
        popup.querySelector('#cs-alert-confirm').addEventListener('click', () => {
            GM_setValue('cs_dismissed_alert', dismissKey);
            popup.remove();
            applyFn();
        });
    }

    // Modale complète de réglage du planning JSON
    function buildConfigModal() {
        const modal = document.createElement('div');
        modal.id = 'cs-config-modal';
        modal.innerHTML = `
            <div class="cs-modal-box">
                <div class="cs-modal-header">
                    <h3>⚙️ Planning CareSquad & Modèles de Messages</h3>
                    <button style="border:none;background:none;font-size:18px;cursor:pointer;" id="cs-modal-close">✕</button>
                </div>
                <div class="cs-modal-body">
                    <p style="margin:0; color:#64748b;">
                        Ce fichier JSON définit les confrères, le calendrier des samedis, les vacances et les templates de messages.
                        Vous pouvez l'éditer ci-dessous et enregistrer.
                    </p>
                    <div class="cs-form-group">
                        <label>Configuration JSON :</label>
                        <textarea class="cs-form-textarea" id="cs-json-editor" style="height: 280px;"></textarea>
                    </div>
                </div>
                <div class="cs-modal-footer">
                    <button class="cs-btn-secondary" id="cs-modal-reset">Réinitialiser serveur</button>
                    <div style="display:flex; gap:8px;">
                        <button class="cs-btn-secondary" id="cs-modal-cancel">Fermer</button>
                        <button class="cs-btn-primary" id="cs-modal-save">Enregistrer</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('#cs-modal-close').addEventListener('click', () => modal.classList.remove('visible'));
        modal.querySelector('#cs-modal-cancel').addEventListener('click', () => modal.classList.remove('visible'));

        modal.querySelector('#cs-modal-save').addEventListener('click', () => {
            const editor = modal.querySelector('#cs-json-editor');
            try {
                const parsed = JSON.parse(editor.value);
                saveStoredConfig(parsed);
                modal.classList.remove('visible');
                showStatusToast("✅ Planning et messages enregistrés en mémoire locale !");
            } catch (err) {
                alert("Erreur de syntaxe JSON :\n" + err.message);
            }
        });

        modal.querySelector('#cs-modal-reset').addEventListener('click', () => {
            syncConfigFromServer((cfg) => {
                modal.querySelector('#cs-json-editor').value = JSON.stringify(cfg, null, 2);
                showStatusToast("🔄 Configuration rechargée depuis le serveur !");
            });
        });
    }

    function showConfigModal() {
        const modal = document.getElementById('cs-config-modal');
        if (!modal) return;
        const cfg = getStoredConfig();
        modal.querySelector('#cs-json-editor').value = JSON.stringify(cfg, null, 2);
        modal.classList.add('visible');
    }

    // =========================================================================
    // 7. INITIALISATION DU SCRIPT
    // =========================================================================
    function init() {
        // Synchronisation silencieuse du planning depuis le serveur local
        syncConfigFromServer();

        // Si nous sommes sur CareSquad dans la page des réglages de l'agent
        if (location.href.includes('caresquad.fr/settings/agent')) {
            runCareSquadAutomation();
        }

        // Si nous sommes dans une iframe (ex: widgets ou dialogues WEDA), on ne dessine pas l'UI
        if (window.self !== window.top) return;

        // Automatisation SAS (dashboard / édition disponibilités / attente connexion e-CPS)
        const isSas = location.hostname.includes('sas.sante.fr') || location.hostname.includes('seconnecter.sante.fr');
        if (isSas) {
            runSasAutomation();
            return;
        }

        // 🛑 DEMANDE UTILISATEUR : Le widget de gestion des samedis / vacances ne doit PLUS DU TOUT apparaître sur CareSquad ni sur Heidi
        const isCaresquad = location.hostname.includes('caresquad.fr');
        const isHeidi = location.hostname.includes('heidihealth.com');
        if (isCaresquad || isHeidi) {
            try {
                const oldDot = document.getElementById('cs-bridge-dot');
                if (oldDot) oldDot.remove();
                const oldMenu = document.getElementById('cs-bridge-menu');
                if (oldMenu) oldMenu.remove();
                const oldPopup = document.getElementById('cs-alert-popup');
                if (oldPopup) oldPopup.remove();
            } catch(e) {}
            return;
        }

        // Rendu de l'UI (sur WEDA / Idomed)
        if (document.body) {
            renderUI();
            checkAndShowTemporalAlert();
        } else {
            window.addEventListener('DOMContentLoaded', () => {
                renderUI();
                checkAndShowTemporalAlert();
            });
        }
        // Vérification périodique toutes les 60s pour bascule à l'heure exacte (18h30 / 08h00)
        setInterval(checkAndShowTemporalAlert, 60000);
    }

    init();

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module CareSquad_Bascule_Astreinte_Conges :', err);
    }
})();

/* ============================================================================
 * MODULE : Pont_WEDA_x_Idomed (Pont_WEDA_x_Idomed.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Pont_WEDA_x_Idomed')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["weda.fr", "idomed.fr"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = ["popup", "drawchartform.aspx", "binarydata.aspx", "popupviewbinary", "popupevenement"];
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
// @name         Pont WEDA x Idomed
// @namespace    http://tampermonkey.net/
// @version      1.8.1
// @description  Lien direct WEDA <-> Idomed bidirectionnel : envoi des consignes et fiches patients vers Idomed, et détection réciproque 'Concernant identité' dans Idomed avec bouton pour ouvrir le dossier WEDA
// @match        https://secure.weda.fr/*
// @match        https://*.weda.fr/*
// @match        https://web.idomed.fr/*
// @match        https://*.idomed.fr/*
// @exclude      https://secure.weda.fr/*PopUp*
// @exclude      https://secure.weda.fr/*Popup*
// @exclude      https://*.weda.fr/*PopUp*
// @exclude      https://*.weda.fr/*Popup*
// @exclude      https://secure.weda.fr/FolderMedical/DrawChartForm.aspx*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @grant        GM_openInTab
// @run-at       document-idle
// @noframes
// @updateURL    http://localhost:8000/Pont_WEDA_x_Idomed.user.js
// @downloadURL  http://localhost:8000/Pont_WEDA_x_Idomed.user.js
// ==/UserScript==

(function() {
    'use strict';

    const SCRIPT_VERSION = '1.8.1';
    const IDOMED_SESSION_KEY = 'TM_WEDA_IDOMED_TAB_MSG';
    const IDOMED_GM_KEY = 'IDOMED_PENDING_MSG';
    const IDOMED_CONVERSATION_URL = 'https://web.idomed.fr/threads/Xx9pBZ8hLqWvbFC41WwSpbxsNG3vIozF7hn9BxD2PQYnefq1HYj32Q';
    const WEDA_FIND_PATIENT_URL = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx';
    const WEDA_TAB_JOB_KEY = 'TM_WEDA_IDOMED_JOB_TAB';

    function isWeda() {
        return location.hostname.includes('weda.fr');
    }

    function isIdomed() {
        return location.hostname.includes('idomed.fr');
    }

    // =========================================================================
    // UTILITAIRES D'IDENTITÉ ET NORMALISATION (PARTAGÉS)
    // =========================================================================

    function cleanPersonName(text) {
        if (!text) return '';
        return text
            .replace(/[–—_]+/g, '-')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function getTokensIdentite(str) {
        if (!str || typeof str !== 'string') return [];
        return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, ' ')
            .split(/\s+/)
            .filter(t => t.length >= 2);
    }

    function estIdentiteCompatible(identite1, identite2) {
        const tokens1 = getTokensIdentite(identite1);
        const tokens2 = getTokensIdentite(identite2);
        if (tokens1.length === 0 || tokens2.length === 0) return false;
        const matches1Dans2 = tokens1.filter(t => tokens2.some(t2 => t2.includes(t) || t.includes(t2)));
        const matches2Dans1 = tokens2.filter(t => tokens1.some(t1 => t1.includes(t) || t.includes(t1)));
        return (matches1Dans2.length >= 2 && matches2Dans1.length >= 2) ||
               (tokens1.length === 1 && matches1Dans2.length === 1) ||
               (tokens2.length === 1 && matches2Dans1.length === 1) ||
               (matches1Dans2.length >= 1 && tokens1[0] === tokens2[0]);
    }

    function formatPatientNameForWeda(rawName) {
        if (!rawName) return '';
        let name = cleanPersonName(rawName);
        name = name.replace(/^(?:M\.|Mr|Mme|Madame|Monsieur|Mlle|Dr|Docteur)\s+/i, '').trim();
        if (!name) return '';

        const parts = name.split(/\s+/).filter(Boolean);
        if (parts.length <= 1) return name;

        const isUpper = t => {
            const c = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '');
            return c.length >= 2 && c === c.toUpperCase();
        };

        // Si le 1er mot est déjà en majuscules (ex: "DUPONT Jean"), l'ordre NOM Prénom est déjà respecté
        if (isUpper(parts[0]) && !parts.every(isUpper)) return name;

        // Si le nom contient un ou plusieurs tokens en majuscules plus loin (ex: "Jean DUPONT"),
        // on remet le NOM en tête pour la recherche WEDA
        const upperIndices = [];
        for (let i = 0; i < parts.length; i++) {
            if (isUpper(parts[i])) {
                upperIndices.push(i);
            }
        }

        if (upperIndices.length > 0 && upperIndices.length < parts.length) {
            const surnames = upperIndices.map(i => parts[i]);
            const firstnames = parts.filter((_, i) => !upperIndices.includes(i));
            return `${surnames.join(' ')} ${firstnames.join(' ')}`;
        }

        // Dans tous les autres cas (ex: "Dupont Jean" ou "DUPONT JEAN"),
        // conserver strictement l'ordre d'origine d'Idomed (NOM Prénom)
        return name;
    }

    // =========================================================================
    // CÔTÉ WEDA : EXTRACTION ET TRANSMISSION VERS IDOMED
    // =========================================================================

    function getWedaPatientName() {
        const nomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"]');
        const prenomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom, span[id*="LabelPatientPrenom"]');
        
        if (nomEl || prenomEl) {
            const nom = nomEl ? nomEl.textContent.trim() : '';
            const prenom = prenomEl ? prenomEl.textContent.trim() : '';
            // STRICT ORDRE NOM PRENOM pour cohérence Idomed et recherche WEDA
            return [nom, prenom].filter(Boolean).join(' ').trim();
        }
        return '';
    }

    function extractConsigneText(headerEl) {
        // 1. Si du texte est explicitement sélectionné par l'utilisateur à l'écran
        const userSelection = window.getSelection() ? window.getSelection().toString().trim() : '';
        if (userSelection.length > 5) {
            return userSelection;
        }

        // 2. Recherche dans le frère direct .stx
        if (headerEl.nextElementSibling && headerEl.nextElementSibling.classList.contains('stx')) {
            const t = (headerEl.nextElementSibling.innerText || headerEl.nextElementSibling.textContent || '').trim();
            if (t) return t.replace(/^\s*[\r\n]/gm, '\n');
        }

        // 3. Recherche de .stx dans le parent direct ou le conteneur englobant
        const parentContainer = headerEl.closest('table, tbody, tr, .sstParent, .ZoneConsultation, .DocumentWrapper, div');
        if (parentContainer) {
            const stxEl = parentContainer.querySelector('.stx, .sst2, textarea, [contenteditable="true"]');
            if (stxEl && stxEl !== headerEl) {
                const t = (stxEl.value || stxEl.innerText || stxEl.textContent || '').trim();
                if (t) return t.replace(/^\s*[\r\n]/gm, '\n');
            }
        }

        // 4. Recherche séquentielle des éléments suivants jusqu'au prochain titre
        let next = headerEl.nextElementSibling;
        while (next && !next.classList.contains('sst') && !next.querySelector('.document-title')) {
            if (next.classList.contains('stx') || next.querySelector('.stx')) {
                const target = next.classList.contains('stx') ? next : next.querySelector('.stx');
                const t = (target.innerText || target.textContent || '').trim();
                if (t) return t.replace(/^\s*[\r\n]/gm, '\n');
            }
            next = next.nextElementSibling;
        }

        return "Consigne vide (formulaire détecté sans contenu textuel).";
    }

    function transmitIdomedMessage(message) {
        const msgId = 'msg_' + Date.now();

        // 1. Stockage GM multi-domaines
        try {
            if (typeof GM_setValue === 'function') {
                GM_setValue(IDOMED_GM_KEY, {
                    id: msgId,
                    message: message,
                    timestamp: Date.now()
                });
            }
        } catch (e) {}

        // 2. Passage résilient par Paramètre de Recherche ET Fragment de hash
        const encoded = encodeURIComponent(message);
        const targetUrl = `${IDOMED_CONVERSATION_URL}?idomed_msg=${encoded}#idomed_msg=${encoded}`;
        
        console.log("[Pont WEDA x Idomed] Ouverture de la conversation avec consigne :", message);
        window.open(targetUrl, '_blank');
    }

    function injectInlineButton() {
        const candidates = document.querySelectorAll('.document-title, .sst, span[id*="LabelTitreDoc"], .img16Formulaire');
        
        for (let cand of candidates) {
            let titleEl = cand.classList.contains('document-title') ? cand : cand.closest('.sst, .document-title') || cand;
            const textContent = titleEl.textContent || '';
            const hasFormIcon = titleEl.querySelector('.img16Formulaire') !== null || cand.classList.contains('img16Formulaire');

            if (textContent.includes('Formulaire') || textContent.includes('Consigne') || textContent.includes('Tâche') || hasFormIcon) {
                const headerEl = titleEl.closest('.sst') || titleEl;
                
                if (headerEl && !headerEl.querySelector('.btn-idomed-inline')) {
                    const btnContainer = document.createElement('span');
                    btnContainer.style.cssText = 'display: inline-flex; gap: 6px; margin-left: 10px; vertical-align: middle;';

                    // --- BOUTON IDOMED ---
                    const inlineBtn = document.createElement('button');
                    inlineBtn.className = 'btn-idomed-inline';
                    inlineBtn.type = 'button';
                    inlineBtn.innerHTML = '📱 Idomed (Envoyer)';
                    inlineBtn.style.cssText = `color: #ffffff !important; padding: 0 8px; height: 22px; line-height: 22px; border-radius: 4px; font-weight: 600; cursor: pointer; font-size: 11px; box-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: all 0.15s ease-in-out; font-family: system-ui, -apple-system, sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(0,0,0,0.1); vertical-align: middle; white-space: nowrap; text-decoration: none !important; background: #348E72;`;
                    inlineBtn.onmouseover = () => { inlineBtn.style.filter = 'brightness(1.15)'; };
                    inlineBtn.onmouseout = () => { inlineBtn.style.filter = 'brightness(1)'; };
                    inlineBtn.title = "Envoyer la consigne sur Idomed";
                    
                    // --- BOUTON CARESQUAD ---
                    const csBtn = document.createElement('button');
                    csBtn.className = 'btn-caresquad-inline';
                    csBtn.type = 'button';
                    csBtn.innerHTML = '📅 Caresquad (Planif)';
                    csBtn.style.cssText = `color: #ffffff !important; padding: 0 8px; height: 22px; line-height: 22px; border-radius: 4px; font-weight: 600; cursor: pointer; font-size: 11px; box-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: all 0.15s ease-in-out; font-family: system-ui, -apple-system, sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(0,0,0,0.1); vertical-align: middle; white-space: nowrap; text-decoration: none !important; background: #3A7BD5;`;
                    csBtn.onmouseover = () => { csBtn.style.filter = 'brightness(1.15)'; };
                    csBtn.onmouseout = () => { csBtn.style.filter = 'brightness(1)'; };
                    csBtn.title = "Envoyer la consigne dans le Planificateur Caresquad";
                    
                    inlineBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        const patientName = getWedaPatientName() || "Patient(e)";
                        const consignes = extractConsigneText(headerEl);
                        const message = `Concernant ${patientName} :\n${consignes}`;
                        
                        transmitIdomedMessage(message);
                    });
                    
                    csBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        const patientName = getWedaPatientName() || "Patient(e)";
                        const consignes = extractConsigneText(headerEl);
                        const text = `${patientName}\n${consignes}`;
                        
                        const targetUrl = 'https://app.caresquad.fr/chat?cs_consigne=' + encodeURIComponent(text);
                        window.open(targetUrl, '_blank');
                    });
                    
                    btnContainer.appendChild(inlineBtn);
                    btnContainer.appendChild(csBtn);
                    titleEl.appendChild(btnContainer);
                }
            }
        }
    }

    function injectIdentityButton() {
        const nomEl = document.querySelector('#ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, span[id*="LabelPatientNom"]');
        if (!nomEl || !nomEl.parentElement) return;

        const capsule = (typeof window.getOrCreateWedaPatientCapsule === 'function')
            ? window.getOrCreateWedaPatientCapsule(document)
            : null;

        let btnName = document.getElementById('weda-idomed-identity-btn');
        if (btnName && btnName.isConnected && (!capsule || btnName.closest('#weda-capsule-primary'))) return;

        if (!btnName) {
            btnName = document.createElement('button');
            btnName.id = 'weda-idomed-identity-btn';
            btnName.type = 'button';
            btnName.title = "Ouvrir Idomed avec le nom du patient";
            btnName.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const patientName = getWedaPatientName() || "Patient(e)";
                const message = `Concernant ${patientName} : \n`;
                transmitIdomedMessage(message);
            });
        }

        if (capsule) {
            btnName.innerHTML = '📱';
            btnName.style.cssText = 'background: #348E72 !important;';
            capsule.insertPrimary(btnName, 2);
        } else if (!btnName.isConnected) {
            btnName.innerHTML = '📱 Idomed';
            btnName.style.cssText = `margin-left: 6px; color: #ffffff !important; padding: 0 7px; height: 20px; line-height: 20px; border-radius: 4px; font-weight: 600; cursor: pointer; font-size: 11px; box-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: all 0.15s ease-in-out; font-family: system-ui, -apple-system, sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 3px; border: 1px solid rgba(0,0,0,0.1); vertical-align: middle; white-space: nowrap; text-decoration: none !important; background: #348E72;`;
            btnName.onmouseover = () => { btnName.style.filter = 'brightness(1.15)'; };
            btnName.onmouseout = () => { btnName.style.filter = 'brightness(1)'; };
            nomEl.parentElement.appendChild(btnName);
        }
    }

    // =========================================================================
    // CÔTÉ IDOMED : RÉCUPÉRATION ET INJECTION DE CONSIGNE VENANT DE WEDA
    // =========================================================================

    let LOCAL_IDOMED_PENDING_MSG = null;

    function getIdomedMessageForThisTab() {
        if (LOCAL_IDOMED_PENDING_MSG) return LOCAL_IDOMED_PENDING_MSG;

        // 1. Paramètre de recherche (?idomed_msg=...)
        try {
            const searchParams = new URLSearchParams(window.location.search);
            const qMsg = searchParams.get('idomed_msg');
            if (qMsg) {
                LOCAL_IDOMED_PENDING_MSG = qMsg;
                try { sessionStorage.setItem(IDOMED_SESSION_KEY, qMsg); } catch (e) {}
                return qMsg;
            }
        } catch (e) {}

        // 2. Fragment de hash (#idomed_msg=... ou #idomed_gm=1)
        let forceGmFromHash = false;
        try {
            const hash = window.location.hash || '';
            if (hash.includes('idomed_msg=') || hash.includes('idomed_gm=')) {
                const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
                const hMsg = hashParams.get('idomed_msg');
                if (hMsg) {
                    LOCAL_IDOMED_PENDING_MSG = hMsg;
                    try { sessionStorage.setItem(IDOMED_SESSION_KEY, hMsg); } catch (e) {}
                    return hMsg;
                }
                if (hashParams.get('idomed_gm') === '1') {
                    forceGmFromHash = true;
                }
            }
        } catch (e) {}

        // 3. sessionStorage de l'onglet courant
        try {
            const tabMsg = sessionStorage.getItem(IDOMED_SESSION_KEY);
            if (tabMsg && !forceGmFromHash) {
                LOCAL_IDOMED_PENDING_MSG = tabMsg;
                return tabMsg;
            }
        } catch (e) {}

        // 4. Fallback GM_getValue (< 5 minutes, ou < 10 minutes si #idomed_gm=1)
        try {
            if (typeof GM_getValue === 'function') {
                const gmData = GM_getValue(IDOMED_GM_KEY);
                if (gmData) {
                    const message = typeof gmData === 'string' ? gmData : gmData.message;
                    const ts = typeof gmData === 'object' ? gmData.timestamp : 0;
                    const maxAgeMs = forceGmFromHash ? (10 * 60 * 1000) : (5 * 60 * 1000);
                    if (message && (Date.now() - (ts || 0) < maxAgeMs)) {
                        LOCAL_IDOMED_PENDING_MSG = message;
                        try { sessionStorage.setItem(IDOMED_SESSION_KEY, message); } catch (e) {}
                        return message;
                    }
                }
            }
        } catch (e) {}

        return null;
    }

    function isElementVisible(el) {
        if (!el) return false;
        return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function findIdomedInputField() {
        // Sélecteur primaire Idomed (cartographie live : textarea#typebar-text)
        const primary = document.getElementById('typebar-text') || document.getElementById('typebar-text-input');
        if (primary && isElementVisible(primary)) return primary;

        const selectors = [
            'textarea#typebar-text',
            '#typebar-text',
            '#typebar-text-input',
            'textarea#typebar-text-input',
            '#typebar textarea',
            '#typebar [contenteditable="true"]',
            '.typebar textarea',
            'textarea[placeholder*="message" i]',
            'textarea[placeholder*="écrivez" i]',
            'textarea[placeholder*="ecrivez" i]',
            'textarea[placeholder*="saisissez" i]',
            'textarea[placeholder*="votre message" i]',
            'div[contenteditable="true"][data-placeholder*="message" i]',
            'div.ProseMirror',
            'div.ql-editor',
            'textarea.form-control',
            '[data-testid*="message-input" i]',
            'textarea'
        ];

        for (const sel of selectors) {
            const list = document.querySelectorAll(sel);
            for (const el of list) {
                if (isElementVisible(el)) return el;
            }
        }
        return null;
    }

    function performInjection(targetInput, message) {
        if (!targetInput || !message) return false;

        targetInput.focus();
        let success = false;

        // 1. Essai avec document.execCommand('insertText')
        try {
            if (targetInput.select && typeof targetInput.select === 'function') {
                targetInput.select();
            }
            success = document.execCommand('insertText', false, message);
        } catch (e) {}

        // 2. Si non inséré ou champ textarea classique
        if (targetInput.tagName === 'TEXTAREA' || targetInput.tagName === 'INPUT') {
            const current = (targetInput.value || '').trim();
            const minExpectedLen = Math.min(20, (message || '').trim().length);
            if (!success || !current || current.length < minExpectedLen) {
                try {
                    const proto = targetInput.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
                    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                    if (nativeSetter) {
                        nativeSetter.call(targetInput, message);
                    } else {
                        targetInput.value = message;
                    }
                    targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                    targetInput.dispatchEvent(new Event('change', { bubbles: true }));
                    targetInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                    success = true;
                } catch (e) {}
            }
        } else if (targetInput.isContentEditable) {
            // Contenteditable / ProseMirror
            const current = (targetInput.innerText || targetInput.textContent || '').trim();
            if (!success || !current || !current.includes('Concernant')) {
                try {
                    const dt = new DataTransfer();
                    dt.setData('text/plain', message);
                    const pasteEvt = new ClipboardEvent('paste', {
                        bubbles: true,
                        cancelable: true,
                        clipboardData: dt
                    });
                    targetInput.dispatchEvent(pasteEvt);
                    success = true;
                } catch (e) {}
            }
            if (!targetInput.textContent.trim().includes('Concernant')) {
                targetInput.innerText = message;
                targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                targetInput.dispatchEvent(new Event('change', { bubbles: true }));
                success = true;
            }
        }

        return success;
    }

    function showIdomedBanner(message, status = 'pending') {
        let banner = document.getElementById('tm-weda-idomed-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'tm-weda-idomed-banner';
            banner.style.cssText = `
                position: fixed;
                top: 12px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 9999999;
                color: #ffffff;
                padding: 7px 14px;
                border-radius: 8px;
                box-shadow: 0 4px 18px rgba(0,0,0,0.35);
                font-family: system-ui, -apple-system, sans-serif;
                font-size: 12px;
                font-weight: 500;
                display: flex;
                align-items: center;
                gap: 10px;
                transition: all 0.3s ease;
            `;
            document.body.appendChild(banner);
        }

        const patientMatch = message.match(/Concernant\s+([^:\n\r]+?)\s*:/i);
        const patient = patientMatch ? patientMatch[1].trim() : 'Patient';

        if (status === 'inserted') {
            banner.style.background = '#059669'; // Vert succès
            banner.innerHTML = `
                <span>✅ Consigne WEDA insérée pour <strong>${patient}</strong></span>
                <button type="button" id="tm-weda-idomed-copy-btn" style="background: rgba(255,255,255,0.25); color: #fff; border: 1px solid rgba(255,255,255,0.4); padding: 3px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 600;">📋 Copier</button>
            `;
            const copyBtn = banner.querySelector('#tm-weda-idomed-copy-btn');
            if (copyBtn) {
                copyBtn.onclick = () => {
                    navigator.clipboard.writeText(message);
                    copyBtn.textContent = '✅ Copié !';
                };
            }
            setTimeout(() => {
                if (banner && banner.parentNode) {
                    banner.style.opacity = '0';
                    banner.style.transform = 'translateX(-50%) translateY(-10px)';
                    setTimeout(() => banner.remove(), 350);
                }
            }, 3500);
        } else {
            banner.style.background = '#1e40af'; // Bleu attente
            banner.innerHTML = `
                <span>📥 Consigne WEDA détectée (<strong>${patient}</strong>)</span>
                <button type="button" id="tm-weda-idomed-paste-btn" style="background: #ffffff; color: #1e40af; border: none; padding: 4px 10px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 700; box-shadow: 0 1px 3px rgba(0,0,0,0.2);">✍️ Insérer dans le champ</button>
            `;
            const pasteBtn = banner.querySelector('#tm-weda-idomed-paste-btn');
            if (pasteBtn) {
                pasteBtn.onclick = () => {
                    const input = findIdomedInputField();
                    if (input) {
                        performInjection(input, message);
                        showIdomedBanner(message, 'inserted');
                    } else {
                        alert("Le champ de saisie n'est pas encore visible. Veuillez patienter pendant le chargement de la discussion.");
                    }
                };
            }
        }
    }

    let injectionDone = false;
    let watchdogCount = 0;
    const maxWatchdog = 45; // ~15 secondes à 300ms

    function runIdomedPilot() {
        if (!isIdomed() || injectionDone) return;

        const message = getIdomedMessageForThisTab();
        if (!message) return;

        // Afficher immédiatement la bannière pour rassurer l'utilisateur
        showIdomedBanner(message, 'pending');

        const targetInput = findIdomedInputField();
        if (!targetInput) {
            watchdogCount++;
            if (watchdogCount > maxWatchdog) {
                injectionDone = true;
            }
            return;
        }

        // Vérifier si le texte est déjà dans le champ
        const currentVal = (targetInput.value || targetInput.innerText || targetInput.textContent || '').trim();
        if (currentVal.includes('Concernant') || currentVal === message.trim()) {
            targetInput.style.boxShadow = '0 0 8px 2px #059669';
            setTimeout(() => { targetInput.style.boxShadow = ''; }, 1200);
            showIdomedBanner(message, 'inserted');
            injectionDone = true;
            return;
        }

        // Tenter l'injection
        performInjection(targetInput, message);

        // Vérification après micro-délai pour confirmer l'acceptation par Angular/ProseMirror
        setTimeout(() => {
            const checkVal = (targetInput.value || targetInput.innerText || targetInput.textContent || '').trim();
            if (checkVal.includes('Concernant') || checkVal === message.trim()) {
                targetInput.style.boxShadow = '0 0 8px 2px #059669';
                setTimeout(() => { targetInput.style.boxShadow = ''; }, 1200);
                showIdomedBanner(message, 'inserted');
                injectionDone = true;
            }
        }, 150);

        watchdogCount++;
        if (watchdogCount > maxWatchdog) {
            injectionDone = true;
        }
    }

    // =========================================================================
    // CÔTÉ IDOMED : DÉTECTION 'CONCERNANT IDENTITÉ' ET BOUTON OUVERTURE WEDA
    // =========================================================================

    const EXCLUDED_INPUT_SELECTORS = [
        '#typebar-text',
        '#typebar-text-input',
        '#typebar',
        '[id*="typebar"]',
        '[class*="typebar"]',
        'textarea',
        'input',
        '[contenteditable="true"]',
        '.ProseMirror',
        '.ql-editor',
        'form',
        'footer',
        '[class*="composer"]',
        '[class*="editor"]',
        '[class*="input-container"]',
        '#tm-weda-idomed-banner'
    ].join(', ');

    function cleanPatientIdentity(raw) {
        if (!raw || typeof raw !== 'string') return '';
        let cleaned = raw.replace(/\u00a0/g, ' ').trim();

        // Supprimer les préfixes d'introduction
        cleaned = cleaned.replace(/^(?:le\s+patient|la\s+patiente|le\s+dossier\s+de|le\s+dossier\s+du\s+patient|mme|monsieur|madame|m\.|mr|mlle|dr|docteur)\s+/i, '').trim();

        // Enlever la ponctuation résiduelle en début ou fin
        cleaned = cleaned.replace(/^[:;,\s\-]+|[:;,\s\-]+$/g, '').trim();

        // Écarter les phrases courantes ne désignant pas une identité
        const lower = cleaned.toLowerCase();
        const invalidStarters = [
            'le ', 'la ', 'les ', 'l\'', 'ce ', 'cette ', 'ces ', 'un ', 'une ', 'des ',
            'votre ', 'notre ', 'mon ', 'son ', 'sa ', 'ses ', 'leur ', 'leurs ',
            'rdv', 'suivi', 'dossier', 'demande', 'ordonnance', 'courrier', 'résultat', 'radio'
        ];
        if (invalidStarters.some(st => lower.startsWith(st)) || lower === 'patient' || lower === 'patiente') {
            return '';
        }

        // Doit comporter au moins 2 lettres alphabétiques
        if (cleaned.replace(/[^a-zA-ZÀ-ÖØ-öø-ÿ]/g, '').length < 2) {
            return '';
        }

        return cleaned;
    }

    function createIdomedActionGroup(patientName) {
        const group = document.createElement('span');
        group.className = 'weda-idomed-action-group';
        group.dataset.patient = patientName;
        group.style.cssText = `
            display: inline-flex;
            align-items: center;
            gap: 5px;
            margin: 0 6px;
            vertical-align: middle;
        `;

        // 1. BOUTON OUVERTURE DOSSIER WEDA
        const btnWeda = document.createElement('button');
        btnWeda.type = 'button';
        btnWeda.className = 'btn-weda-open-dossier';
        btnWeda.dataset.patient = patientName;
        btnWeda.innerHTML = '📂 Dossier WEDA';
        btnWeda.title = `Ouvrir le dossier de ${patientName} dans WEDA`;
        btnWeda.style.cssText = `
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            background: #1e40af;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.35);
            border-radius: 4px;
            padding: 1px 7px;
            height: 20px;
            line-height: 20px;
            font-size: 11px;
            font-weight: 600;
            font-family: system-ui, -apple-system, sans-serif;
            cursor: pointer;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
            transition: all 0.15s ease-in-out;
            text-decoration: none !important;
            white-space: nowrap;
            user-select: none;
        `;

        btnWeda.onmouseover = () => {
            btnWeda.style.filter = 'brightness(1.18)';
            btnWeda.style.transform = 'translateY(-1px)';
        };
        btnWeda.onmouseout = () => {
            btnWeda.style.filter = 'brightness(1)';
            btnWeda.style.transform = 'translateY(0)';
        };

        btnWeda.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            btnWeda.innerHTML = '⏳ Recherche...';
            btnWeda.style.pointerEvents = 'none';

            openWedaPatientDossier(patientName);

            setTimeout(() => {
                btnWeda.innerHTML = '📂 Dossier WEDA';
                btnWeda.style.pointerEvents = 'auto';
            }, 3000);
        });

        // 2. BOUTON TRANSMISSION CONSIGNE VERS CARESQUAD
        const btnCs = document.createElement('button');
        btnCs.type = 'button';
        btnCs.className = 'btn-caresquad-idomed-action';
        btnCs.dataset.patient = patientName;
        btnCs.innerHTML = '📅 CareSquad';
        btnCs.title = `Transmettre la consigne de ${patientName} vers CareSquad pour planification`;
        btnCs.style.cssText = `
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            background: linear-gradient(135deg, #3A7BD5, #5C9CE6);
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.35);
            border-radius: 4px;
            padding: 1px 7px;
            height: 20px;
            line-height: 20px;
            font-size: 11px;
            font-weight: 600;
            font-family: system-ui, -apple-system, sans-serif;
            cursor: pointer;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
            transition: all 0.15s ease-in-out;
            text-decoration: none !important;
            white-space: nowrap;
            user-select: none;
        `;

        btnCs.onmouseover = () => {
            btnCs.style.filter = 'brightness(1.18)';
            btnCs.style.transform = 'translateY(-1px)';
        };
        btnCs.onmouseout = () => {
            btnCs.style.filter = 'brightness(1)';
            btnCs.style.transform = 'translateY(0)';
        };

        btnCs.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();

            // Récupérer le conteneur du message dans Idomed
            const messageBubble = group.closest('[class*="message"], [class*="bubble"], [class*="thread"], [class*="item"], [data-message-id]') || group.parentElement;
            let fullText = (messageBubble ? (messageBubble.innerText || messageBubble.textContent || '') : '').trim();

            // Nettoyer les boutons éventuels du texte capturé
            fullText = fullText
                .replace(/📂\s*Dossier\s*WEDA[^\n\r]*/gi, '')
                .replace(/📅\s*CareSquad[^\n\r]*/gi, '')
                .trim();

            if (!fullText) {
                fullText = `Concernant ${patientName} :`;
            }

            const targetUrl = 'https://app.caresquad.fr/chat?cs_consigne=' + encodeURIComponent(fullText);
            if (typeof GM_openInTab === 'function') {
                GM_openInTab(targetUrl, { active: true, insert: true });
            } else {
                window.open(targetUrl, '_blank');
            }
        });

        group.appendChild(btnWeda);
        group.appendChild(btnCs);
        return group;
    }

    function openWedaPatientDossier(patientName) {
        const formattedName = formatPatientNameForWeda(patientName) || patientName;
        const jobId = 'weda_idomed_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const jobData = {
            id: jobId,
            patientName: formattedName,
            action: 'open_patient',
            status: 'open_search',
            timestamp: Date.now()
        };

        try {
            if (typeof GM_setValue === 'function') {
                GM_setValue(jobId, jobData);
            }
        } catch (e) {}

        const targetUrl = `${WEDA_FIND_PATIENT_URL}#weda_idomed_job=${encodeURIComponent(jobId)}&pat=${encodeURIComponent(formattedName)}`;

        console.log('[Pont WEDA x Idomed] Ouverture dossier WEDA pour :', formattedName, targetUrl);

        if (typeof GM_openInTab === 'function') {
            GM_openInTab(targetUrl, { active: true, insert: true });
        } else {
            window.open(targetUrl, '_blank');
        }
    }

    function scanAndInjectIdomedWedaButtons() {
        if (!isIdomed()) return;

        const PATTERN = /(?:Concernant|A\s+propos\s+de)\s+([A-Za-zÀ-ÖØ-öø-ÿ\s'-]+?)(?:\s*[:;]|\s+-\s+|\s*[\n\r]|\s*$)/i;

        // 1. Recherche par TreeWalker sur l'ensemble des nœuds textes visibles
        const textNodes = [];
        try {
            const walker = document.createTreeWalker(
                document.body,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode: function(node) {
                        if (!node || !node.nodeValue) return NodeFilter.FILTER_REJECT;
                        if (!/(?:Concernant|A\s+propos\s+de)/i.test(node.nodeValue)) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        const parent = node.parentElement;
                        if (!parent) return NodeFilter.FILTER_REJECT;
                        if (parent.closest(EXCLUDED_INPUT_SELECTORS)) {
                            return NodeFilter.FILTER_REJECT;
                        }
                        return NodeFilter.FILTER_ACCEPT;
                    }
                }
            );

            let n;
            while ((n = walker.nextNode())) {
                textNodes.push(n);
            }
        } catch (e) {
            console.error('[Pont WEDA x Idomed] Erreur TreeWalker :', e);
        }

        // 2. Traitement itératif des nœuds textes (supporte plusieurs patients dans le même message)
        for (const node of textNodes) {
            let curr = node;
            let safetyCount = 0;

            while (curr && curr.nodeValue && safetyCount < 10) {
                safetyCount++;
                const text = (curr.nodeValue || '').replace(/\u00a0/g, ' ');
                const m = text.match(PATTERN);
                if (!m) break;

                const patientName = cleanPatientIdentity(m[1]);
                if (!patientName) {
                    break;
                }

                // Vérifier si le groupe d'actions n'est pas déjà présent juste après ce nœud pour ce patient
                if (curr.nextSibling && curr.nextSibling.classList && 
                   (curr.nextSibling.classList.contains('weda-idomed-action-group') || curr.nextSibling.classList.contains('btn-weda-open-dossier')) && 
                   curr.nextSibling.dataset.patient === patientName) {
                    break;
                }

                // Calculer l'indice d'insertion (avant le saut de ligne si présent)
                let insertOffset = m.index + m[0].length;
                while (insertOffset > m.index && /[\r\n]/.test(text[insertOffset - 1])) {
                    insertOffset--;
                }

                if (insertOffset >= text.length) {
                    const actionGroup = createIdomedActionGroup(patientName);
                    if (curr.parentNode) {
                        curr.parentNode.insertBefore(actionGroup, curr.nextSibling);
                    }
                    break;
                } else {
                    const remainingNode = curr.splitText(insertOffset);
                    const actionGroup = createIdomedActionGroup(patientName);
                    if (curr.parentNode) {
                        curr.parentNode.insertBefore(actionGroup, remainingNode);
                    }
                    curr = remainingNode;
                }
            }
        }
    }

    // =========================================================================
    // CÔTÉ WEDA : RÉCEPTION DU JOB ET OUVERTURE DU DOSSIER PATIENT
    // =========================================================================

    function showWedaToast(message, type = 'info', durationMs = 3500) {
        let toast = document.getElementById('tm-weda-idomed-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'tm-weda-idomed-toast';
            toast.style.cssText = `
                position: fixed;
                top: 15px;
                right: 20px;
                z-index: 9999999;
                color: #ffffff;
                padding: 8px 16px;
                border-radius: 6px;
                font-family: system-ui, -apple-system, sans-serif;
                font-size: 13px;
                font-weight: 600;
                box-shadow: 0 4px 15px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                gap: 8px;
                transition: all 0.3s ease;
                pointer-events: none;
            `;
            document.body.appendChild(toast);
        }

        const bgMap = {
            info: '#1e40af',
            success: '#059669',
            error: '#dc2626',
            warn: '#d97706'
        };
        toast.style.background = bgMap[type] || '#1e40af';
        toast.innerHTML = message;
        toast.style.opacity = '1';

        if (toast._timer) clearTimeout(toast._timer);
        toast._timer = setTimeout(() => {
            if (toast && toast.parentNode) {
                toast.style.opacity = '0';
                setTimeout(() => { if (toast && toast.parentNode) toast.remove(); }, 300);
            }
        }, durationMs);
    }

    function getWedaJobForTab() {
        const hash = window.location.hash || '';
        if (hash.includes('weda_idomed_job=')) {
            const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
            const jobId = hashParams.get('weda_idomed_job');
            const patParam = hashParams.get('pat');
            const ddnParam = hashParams.get('ddn');

            let job = null;
            if (jobId && typeof GM_getValue === 'function') {
                try { job = GM_getValue(jobId, null); } catch (e) {}
            }
            if (!job && patParam) {
                job = {
                    id: jobId || ('weda_idomed_' + Date.now()),
                    patientName: decodeURIComponent(patParam),
                    patientDdn: ddnParam ? decodeURIComponent(ddnParam) : '',
                    action: 'open_patient',
                    status: 'open_search'
                };
            }
            if (job) {
                try {
                    sessionStorage.setItem(WEDA_TAB_JOB_KEY, JSON.stringify(job));
                } catch (e) {}
                if (jobId && typeof GM_deleteValue === 'function') {
                    try { GM_deleteValue(jobId); } catch (e) {}
                }
                try {
                    history.replaceState(null, '', window.location.pathname + window.location.search);
                } catch (e) {}
                return job;
            }
        }

        try {
            const tabData = sessionStorage.getItem(WEDA_TAB_JOB_KEY);
            if (tabData) {
                return JSON.parse(tabData);
            }
        } catch (e) {}

        return null;
    }

    function saveWedaJobForTab(job) {
        try {
            if (!job) {
                sessionStorage.removeItem(WEDA_TAB_JOB_KEY);
            } else {
                sessionStorage.setItem(WEDA_TAB_JOB_KEY, JSON.stringify(job));
            }
        } catch (e) {}
    }

    function handleWedaSearchAndOpen() {
        const job = getWedaJobForTab();
        if (!job) return;

        const currentUrl = window.location.href;

        // 1. Sur la page de recherche (FindPatientForm)
        if (currentUrl.includes('FindPatientForm.aspx')) {
            // Étape A : Remplissage et déclenchement de la recherche
            if (job.status === 'open_search') {
                const typeSel = Array.from(document.querySelectorAll('select[id*="FindPatientUcForm1"], select')).find(s =>
                    Array.from(s.options || []).some(o => /recherche d'une fiche patient/i.test(o.textContent || ''))
                );
                if (typeSel && !/recherche d'une fiche patient/i.test(typeSel.options[typeSel.selectedIndex]?.textContent || '')) {
                    const opt = Array.from(typeSel.options).find(o => /recherche d'une fiche patient/i.test(o.textContent || ''));
                    if (opt) {
                        typeSel.value = opt.value;
                        typeSel.dispatchEvent(new Event('change', { bubbles: true }));
                        return; // Laisse l'AutoPostBack éventuel se terminer avant de taper le nom
                    }
                }

                const searchInput = document.querySelector(
                    '#ContentPlaceHolder1_FindPatientUcForm1_TextBoxRecherche, #TextBoxRecherche, input[name*="TextBoxRecherche"]'
                );
                const searchBtn = document.querySelector(
                    '#ContentPlaceHolder1_FindPatientUcForm1_ButtonRecherchePatient, #ButtonRecherchePatient, input[name*="ButtonRecherchePatient"]'
                );

                if (searchInput && searchBtn) {
                    showWedaToast(`🔍 Recherche Idomed ➔ WEDA : <strong>${job.patientName}</strong>...`, 'info', 4000);
                    searchInput.value = job.patientName;
                    job.status = 'searching';
                    job.searchStartTime = Date.now();
                    saveWedaJobForTab(job);

                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));
                    searchBtn.click();
                    return;
                }
            }

            // Étape B : Détection dans la grille des résultats et ouverture du dossier
            if (job.status === 'searching') {
                const rawLinks = Array.from(document.querySelectorAll(
                    'a[id^="ContentPlaceHolder1_FindPatientUcForm1_PatientsGrid"], table[id*="PatientsGrid"] a, a[href*="PatDk="], a[href*="pat_dk="]'
                ));

                function isPostItOrAlerte(link) {
                    if (!link) return true;
                    const txt = (link.textContent || '').trim();
                    if (!txt) return true; // Les liens Post-It / icônes n'ont pas de texte patient
                    const str = ((link.id || '') + ' ' + (link.getAttribute('href') || '') + ' ' + (link.getAttribute('onclick') || '') + ' ' + (link.getAttribute('title') || '') + ' ' + (link.className || '')).toLowerCase();
                    if (str.includes('postit') || str.includes('post-it') || str.includes('note') || str.includes('alerte') || str.includes('memo') || str.includes('salleattente') || str.includes('famille') || str.includes('patientinfo')) return true;
                    if (link.querySelector('img[src*="postit"], img[src*="note"], img[title*="Post-it"], img[title*="Note"], img[alt*="Post-it"]')) return true;
                    return false;
                }

                const links = rawLinks.filter(l => !isPostItOrAlerte(l));

                // Collecter TOUS les candidats compatibles par ligne (pour détecter les homonymes)
                const rowSeen = new Set();
                let candidates = [];
                for (let link of links) {
                    const row = link.closest('tr') || link;
                    if (rowSeen.has(row)) continue;
                    const linkText = (link.textContent || '').trim();
                    const rowText = row.textContent || '';
                    if ((linkText && estIdentiteCompatible(job.patientName, linkText)) || estIdentiteCompatible(job.patientName, rowText)) {
                        const rowLinks = Array.from(row.querySelectorAll('a')).filter(l => !isPostItOrAlerte(l));
                        const preferredLink = rowLinks.find(l => (l.id || '').includes('GetNomPrenom') || (l.id || '').includes('NomPrenom'))
                            || rowLinks.find(l => estIdentiteCompatible(job.patientName, l.textContent || ''))
                            || (!isPostItOrAlerte(link) ? link : null);
                        if (!preferredLink) continue;
                        rowSeen.add(row);
                        candidates.push({ link: preferredLink, row, rowText });
                    }
                }

                // Filtrer par DDN si disponible
                const birthDigits = (job.patientDdn || '').replace(/[^\d]/g, '');
                if (birthDigits.length >= 4 && candidates.length > 1) {
                    const ddnFiltered = candidates.filter(c => c.rowText.replace(/[^\d]/g, '').includes(birthDigits));
                    if (ddnFiltered.length > 0) candidates = ddnFiltered;
                }

                // Garde-fou homonymes : ne JAMAIS ouvrir la 1ère ligne si plusieurs dossiers correspondent
                if (candidates.length > 1) {
                    candidates.forEach(c => {
                        if (c.row && c.row.style) {
                            c.row.style.backgroundColor = '#fef3c7';
                            c.row.style.outline = '2px solid #f59e0b';
                        }
                    });
                    saveWedaJobForTab(null);
                    showWedaToast(`⚠️ Homonymes détectés (${candidates.length} dossiers pour <strong>${job.patientName}</strong>) : cliquez manuellement sur le bon patient !`, 'warning', 10000);
                    return;
                }

                let matchedLink = candidates.length === 1 ? candidates[0].link : null;

                if (matchedLink) {
                    showWedaToast(`📂 Ouverture du dossier de <strong>${job.patientName}</strong>...`, 'info', 3000);
                    job.status = 'opening';
                    saveWedaJobForTab(job);
                    try { matchedLink.focus(); } catch (e) {}
                    matchedLink.click();
                    return;
                }

                // Fallback après 3.5s : si la recherche avec Nom + Prénom ne donne rien, tenter avec le NOM seul (1er token)
                if (!matchedLink && (Date.now() - (job.searchStartTime || 0) > 3500) && !job.fallbackLastName) {
                    const tokens = job.patientName.split(/\s+/).filter(Boolean);
                    if (tokens.length >= 2) {
                        const lastName = tokens[0];
                        job.fallbackLastName = true;
                        job.searchStartTime = Date.now();
                        saveWedaJobForTab(job);
                        const sInput = document.querySelector(
                            '#ContentPlaceHolder1_FindPatientUcForm1_TextBoxRecherche, #TextBoxRecherche, input[name*="TextBoxRecherche"]'
                        );
                        const sBtn = document.querySelector(
                            '#ContentPlaceHolder1_FindPatientUcForm1_ButtonRecherchePatient, #ButtonRecherchePatient, input[name*="ButtonRecherchePatient"]'
                        );
                        if (sInput && sBtn) {
                            showWedaToast(`🔍 2e essai WEDA avec NOM seul : <strong>${lastName}</strong>...`, 'info', 3000);
                            sInput.value = lastName;
                            sInput.dispatchEvent(new Event('input', { bubbles: true }));
                            sInput.dispatchEvent(new Event('change', { bubbles: true }));
                            sBtn.click();
                            return;
                        }
                    }
                }

                // Délai d'attente maximum de 8 secondes avant abandon
                if (!matchedLink && (Date.now() - (job.searchStartTime || 0) > 8000)) {
                    showWedaToast(`❌ Patient introuvable dans WEDA : <strong>${job.patientName}</strong>`, 'error', 5000);
                    saveWedaJobForTab(null);
                    return;
                }
            }
        }

        // 2. Sur la page du dossier patient ouvert (PatientViewForm ou équivalent)
        if (currentUrl.includes('PatientViewForm.aspx') || (currentUrl.includes('/FolderMedical/') && !currentUrl.includes('FindPatientForm.aspx') && !currentUrl.includes('MenuMedicalForm.aspx'))) {
            if (job.status === 'opening' || job.status === 'searching' || job.status === 'open_search') {
                showWedaToast(`✅ Dossier WEDA ouvert pour <strong>${job.patientName}</strong>`, 'success', 4000);
                saveWedaJobForTab(null);
            }
        }
    }

    // =========================================================================
    // POINT D'ENTRÉE ET CYCLES DE VIE
    // =========================================================================

    if (isWeda()) {
        setInterval(() => {
            injectInlineButton();
            injectIdentityButton();
            handleWedaSearchAndOpen();
        }, 800);
    } else if (isIdomed()) {
        // 1. Injection consigne WEDA vers champ de saisie Idomed
        runIdomedPilot();
        const pilotInterval = setInterval(() => {
            if (injectionDone) {
                clearInterval(pilotInterval);
            } else {
                runIdomedPilot();
            }
        }, 300);

        // 2. Détection réciproque : Idomed vers WEDA
        scanAndInjectIdomedWedaButtons();
        setInterval(scanAndInjectIdomedWedaButtons, 1200);

        // Surveillance dynamique du flux de messages (MutationObserver)
        let idomedScanTimeout = null;
        const observer = new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.addedNodes.length > 0) {
                    if (idomedScanTimeout) clearTimeout(idomedScanTimeout);
                    idomedScanTimeout = setTimeout(scanAndInjectIdomedWedaButtons, 250);
                    break;
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Pont_WEDA_x_Idomed :', err);
    }
})();

/* ============================================================================
 * MODULE : Pont_Idomed_x_Caresquad (Pont_Idomed_x_Caresquad.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Pont_Idomed_x_Caresquad')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["idomed.fr", "caresquad.fr"];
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
// @name         Pont Idomed vers Caresquad
// @namespace    http://tampermonkey.net/
// @version      1.1.6
// @description  Aspiration automatique des consignes de consultation depuis Idomed vers CareSquad pour la planification de RDV (IPA / Médecin). Bouton déplaçable (drag & drop) positionné en haut à droite. Exclusion stricte de la zone de saisie pour préserver l'injection WEDA et le presse-papier.
// @author       Votre Ingénieur Informaticien
// @match        https://web.idomed.fr/*
// @match        https://*.idomed.fr/*
// @match        https://app.caresquad.fr/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @grant        GM_openInTab
// @run-at       document-idle
// @noframes
// @updateURL    http://localhost:8000/Pont_Idomed_x_Caresquad.user.js
// @downloadURL  http://localhost:8000/Pont_Idomed_x_Caresquad.user.js
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_NAME = 'Pont Idomed vers Caresquad';
    const SCRIPT_VERSION = '1.1.6';

    // Regex tolérante de détection d'une consigne médicale de suivi (insensible aux boutons WEDA injectés)
    const CONSIGNE_REGEX = /(?:(?:Concernant|A\s+propos\s+de)\s+[^:\n\r]+?:[\s\S]{5,})|(?:Prochaine consultation de suivi)/i;

    function isIdomed() {
        return location.hostname.includes('idomed.fr');
    }

    function isCaresquad() {
        return location.hostname.includes('caresquad.fr');
    }

    // =========================================================================
    // UTILITAIRES & NOTIFICATIONS
    // =========================================================================

    function showToast(message, type = 'info') {
        const existing = document.getElementById('idomed-cs-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'idomed-cs-toast';
        toast.style.cssText = `
            position: fixed;
            bottom: 24px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'error' ? '#EF4444' : type === 'success' ? '#10B981' : '#1E293B'};
            color: #ffffff;
            padding: 10px 18px;
            border-radius: 8px;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 13px;
            font-weight: 500;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
            z-index: 9999999;
            display: flex;
            align-items: center;
            gap: 8px;
            pointer-events: none;
            opacity: 0;
            transition: all 0.25s ease-out;
        `;
        toast.innerHTML = message;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(-50%) translateY(-6px)';
        });

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(-50%) translateY(0)';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }

    function extractPatientName(text) {
        if (!text) return '';
        // Nettoyage préalable des boutons WEDA ou CareSquad injectés
        const cleaned = text
            .replace(/📂\s*Dossier\s*WEDA[^\n\r]*/gi, '')
            .replace(/📅\s*CareSquad[^\n\r]*/gi, '');
        const match = cleaned.match(/(?:Concernant|A\s+propos\s+de)\s+([^:\n\r]+?)\s*:/i);
        if (match && match[1]) {
            return match[1].trim();
        }
        return '';
    }

    function isConsigneText(str) {
        if (!str || str.length < 10 || str.length > 3500) return false;
        // Nettoyage préalable pour le test de détection
        const cleaned = str
            .replace(/📂\s*Dossier\s*WEDA[^\n\r]*/gi, '')
            .replace(/📅\s*CareSquad[^\n\r]*/gi, '')
            .trim();
        return CONSIGNE_REGEX.test(cleaned);
    }

    function transmitToCaresquad(consigneText) {
        if (!consigneText) {
            showToast('⚠️ Consigne vide', 'error');
            return;
        }

        // Nettoyage des libellés de boutons éventuels avant transmission à CareSquad
        const cleanConsigne = consigneText
            .replace(/📂\s*Dossier\s*WEDA[^\n\r]*/gi, '')
            .replace(/📅\s*CareSquad[^\n\r]*/gi, '')
            .trim();

        const patientName = extractPatientName(cleanConsigne);
        console.log(`[${SCRIPT_NAME}] Transmission vers CareSquad :`, {
            patient: patientName,
            consigne: cleanConsigne
        });

        // Ouverture de CareSquad avec paramètre cs_consigne
        const targetUrl = 'https://app.caresquad.fr/chat?cs_consigne=' + encodeURIComponent(cleanConsigne);
        
        if (typeof GM_openInTab === 'function') {
            GM_openInTab(targetUrl, { active: true, insert: true });
        } else {
            window.open(targetUrl, '_blank');
        }

        showToast(`🚀 Consigne transmise à CareSquad${patientName ? ' pour ' + patientName : ''} !`, 'success');
    }

    // =========================================================================
    // CÔTÉ IDOMED : DÉTECTION ET INJECTION UI
    // =========================================================================

    const EXCLUDED_INPUT_SELECTORS = [
        '#typebar-text',
        '#typebar-text-input',
        '#typebar',
        '[id*="typebar"]',
        '[class*="typebar"]',
        'textarea',
        'input',
        '[contenteditable="true"]',
        '.ProseMirror',
        '.ql-editor',
        'form',
        'footer',
        '[class*="composer"]',
        '[class*="editor"]',
        '[class*="input-container"]',
        '.idomed-cs-bridge-banner',
        '#idomed-cs-floating-widget',
        '#tm-weda-idomed-banner',
        '.weda-idomed-action-group',
        '.btn-weda-open-dossier',
        '.btn-caresquad-idomed-action'
    ].join(', ');

    function findConsigneContainers() {
        const candidates = document.querySelectorAll('[class*="message"], [class*="bubble"], [class*="item"], [data-message-id], p, div, span');
        const found = [];

        for (const el of candidates) {
            // STRICTEMENT INTERDIT : ne jamais toucher ou injecter dans la zone de saisie ou ses conteneurs
            if (el.closest(EXCLUDED_INPUT_SELECTORS) || el.querySelector(EXCLUDED_INPUT_SELECTORS)) continue;

            // S'assurer qu'on se situe bien dans une bulle de message / fil de discussion
            const inMessageContainer = el.closest('[class*="message"], [class*="bubble"], [class*="thread"], [class*="discussion"], [data-message-id]');
            if (!inMessageContainer) continue;
            
            // Si le message a déjà le bouton CareSquad inline injecté par Pont_WEDA_x_Idomed, ne pas doubler avec une bannière
            if (inMessageContainer.querySelector('.btn-caresquad-idomed-action, .weda-idomed-action-group')) continue;

            const text = el.innerText || '';
            if (isConsigneText(text)) {
                let hasMatchingChild = false;
                for (const child of el.children) {
                    if (child.classList && child.classList.contains('idomed-cs-bridge-banner')) continue;
                    if (child.closest(EXCLUDED_INPUT_SELECTORS) || child.querySelector(EXCLUDED_INPUT_SELECTORS)) continue;
                    const childText = child.innerText || '';
                    if (isConsigneText(childText)) {
                        hasMatchingChild = true;
                        break;
                    }
                }
                if (!hasMatchingChild) {
                    found.push(el);
                }
            }
        }
        return found;
    }

    function injectMessageButtons() {
        if (!isIdomed()) return;

        const containers = findConsigneContainers();

        containers.forEach(el => {
            if (el.closest(EXCLUDED_INPUT_SELECTORS) || el.querySelector(EXCLUDED_INPUT_SELECTORS)) return;

            const bubble = el.closest('[class*="bubble"], [class*="message"], [data-message-id]') || el.parentElement || el;
            
            if (bubble.closest(EXCLUDED_INPUT_SELECTORS) || bubble.querySelector(EXCLUDED_INPUT_SELECTORS)) return;
            if (bubble.querySelector('.idomed-cs-bridge-banner')) return;

            const fullText = (el.innerText || el.textContent || '').trim();
            if (!fullText) return;

            const patientName = extractPatientName(fullText);

            // Création du bandeau d'action intégré
            const banner = document.createElement('div');
            banner.className = 'idomed-cs-bridge-banner';
            banner.style.cssText = `
                margin-top: 10px;
                padding: 8px 12px;
                background: linear-gradient(135deg, rgba(58, 123, 213, 0.08), rgba(92, 156, 230, 0.15));
                border: 1px solid rgba(58, 123, 213, 0.3);
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
                box-shadow: 0 2px 5px rgba(0, 0, 0, 0.04);
                font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            `;

            // Informations sur la consigne détectée
            const infoDiv = document.createElement('div');
            infoDiv.style.cssText = 'display: flex; align-items: center; gap: 6px; font-size: 12px;';
            infoDiv.innerHTML = `
                <span style="background: #3A7BD5; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">
                    Consigne RDV
                </span>
                <span style="font-weight: 600; color: #1E293B;">
                    ${patientName ? '👤 ' + patientName : '📋 Détectée'}
                </span>
            `;

            // Bouton d'envoi vers CareSquad
            const sendBtn = document.createElement('button');
            sendBtn.type = 'button';
            sendBtn.innerHTML = '📅 Planifier sur CareSquad';
            sendBtn.style.cssText = `
                background: linear-gradient(135deg, #3A7BD5, #5C9CE6);
                color: #ffffff !important;
                border: none;
                border-radius: 6px;
                padding: 5px 12px;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 2px 6px rgba(58, 123, 213, 0.35);
                transition: all 0.18s ease-in-out;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                white-space: nowrap;
                user-select: none;
            `;

            sendBtn.onmouseover = () => {
                sendBtn.style.transform = 'translateY(-1px)';
                sendBtn.style.boxShadow = '0 4px 10px rgba(58, 123, 213, 0.5)';
                sendBtn.style.filter = 'brightness(1.08)';
            };
            sendBtn.onmouseout = () => {
                sendBtn.style.transform = 'none';
                sendBtn.style.boxShadow = '0 2px 6px rgba(58, 123, 213, 0.35)';
                sendBtn.style.filter = 'brightness(1)';
            };

            sendBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                sendBtn.innerHTML = '⏳ Ouverture...';
                sendBtn.style.pointerEvents = 'none';

                transmitToCaresquad(fullText);

                setTimeout(() => {
                    sendBtn.innerHTML = '✅ Transféré !';
                    setTimeout(() => {
                        sendBtn.innerHTML = '📅 Planifier sur CareSquad';
                        sendBtn.style.pointerEvents = 'auto';
                    }, 2000);
                }, 400);
            });

            banner.appendChild(infoDiv);
            banner.appendChild(sendBtn);

            // Insertion dans ou juste après le conteneur du message
            if (el.parentNode) {
                el.parentNode.insertBefore(banner, el.nextSibling);
            } else {
                bubble.appendChild(banner);
            }
        });
    }

    // Bouton flottant déplaçable (Drag & Drop, positionné par défaut en haut à droite)
    function injectFloatingWidget() {
        if (!isIdomed()) return;
        if (document.getElementById('idomed-cs-floating-widget')) return;

        const widget = document.createElement('div');
        widget.id = 'idomed-cs-floating-widget';

        // Restauration de la position sauvegardée ou positionnement par défaut en haut à droite
        let savedPos = null;
        try {
            const raw = localStorage.getItem('idomed_cs_widget_pos');
            if (raw) savedPos = JSON.parse(raw);
        } catch (e) {}

        widget.style.cssText = `
            position: fixed;
            z-index: 999998;
            display: flex;
            align-items: center;
            gap: 2px;
            background: linear-gradient(135deg, #3A7BD5, #5C9CE6);
            border: 1px solid rgba(255, 255, 255, 0.35);
            border-radius: 24px;
            padding: 4px 10px 4px 6px;
            box-shadow: 0 4px 14px rgba(58, 123, 213, 0.45);
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            user-select: none;
            touch-action: none;
        `;

        if (savedPos && typeof savedPos.top === 'number' && typeof savedPos.left === 'number') {
            widget.style.top = `${savedPos.top}px`;
            widget.style.left = `${savedPos.left}px`;
            widget.style.right = 'auto';
            widget.style.bottom = 'auto';
        } else {
            // Position par défaut : En haut à droite
            widget.style.top = '20px';
            widget.style.right = '24px';
            widget.style.left = 'auto';
            widget.style.bottom = 'auto';
        }

        // Poignée de déplacement (Drag Handle)
        const dragHandle = document.createElement('span');
        dragHandle.className = 'idomed-cs-drag-handle';
        dragHandle.innerHTML = '⋮⋮';
        dragHandle.title = 'Glisser pour déplacer le bouton n\'importe où';
        dragHandle.style.cssText = `
            color: rgba(255, 255, 255, 0.75);
            font-size: 15px;
            cursor: grab;
            padding: 2px 5px;
            display: inline-flex;
            align-items: center;
            user-select: none;
        `;

        // Bouton d'action
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = "Aspirer la consigne vers CareSquad\n• Surlignez du texte pour l'envoyer\n• Ou cliquez pour envoyer la dernière consigne du fil";
        btn.innerHTML = `<span style="font-size: 14px;">📅</span> <span>CareSquad Planif</span>`;
        btn.style.cssText = `
            background: transparent;
            color: #ffffff;
            border: none;
            padding: 4px 6px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 5px;
            user-select: none;
            white-space: nowrap;
        `;

        widget.onmouseover = () => {
            widget.style.boxShadow = '0 6px 18px rgba(58, 123, 213, 0.6)';
        };
        widget.onmouseout = () => {
            widget.style.boxShadow = '0 4px 14px rgba(58, 123, 213, 0.45)';
        };

        // --- GESTION DU DÉPLACEMENT (DRAG & DROP) ---
        let isDragging = false;
        let startX = 0, startY = 0;
        let offsetX = 0, offsetY = 0;
        let hasMoved = false;

        function startDrag(e) {
            if (e.button !== 0) return;
            isDragging = true;
            hasMoved = false;
            startX = e.clientX;
            startY = e.clientY;
            const rect = widget.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            dragHandle.style.cursor = 'grabbing';
            document.body.style.userSelect = 'none';
        }

        dragHandle.addEventListener('mousedown', startDrag);
        widget.addEventListener('mousedown', (e) => {
            if (e.target === btn || btn.contains(e.target)) return;
            startDrag(e);
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            if (Math.abs(e.clientX - startX) > 4 || Math.abs(e.clientY - startY) > 4) {
                hasMoved = true;
            }
            let newLeft = e.clientX - offsetX;
            let newTop = e.clientY - offsetY;

            // Clamping dans la fenêtre visible
            newLeft = Math.max(8, Math.min(newLeft, window.innerWidth - widget.offsetWidth - 8));
            newTop = Math.max(8, Math.min(newTop, window.innerHeight - widget.offsetHeight - 8));

            widget.style.left = `${newLeft}px`;
            widget.style.top = `${newTop}px`;
            widget.style.right = 'auto';
            widget.style.bottom = 'auto';
            e.preventDefault();
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                dragHandle.style.cursor = 'grab';
                document.body.style.userSelect = '';
                if (hasMoved) {
                    const rect = widget.getBoundingClientRect();
                    try {
                        localStorage.setItem('idomed_cs_widget_pos', JSON.stringify({ top: Math.round(rect.top), left: Math.round(rect.left) }));
                    } catch (e) {}
                }
            }
        });

        // Clic sur le bouton d'action
        btn.addEventListener('click', (e) => {
            if (hasMoved) {
                hasMoved = false;
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            // 1. Vérifier si l'utilisateur a sélectionné du texte à la souris
            const userSelection = window.getSelection() ? window.getSelection().toString().trim() : '';
            if (userSelection && userSelection.length > 5) {
                transmitToCaresquad(userSelection);
                return;
            }

            // 2. Sinon, récupérer la dernière consigne présente dans le fil
            const containers = findConsigneContainers();
            if (containers.length > 0) {
                const lastEl = containers[containers.length - 1];
                const text = (lastEl.innerText || lastEl.textContent || '').trim();
                if (text) {
                    transmitToCaresquad(text);
                    return;
                }
            }

            showToast('ℹ️ Aucune consigne trouvée. Vous pouvez surligner le texte voulu à la souris.', 'info');
        });

        widget.appendChild(dragHandle);
        widget.appendChild(btn);
        document.body.appendChild(widget);
    }

    // =========================================================================
    // CÔTÉ CARESQUAD : INJECTION DE SECOURS (FALLBACK AUTONOME)
    // =========================================================================

    function runCaresquadFallback() {
        if (!isCaresquad()) return;

        const urlParams = new URLSearchParams(window.location.search);
        const csConsigne = urlParams.get('cs_consigne');
        if (!csConsigne) return;

        // Attendre 1.5s pour laisser la priorité au script principal caresquad_tampermonkey
        setTimeout(() => {
            // Si le paramètre a déjà été nettoyé ou si le champ est déjà rempli, ne rien faire
            const currentParams = new URLSearchParams(window.location.search);
            if (!currentParams.get('cs_consigne')) return;

            const input = document.querySelector('input[placeholder="Posez votre question..."], textarea[placeholder="Posez votre question..."]');
            if (input && input.value) return;

            console.log(`[${SCRIPT_NAME}] Exécution de l'injection CareSquad en mode autonome`);

            // Nettoyage de l'URL pour éviter rechargement en boucle
            window.history.replaceState({}, document.title, window.location.pathname);

            // Injection dans le champ CareSquad
            let attempts = 0;
            const interval = setInterval(() => {
                attempts++;
                const targetInput = document.querySelector('input[placeholder="Posez votre question..."], textarea[placeholder="Posez votre question..."]');
                if (targetInput) {
                    clearInterval(interval);
                    targetInput.focus();
                    targetInput.value = csConsigne;
                    targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                    targetInput.dispatchEvent(new Event('change', { bubbles: true }));
                    console.log(`[${SCRIPT_NAME}] Consigne injectée avec succès dans CareSquad`);
                } else if (attempts > 20) {
                    clearInterval(interval);
                }
            }, 500);
        }, 1500);
    }

    // =========================================================================
    // INITIALISATION & SURVEILLANCE DU DOM (SPA RESILIENT)
    // =========================================================================

    if (isIdomed()) {
        // Injection initiale
        injectMessageButtons();
        injectFloatingWidget();

        // Surveillance des mutations DOM pour Idomed (nouvelles discussions, arrivée de messages)
        const observer = new MutationObserver(() => {
            injectMessageButtons();
            injectFloatingWidget();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // Vérification périodique de sécurité
        setInterval(() => {
            injectMessageButtons();
            injectFloatingWidget();
        }, 1200);

    } else if (isCaresquad()) {
        runCaresquadFallback();
    }

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Pont_Idomed_x_Caresquad :', err);
    }
})();
})();