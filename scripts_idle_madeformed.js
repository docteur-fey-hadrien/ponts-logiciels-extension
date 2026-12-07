// PONTS LOGICIELS — BUNDLE DOCUMENT_IDLE (madeformed)
(async function() {
    try { if (window.__PONTS_GM_READY__) await window.__PONTS_GM_READY__; } catch (e) {}

/* ============================================================================
 * MODULE : Cockpit_Clinique_V12 (WEDA x MFM x SISRA - Cockpit Clinique V12.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Cockpit_Clinique_V12')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["weda.fr", "caresquad.fr", "madeformed.com", "ameli.fr", "monespacesante.fr", "esante.gouv.fr", "sante.gouv.fr"];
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
// @name         WEDA x MFM x SISRA - Cockpit Clinique
// @namespace    http://tampermonkey.net/
// @version      12.15.0
// @description  Barre libérée (Quarantaine DOM), Outils dans un carré spécial compact, Vidal à sa place normale, boutons Idomed/Heidi/Ameli/DMP/CareSquad compacts avec comptage dynamique des tâches CareSquad et extraction/collage NIR/INS fiabilisés (Survie e-CPS & Pro Santé Connect), et pastille flottante déplaçable Fin de consultation (check-list + formulaire 0 Consignes fin de consultation)
// @author       Votre Ingénieur Informaticien
// @match        https://*.weda.fr/*
// @exclude      https://secure.weda.fr/*PopUp*
// @exclude      https://secure.weda.fr/*Popup*
// @exclude      https://*.weda.fr/*PopUp*
// @exclude      https://*.weda.fr/*Popup*
// @exclude      https://secure.weda.fr/FolderMedical/DrawChartForm.aspx*
// @match        https://app.caresquad.fr/*
// @match        https://*.caresquad.fr/*
// @match        https://pro.madeformed.com/*
// @match        https://*.ameli.fr/*
// @match        https://espacepro.ameli.fr/*
// @match        https://portail.ameli.fr/*
// @match        https://authentification.ameli.fr/*
// @match        https://wps-psc.dmp.monespacesante.fr/*
// @match        https://*.dmp.monespacesante.fr/*
// @match        https://wallet.esante.gouv.fr/*
// @match        https://psc.esante.gouv.fr/*
// @match        https://pro.sante.gouv.fr/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @run-at       document-end
// @updateURL    http://localhost:8000/WEDA%20x%20MFM%20x%20SISRA%20-%20Cockpit%20Clinique%20V12.user.js
// @downloadURL  http://localhost:8000/WEDA%20x%20MFM%20x%20SISRA%20-%20Cockpit%20Clinique%20V12.user.js
// ==/UserScript==

(function() {
    'use strict';
    const VERSION_COCKPIT_V12 = '12.15.0';

    // =========================================================================
    // MODULE 1 : PILOTE MADE FOR MED
    // =========================================================================
    if (window.location.href.includes('madeformed.com')) {
        return;
    }

    // =========================================================================
    // MODULE 2 : STYLES DU COCKPIT WEDA
    // =========================================================================
    if (location.hostname.includes('weda.fr')) {
        const style = document.createElement('style');
        style.innerHTML = `
            .cockpit-pills {
                display: inline-flex; align-items: center; justify-content: center;
                height: 22px; min-width: 22px; padding: 0 4px; margin: 0 1px;
                background: #1e293b; color: #f8fafc !important;
                border-radius: 4px; font-family: system-ui, sans-serif;
                font-size: 11px; font-weight: 600; cursor: pointer;
                border: 1px solid #475569; transition: all 0.15s ease-in-out;
                position: relative; text-decoration: none !important; vertical-align: middle;
                white-space: nowrap; line-height: 1; letter-spacing: -0.2px;
            }
            .cockpit-pills:hover { filter: brightness(1.2); }
            .pill-ameli { background: #3A7BD5 !important; border-color: #2A62AB !important; }
            .pill-dmp { background: #4E9B8F !important; border-color: #3B7D74 !important; }
            .pill-idomed { background: #348E72 !important; border-color: #2B825B !important; }
            .pill-heidi { background: #E5A910 !important; border-color: #C98606 !important; }
            .pill-caresquad { background: #6366f1 !important; border-color: #4f46e5 !important; }
            
            .vidal-menu-container {
                position: absolute; top: 30px; right: 0;
                background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;
                box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2); z-index: 999999;
                min-width: 220px; padding: 6px 0; display: none; text-align: left;
            }
            .vidal-menu-item {
                padding: 9px 14px; display: flex; align-items: center;
                font-family: system-ui, sans-serif; font-size: 13px; color: #334155;
                font-weight: 500; cursor: pointer; transition: background 0.1s;
            }
            .vidal-menu-item:hover { background: #f1f5f9; color: #0284c7; }
            .vidal-menu-item span.emoji { margin-right: 10px; font-size: 15px; }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // UTILITAIRES WEDA : EXTRACTION EXACTE DU NIR DU PATIENT
    // =========================================================================
    function cleanAndValidateNIR(rawText) {
        if (!rawText) return null;
        // Supprime tout ce qui n'est pas un chiffre (\D supprime espaces, insécables, tirets, etc.)
        const clean = String(rawText).replace(/\D/g, '');
        if (clean.length >= 13) {
            // Un NIR français complet fait 13 (sans clé) ou 15 caractères (avec clé)
            return clean.length > 15 ? clean.substring(0, 15) : clean;
        }
        return null;
    }

    function extractCurrentWedaNIR(directElement) {
        // 1. Élément passé directement
        if (directElement) {
            const raw = (directElement.innerText || directElement.textContent || '').trim();
            const valid = cleanAndValidateNIR(raw);
            if (valid) {
                console.log("[WEDA Cockpit] NIR extrait depuis élément direct :", raw, "->", valid);
                return valid;
            }
        }

        // 2. Recherche standard ID et sélecteurs sur le document courant
        let nirSpan = document.getElementById('ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientSecuriteSocial')
                   || document.querySelector('span[id*="LabelPatientSecuriteSocial"]')
                   || document.querySelector('span[id*="SecuriteSocial"]');

        if (nirSpan) {
            const raw = (nirSpan.innerText || nirSpan.textContent || '').trim();
            const valid = cleanAndValidateNIR(raw);
            if (valid) {
                console.log("[WEDA Cockpit] NIR extrait depuis span :", raw, "->", valid);
                return valid;
            }
        }

        // 3. Recherche récursive dans les iframes du document
        try {
            const iframes = Array.from(document.querySelectorAll('iframe, frame'));
            for (const frame of iframes) {
                try {
                    const doc = frame.contentDocument || frame.contentWindow?.document;
                    if (doc) {
                        const frameSpan = doc.getElementById('ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientSecuriteSocial')
                                       || doc.querySelector('span[id*="LabelPatientSecuriteSocial"]')
                                       || doc.querySelector('span[id*="SecuriteSocial"]');
                        if (frameSpan) {
                            const valid = cleanAndValidateNIR(frameSpan.innerText || frameSpan.textContent);
                            if (valid) {
                                console.log("[WEDA Cockpit] NIR extrait depuis iframe :", valid);
                                return valid;
                            }
                        }
                    }
                } catch (e) {}
            }
        } catch (e) {}

        // 4. Recherche dans window.top et ses iframes (si contexte multi-cadres)
        if (window.top && window.top !== window) {
            try {
                const topSpan = window.top.document.getElementById('ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientSecuriteSocial')
                             || window.top.document.querySelector('span[id*="LabelPatientSecuriteSocial"]');
                if (topSpan) {
                    const valid = cleanAndValidateNIR(topSpan.innerText || topSpan.textContent);
                    if (valid) {
                        console.log("[WEDA Cockpit] NIR extrait depuis window.top :", valid);
                        return valid;
                    }
                }
            } catch (e) {}
        }

        // 5. Recherche par motif Regex sur tous les spans de classe label ou onclick CopyTextToClipboard
        try {
            const candidateSpans = Array.from(document.querySelectorAll('span.label, span[onclick*="CopyTextToClipboard"], span[title*="copier" i]'));
            for (const sp of candidateSpans) {
                const valid = cleanAndValidateNIR(sp.innerText || sp.textContent);
                if (valid) {
                    console.log("[WEDA Cockpit] NIR extrait par scanning de span :", valid);
                    return valid;
                }
            }
        } catch (e) {}

        console.warn("[WEDA Cockpit] Element LabelPatientSecuriteSocial / NIR introuvable.");
        return null;
    }

    function triggerOpenAmeli(nir) {
        if (!nir) nir = extractCurrentWedaNIR();
        if (nir && nir.length >= 13) {
            console.log("[WEDA Cockpit] Envoi vers AmeliPro avec NIR :", nir);
            GM_setValue('AMELI_PENDING_NIR', nir);
            GM_setValue('AMELI_PENDING_TS', Date.now());
            try { navigator.clipboard.writeText(nir); } catch(e) {}
            window.open(`https://espacepro.ameli.fr/page-accueil-ihm/#nir=${encodeURIComponent(nir)}`, '_blank');
        } else {
            console.warn("[WEDA Cockpit] Aucun NIR trouvé, ouverture AmeliPro standard.");
            window.open('https://espacepro.ameli.fr/page-accueil-ihm/', '_blank');
        }
    }

    function triggerOpenDMP(nir) {
        if (!nir) nir = extractCurrentWedaNIR();
        if (nir && nir.length >= 13) {
            console.log("[WEDA Cockpit] Envoi vers DMP avec NIR :", nir);
            GM_setValue('DMP_PENDING_NIR', nir);
            GM_setValue('DMP_PENDING_TS', Date.now());
            try { navigator.clipboard.writeText(nir); } catch(e) {}
            window.open(`https://wps-psc.dmp.monespacesante.fr/mespatients/raz#nir=${encodeURIComponent(nir)}`, '_blank');
        } else {
            console.warn("[WEDA Cockpit] Aucun NIR trouvé, ouverture DMP standard.");
            window.open('https://wps-psc.dmp.monespacesante.fr/mespatients/raz', '_blank');
        }
    }

    function triggerOpenHeidiNewSession() {
        console.log("[WEDA Cockpit] Demande d'ouverture Heidi avec création d'une nouvelle session d'office...");
        let pontDeclenche = false;

        // 1. Tenter via CustomEvent vers le pont Bouclier (Connecteur Heidi Shield)
        try {
            const evt = new CustomEvent('AUTO_HH_START_SESSION', {
                bubbles: true,
                cancelable: true,
                detail: { trigger: 'cockpit' }
            });
            window.dispatchEvent(evt);
            if (evt.defaultPrevented) {
                pontDeclenche = true;
            }
            if (!pontDeclenche && window.top && window.top !== window) {
                const evtTop = new CustomEvent('AUTO_HH_START_SESSION', {
                    bubbles: true,
                    cancelable: true,
                    detail: { trigger: 'cockpit' }
                });
                window.top.dispatchEvent(evtTop);
                if (evtTop.defaultPrevented) {
                    pontDeclenche = true;
                }
            }
        } catch (e) {}

        // 2. Tenter via fonction directe si exposée par le pont
        if (!pontDeclenche) {
            try {
                const fn = window.demarrerSessionHeidiAutoHH || (window.top && window.top.demarrerSessionHeidiAutoHH);
                if (typeof fn === 'function') {
                    fn('cockpit');
                    pontDeclenche = true;
                }
            } catch (e) {}
        }

        // 3. Secours autonome : si le pont Bouclier n'est pas actif dans cette fenêtre,
        // ouvrir Heidi avec le hash AUTO_HH_LAUNCH pour forcer l'ouverture d'une nouvelle session d'office
        if (!pontDeclenche) {
            const launchId = 'launch_cockpit_' + Date.now();
            const urlHeidi = 'https://scribe.heidihealth.com/#AUTO_HH_LAUNCH=' + encodeURIComponent(launchId);
            window.open(urlHeidi, '_blank');
        }
    }

    // =========================================================================
    // MODULE 3 : INJECTION DES BOUTONS DU HAUT (WEDA)
    // =========================================================================
    function updateCareSquadBadge(element) {
        const btn = element || document.getElementById('cp-caresquad');
        if (!btn) return;
        const count = GM_getValue('CARESQUAD_MY_TASKS_COUNT', null);
        const targetUser = GM_getValue('CARESQUAD_LOGGED_USER_NAME', 'Hadrien FEY');
        let badgeHtml = '';
        let tooltip = `CareSquad [${targetUser}] : Tâches (https://app.caresquad.fr/tasks)\n(Clic gauche : ouvrir / Clic droit : changer de praticien)`;

        if (count !== null && count !== undefined) {
            const num = parseInt(count, 10) || 0;
            if (num > 0) {
                badgeHtml = `<span style="display:inline-flex; align-items:center; justify-content:center; background:#ef4444; color:#ffffff; border-radius:7px; padding:0 3px; font-size:9px; font-weight:800; height:13px; line-height:13px; margin-left:2px; box-shadow:0 1px 2px rgba(0,0,0,0.35); vertical-align:middle;">${num}</span>`;
                tooltip = `CareSquad [${targetUser}] : ${num} tâche(s) assignée(s) en attente\n(Clic gauche : ouvrir / Clic droit : changer de praticien)`;
            } else {
                tooltip = `CareSquad [${targetUser}] : Aucune tâche en attente\n(Clic gauche : ouvrir / Clic droit : changer de praticien)`;
            }
        }
        btn.innerHTML = `CS${badgeHtml}`;
        btn.title = tooltip;

        const menuItem = document.getElementById('item-caresquad');
        if (menuItem) {
            const countStr = (count !== null && count !== undefined && parseInt(count, 10) > 0) ? ` (${count})` : '';
            menuItem.innerHTML = `<span class="emoji">📋</span>CareSquad Tâches [${targetUser}]${countStr}`;
        }
    }

    function buildWedaCockpit() {
        const container = document.querySelector('td[style*="width: 1px"]') || document.querySelector('.ConteneurMenuHautDroit');
        if (!container) return;

        if (!container.getAttribute('data-cockpit-init')) {
            container.innerHTML = '';
            container.setAttribute('data-cockpit-init', 'true');
            container.style.whiteSpace = 'nowrap';
        }

        // Suppression des doublons en haut à droite (déportés vers la Capsule Patient Unifiée)
        ['cp-ameli', 'cp-dmp', 'cp-idomed', 'cp-heidi'].forEach((id) => {
            const dup = document.getElementById(id);
            if (dup) dup.remove();
        });
        if (!document.getElementById('cp-caresquad')) {
            const b = document.createElement('a'); b.id = 'cp-caresquad'; b.className = 'cockpit-pills pill-caresquad';
            b.style.padding = '0 3px';
            b.href = 'https://app.caresquad.fr/tasks';
            b.target = '_blank';
            b.onclick = (e) => { 
                e.preventDefault(); 
                window.open('https://app.caresquad.fr/tasks', '_blank'); 
            };
            b.oncontextmenu = (e) => {
                e.preventDefault();
                const current = GM_getValue('CARESQUAD_LOGGED_USER_NAME', 'Hadrien FEY');
                const custom = prompt("Nom du praticien suivi dans CareSquad pour le comptage des tâches (ex: Hadrien FEY, Ines DEHBI, Lou SILVENTE...) :\n(Laissez vide pour réactiver la détection 100% automatique de la session)", current);
                if (custom !== null) {
                    const clean = custom.trim();
                    if (clean) {
                        GM_setValue('CARESQUAD_LOGGED_USER_NAME', clean);
                        GM_setValue('CARESQUAD_USER_MANUAL_OVERRIDE', true);
                    } else {
                        GM_deleteValue('CARESQUAD_USER_MANUAL_OVERRIDE');
                    }
                    updateCareSquadBadge();
                }
            };
            container.appendChild(b);
            updateCareSquadBadge(b);
        } else {
            updateCareSquadBadge();
        }

        // Carré spécial pour les outils
        if (!document.getElementById('cp-tools-menu')) {
            const wrapper = document.createElement('a');
            wrapper.id = 'cp-tools-menu';
            wrapper.className = 'cockpit-pills';
            wrapper.style.display = 'inline-flex'; wrapper.style.position = 'relative'; wrapper.style.verticalAlign = 'middle';
            wrapper.style.zIndex = '999999';
            wrapper.title = '🚀 Outils & Raccourcis (Menu rapide)';
            wrapper.innerHTML = `<span style="font-size:12px;">🚀</span>`;

            const menu = document.createElement('div');
            menu.className = 'vidal-menu-container';
            menu.innerHTML = `
                <div class="vidal-menu-item" id="item-sisra"><span class="emoji">💬</span>SISRA Messagerie</div>
                <div class="vidal-menu-item" id="item-ameli"><span class="emoji">🏥</span>AmeliPro</div>
                <div class="vidal-menu-item" id="item-heidi-scribe"><span class="emoji">🎙️</span>Heidi Scribe</div>
                <div class="vidal-menu-item" id="item-caresquad"><span class="emoji">📋</span>CareSquad Tâches</div>
                <div class="vidal-menu-item" id="item-ebim"><span class="emoji">⚡</span>eBim (Mistral AI)</div>
                <div class="vidal-menu-item" id="item-vera"><span class="emoji">🩺</span>Vera Health AI</div>
                <div class="vidal-menu-item" id="item-antibioclic"><span class="emoji">🦠</span>Antibioclic</div>
                <div class="vidal-menu-item" id="item-dmp"><span class="emoji">📁</span>DMP</div>
                <div class="vidal-menu-item" id="item-home"><span class="emoji">🏡</span>Le Home (Curtafond)</div>
                <div class="vidal-menu-item" id="item-seillon"><span class="emoji">🌳</span>Seillon Repos (Péronnas)</div>
                <div class="vidal-menu-item" id="item-pergola"><span class="emoji">🍷</span>Pergola (Bourg)</div>
                <div class="vidal-menu-item" id="item-peupliers"><span class="emoji">🌲</span>Peupliers (Bourg)</div>
                <div class="vidal-menu-item" id="item-heidi-chat"><span class="emoji">🤖</span>Heidi Chat (Réf)</div>
                <div class="vidal-menu-item" id="item-website"><span class="emoji">🌐</span>Mon Site Internet</div>
            `;
            wrapper.appendChild(menu);

            menu.querySelector('#item-sisra').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://www.sante-ra.fr/messagerie', '_blank'); };
            menu.querySelector('#item-ameli').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; triggerOpenAmeli(extractCurrentWedaNIR()); };
            menu.querySelector('#item-heidi-scribe').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; triggerOpenHeidiNewSession(); };
            menu.querySelector('#item-caresquad').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://app.caresquad.fr/tasks', '_blank'); };
            menu.querySelector('#item-ebim').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://chat.mistral.ai/chat', '_blank'); };
            menu.querySelector('#item-vera').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://www.verahealth.ai/fr/', '_blank'); };
            menu.querySelector('#item-antibioclic').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://antibioclic.com/', '_blank'); };
            menu.querySelector('#item-dmp').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; triggerOpenDMP(extractCurrentWedaNIR()); };
            menu.querySelector('#item-home').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://authentication.korian.cloud/user/auth/chooseschema?level=2&sourceURL=https%3A%2F%2Fauthentication.korian.cloud%2Fsamlv2%2FAccueilAuth%2FIdPAccess%2F17FD2E72DF2FA728%3FtabId%3D398967527', '_blank'); };
            menu.querySelector('#item-seillon').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://b.netsoins.com/', '_blank'); };
            menu.querySelector('#item-pergola').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://emera.netsoins.com/', '_blank'); };
            menu.querySelector('#item-peupliers').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://peupliers01000.titanlink.eu/TW_16700', '_blank'); };
            menu.querySelector('#item-heidi-chat').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://scribe.heidihealth.com/fr-FR/scribe/chat', '_blank'); };
            menu.querySelector('#item-website').onclick = (e) => { e.stopPropagation(); menu.style.display = 'none'; window.open('https://docteur-fey.sante.pro/', '_blank'); };

            let timeoutId;
            wrapper.addEventListener('mouseenter', () => { 
                clearTimeout(timeoutId);
                menu.style.display = 'block'; 
            });
            wrapper.addEventListener('mouseleave', () => { 
                timeoutId = setTimeout(() => {
                    menu.style.display = 'none'; 
                }, 350); 
            });
            container.appendChild(wrapper);
        }

        const idomedIcon = document.getElementById('idomed_icon');
        if (idomedIcon && !idomedIcon.getAttribute('data-cockpit')) {
            idomedIcon.setAttribute('data-cockpit', 'true');
            idomedIcon.removeAttribute('onclick');
            const preventAll = (e) => { e.preventDefault(); e.stopPropagation(); };
            idomedIcon.addEventListener('mousedown', preventAll, true);
            idomedIcon.addEventListener('mouseup', preventAll, true);
            idomedIcon.addEventListener('click', (e) => {
                preventAll(e);
                window.open('https://web.idomed.fr', '_blank'); 
            }, true);
        }
    }

    // Injection des raccourcis Ameli / DMP dans le tiroir de la Capsule Patient Unifiée
    function injectPatientHeaderShortcuts() {
        document.querySelectorAll('.weda-ins-shortcuts').forEach(el => el.remove());

        const capsule = (typeof window.getOrCreateWedaPatientCapsule === 'function')
            ? window.getOrCreateWedaPatientCapsule(document)
            : null;

        if (capsule) {
            if (!document.getElementById('weda-capsule-ameli-btn')) {
                const ameliBtn = document.createElement('button');
                ameliBtn.id = 'weda-capsule-ameli-btn';
                ameliBtn.type = 'button';
                ameliBtn.innerHTML = '🏥 Ameli';
                ameliBtn.style.background = '#0284c7';
                ameliBtn.title = 'AmeliPro (Ouvrir avec le NIR du patient)';
                ameliBtn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerOpenAmeli(extractCurrentWedaNIR());
                };
                capsule.insertDrawer(ameliBtn, 7);
            }
            if (!document.getElementById('weda-capsule-dmp-btn')) {
                const dmpBtn = document.createElement('button');
                dmpBtn.id = 'weda-capsule-dmp-btn';
                dmpBtn.type = 'button';
                dmpBtn.innerHTML = '📁 DMP';
                dmpBtn.style.background = '#16a34a';
                dmpBtn.title = 'DMP - Mon Espace Santé (Ouvrir avec le NIR du patient)';
                dmpBtn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerOpenDMP(extractCurrentWedaNIR());
                };
                capsule.insertDrawer(dmpBtn, 8);
            }
            return;
        }

        const nirSpan = document.getElementById('ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientSecuriteSocial')
                     || document.querySelector('span[id*="LabelPatientSecuriteSocial"]');
        if (!nirSpan) return;

        const parent = nirSpan.parentNode;
        if (!parent) return;

        const shortcutsDiv = document.createElement('span');
        shortcutsDiv.className = 'weda-ins-shortcuts';
        shortcutsDiv.style.cssText = 'margin-left: 10px; display: inline-flex; gap: 5px; vertical-align: middle;';

        const ameliBtn = document.createElement('a');
        ameliBtn.innerHTML = `🏥`;
        ameliBtn.style.cssText = 'cursor:pointer; background:#0284c7; color:#fff !important; border-radius:4px; padding:1px 5px; font-size:12px; text-decoration:none; box-shadow: 0 1px 3px rgba(0,0,0,0.2); transition: filter 0.2s;';
        ameliBtn.title = 'AmeliPro (Ouvrir avec cet INS)';
        ameliBtn.onclick = (e) => {
            e.preventDefault();
            const nir = extractCurrentWedaNIR(nirSpan);
            triggerOpenAmeli(nir);
        };

        const dmpBtn = document.createElement('a');
        dmpBtn.innerHTML = `📁`;
        dmpBtn.style.cssText = 'cursor:pointer; background:#16a34a; color:#fff !important; border-radius:4px; padding:1px 5px; font-size:12px; text-decoration:none; box-shadow: 0 1px 3px rgba(0,0,0,0.2); transition: filter 0.2s;';
        dmpBtn.title = 'DMP (Ouvrir avec cet INS)';
        dmpBtn.onclick = (e) => {
            e.preventDefault();
            const nir = extractCurrentWedaNIR(nirSpan);
            triggerOpenDMP(nir);
        };

        shortcutsDiv.appendChild(ameliBtn);
        shortcutsDiv.appendChild(dmpBtn);
        parent.insertBefore(shortcutsDiv, nirSpan.nextSibling);
    }

    if (location.hostname.includes('weda.fr')) {
        try {
            GM_addValueChangeListener('CARESQUAD_MY_TASKS_COUNT', () => {
                updateCareSquadBadge();
            });
            GM_addValueChangeListener('CARESQUAD_LOGGED_USER_NAME', () => {
                updateCareSquadBadge();
            });
        } catch (e) {}

        setInterval(() => {
            buildWedaCockpit();
            injectPatientHeaderShortcuts();
        }, 1500);
    }

    // =========================================================================
    // MODULE 4 : INTERCEPTION DU CLIC PATIENT (La Quarantaine DOM)
    // =========================================================================
    function executeWedaSearch(patientName) {
        if (!patientName) return;
        const cleanName = patientName.replace(/\s+/g, ' ').trim();
        const searchInput = document.querySelector('input[placeholder*="Rechercher"], input[title*="patient"], #txRecherche, input[name*="txRecherche"]');

        if (searchInput) {
            searchInput.value = cleanName;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            searchInput.dispatchEvent(new Event('change', { bubbles: true }));
            searchInput.focus();

            // 1. Déclenche Entrée
            searchInput.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: 13, key: 'Enter' }));

            // 2. Cherche la Loupe WEDA à côté et clique dessus
            setTimeout(() => {
                const loupe = document.querySelector('input[src*="loupe"], input[src*="search"], a[onclick*="Recherche"], button[title*="Rechercher"]');
                if (loupe) loupe.click();
            }, 50);
        }
    }

    function getPatientName(target) {
        if (target.tagName === 'TD' && target.getAttribute('style') && target.getAttribute('style').includes('white-space')) {
            const txt = target.innerText.trim();
            if (txt && !txt.includes('Expéditeur') && !txt.includes('Destinataire') && !txt.includes('/')) return txt;
        }
        const box = target.closest('.pitdivexpselected, .pitdivdestselected');
        if (box) {
            const tds = Array.from(box.querySelectorAll('td[style*="white-space"]'));
            const nameTd = tds.find(t => {
                const txt = t.innerText.trim();
                return txt && !txt.includes('Expéditeur') && !txt.includes('Destinataire') && !txt.includes('/');
            });
            if (nameTd) return nameTd.innerText.trim();
        }
        return null;
    }

    if (location.hostname.includes('weda.fr')) {
        window.addEventListener('click', function(e) {
            const isInLegalZone = e.target.closest('.pitdivexpselected, .pitdivdestselected, #ContentPlaceHolder1_TreeViewPostItReads');
            if (!isInLegalZone) return;

            const patientName = getPatientName(e.target);
            if (!patientName) return;

            e.preventDefault();
            e.stopImmediatePropagation();

            const visualBox = e.target.closest('.pitdivexpselected, .pitdivdestselected') || e.target;
            visualBox.style.outline = "2px solid #22c55e";
            setTimeout(() => visualBox.style.outline = "none", 400);

            executeWedaSearch(patientName);
        }, true);

        window.addEventListener('contextmenu', function(e) {
            const isInLegalZone = e.target.closest('.pitdivexpselected, .pitdivdestselected, #ContentPlaceHolder1_TreeViewPostItReads');
            if (!isInLegalZone) return;

            const patientName = getPatientName(e.target);
            if (!patientName) return;

            e.preventDefault();
            e.stopImmediatePropagation();

            const box = e.target.closest('.pitdivexpselected, .pitdivdestselected');
            const commentElem = box ? box.querySelector('.pitdivcomment') : null;
            const commentText = commentElem ? commentElem.innerText.trim() : '';

            if (commentText) {
                try {
                    sessionStorage.setItem('pending_local_observation_import', `[Tâche WEDA] : ${commentText}`);
                } catch (err) {}
                
                if (box) {
                    box.style.outline = "2px solid #f97316";
                    setTimeout(() => box.style.outline = "none", 400);
                }
            }
            executeWedaSearch(patientName);
        }, true);

        // =========================================================================
        // MODULE 5 : AUTO-INJECTION OBSERVATION LOCALE À L'ONGLET
        // =========================================================================
        setInterval(() => {
            let obsToInject = null;
            try {
                obsToInject = sessionStorage.getItem('pending_local_observation_import');
            } catch (err) {}

            if (!obsToInject) return;

            const obsTextarea = document.querySelector('textarea[id*="Observation"], textarea[id*="txTexte"], textarea[name*="Observation"]');
            if (obsTextarea) {
                obsTextarea.value = obsTextarea.value.trim() ? `${obsTextarea.value.trim()}\n\n${obsToInject}` : obsToInject;
                obsTextarea.dispatchEvent(new Event('input', { bubbles: true }));
                obsTextarea.dispatchEvent(new Event('change', { bubbles: true }));

                try {
                    sessionStorage.removeItem('pending_local_observation_import');
                } catch (err) {}

                obsTextarea.style.boxShadow = "0 0 12px 2px #f97316";
                setTimeout(() => obsTextarea.style.boxShadow = "none", 2000);
            }
        }, 1500);

        // =========================================================================
        // MODULE 5B : PASTILLE FLOTTANTE FIN DE CONSULTATION (WEDA)
        // =========================================================================
        (function initModuleFinConsultationWeda() {
            if (window.top !== window.self) return;

            const pathLower = (location.pathname || '').toLowerCase();
            const excludedPathTokens = [
                '/vitalzen/', '/dmp', 'popup', 'binarydata',
                'drawchartform', 'wedaechanges', 'hprimform', '/folderagenda/'
            ];
            if (excludedPathTokens.some(tok => pathLower.includes(tok))) return;

            const FIN_CONSULT_POS_KEY = 'WEDA_FIN_CONSULT_PILL_POS';
            const FIN_CONSULT_PENDING_KEY = 'WEDA_FIN_CONSULT_PENDING_FORM';
            const FIN_CONSULT_WIDGET_OPEN_KEY = 'WEDA_FIN_CONSULT_WIDGET_OPEN';
            const FIN_CONSULT_WIDGET_TTL_MS = 2 * 60 * 60 * 1000;
            const FIN_CONSULT_CHECKS_PREFIX = 'WEDA_FIN_CONSULT_CHECKS_';
            const FIN_CONSULT_ITEMS = [
                { id: 'facture', icon: '💶', label: 'As-tu facturé ?' },
                { id: 'suivi', icon: '📅', label: 'As-tu prévu la suite de son suivi ?' },
                { id: 'ordos', icon: '💊', label: 'As-tu généré toutes les ordos ?' },
                { id: 'arret', icon: '📝', label: "As-tu fait l'arrêt ?" }
            ];

            function normalizeText(str) {
                return String(str || '')
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .toLowerCase()
                    .replace(/\s+/g, ' ')
                    .trim();
            }

            function isFinConsultEnabledInProfile() {
                try {
                    if (typeof GM_getValue === 'function') {
                        let prof = GM_getValue('PONTS_ACTIVE_PROFILE_DATA', null);
                        if (typeof prof === 'string') prof = JSON.parse(prof);
                        if (prof && typeof prof === 'object' && typeof prof.finDeConsultEnabled === 'boolean') {
                            return prof.finDeConsultEnabled;
                        }
                    }
                } catch (e) {}
                return true;
            }

            function removeFinConsultUiIfDisabled() {
                if (isFinConsultEnabledInProfile()) return false;
                const pill = document.getElementById('weda-fin-consult-pill');
                if (pill) pill.remove();
                const widget = document.getElementById('weda-fin-consult-widget');
                if (widget) widget.remove();
                return true;
            }

            function getCurrentPatDk() {
                const m = (location.search || '').match(/[?&]pat_?dk=([^&]+)/i);
                if (m && m[1]) {
                    try {
                        return decodeURIComponent(m[1]).trim() || 'default';
                    } catch (e) {
                        return m[1].trim() || 'default';
                    }
                }
                const patEl = document.querySelector('.patient-name, #ContentPlaceHolder1_LabelPatient, span[id*="LabelNomPrenom"]');
                const patText = normalizeText(patEl ? patEl.textContent : '');
                return patText || 'default';
            }

            function findFormulaireMenuLink() {
                const allNavLinks = Array.from(document.querySelectorAll('a[onclick*="MenuNavigate"]'));
                const byPostback = allNavLinks.find(a => {
                    const oc = a.getAttribute('onclick') || '';
                    return /MenuNavigate['"]\s*,\s*['"]0\\+5['"]/i.test(oc);
                });
                if (byPostback) return byPostback;

                const level2Links = Array.from(document.querySelectorAll('[id*="MenuNavigate"] a.level2'));
                return level2Links.find(a => normalizeText(a.textContent).startsWith('formulaire')) || null;
            }

            function findConsignesFinConsultLink() {
                const links = Array.from(document.querySelectorAll('a[id*="LinkButtonGlossaireTitre"]'));
                const exact = links.find(a => /^0\s*consignes?\s*(de\s*)?fin\s*de\s*consultation/i.test(normalizeText(a.textContent)));
                if (exact) return exact;
                return links.find(a => {
                    const t = normalizeText(a.textContent);
                    return t.includes('consigne') && t.includes('fin de consultation');
                }) || null;
            }

            function isPatientDossierPage() {
                const p = (location.pathname || '').toLowerCase();
                if (findFormulaireMenuLink()) return true;
                if (p.includes('/foldermedical/formulaireform.aspx')) return true;
                return p.includes('/foldermedical/') && /[?&]pat_?dk=/i.test(location.search || '');
            }

            function showFinConsultToast(msg, tone = 'success') {
                if (!document.body) return;
                const oldToast = document.getElementById('weda-fin-consult-toast');
                if (oldToast) oldToast.remove();

                const palette = tone === 'warning'
                    ? { bg: '#b45309', border: '#fcd34d' }
                    : (tone === 'error' ? { bg: '#991b1b', border: '#fca5a5' } : { bg: '#065f46', border: '#6ee7b7' });

                const toast = document.createElement('div');
                toast.id = 'weda-fin-consult-toast';
                toast.textContent = msg;
                toast.style.cssText = `position: fixed; bottom: 74px; right: 22px; z-index: 2147483647; background: ${palette.bg}; color: #ffffff; border: 1px solid ${palette.border}; border-radius: 10px; padding: 9px 14px; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; font-weight: 700; box-shadow: 0 8px 24px rgba(0,0,0,0.28); max-width: 340px; pointer-events: none; transition: opacity 0.2s ease;`;
                document.body.appendChild(toast);

                setTimeout(() => {
                    if (toast.isConnected) {
                        toast.style.opacity = '0';
                        setTimeout(() => toast.remove(), 220);
                    }
                }, 3500);
            }

            function getChecksStorageKey() {
                return FIN_CONSULT_CHECKS_PREFIX + getCurrentPatDk();
            }

            function loadChecks() {
                const fallback = {};
                FIN_CONSULT_ITEMS.forEach(it => { fallback[it.id] = false; });
                try {
                    const raw = sessionStorage.getItem(getChecksStorageKey());
                    if (!raw) return fallback;
                    const parsed = JSON.parse(raw);
                    if (!parsed || typeof parsed !== 'object') return fallback;
                    FIN_CONSULT_ITEMS.forEach(it => {
                        fallback[it.id] = Boolean(parsed[it.id]);
                    });
                    return fallback;
                } catch (e) {
                    return fallback;
                }
            }

            function saveChecks(state) {
                try {
                    sessionStorage.setItem(getChecksStorageKey(), JSON.stringify(state));
                } catch (e) {}
            }

            function countChecked(state) {
                return FIN_CONSULT_ITEMS.reduce((acc, it) => acc + (state[it.id] ? 1 : 0), 0);
            }

            function updatePillBadge(state) {
                const badge = document.getElementById('weda-fin-consult-pill-badge');
                if (!badge) return;
                const currentState = state || loadChecks();
                const n = countChecked(currentState);
                if (n <= 0) {
                    badge.style.display = 'none';
                    badge.textContent = '';
                    return;
                }
                badge.style.display = 'inline-flex';
                badge.textContent = `${n}/${FIN_CONSULT_ITEMS.length}`;
                badge.style.background = n === FIN_CONSULT_ITEMS.length ? '#10b981' : '#f59e0b';
                badge.style.color = n === FIN_CONSULT_ITEMS.length ? '#ffffff' : '#1e293b';
            }

            let pendingTimerId = null;

            function processPendingFinConsultForm() {
                const p = (location.pathname || '').toLowerCase();
                if (!p.includes('/foldermedical/formulaireform.aspx')) return;

                let raw = null;
                try {
                    raw = sessionStorage.getItem(FIN_CONSULT_PENDING_KEY);
                } catch (e) {}
                if (!raw) return;

                let pending = null;
                try {
                    pending = JSON.parse(raw);
                } catch (e) {}
                if (!pending || !pending.ts || (Date.now() - pending.ts > 45000)) {
                    try { sessionStorage.removeItem(FIN_CONSULT_PENDING_KEY); } catch (e) {}
                    return;
                }

                const targetLink = findConsignesFinConsultLink();
                if (targetLink) {
                    try { sessionStorage.removeItem(FIN_CONSULT_PENDING_KEY); } catch (e) {}
                    if (pendingTimerId) {
                        clearInterval(pendingTimerId);
                        pendingTimerId = null;
                    }
                    showFinConsultToast('✅ Ouverture de « 0 Consignes fin de consultation »...', 'success');
                    targetLink.click();
                    return;
                }

                const existingTemplates = document.querySelectorAll('a[id*="LinkButtonGlossaireTitre"]');
                if (existingTemplates.length > 0 && !pending.retried) {
                    const radios = Array.from(document.querySelectorAll('input[type="radio"]'));
                    const matchRadio = radios.find(r => {
                        if (r.checked) return false;
                        const lbl = (r.id && document.querySelector(`label[for="${CSS.escape(r.id)}"]`)) || r.closest('label');
                        const txt = normalizeText(lbl ? lbl.textContent : (r.parentElement ? r.parentElement.textContent : ''));
                        return /formulaire de suivi|tous/.test(txt);
                    });
                    if (matchRadio) {
                        pending.retried = true;
                        try {
                            sessionStorage.setItem(FIN_CONSULT_PENDING_KEY, JSON.stringify(pending));
                        } catch (e) {}
                        matchRadio.click();
                    }
                }
            }

            function loadWidgetOpenState() {
                try {
                    const raw = sessionStorage.getItem(FIN_CONSULT_WIDGET_OPEN_KEY);
                    if (!raw) return null;
                    const parsed = JSON.parse(raw);
                    if (!parsed || !parsed.open || !parsed.ts) return null;
                    if (Date.now() - Number(parsed.ts) > FIN_CONSULT_WIDGET_TTL_MS) {
                        sessionStorage.removeItem(FIN_CONSULT_WIDGET_OPEN_KEY);
                        return null;
                    }
                    const currentPatDk = getCurrentPatDk();
                    if (parsed.patDk && currentPatDk && parsed.patDk !== currentPatDk) {
                        return null;
                    }
                    return { open: true, collapsed: Boolean(parsed.collapsed) };
                } catch (e) {
                    return null;
                }
            }

            function saveWidgetOpenState(open, collapsed = false) {
                try {
                    if (!open) {
                        sessionStorage.removeItem(FIN_CONSULT_WIDGET_OPEN_KEY);
                        return;
                    }
                    sessionStorage.setItem(FIN_CONSULT_WIDGET_OPEN_KEY, JSON.stringify({
                        open: true,
                        collapsed: Boolean(collapsed),
                        patDk: getCurrentPatDk(),
                        ts: Date.now()
                    }));
                } catch (e) {}
            }

            function lancerFormulaireFinConsultation(opts = {}) {
                const p = (location.pathname || '').toLowerCase();
                if (p.includes('/foldermedical/formulaireform.aspx')) {
                    const directLink = findConsignesFinConsultLink();
                    if (directLink) {
                        try { sessionStorage.removeItem(FIN_CONSULT_PENDING_KEY); } catch (e) {}
                        showFinConsultToast('✅ Ouverture de « 0 Consignes fin de consultation »...', 'success');
                        directLink.click();
                        return true;
                    }
                    const existingTemplates = document.querySelectorAll('a[id*="LinkButtonGlossaireTitre"]');
                    if (existingTemplates.length === 0 && !opts.forceReload) {
                        showFinConsultToast('📝 Formulaire déjà ouvert — check-list Fin de consult affichée.', 'success');
                        return true;
                    }
                }

                const menuLink = findFormulaireMenuLink();
                if (!menuLink) {
                    if (!p.includes('/foldermedical/formulaireform.aspx')) {
                        showFinConsultToast('⚠️ Menu Formulaire introuvable sur cette page WEDA.', 'warning');
                    }
                    return false;
                }

                try {
                    sessionStorage.setItem(FIN_CONSULT_PENDING_KEY, JSON.stringify({
                        ts: Date.now(),
                        patDk: getCurrentPatDk(),
                        stage: 'select_template',
                        retried: false
                    }));
                } catch (e) {}

                menuLink.click();
                return true;
            }

            function afficherWidgetFinConsultation(initialCollapsed = false) {
                if (!document.body || !isPatientDossierPage()) return;

                let widget = document.getElementById('weda-fin-consult-widget');
                let collapsed = Boolean(initialCollapsed);

                if (widget) {
                    if (typeof widget._refreshWidgetState === 'function') {
                        widget._refreshWidgetState(collapsed);
                    }
                    return;
                }

                let state = loadChecks();

                widget = document.createElement('div');
                widget.id = 'weda-fin-consult-widget';
                widget.style.cssText = 'position: fixed; bottom: 72px; right: 22px; width: 300px; max-width: calc(100vw - 24px); z-index: 2147483200; background: #ffffff; border-radius: 12px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.28); overflow: hidden; font-family: system-ui, -apple-system, sans-serif; border: 1.5px solid #10b981;';

                const header = document.createElement('div');
                header.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 9px 11px; background: linear-gradient(135deg, #065f46, #0f172a); color: #ffffff;';
                header.innerHTML = `
                    <div style="display:flex; align-items:center; gap:6px; font-weight:800; font-size:12.5px; min-width:0;">
                        <span>🏁 Fin de consult</span>
                        <span id="weda-fin-consult-counter" style="padding:1px 7px; border-radius:999px; font-size:10.5px; font-weight:800; flex-shrink:0;"></span>
                    </div>
                    <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                        <button id="weda-fin-consult-collapse" type="button" title="Réduire / Agrandir" style="background:rgba(255,255,255,0.16); color:#ffffff; border:none; border-radius:5px; width:22px; height:22px; cursor:pointer; font-size:13px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; line-height:1;">−</button>
                        <button id="weda-fin-consult-close-x" type="button" title="Fermer" style="background:rgba(255,255,255,0.16); color:#ffffff; border:none; border-radius:5px; width:22px; height:22px; cursor:pointer; font-size:12px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; line-height:1;">✕</button>
                    </div>
                `;

                const body = document.createElement('div');
                body.id = 'weda-fin-consult-body';
                body.style.cssText = 'padding: 9px 10px 7px 10px;';

                const list = document.createElement('div');
                list.style.cssText = 'display: flex; flex-direction: column; gap: 6px;';

                const rowRefs = {};
                FIN_CONSULT_ITEMS.forEach(item => {
                    const row = document.createElement('label');
                    row.setAttribute('data-fin-consult-item', item.id);
                    row.style.cssText = 'display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px; cursor: pointer; transition: all 0.12s ease; user-select: none;';

                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    cb.checked = Boolean(state[item.id]);
                    cb.style.cssText = 'width: 15px; height: 15px; accent-color: #059669; cursor: pointer; margin: 0; flex-shrink: 0;';

                    const iconSpan = document.createElement('span');
                    iconSpan.textContent = item.icon;
                    iconSpan.style.cssText = 'font-size: 14px; line-height: 1; flex-shrink: 0;';

                    const labelSpan = document.createElement('span');
                    labelSpan.textContent = item.label;
                    labelSpan.style.cssText = 'font-size: 12px; font-weight: 700; color: #0f172a; line-height: 1.25;';

                    row.appendChild(cb);
                    row.appendChild(iconSpan);
                    row.appendChild(labelSpan);
                    list.appendChild(row);
                    rowRefs[item.id] = { row, cb };

                    cb.addEventListener('change', () => {
                        state[item.id] = cb.checked;
                        saveChecks(state);
                        refreshWidgetState();
                    });
                });
                body.appendChild(list);

                const footer = document.createElement('div');
                footer.id = 'weda-fin-consult-footer';
                footer.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px; background: #f8fafc; border-top: 1px solid #e2e8f0;';

                const leftActions = document.createElement('div');
                leftActions.style.cssText = 'display: flex; align-items: center; gap: 8px;';

                const btnCheckAll = document.createElement('button');
                btnCheckAll.id = 'weda-fin-consult-checkall';
                btnCheckAll.type = 'button';
                btnCheckAll.textContent = 'Tout cocher';
                btnCheckAll.style.cssText = 'background: none; border: none; color: #059669; font-size: 11px; font-weight: 700; cursor: pointer; padding: 2px; text-decoration: underline;';
                btnCheckAll.onclick = () => {
                    FIN_CONSULT_ITEMS.forEach(it => { state[it.id] = true; });
                    saveChecks(state);
                    refreshWidgetState();
                };

                const btnReset = document.createElement('button');
                btnReset.id = 'weda-fin-consult-reset';
                btnReset.type = 'button';
                btnReset.textContent = 'Réinitialiser';
                btnReset.style.cssText = 'background: none; border: none; color: #64748b; font-size: 11px; font-weight: 600; cursor: pointer; padding: 2px; text-decoration: underline;';
                btnReset.onclick = () => {
                    FIN_CONSULT_ITEMS.forEach(it => { state[it.id] = false; });
                    saveChecks(state);
                    refreshWidgetState();
                };

                leftActions.appendChild(btnCheckAll);
                leftActions.appendChild(btnReset);

                const btnLaunch = document.createElement('button');
                btnLaunch.id = 'weda-fin-consult-launch-btn';
                btnLaunch.type = 'button';
                btnLaunch.textContent = '📄 0 Consignes';
                btnLaunch.title = 'Ouvrir ou ré-ouvrir le formulaire 0 Consignes fin de consultation';
                btnLaunch.style.cssText = 'background: #059669; color: #ffffff; border: none; border-radius: 6px; padding: 5px 9px; font-size: 11px; font-weight: 800; cursor: pointer; box-shadow: 0 2px 6px rgba(5,150,105,0.25); flex-shrink: 0;';
                btnLaunch.onclick = () => {
                    saveWidgetOpenState(true, collapsed);
                    lancerFormulaireFinConsultation({ forceReload: true });
                };

                footer.appendChild(leftActions);
                footer.appendChild(btnLaunch);

                widget.appendChild(header);
                widget.appendChild(body);
                widget.appendChild(footer);
                document.body.appendChild(widget);

                const collapseBtn = widget.querySelector('#weda-fin-consult-collapse');
                const closeBtn = widget.querySelector('#weda-fin-consult-close-x');

                function refreshWidgetState(forceCollapsed) {
                    if (typeof forceCollapsed === 'boolean') {
                        collapsed = forceCollapsed;
                    }
                    state = loadChecks();
                    const total = FIN_CONSULT_ITEMS.length;
                    const done = countChecked(state);
                    const allDone = done === total;

                    FIN_CONSULT_ITEMS.forEach(it => {
                        const { row, cb } = rowRefs[it.id];
                        cb.checked = Boolean(state[it.id]);
                        if (cb.checked) {
                            row.style.background = '#ecfdf5';
                            row.style.border = '1.5px solid #10b981';
                        } else {
                            row.style.background = '#fffbeb';
                            row.style.border = '1.5px solid #fcd34d';
                        }
                    });

                    const counterEl = widget.querySelector('#weda-fin-consult-counter');
                    if (counterEl) {
                        counterEl.textContent = allDone ? `${done}/${total} ✅` : `${done}/${total}`;
                        counterEl.style.background = allDone ? '#10b981' : '#f59e0b';
                        counterEl.style.color = allDone ? '#ffffff' : '#1e293b';
                    }

                    body.style.display = collapsed ? 'none' : 'block';
                    footer.style.display = collapsed ? 'none' : 'flex';
                    if (collapseBtn) {
                        collapseBtn.textContent = collapsed ? '+' : '−';
                        collapseBtn.title = collapsed ? 'Agrandir' : 'Réduire';
                    }

                    updatePillBadge(state);
                }

                widget._refreshWidgetState = refreshWidgetState;

                if (collapseBtn) {
                    collapseBtn.onclick = () => {
                        collapsed = !collapsed;
                        saveWidgetOpenState(true, collapsed);
                        refreshWidgetState();
                    };
                }

                if (closeBtn) {
                    closeBtn.onclick = () => {
                        saveWidgetOpenState(false);
                        widget.remove();
                    };
                }

                refreshWidgetState();
            }

            function restaurerWidgetFinConsultationSiOuvert() {
                if (removeFinConsultUiIfDisabled()) return;
                if (!isPatientDossierPage()) return;
                const openState = loadWidgetOpenState();
                if (openState && openState.open) {
                    afficherWidgetFinConsultation(Boolean(openState.collapsed));
                }
            }

            function declencherFinConsultationDepuisPastille() {
                saveWidgetOpenState(true, false);
                afficherWidgetFinConsultation(false);
                lancerFormulaireFinConsultation();
            }

            function clampPillToViewport(pill, targetLeft, targetTop) {
                const rect = pill.getBoundingClientRect();
                const w = rect.width || 160;
                const h = rect.height || 36;
                const maxLeft = Math.max(8, window.innerWidth - w - 8);
                const maxTop = Math.max(8, window.innerHeight - h - 8);
                return {
                    left: Math.min(Math.max(8, targetLeft), maxLeft),
                    top: Math.min(Math.max(8, targetTop), maxTop)
                };
            }

            function applySavedPillPosition(pill) {
                try {
                    const raw = localStorage.getItem(FIN_CONSULT_POS_KEY);
                    if (!raw) return false;
                    const parsed = JSON.parse(raw);
                    if (typeof parsed.left === 'number' && typeof parsed.top === 'number') {
                        const clamped = clampPillToViewport(pill, parsed.left, parsed.top);
                        pill.style.left = `${clamped.left}px`;
                        pill.style.top = `${clamped.top}px`;
                        pill.style.right = 'auto';
                        pill.style.bottom = 'auto';
                        return true;
                    }
                } catch (e) {}
                return false;
            }

            function injecterPastilleFinConsultation() {
                if (!document.body) return;
                if (removeFinConsultUiIfDisabled()) return;
                if (!isPatientDossierPage()) return;
                if (document.getElementById('weda-fin-consult-pill')) {
                    updatePillBadge();
                    return;
                }

                const pill = document.createElement('div');
                pill.id = 'weda-fin-consult-pill';
                pill.setAttribute('role', 'button');
                pill.setAttribute('tabindex', '0');
                pill.title = 'Fin de consultation : check-list + ouverture « 0 Consignes fin de consultation » (glisser pour déplacer, double-clic sur ⋮⋮ pour réinitialiser)';
                pill.style.cssText = 'position: fixed; bottom: 22px; right: 22px; z-index: 2147483000; display: inline-flex; align-items: center; gap: 7px; padding: 8px 13px; border-radius: 999px; background: linear-gradient(135deg, #059669, #0f766e); color: #ffffff; border: 1.5px solid rgba(255,255,255,0.35); box-shadow: 0 6px 20px rgba(5, 150, 105, 0.38); font-family: system-ui, -apple-system, sans-serif; font-size: 12.5px; font-weight: 800; cursor: pointer; user-select: none; transition: filter 0.15s ease;';

                const grip = document.createElement('span');
                grip.id = 'weda-fin-consult-pill-grip';
                grip.textContent = '⋮⋮';
                grip.title = 'Glisser pour déplacer (double-clic pour remettre en bas à droite)';
                grip.style.cssText = 'cursor: grab; opacity: 0.8; font-size: 13px; letter-spacing: -1px; padding-right: 2px;';

                const label = document.createElement('span');
                label.textContent = '🏁 Fin de consult';

                const badge = document.createElement('span');
                badge.id = 'weda-fin-consult-pill-badge';
                badge.style.cssText = 'display: none; align-items: center; justify-content: center; padding: 1px 6px; border-radius: 999px; font-size: 10.5px; font-weight: 800;';

                pill.appendChild(grip);
                pill.appendChild(label);
                pill.appendChild(badge);
                document.body.appendChild(pill);

                applySavedPillPosition(pill);
                updatePillBadge();

                let dragActive = false;
                let movedBeyondThreshold = false;
                let suppressNextClick = false;
                let startMouseX = 0;
                let startMouseY = 0;
                let startLeft = 0;
                let startTop = 0;

                pill.addEventListener('mousedown', (ev) => {
                    if (ev.button !== 0) return;
                    const rect = pill.getBoundingClientRect();
                    dragActive = true;
                    movedBeyondThreshold = false;
                    startMouseX = ev.clientX;
                    startMouseY = ev.clientY;
                    startLeft = rect.left;
                    startTop = rect.top;
                    grip.style.cursor = 'grabbing';
                });

                document.addEventListener('mousemove', (ev) => {
                    if (!dragActive) return;
                    const dx = ev.clientX - startMouseX;
                    const dy = ev.clientY - startMouseY;
                    if (!movedBeyondThreshold && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
                        movedBeyondThreshold = true;
                    }
                    if (!movedBeyondThreshold) return;

                    const clamped = clampPillToViewport(pill, startLeft + dx, startTop + dy);
                    pill.style.left = `${clamped.left}px`;
                    pill.style.top = `${clamped.top}px`;
                    pill.style.right = 'auto';
                    pill.style.bottom = 'auto';
                });

                document.addEventListener('mouseup', () => {
                    if (!dragActive) return;
                    dragActive = false;
                    grip.style.cursor = 'grab';
                    if (movedBeyondThreshold) {
                        suppressNextClick = true;
                        setTimeout(() => { suppressNextClick = false; }, 100);
                        const rect = pill.getBoundingClientRect();
                        try {
                            localStorage.setItem(FIN_CONSULT_POS_KEY, JSON.stringify({
                                left: Math.round(rect.left),
                                top: Math.round(rect.top)
                            }));
                        } catch (e) {}
                    }
                });

                grip.addEventListener('dblclick', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    try { localStorage.removeItem(FIN_CONSULT_POS_KEY); } catch (e) {}
                    pill.style.left = 'auto';
                    pill.style.top = 'auto';
                    pill.style.right = '22px';
                    pill.style.bottom = '22px';
                });

                pill.addEventListener('click', (ev) => {
                    if (suppressNextClick) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        return;
                    }
                    ev.preventDefault();
                    ev.stopPropagation();
                    declencherFinConsultationDepuisPastille();
                });

                pill.addEventListener('keydown', (ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        declencherFinConsultationDepuisPastille();
                    }
                });
            }

            window.addEventListener('resize', () => {
                const pill = document.getElementById('weda-fin-consult-pill');
                if (pill && pill.style.left && pill.style.left !== 'auto') {
                    applySavedPillPosition(pill);
                }
            });

            injecterPastilleFinConsultation();
            restaurerWidgetFinConsultationSiOuvert();
            processPendingFinConsultForm();

            if (pathLower.includes('/foldermedical/formulaireform.aspx')) {
                let tries = 0;
                pendingTimerId = setInterval(() => {
                    tries++;
                    processPendingFinConsultForm();
                    restaurerWidgetFinConsultationSiOuvert();
                    if (tries >= 40 && pendingTimerId) {
                        clearInterval(pendingTimerId);
                        pendingTimerId = null;
                    }
                }, 300);
            }

            setInterval(() => {
                injecterPastilleFinConsultation();
                restaurerWidgetFinConsultationSiOuvert();
            }, 1500);
        })();
    }

    // =========================================================================
    // UTILITAIRE COMMUN : SETTER PROTOTYPE NATIF POUR FRAMEWORKS JS
    // =========================================================================
    function setInputValue(element, value) {
        if (!element) return;
        const proto = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (nativeSetter) {
            nativeSetter.call(element, value);
        } else {
            element.value = value;
        }
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new Event('blur', { bubbles: true }));
    }

    // =========================================================================
    // MODULE 6 : INJECTEUR AMELIPRO (PONT WEDA -> AMELI)
    // =========================================================================
    if (window.location.hostname.includes('ameli.fr')) {
        let pendingNIR = GM_getValue('AMELI_PENDING_NIR', null);
        const pendingTS = GM_getValue('AMELI_PENDING_TS', 0);

        const hash = location.hash || '';
        if (hash.includes('nir=')) {
            const params = new URLSearchParams(hash.replace(/^#/, ''));
            const hashNIR = params.get('nir');
            if (hashNIR) pendingNIR = hashNIR;
        }

        if (pendingNIR && (!pendingTS || Date.now() - pendingTS < 15 * 60 * 1000)) {
            const cleanNIR = String(pendingNIR).replace(/\D/g, '').trim();
            const nir13 = cleanNIR.substring(0, 13);
            const nirKey = cleanNIR.length >= 15 ? cleanNIR.substring(13, 15) : '';
            const finalNIR = cleanNIR.length > 15 ? cleanNIR.substring(0, 15) : cleanNIR;

            console.log("[Ameli Injector] Attente de la zone de saisie pour NIR :", finalNIR);

            const checkAmeliInterval = setInterval(() => {
                // Auto-connexion e-CPS si sur écran de login (sans zone de recherche patient)
                const isLoginPage = !document.getElementById('patientLogin-form-nir') && !document.querySelector('input[name*="nir"]');
                if (isLoginPage) {
                    const ecpsBtn = document.getElementById('submit-button-ecps')
                                 || document.querySelector('button[id*="ecps"]')
                                 || document.querySelector('a[href*="ecps"]')
                                 || Array.from(document.querySelectorAll('button, a')).find(el => (el.innerText || el.textContent || '').match(/e-CPS|Pro Sant[ée] Connect/i));
                    if (ecpsBtn && !ecpsBtn.getAttribute('data-clicked')) {
                        ecpsBtn.setAttribute('data-clicked', 'true');
                        console.log('[Ameli Pilot] Clic e-CPS / Pro Santé Connect');
                        ecpsBtn.click();
                        return;
                    }
                }

                // Recherche de la zone de saisie NIR (principale ou dans iframe)
                let nirInput = document.getElementById('patientLogin-form-nir')
                            || document.querySelector('input[name="nir"]')
                            || document.querySelector('input[name*="nir" i]')
                            || document.querySelector('input[placeholder*="sécurité sociale" i]')
                            || document.querySelector('input[placeholder*="13 ou 15" i]')
                            || document.querySelector('input[placeholder*="NIR" i]')
                            || document.querySelector('input[id*="patientLogin" i]')
                            || document.querySelector('input[id*="nir" i]');

                if (nirInput && nirInput.offsetParent !== null) {
                    clearInterval(checkAmeliInterval);
                    nirInput.focus();

                    // Vérifier si champ séparé pour la clé
                    const cleInput = document.getElementById('patientLogin-form-cle')
                                  || document.querySelector('input[name="cle"]')
                                  || document.querySelector('input[name*="cle" i]')
                                  || document.querySelector('input[id*="cle" i]');

                    if (cleInput && nirKey) {
                        setInputValue(nirInput, nir13);
                        setInputValue(cleInput, nirKey);
                    } else {
                        // Si le champ a une limite max de 13 caractères, on injecte 13, sinon 15
                        const maxLen = parseInt(nirInput.getAttribute('maxlength') || '15', 10);
                        const valToInject = (maxLen === 13) ? nir13 : finalNIR;
                        setInputValue(nirInput, valToInject);
                    }

                    console.log('[Ameli Pilot] NIR injecté dans AmeliPro :', finalNIR);

                    setTimeout(() => {
                        const nirBtn = document.getElementById('patientLogin-form-nir-btn')
                                    || document.getElementById('patientLogin-form-submit')
                                    || document.querySelector('button[id*="patientLogin"]')
                                    || (nirInput ? nirInput.closest('form')?.querySelector('button[type="submit"], input[type="submit"], button') : null)
                                    || document.querySelector('button[type="submit"]');

                        if (nirBtn) {
                            nirBtn.removeAttribute('disabled');
                            nirBtn.disabled = false;
                            nirBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                            nirBtn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                            nirBtn.click();
                        }

                        const form = nirInput.closest('form');
                        if (form) {
                            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                        }
                        nirInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                        nirInput.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                        nirInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));

                        GM_deleteValue('AMELI_PENDING_NIR');
                        GM_deleteValue('AMELI_PENDING_TS');
                    }, 500);
                }
            }, 500);

            // Timeout de sécurité après 2 minutes
            setTimeout(() => clearInterval(checkAmeliInterval), 120000);
        }
    }

    // =========================================================================
    // MODULE 7 : INJECTEUR DMP (PONT WEDA -> DMP)
    // =========================================================================
    else if (window.location.hostname.includes('dmp.monespacesante.fr') || window.location.hostname.includes('esante.gouv.fr')) {
        let pendingNIR = GM_getValue('DMP_PENDING_NIR', null);
        const pendingTS = GM_getValue('DMP_PENDING_TS', 0);
        
        const hash = location.hash || '';
        if (hash.includes('nir=')) {
            const params = new URLSearchParams(hash.replace(/^#/, ''));
            const hashNIR = params.get('nir');
            if (hashNIR) pendingNIR = hashNIR;
        }

        if (pendingNIR && (!pendingTS || Date.now() - pendingTS < 15 * 60 * 1000)) {
            const cleanNIR = String(pendingNIR).replace(/\D/g, '').trim();
            const finalNIR = cleanNIR.length > 15 ? cleanNIR.substring(0, 15) : cleanNIR;

            console.log("[DMP Injector] Attente de la zone de saisie pour NIR/INS :", finalNIR);

            // Étape 0 : Auto-connexion Pro Santé Connect si écran de login DMP
            const pscLoginBtn = Array.from(document.querySelectorAll('button, a')).find(el => 
                (el.id && el.id.includes('psc')) || 
                (el.href && (el.href.includes('psc') || el.href.includes('pro-sante-connect'))) ||
                (el.innerText || el.textContent || '').match(/Pro Sant[ée] Connect|S'identifier avec/i)
            );
            if (pscLoginBtn && !document.getElementById('identifiant') && !pscLoginBtn.getAttribute('data-clicked')) {
                pscLoginBtn.setAttribute('data-clicked', 'true');
                console.log('[DMP Pilot] Clic Pro Santé Connect Login');
                pscLoginBtn.click();
            }

            // Étape 1 : Formulaire d'accès / Recherche par INS
            const checkInterval = setInterval(() => {
                const nirInput = document.getElementById('identifiant')
                              || document.querySelector('input[name="identifiant"]')
                              || document.querySelector('input[aria-labelledby="identifiant-label"]')
                              || document.querySelector('input[placeholder*="INS" i]')
                              || document.querySelector('input[placeholder*="NIR" i]')
                              || document.querySelector('input[placeholder*="matricule" i]')
                              || document.querySelector('input[id*="identifiant"]');
                
                if (nirInput && nirInput.offsetParent !== null) {
                    clearInterval(checkInterval);
                    nirInput.focus();

                    setInputValue(nirInput, finalNIR);

                    if (typeof window.onFieldChange === 'function') {
                        try { window.onFieldChange(nirInput); } catch(e) {}
                    }
                    
                    console.log('[DMP Pilot] NIR/INS injecté dans DMP :', finalNIR);

                    setTimeout(() => {
                        const searchBtn = document.getElementById('formAccesIdentifiantField')
                                       || document.querySelector('#formAccesIdentifiant button[type="submit"], #formAccesIdentifiant input[type="submit"]')
                                       || document.querySelector('button[type="submit"], input[type="submit"]')
                                       || Array.from(document.querySelectorAll('button, input[type="submit"], a.btn')).find(b => (b.innerText || b.value || '').trim().match(/^(Valider|Rechercher|Acc[ée]der|Continuer)$/i));

                        if (searchBtn) {
                            searchBtn.removeAttribute('disabled');
                            searchBtn.disabled = false;
                            searchBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                            searchBtn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                            searchBtn.click();
                        }

                        const form = nirInput.closest('form');
                        if (form) {
                            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                        }
                        nirInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                        nirInput.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                        nirInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    }, 500);
                }
            }, 500);

            // Timeout de sécurité après 2 minutes
            setTimeout(() => clearInterval(checkInterval), 120000);
            
            // Étape 2 : Page de confirmation d'accès ("Accédez au DMP")
            const checkLinkInterval = setInterval(() => {
                const openLink = document.getElementById('openLink')
                              || document.querySelector('a[id*="openLink"]')
                              || Array.from(document.querySelectorAll('a, button')).find(el => (el.innerText || el.textContent || '').match(/Acc[ée]de[zr] au DMP|Ouvrir le DMP/i));
                
                if (openLink && openLink.offsetParent !== null) {
                    clearInterval(checkLinkInterval);
                    GM_deleteValue('DMP_PENDING_NIR');
                    GM_deleteValue('DMP_PENDING_TS');
                    console.log('[DMP Pilot] Clic sur Accédez au DMP');
                    setTimeout(() => {
                        openLink.click();
                    }, 500);
                }
            }, 500);
            
            setTimeout(() => clearInterval(checkLinkInterval), 120000);
        }
    }

    // =========================================================================
    // MODULE 8 : CAPTEUR DE TÂCHES CARESQUAD
    // =========================================================================
    if (window.location.hostname.includes('caresquad.fr')) {
        function findNameInObject(obj, depth = 0) {
            if (!obj || depth > 4 || typeof obj !== 'object') return null;
            if (obj.full_name && typeof obj.full_name === 'string' && obj.full_name.trim().length >= 3) return obj.full_name.trim();
            if (obj.displayName && typeof obj.displayName === 'string' && obj.displayName.trim().length >= 3) return obj.displayName.trim();
            if (obj.user_metadata) {
                const m = obj.user_metadata;
                if (m.full_name) return m.full_name.trim();
                if (m.name) return m.name.trim();
                if (m.first_name && m.last_name) return `${m.first_name} ${m.last_name}`.trim();
            }
            if (obj.name && typeof obj.name === 'string' && obj.name.includes(' ') && obj.name.trim().length >= 4) return obj.name.trim();
            for (const k of Object.keys(obj)) {
                if (typeof obj[k] === 'object') {
                    const res = findNameInObject(obj[k], depth + 1);
                    if (res) return res;
                }
            }
            return null;
        }

        function detectCareSquadCurrentUser() {
            // Respecter le choix si l'utilisateur a personnalisé manuellement son nom
            const isManual = GM_getValue('CARESQUAD_USER_MANUAL_OVERRIDE', false);
            if (isManual) {
                return GM_getValue('CARESQUAD_LOGGED_USER_NAME', 'Hadrien FEY');
            }

            // 1. Recherche dans localStorage (tokens auth Supabase, Firebase, session active)
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key.match(/auth|user|profile|session|supabase|token/i)) {
                        try {
                            const parsed = JSON.parse(localStorage.getItem(key));
                            const found = findNameInObject(parsed);
                            if (found && !found.includes('@') && found.length <= 40) {
                                GM_setValue('CARESQUAD_LOGGED_USER_NAME', found);
                                return found;
                            }
                        } catch (err) {}
                    }
                }
            } catch (e) {}

            // 2. Recherche dans le DOM (menu profil utilisateur, avatar, barre latérale)
            try {
                const profileBadges = document.querySelectorAll('.MuiAvatar-root, [data-testid*="user"], [data-testid*="profile"], [aria-label*="profil" i], [aria-label*="compte" i]');
                for (const el of profileBadges) {
                    const container = el.closest('button, [role="button"], .MuiListItem-root, .MuiBox-root, header, nav');
                    if (container) {
                        const lines = (container.innerText || '').split('\n').map(l => l.trim()).filter(Boolean);
                        for (const line of lines) {
                            if (line.length >= 4 && line.length <= 35 && !line.match(/profil|déconnexion|paramètres|menu|accueil|agenda|patients|tâches/i)) {
                                GM_setValue('CARESQUAD_LOGGED_USER_NAME', line);
                                return line;
                            }
                        }
                    }
                }
            } catch (e) {}

            // 3. Recherche via l'onglet "Mes tâches" si actif avec des tâches affichées
            try {
                const activeTab = document.querySelector('button[role="tab"][aria-selected="true"]');
                if (activeTab && activeTab.textContent.toLowerCase().includes('mes tâches')) {
                    const assigneeEl = document.querySelector('tbody.MuiTableBody-root tr p.MuiTypography-root');
                    if (assigneeEl) {
                        const name = assigneeEl.textContent.trim();
                        if (name && !name.toLowerCase().includes('assigner') && name.length >= 3) {
                            GM_setValue('CARESQUAD_LOGGED_USER_NAME', name);
                            return name;
                        }
                    }
                }
            } catch (e) {}

            return GM_getValue('CARESQUAD_LOGGED_USER_NAME', 'Hadrien FEY');
        }

        function isAssignedToUser(text, currentUserName) {
            if (!text) return false;
            const cleanAssignee = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            if (cleanAssignee.includes('assigner')) return false;

            const target = (currentUserName || detectCareSquadCurrentUser())
                .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

            const words = target.split(/\s+/).filter(w => w.length >= 3 && !w.match(/^(dr|docteur|mme|monsieur|madame)$/i));

            if (words.length > 0) {
                const lastName = words[words.length - 1];
                if (cleanAssignee.includes(target) || new RegExp(`\\b${lastName}\\b`, 'i').test(cleanAssignee)) {
                    return true;
                }
                return words.every(w => cleanAssignee.includes(w));
            }
            return cleanAssignee.includes(target);
        }

        function countCareSquadAssignedTasks() {
            if (!location.pathname.includes('/tasks')) return null;

            const table = document.querySelector('table.MuiTable-root');
            if (!table) return null;

            const tbody = table.querySelector('tbody.MuiTableBody-root') || table.querySelector('tbody');
            if (!tbody) return null;

            // Vérifier quel onglet est actif
            const tabs = Array.from(document.querySelectorAll('button[role="tab"]'));
            const activeTab = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
            const activeTabText = activeTab ? activeTab.textContent.toLowerCase() : '';
            const isMyTasksTab = activeTabText.includes('mes tâches');
            const isFinishedTab = activeTabText.includes('terminé');

            // Si l'onglet "Terminées" est actif, ne pas écraser le compteur des tâches en attente
            if (isFinishedTab) return null;

            // Détecter l'utilisateur courant de la session
            const currentUser = detectCareSquadCurrentUser();

            // Si l'onglet "Mes tâches" est sélectionné, vérifier si la pagination fournit le total directement
            if (isMyTasksTab) {
                const paginationEl = document.querySelector('.MuiTablePagination-displayedRows');
                if (paginationEl) {
                    const m = paginationEl.textContent.match(/sur\s+(\d+)/i);
                    if (m) {
                        return parseInt(m[1], 10);
                    }
                }
            }

            const rows = Array.from(tbody.querySelectorAll('tr.MuiTableRow-root'));
            if (rows.length === 0) {
                const emptyText = tbody.innerText.toLowerCase();
                if (emptyText.includes('aucun') || emptyText.includes('vide')) return 0;
                return null;
            }

            // Repérer les indices de colonnes dans l'en-tête (thead)
            const theadThs = Array.from(table.querySelectorAll('thead th'));
            let statusColIdx = theadThs.findIndex(th => th.textContent.includes('Statut'));
            let assigneeColIdx = theadThs.findIndex(th => th.textContent.includes('Assigné'));
            if (statusColIdx === -1) statusColIdx = 4;
            if (assigneeColIdx === -1) assigneeColIdx = 5;

            let taskCount = 0;

            for (const row of rows) {
                const cells = Array.from(row.querySelectorAll('td'));
                if (cells.length < 5) continue;

                // Vérifier le statut de la tâche (ignorer les tâches terminées ou archivées)
                const statusCell = cells[statusColIdx] || null;
                const statusText = statusCell ? statusCell.textContent.toLowerCase() : row.textContent.toLowerCase();
                if (statusText.includes('terminé') || statusText.includes('archivé')) {
                    continue;
                }

                if (isMyTasksTab) {
                    taskCount++;
                } else {
                    // Onglet "Toutes" ou onglet de statut ("En attente", "En cours")
                    const assigneeCell = cells[assigneeColIdx] || null;
                    const assigneeText = assigneeCell ? assigneeCell.textContent : '';

                    if (isAssignedToUser(assigneeText, currentUser)) {
                        taskCount++;
                    }
                }
            }

            return taskCount;
        }

        function refreshAndSaveTaskCount() {
            try {
                const currentUser = detectCareSquadCurrentUser();
                const count = countCareSquadAssignedTasks();
                if (count !== null && count !== undefined) {
                    const currentStored = GM_getValue('CARESQUAD_MY_TASKS_COUNT', null);
                    if (count !== currentStored) {
                        console.log(`[Cockpit CareSquad] Tâches assignées à ${currentUser} : ${count} (anciennement : ${currentStored})`);
                        GM_setValue('CARESQUAD_MY_TASKS_COUNT', count);
                        GM_setValue('CARESQUAD_TASKS_UPDATED_AT', Date.now());
                    }
                }
            } catch (e) {
                console.warn('[Cockpit CareSquad] Erreur lors du comptage des tâches :', e);
            }
        }

        let csObserver = null;

        function initCareSquadTaskTracker() {
            if (location.pathname.includes('/tasks')) {
                refreshAndSaveTaskCount();
                if (!csObserver && document.body) {
                    let debounceTimer = null;
                    csObserver = new MutationObserver(() => {
                        clearTimeout(debounceTimer);
                        debounceTimer = setTimeout(refreshAndSaveTaskCount, 250);
                    });
                    csObserver.observe(document.body, { childList: true, subtree: true });
                }
            }
        }

        // Surveillance continue et compatibilité navigation interne SPA
        setInterval(initCareSquadTaskTracker, 2000);
        setTimeout(initCareSquadTaskTracker, 1000);
        window.addEventListener('popstate', initCareSquadTaskTracker);
    }

})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Cockpit_Clinique_V12 :', err);
    }
})();

/* ============================================================================
 * MODULE : Pont_WEDA_x_Madeformed (Pont_WEDA_x_Madeformed.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Pont_WEDA_x_Madeformed')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["weda.fr", "madeformed.com"];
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
// @name         Pont WEDA x Madeformed
// @namespace    http://tampermonkey.net/
// @version      1.8.0
// @description  Pont bidirectionnel WEDA <-> Made for Med : ouverture des dossiers et fiches patients par clic sur l'identité (Agenda clic droit/gauche, Tâches, Messages, Profil MFM et État-civil WEDA), historique et recherche isolée par onglet
// @match        https://secure.weda.fr/*
// @match        https://*.weda.fr/*
// @match        https://pro.madeformed.com/*
// @exclude      https://secure.weda.fr/*PopUp*
// @exclude      https://secure.weda.fr/*Popup*
// @exclude      https://*.weda.fr/*PopUp*
// @exclude      https://*.weda.fr/*Popup*
// @exclude      https://secure.weda.fr/FolderMedical/DrawChartForm.aspx*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_openInTab
// @run-at       document-idle
// @noframes
// @updateURL    http://localhost:8000/Pont_WEDA_x_Madeformed.user.js
// @downloadURL  http://localhost:8000/Pont_WEDA_x_Madeformed.user.js
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_VERSION = '1.8.0';
    const SESSION_STORAGE_KEY = 'TM_WEDA_TO_MFM_TAB_JOB';
    const WEDA_JOB_KEY = 'TM_MFM_TO_WEDA_GLOBAL_JOB';
    const WEDA_FIND_PATIENT_URL = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx';
    const CIVILITY_REGEX = /^(?:M\.|Mr|Mme|Madame|Monsieur|Mlle|Dr|Docteur|Pr|Professeur)\s+/i;

    function isWeda() {
        return location.hostname.includes('weda.fr');
    }

    function isMadeformed() {
        return location.hostname.includes('madeformed.com');
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function waitFor(fn, timeoutMs = 15000, intervalMs = 250) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            const result = fn();
            if (result) return result;
            await sleep(intervalMs);
        }
        return null;
    }

    function isElementVisible(el) {
        if (!el) return false;
        const win = el.ownerDocument ? el.ownerDocument.defaultView || window : window;
        const style = win.getComputedStyle(el);
        return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            style.opacity !== '0'
        );
    }

    function clickElement(el) {
        if (!el) return;
        const win = el.ownerDocument ? el.ownerDocument.defaultView || window : window;

        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: win }));
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: win }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: win }));
        try { el.click(); } catch (_) {}

        const icon = el.querySelector('i, span');
        if (icon) {
            icon.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: win }));
            icon.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: win }));
            icon.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: win }));
            try { icon.click(); } catch (_) {}
        }

        try {
            if (window.jQuery) {
                window.jQuery(el).trigger('click');
                if (icon) window.jQuery(icon).trigger('click');
            }
            if (typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.jQuery) {
                unsafeWindow.jQuery(el).trigger('click');
                if (icon) unsafeWindow.jQuery(icon).trigger('click');
            }
        } catch (_) {}
    }

    function setNativeValue(input, value) {
        const prototype = Object.getPrototypeOf(input);
        const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');

        if (descriptor && descriptor.set) {
            descriptor.set.call(input, value);
        } else {
            input.value = value;
        }

        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: value.slice(-1) || ' ' }));
    }

    function getElementFromTarget(node) {
        if (!node) return null;
        if (node.nodeType === Node.TEXT_NODE) return node.parentNode;
        return node;
    }

    // =========================================================================
    // UTILITAIRES D'IDENTITÉ ET NORMALISATION (PARTAGÉS)
    // =========================================================================

    function cleanPatientName(raw) {
        if (!raw) return '';
        let str = String(raw).trim();
        str = str.replace(CIVILITY_REGEX, '').trim();
        str = str.replace(/\s*\(\s*\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}\s*\)/g, '');
        str = str.replace(/\s*,\s*\d{1,3}\s*ans/gi, '');
        str = str.replace(/,\s*(?:né|née)\s+le\s+\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/gi, '');
        str = str.replace(/\s*-\s*\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/g, '');
        str = str.replace(/^[^\w\s\u00C0-\u017F]+/, '').trim();
        str = str.replace(/\s+/g, ' ').trim();
        return str;
    }

    function formatPatientNameForWeda(rawName) {
        if (!rawName) return '';
        let name = cleanPatientName(rawName);
        if (!name) return '';

        const parts = name.split(/\s+/).filter(Boolean);
        if (parts.length <= 1) return name;

        const isUpper = t => {
            const c = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '');
            return c.length >= 2 && c === c.toUpperCase();
        };

        if (isUpper(parts[0]) && !parts.every(isUpper)) return name;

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

        return name;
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

    function showToast(message, type = 'info', duration = 3500) {
        try {
            let container = document.getElementById('tm-weda-mfm-toast-container');
            if (!container) {
                container = document.createElement('div');
                container.id = 'tm-weda-mfm-toast-container';
                container.style.cssText = `
                    position: fixed; bottom: 20px; right: 20px; z-index: 999999;
                    display: flex; flex-direction: column; gap: 8px; pointer-events: none;
                    font-family: system-ui, -apple-system, sans-serif; font-size: 13px;
                `;
                document.body.appendChild(container);
            }

            const toast = document.createElement('div');
            const bg = type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : '#7B4FA8';
            toast.style.cssText = `
                background: ${bg}; color: #ffffff; padding: 10px 16px; border-radius: 8px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.25); pointer-events: auto;
                opacity: 0; transform: translateY(10px); transition: all 0.25s ease-out;
                font-weight: 500; max-width: 380px; line-height: 1.4;
            `;
            toast.innerHTML = message;
            container.appendChild(toast);

            requestAnimationFrame(() => {
                toast.style.opacity = '1';
                toast.style.transform = 'translateY(0)';
            });

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px)';
                setTimeout(() => toast.remove(), 250);
            }, duration);
        } catch (_) {}
    }

    // =========================================================================
    // --- MODULE WEDA ---
    // =========================================================================

    function getWedaPatientName() {
        let nom = '';
        let prenom = '';

        const nomEl = document.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom, #etat_civil_nom, .nom_patient');
        const prenomEl = document.querySelector('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom, #etat_civil_prenom, .prenom_patient');

        if (nomEl && prenomEl) {
            nom = nomEl.textContent.trim();
            prenom = prenomEl.textContent.trim();
        } else if (nomEl) {
            nom = nomEl.textContent.trim();
        }

        if (!nom) {
            const iframes = document.querySelectorAll('iframe');
            for (let iframe of iframes) {
                try {
                    const doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (doc) {
                        const nEl = doc.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
                        const pEl = doc.querySelector('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom');
                        if (nEl) {
                            nom = nEl.textContent.trim();
                            if (pEl) prenom = pEl.textContent.trim();
                            break;
                        }
                    }
                } catch (e) {}
            }
        }

        if (!nom) {
            const topTitle = (window.top ? window.top.document.title : document.title) || '';
            if (topTitle.includes('-')) {
                const parts = topTitle.split('-')[0].trim().split(' ');
                if (parts.length >= 2) {
                    nom = parts[0];
                    prenom = parts.slice(1).join(' ');
                }
            }
        }

        return {
            nom,
            prenom,
            fullName: `${nom} ${prenom}`.trim()
        };
    }

    function openMadeformedFromWeda() {
        const patientInfo = getWedaPatientName();
        if (!patientInfo.fullName) {
            alert("Impossible de détecter le nom du patient dans WEDA.");
            return;
        }

        const targetUrl = 'https://pro.madeformed.com/#mfm_patient=' + encodeURIComponent(patientInfo.fullName);
        window.open(targetUrl, '_blank');
    }

    function setupWedaIdentityClickable() {
        const nomEls = document.querySelectorAll('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
        const prenomEls = document.querySelectorAll('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom');

        const attach = (el) => {
            if (!el || el.dataset.wedaMfmBound === 'true') return;
            el.dataset.wedaMfmBound = 'true';
            el.style.cursor = 'pointer';
            el.title = "Cliquer pour ouvrir la fiche patient dans Made for Med";
            el.addEventListener('mouseenter', () => {
                el.style.textDecoration = 'underline';
                el.style.color = '#7B4FA8';
            });
            el.addEventListener('mouseleave', () => {
                el.style.textDecoration = 'none';
                el.style.color = '';
            });
            el.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openMadeformedFromWeda();
            });
        };

        nomEls.forEach(attach);
        prenomEls.forEach(attach);

        const iframes = document.querySelectorAll('iframe');
        for (let iframe of iframes) {
            try {
                const doc = iframe.contentDocument || iframe.contentWindow.document;
                if (doc) {
                    const n = doc.querySelectorAll('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
                    const p = doc.querySelectorAll('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom');
                    n.forEach(attach);
                    p.forEach(attach);
                }
            } catch (_) {}
        }
    }

    function injectWedaButton() {
        let targetEl = document.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
        let parentTd = null;

        if (targetEl) {
            parentTd = targetEl.closest('td') || targetEl.parentElement;
        } else {
            const iframes = document.querySelectorAll('iframe');
            for (let iframe of iframes) {
                try {
                    const doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (doc) {
                        targetEl = doc.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
                        if (targetEl) {
                            parentTd = targetEl.closest('td') || targetEl.parentElement;
                            break;
                        }
                    }
                } catch (e) {}
            }
        }

        if (!parentTd || !targetEl) return;

        const targetDoc = targetEl.ownerDocument || document;
        const capsule = (typeof window.getOrCreateWedaPatientCapsule === 'function')
            ? window.getOrCreateWedaPatientCapsule(targetDoc)
            : null;

        let btn = targetDoc.getElementById('weda-mfm-history-btn') || document.getElementById('weda-mfm-history-btn');
        if (btn && btn.isConnected && (!capsule || btn.closest('#weda-capsule-primary'))) return;

        if (!btn) {
            btn = targetDoc.createElement('button');
            btn.id = 'weda-mfm-history-btn';
            btn.type = 'button';
            btn.title = "Ouvrir la fiche et l'historique MadeForMed";
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                openMadeformedFromWeda();
            });
        }

        if (capsule) {
            btn.innerHTML = '📋';
            btn.style.cssText = 'background: #7B4FA8 !important;';
            capsule.insertPrimary(btn, 3);
        } else {
            btn.innerHTML = '📋 MFM';
            btn.style.cssText = `margin-left: 5px; color: #ffffff !important; padding: 0 8px; height: 24px; line-height: 24px; border-radius: 5px; font-weight: 600; cursor: pointer; font-size: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: all 0.15s ease-in-out; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(0,0,0,0.1); vertical-align: middle; white-space: nowrap; text-decoration: none !important; background: #7B4FA8;`;
            btn.onmouseover = () => { btn.style.filter = 'brightness(1.15)'; };
            btn.onmouseout = () => { btn.style.filter = 'brightness(1)'; };
            if (parentTd.lastElementChild !== btn) {
                parentTd.appendChild(btn);
            }
        }
    }

    // Réception du job d'ouverture de dossier dans WEDA
    function getWedaJob() {
        const hash = location.hash || '';
        if (hash.includes('mfm_weda_pat=')) {
            const params = new URLSearchParams(hash.replace(/^#/, ''));
            const pat = params.get('mfm_weda_pat');
            const jobId = params.get('job_id') || ('job_' + Date.now());
            if (pat) {
                const job = {
                    id: jobId,
                    patientName: decodeURIComponent(pat),
                    status: 'open_search',
                    ts: Date.now()
                };

                // Nettoyer IMMÉDIATEMENT le hash pour que les vérifications ultérieures ne réinitialisent pas le job
                try {
                    history.replaceState(null, '', location.pathname + location.search);
                } catch (_) {}

                saveWedaJob(job);
                return job;
            }
        }

        try {
            const stored = sessionStorage.getItem(WEDA_JOB_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Date.now() - (parsed.ts || 0) < 120000) {
                    return parsed;
                }
            }
        } catch (_) {}

        try {
            const gmJob = GM_getValue(WEDA_JOB_KEY, null);
            if (gmJob && (Date.now() - (gmJob.ts || 0) < 120000)) {
                return gmJob;
            }
        } catch (_) {}

        return null;
    }

    function saveWedaJob(job) {
        try {
            if (!job) {
                GM_deleteValue(WEDA_JOB_KEY);
                sessionStorage.removeItem(WEDA_JOB_KEY);
            } else {
                GM_setValue(WEDA_JOB_KEY, job);
                sessionStorage.setItem(WEDA_JOB_KEY, JSON.stringify(job));
            }
        } catch (_) {}
    }

    function handleWedaSearchAndOpen() {
        const job = getWedaJob();
        if (!job) return;

        const currentUrl = window.location.href;

        // 1. Sur FindPatientForm.aspx
        if (currentUrl.includes('FindPatientForm.aspx')) {
            if (job.status === 'open_search') {
                const typeSel = Array.from(document.querySelectorAll('select[id*="FindPatientUcForm1"], select')).find(s =>
                    Array.from(s.options || []).some(o => /recherche d'une fiche patient/i.test(o.textContent || ''))
                );
                if (typeSel && !/recherche d'une fiche patient/i.test(typeSel.options[typeSel.selectedIndex]?.textContent || '')) {
                    const opt = Array.from(typeSel.options).find(o => /recherche d'une fiche patient/i.test(o.textContent || ''));
                    if (opt) {
                        typeSel.value = opt.value;
                        typeSel.dispatchEvent(new Event('change', { bubbles: true }));
                        return;
                    }
                }

                const searchInput = document.querySelector(
                    '#ContentPlaceHolder1_FindPatientUcForm1_TextBoxRecherche, #TextBoxRecherche, input[name*="TextBoxRecherche"]'
                );
                const searchBtn = document.querySelector(
                    '#ContentPlaceHolder1_FindPatientUcForm1_ButtonRecherchePatient, #ButtonRecherchePatient, input[name*="ButtonRecherchePatient"]'
                );

                if (searchInput && searchBtn) {
                    showToast(`🔍 Recherche Made for Med ➔ WEDA : <strong>${job.patientName}</strong>...`, 'info', 4000);
                    searchInput.value = job.patientName;
                    job.status = 'searching';
                    job.searchStartTime = Date.now();
                    saveWedaJob(job);

                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));

                    setTimeout(() => {
                        searchBtn.click();
                    }, 300);
                    return;
                }
            }

            if (job.status === 'searching') {
                // Liens prioritaires de nom patient dans WEDA
                const directPatientLinks = Array.from(document.querySelectorAll(
                    'a[id*="LinkButtonOldPatientGetNomPrenom"], a[id*="LinkButtonPatientGetNomPrenom"], a[id*="PatientsGridOld_LinkButton"], a[id*="PatientsGrid_LinkButton"]'
                ));

                // Tous les liens de la grille de résultats
                const allGridLinks = Array.from(document.querySelectorAll(
                    'a[id^="ContentPlaceHolder1_FindPatientUcForm1_PatientsGrid"], table[id*="PatientsGrid"] a, a[href*="PatDk="], a[href*="pat_dk="]'
                ));

                function isPostItOrAlerte(link) {
                    if (!link) return true;
                    const txt = (link.textContent || '').trim();
                    if (!txt) return true;
                    const str = ((link.id || '') + ' ' + (link.getAttribute('href') || '') + ' ' + (link.getAttribute('onclick') || '') + ' ' + (link.getAttribute('title') || '') + ' ' + (link.className || '')).toLowerCase();
                    if (str.includes('postit') || str.includes('post-it') || str.includes('note') || str.includes('alerte') || str.includes('memo') || str.includes('salleattente') || str.includes('famille') || str.includes('patientinfo')) return true;
                    if (link.querySelector('img[src*="postit"], img[src*="note"], img[title*="Post-it"], img[title*="Note"], img[alt*="Post-it"]')) return true;
                    return false;
                }

                const pool = directPatientLinks.length > 0 ? directPatientLinks : allGridLinks;
                const rowSeen = new Set();
                let candidates = [];
                for (let link of pool) {
                    if (isPostItOrAlerte(link)) continue;
                    const row = link.closest('tr') || link;
                    if (rowSeen.has(row)) continue;
                    const linkTxt = (link.textContent || '').trim();
                    const rowTxt = (row.textContent || '').trim();
                    if ((linkTxt && estIdentiteCompatible(job.patientName, linkTxt)) || estIdentiteCompatible(job.patientName, rowTxt)) {
                        rowSeen.add(row);
                        candidates.push({ link, row, rowTxt });
                    }
                }

                const birthDigits = (job.patientDdn || job.birthDate || '').replace(/[^\d]/g, '');
                if (birthDigits.length >= 4 && candidates.length > 1) {
                    const ddnFiltered = candidates.filter(c => c.rowTxt.replace(/[^\d]/g, '').includes(birthDigits));
                    if (ddnFiltered.length > 0) candidates = ddnFiltered;
                }

                if (candidates.length > 1) {
                    candidates.forEach(c => {
                        if (c.row && c.row.style) {
                            c.row.style.backgroundColor = '#fef3c7';
                            c.row.style.outline = '2px solid #f59e0b';
                        }
                    });
                    saveWedaJobForTab(null);
                    showWedaBridgeToast(`⚠️ Homonymes détectés (${candidates.length} dossiers pour ${job.patientName}) : sélectionnez le bon patient manuellement !`, 'warning', 10000);
                    return;
                }

                let matchedLink = candidates.length === 1 ? candidates[0].link : null;

                if (matchedLink) {
                    console.log('[Pont WEDA x MFM] Clic automatique sur le dossier patient dans la grille :', matchedLink);
                    showToast(`📂 Ouverture du dossier WEDA : <strong>${job.patientName}</strong>...`, 'info', 3000);
                    job.status = 'opening';
                    saveWedaJob(job);

                    try { matchedLink.focus(); } catch (e) {}
                    clickElement(matchedLink);
                    return;
                }

                if (!matchedLink && (Date.now() - (job.searchStartTime || 0) > 12000)) {
                    showToast(`❌ Patient introuvable dans WEDA : <strong>${job.patientName}</strong>`, 'error', 5000);
                    saveWedaJob(null);
                    return;
                }
            }
        }

        // 2. Sur la page du dossier médical ouvert
        if (currentUrl.includes('PatientViewForm.aspx') || (currentUrl.includes('/FolderMedical/') && !currentUrl.includes('FindPatientForm.aspx') && !currentUrl.includes('MenuMedicalForm.aspx'))) {
            if (job.status === 'opening' || job.status === 'searching' || job.status === 'open_search') {
                showToast(`✅ Dossier WEDA ouvert : <strong>${job.patientName}</strong>`, 'success', 3500);
                saveWedaJob(null);
            }
        }
    }

    function initWeda() {
        injectWedaButton();
        setupWedaIdentityClickable();
        handleWedaSearchAndOpen();

        window.addEventListener('hashchange', handleWedaSearchAndOpen);

        // Polling rapide toutes les 300 ms pour détecter instantanément la grille de résultats après recherche
        setInterval(() => {
            injectWedaButton();
            setupWedaIdentityClickable();
            handleWedaSearchAndOpen();
        }, 300);
    }

    // =========================================================================
    // --- MODULE MADE FOR MED ---
    // =========================================================================

    function openWedaDossier(patientName) {
        const cleaned = cleanPatientName(patientName);
        if (!cleaned) {
            console.warn('[Pont WEDA x MFM] Nom patient vide pour ouverture WEDA');
            return;
        }

        const formattedName = formatPatientNameForWeda(cleaned);
        const jobId = 'mfm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
        const job = {
            id: jobId,
            patientName: formattedName,
            status: 'open_search',
            ts: Date.now()
        };

        try {
            GM_setValue(WEDA_JOB_KEY, job);
            sessionStorage.setItem(WEDA_JOB_KEY, JSON.stringify(job));
        } catch (_) {}

        showToast(`📂 Ouverture dossier WEDA : <strong>${formattedName}</strong>...`, 'info', 3000);
        console.log('[Pont WEDA x MFM] Déclenchement ouverture dossier WEDA :', formattedName);

        const targetUrl = `${WEDA_FIND_PATIENT_URL}#mfm_weda_pat=${encodeURIComponent(formattedName)}&job_id=${jobId}`;
        window.open(targetUrl, '_blank');
    }

    function extractPatientNameFromRdv(rdvEl) {
        if (!rdvEl) return '';
        const nomEl = rdvEl.querySelector('.nom.truncate, .nom, [class*="nom"]');
        if (nomEl && nomEl.textContent.trim()) {
            return cleanPatientName(nomEl.textContent);
        }
        const userInfos = rdvEl.querySelector('.user-infos');
        if (userInfos) {
            const title = userInfos.getAttribute('data-original-title') || userInfos.getAttribute('title') || '';
            const name = cleanPatientName(title);
            if (name) return name;
        }
        return '';
    }

    function extractMfmPatientNameFromTarget(rawTarget) {
        const target = getElementFromTarget(rawTarget);
        if (!target || typeof target.closest !== 'function') return '';

        // 1. Clic sur ou dans une carte de rendez-vous (#agenda .rdv, .rdv.slot, .rdv)
        const rdvEl = target.closest('#agenda .rdv, .rdv.slot, .rdv, [data-user-id]');
        if (rdvEl) {
            const pName = extractPatientNameFromRdv(rdvEl);
            if (pName) return pName;
        }

        // 2. Clic sur avatar avec titre / nom
        const avatarEl = target.closest('.avatar-user');
        if (avatarEl) {
            const raw = avatarEl.getAttribute('data-original-title') || avatarEl.getAttribute('title') || avatarEl.getAttribute('data-name');
            if (raw) return cleanPatientName(raw);
        }

        // 3. Clic dans la messagerie ou liste de messages / contacts
        const msgBtn = target.closest('a[data-original-title="Fiche patient"], a[title="Fiche patient"], a[title="Ouvrir le dossier patient"], a[title*="dossier" i]');
        if (msgBtn) {
            const row = msgBtn.closest('tr.user-message, tr.message-row, tr, .task-main, .card');
            if (row) {
                let pName = row.getAttribute('data-name');
                if (!pName) {
                    const nameEl = row.querySelector('.user-name, .contact-to-name, .nom');
                    if (nameEl) pName = nameEl.textContent;
                }
                if (pName) return cleanPatientName(pName);
            }
        }

        // 4. Clic sur le nom dans une tâche ou message
        const taskNameEl = target.closest('.user-name.truncate, .user-name, .contact-to-name, .selectize-input .item');
        if (taskNameEl) {
            const nomEl = taskNameEl.querySelector('.nom');
            const prenomEl = taskNameEl.querySelector('.prenom');
            if (nomEl && prenomEl) {
                return cleanPatientName(`${nomEl.textContent} ${prenomEl.textContent}`);
            }
            return cleanPatientName(taskNameEl.textContent);
        }

        // 5. Clic sur l'identité dans le bandeau profil (.user-identity)
        const identityHeader = target.closest('.user-identity, .page-header .user-identity, .profile-header');
        if (identityHeader) {
            const nomEl = identityHeader.querySelector('.nom, .user-name, h2, h3, .title');
            if (nomEl) return cleanPatientName(nomEl.innerText || nomEl.textContent);
            return cleanPatientName(identityHeader.innerText || identityHeader.textContent);
        }

        return '';
    }

    function setupMadeformedClicks() {
        // 🎯 1. CLIC DROIT SUR CARTE DE RDV DANS L'AGENDA (Action rapide n'importe où sur la carte)
        document.addEventListener('contextmenu', (e) => {
            const target = getElementFromTarget(e.target);
            if (!target || typeof target.closest !== 'function') return;

            const rdvEl = target.closest('#agenda .rdv, .rdv.slot, .rdv');
            if (rdvEl) {
                const patientName = extractPatientNameFromRdv(rdvEl);
                if (patientName) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    console.log('[Pont WEDA x MFM] Clic droit sur carte RDV détecté :', patientName);
                    openWedaDossier(patientName);
                }
            }
        }, true);

        // 🎯 2. CLIC GAUCHE SUR CARTE DE RDV, NOM DU PATIENT, MESSAGES, TÂCHES ET BOUTONS WEDA
        document.addEventListener('click', (e) => {
            const target = getElementFromTarget(e.target);
            if (!target || typeof target.closest !== 'function') return;

            // Ignorer clics sur contrôles de formulaires ou boutons de fermeture
            if (target.closest('.btn-close, .close, input, textarea, select')) {
                return;
            }

            // Ignorer le bouton Caresquad
            if (target.closest('.mfm-to-caresquad-btn')) {
                return;
            }

            // A) Clic dans une carte de rendez-vous de l'agenda
            const rdvEl = target.closest('#agenda .rdv, .rdv.slot, .rdv');
            if (rdvEl) {
                // Ne pas intercepter les actions MFM spécifiques de suppression, redimensionnement ou visio
                if (target.closest('.cancel, .delete, .resizer, .visio, .pay, .documents')) {
                    return;
                }

                // Clic sur le nom du patient, pastille WEDA, ou clic direct sur la carte avec Alt/Ctrl
                const isNom = target.closest('.nom, .nom.truncate, .user-infos, .rdv-user');
                const isWedaBtn = target.closest('.mfm-to-weda-btn, .mfm-rdv-weda-btn');

                if (isNom || isWedaBtn || e.altKey || e.ctrlKey) {
                    const patientName = extractPatientNameFromRdv(rdvEl);
                    if (patientName) {
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        console.log('[Pont WEDA x MFM] Clic gauche sur nom/carte RDV détecté :', patientName);
                        openWedaDossier(patientName);
                        return;
                    }
                }
            }

            // B) Clics hors agenda : profil, tâches, messagerie, avatars
            const isAvatar = target.closest('.avatar-user[data-original-title], .avatar-user[title]');
            const isTaskNom = target.closest('.task .user-name, .task-main .user-name, .contact-to-name, .selectize-input .item');
            const isProfileNom = target.closest('.user-identity .nom, .user-identity .user-name, .profile-header .nom, .page-header .nom');
            const isWedaBtnGeneral = target.closest('.mfm-to-weda-btn');

            if (isAvatar || isTaskNom || isProfileNom || isWedaBtnGeneral) {
                const patientName = isWedaBtnGeneral?.getAttribute('data-patient') || extractMfmPatientNameFromTarget(target);
                if (patientName) {
                    e.preventDefault();
                    e.stopPropagation();
                    openWedaDossier(patientName);
                }
            }
        }, true);

        // Amélioration de l'ergonomie visuelle dans l'agenda et le profil
        const applyVisualAffordance = () => {
            const rdvs = document.querySelectorAll('#agenda .rdv, .rdv.slot');
            rdvs.forEach(rdv => {
                if (!rdv.dataset.wedaBoundHint) {
                    rdv.dataset.wedaBoundHint = 'true';
                    const nomEl = rdv.querySelector('.nom.truncate, .nom');
                    if (nomEl) {
                        nomEl.style.cursor = 'pointer';
                        nomEl.title = "Cliquer pour ouvrir le dossier dans WEDA (ou Clic droit sur le RDV)";
                    }
                    if (!rdv.title) {
                        rdv.title = "Clic droit pour ouvrir le dossier WEDA";
                    }
                }
            });

            // Bouton compact "📂 WEDA" dans le bandeau de profil patient s'il est affiché
            const identityHeaders = document.querySelectorAll('.user-identity, .page-header .user-identity, .profile-header');
            for (let container of identityHeaders) {
                if (container.querySelector('.mfm-to-weda-btn')) continue;

                let patientName = '';
                const nomEl = container.querySelector('.nom, .user-name, h2, h3, .title');
                if (nomEl) patientName = nomEl.innerText.trim();
                else patientName = container.innerText.trim();

                patientName = cleanPatientName(patientName);
                if (!patientName) continue;

                const btn = document.createElement('a');
                btn.className = 'mfm-to-weda-btn';
                btn.href = '#';
                btn.title = `Ouvrir le dossier médical de ${patientName} dans WEDA`;
                btn.setAttribute('data-patient', patientName);
                btn.innerHTML = `<span style="font-size: 13px;">📂</span> <span style="font-weight: 700;">WEDA</span>`;
                btn.style.cssText = `
                    display: inline-flex; align-items: center; justify-content: center; gap: 4px;
                    background: #1e293b; color: #ffffff !important; padding: 4px 10px; border-radius: 6px;
                    text-decoration: none !important; font-family: system-ui, -apple-system, sans-serif;
                    font-size: 12px; font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
                    transition: all 0.15s ease-in-out; cursor: pointer; border: 1px solid rgba(255,255,255,0.2);
                    vertical-align: middle; margin-left: 8px;
                `;
                btn.onmouseover = () => { btn.style.filter = 'brightness(1.2)'; };
                btn.onmouseout = () => { btn.style.filter = 'brightness(1)'; };
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openWedaDossier(patientName);
                });

                container.appendChild(btn);
            }
        };

        setInterval(applyVisualAffordance, 1500);
    }

    // Traitement de l'ouverture entrante depuis WEDA
    function getMfmJobForThisTab() {
        const hash = location.hash || '';
        if (hash.includes('mfm_patient=')) {
            const params = new URLSearchParams(hash.replace(/^#/, ''));
            const patientName = params.get('mfm_patient');
            if (patientName) {
                const job = {
                    patientName: decodeURIComponent(patientName),
                    action: 'open_history',
                    ts: Date.now()
                };
                try {
                    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(job));
                    history.replaceState(null, '', location.pathname + location.search);
                } catch (e) {}
                return job;
            }
        }

        try {
            const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Date.now() - (parsed.ts || 0) < 120000) {
                    return parsed;
                } else {
                    sessionStorage.removeItem(SESSION_STORAGE_KEY);
                }
            }
        } catch (e) {}

        return null;
    }

    async function handleIncomingFromWeda() {
        const job = getMfmJobForThisTab();
        if (!job || !job.patientName) return;

        console.log('[Pont WEDA -> MFM] Requête reçue pour cet onglet :', job);
        await sleep(1000);

        const patientsBtn = await waitFor(() => {
            const btn = document.querySelector('div.menu-user-btn[data-title="Patients"], div.shortcut[data-title="Patients"], a[data-title="Patients"]');
            return isElementVisible(btn) ? btn : null;
        }, 15000);

        if (patientsBtn) {
            clickElement(patientsBtn);
        }

        const searchInput = await waitFor(() => {
            const input = document.querySelector('#userSearch, input#userSearch[name="search"], input[name="search"]');
            return isElementVisible(input) ? input : null;
        }, 10000);

        if (!searchInput) {
            console.warn('[Pont WEDA -> MFM] Champ de recherche patient introuvable.');
            return;
        }

        searchInput.focus();
        setNativeValue(searchInput, job.patientName);
        await sleep(400);

        const searchBtn = await waitFor(() => {
            const btn = document.querySelector('span.search-btn, .search-btn');
            return isElementVisible(btn) ? btn : null;
        }, 5000);

        if (searchBtn) {
            clickElement(searchBtn);
        }

        await sleep(1000);

        const resultItem = await waitFor(() => {
            const toggle = document.querySelector('.toggle-btn:not(#models *)');
            if (toggle && isElementVisible(toggle)) return toggle;

            const items = document.querySelectorAll('#users-result .user-row, #users-result .user-item, #users-result [data-target="#user-profil"], #users-result .user, #users-result [data-user-id]');
            for (let item of items) {
                if (isElementVisible(item) && !item.closest('#models')) {
                    return item;
                }
            }
            return null;
        }, 10000);

        if (resultItem && !resultItem.classList.contains('toggle-btn')) {
            clickElement(resultItem);
            await sleep(800);
        }

        const toggleBtn = await waitFor(() => {
            const btn = document.querySelector('.toggle-btn:not(#models *), div.toggle-btn:not(#models *)');
            return isElementVisible(btn) ? btn : null;
        }, 10000);

        if (toggleBtn) {
            clickElement(toggleBtn);
            await sleep(600);
        }

        const historyBtn = await waitFor(() => {
            const btn = document.querySelector('a.history[data-target="#user-history"], a.btn.btn-primary.history, a.history[title="Historique"], a[data-target="#user-history"]');
            return isElementVisible(btn) ? btn : null;
        }, 10000);

        if (historyBtn) {
            clickElement(historyBtn);
            try {
                sessionStorage.removeItem(SESSION_STORAGE_KEY);
            } catch (e) {}
        }
    }

    function initMadeformed() {
        setupMadeformedClicks();
        handleIncomingFromWeda();
    }

    // =========================================================================
    // --- INITIALISATION GLOBALE ---
    // =========================================================================

    function boot() {
        if (isWeda()) {
            initWeda();
        } else if (isMadeformed()) {
            initMadeformed();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Pont_WEDA_x_Madeformed :', err);
    }
})();

/* ============================================================================
 * MODULE : Pont_Madeformed_x_Caresquad (Pont_Madeformed_x_Caresquad.user.js)
 * ============================================================================ */
(function() {
    try {
        if (!false && window.top !== window.self) return;
        if (typeof window.__PONTS_IS_MODULE_ENABLED__ === 'function' && !window.__PONTS_IS_MODULE_ENABLED__('Pont_Madeformed_x_Caresquad')) return;

        const host = (location.hostname || '').toLowerCase();
        const href = (location.href || '').toLowerCase();
        const path = (location.pathname || '').toLowerCase();

        const allowedHosts = ["madeformed.com", "caresquad.fr", "weda.fr"];
        if (allowedHosts.length > 0 && !allowedHosts.some(h => host === h || host.endsWith('.' + h) || host.includes(h))) {
            return;
        }

        const excludedPatterns = ["binarydata.aspx", "popupviewbinary", "popupevenement"];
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
// @name         Pont Made for Med vers Caresquad
// @namespace    http://tampermonkey.net/
// @version      2.0.3
// @description  Bouton rapide dans Made for Med (Fiche patient, Agenda, Messages, Tâches) pour ouvrir instantanément la fiche patient et consulter ses prochains RDV dans Caresquad.
// @author       Votre Ingénieur Informaticien
// @match        https://pro.madeformed.com/*
// @match        https://app.caresquad.fr/*
// @match        https://secure.weda.fr/*
// @match        https://*.weda.fr/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_openInTab
// @run-at       document-idle
// @noframes
// @updateURL    http://localhost:8000/Pont_Madeformed_x_Caresquad.user.js
// @downloadURL  http://localhost:8000/Pont_Madeformed_x_Caresquad.user.js
// ==/UserScript==

(function () {
    'use strict';

    const SCRIPT_NAME = 'Pont Made for Med vers Caresquad';
    const SCRIPT_VERSION = '2.0.3';
    const CIVILITY_REGEX = /^(M\.|Mme\.|Mlle\.|Dr\.|Pr\.|M|Mme|Mlle|Dr|Pr)\s+/i;

    function isMadeformed() {
        return location.hostname.includes('madeformed.com');
    }

    function isCaresquad() {
        return location.hostname.includes('caresquad.fr');
    }

    function isWeda() {
        return location.hostname.includes('weda.fr');
    }

    function cleanPatientName(raw) {
        if (!raw) return '';
        let str = raw.trim();
        // Supprimer civilités
        str = str.replace(CIVILITY_REGEX, '').trim();
        // Supprimer les dates de naissance entre parenthèses ou après virgule (ex: "DUPONT Jean (01/01/1980)" ou "DUPONT Jean, 45 ans")
        str = str.replace(/\s*\(\s*\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}\s*\)/g, '');
        str = str.replace(/\s*,\s*\d{1,3}\s*ans/gi, '');
        str = str.replace(/,\s*(?:né|née)\s+le\s+\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/gi, '');
        str = str.replace(/\s*-\s*\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}/g, '');
        // Supprimer emojis et caractères spéciaux de début/fin
        str = str.replace(/^[^\w\s\u00C0-\u017F]+/, '').trim();
        // Nettoyer les espaces multiples
        str = str.replace(/\s+/g, ' ').trim();
        return str;
    }

    function openCaresquadPatient(patientName) {
        const cleaned = cleanPatientName(patientName);
        if (!cleaned) {
            console.warn(`[${SCRIPT_NAME}] Nom de patient invalide.`);
            return;
        }
        const targetUrl = 'https://app.caresquad.fr/contacts#cs_patient=' + encodeURIComponent(cleaned) + '&cs_status=search_contact';
        window.open(targetUrl, '_blank');
    }

    // =========================================================================
    // MODULE 1 : MADE FOR MED -> BOUTONS D'OUVERTURE CARESQUAD
    // =========================================================================

    function createCaresquadBtn(patientName, styleType = 'normal') {
        const btn = document.createElement('a');
        btn.className = 'mfm-to-caresquad-btn';
        btn.href = '#';
        btn.title = 'Ouvrir la fiche et voir les prochains RDV dans Caresquad';
        btn.setAttribute('data-patient', patientName);

        if (styleType === 'compact') {
            btn.innerHTML = `<span style="font-size: 13px; line-height: 1;">📅</span> <span style="font-weight: 700; font-size: 11px;">Caresquad</span>`;
            btn.style.cssText = `
                display: inline-flex; align-items: center; justify-content: center; gap: 4px;
                background: linear-gradient(135deg, #3A7BD5, #5C9CE6); color: #ffffff !important;
                padding: 3px 8px; border-radius: 6px; text-decoration: none !important;
                font-family: system-ui, -apple-system, sans-serif; font-size: 11px; font-weight: 600;
                box-shadow: 0 2px 6px rgba(58, 123, 213, 0.3); transition: all 0.2s ease;
                cursor: pointer; border: 1px solid rgba(255,255,255,0.2); vertical-align: middle;
                margin-left: 6px;
            `;
        } else if (styleType === 'tab') {
            btn.innerHTML = `<span style="font-size: 14px;">📅</span> <span>RDV Caresquad</span>`;
            btn.style.cssText = `
                display: inline-flex; align-items: center; justify-content: center; gap: 6px;
                background: linear-gradient(135deg, #3A7BD5, #5C9CE6); color: #ffffff !important;
                padding: 6px 12px; border-radius: 6px; text-decoration: none !important;
                font-family: system-ui, -apple-system, sans-serif; font-size: 12px; font-weight: 600;
                box-shadow: 0 2px 8px rgba(14, 165, 233, 0.35); transition: all 0.2s ease;
                cursor: pointer; border: none; vertical-align: middle; margin-left: 8px;
            `;
        } else {
            btn.innerHTML = `<span style="font-size: 14px;">📅</span> <span style="font-weight: 700;">RDV Caresquad</span>`;
            btn.style.cssText = `
                display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                background: linear-gradient(135deg, #3A7BD5, #5C9CE6); color: #ffffff !important;
                padding: 5px 10px; border-radius: 6px; text-decoration: none !important;
                font-family: system-ui, -apple-system, sans-serif; font-size: 12px; font-weight: 600;
                box-shadow: 0 2px 8px rgba(58, 123, 213, 0.3); transition: all 0.2s ease;
                cursor: pointer; border: 1px solid rgba(255,255,255,0.25); vertical-align: middle;
                margin-left: 8px;
            `;
        }

        btn.onmouseover = () => {
            btn.style.transform = 'translateY(-1px)';
            btn.style.boxShadow = '0 4px 12px rgba(58, 123, 213, 0.45)';
            btn.style.filter = 'brightness(1.1)';
        };
        btn.onmouseout = () => {
            btn.style.transform = 'none';
            btn.style.boxShadow = '0 2px 8px rgba(58, 123, 213, 0.3)';
            btn.style.filter = 'brightness(1)';
        };

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openCaresquadPatient(btn.getAttribute('data-patient') || patientName);
        });

        return btn;
    }

    // 1. Injection dans le volet profil patient de Made for Med
    function injectInMadeformedProfile() {
        // Nettoyage de tout ancien wrapper superflu
        const oldWrappers = document.querySelectorAll('.mfm-cs-nav-wrapper, .mfm-to-caresquad-profile-action');
        oldWrappers.forEach(el => el.remove());

        // En-tête d'identité principale du patient
        const identityContainers = document.querySelectorAll('.user-identity, .page-header .user-identity, .profile-header');
        for (let container of identityContainers) {
            if (container.querySelector('.mfm-to-caresquad-btn')) continue;

            // Extraire le nom du patient affiché
            let patientName = '';
            const nomEl = container.querySelector('.nom, .user-name, h2, h3, .title');
            if (nomEl) {
                patientName = nomEl.innerText.trim();
            } else {
                patientName = container.innerText.trim();
            }

            patientName = cleanPatientName(patientName);
            if (!patientName) continue;

            const btn = createCaresquadBtn(patientName, 'tab');
            container.appendChild(btn);
        }
    }

    // 2. Injection dans les modales de messages et contacts MFM
    function injectInMadeformedModals() {
        const modals = document.querySelectorAll('#contact-modal, #sms-modal, .send-modal, .modal.show, .modal[style*="display: block"]');
        for (let modal of modals) {
            const nameEl = modal.querySelector('.contact-to-name, .user-name, .nom');
            if (nameEl && !nameEl.parentNode.querySelector('.mfm-to-caresquad-btn')) {
                const patientName = cleanPatientName(nameEl.innerText || nameEl.textContent);
                if (patientName) {
                    const btn = createCaresquadBtn(patientName, 'compact');
                    nameEl.parentNode.insertBefore(btn, nameEl.nextSibling);
                }
            }
        }

        // Tâches / Assignations
        const taskCards = document.querySelectorAll('.task-main, .task-row, .card-task');
        for (let card of taskCards) {
            const userEl = card.querySelector('.user-name, .contact-to-name');
            if (userEl && !card.querySelector('.mfm-to-caresquad-btn')) {
                const patientName = cleanPatientName(userEl.innerText);
                if (patientName) {
                    const btn = createCaresquadBtn(patientName, 'compact');
                    btn.style.marginLeft = '4px';
                    userEl.appendChild(btn);
                }
            }
        }
    }

    // =========================================================================
    // MODULE 2 : CARESQUAD -> RECHERCHE & OUVERTURE AUTOMATIQUE DE FICHE
    // =========================================================================

    function handleCaresquadNavigation() {
        const hash = location.hash || '';
        if (!hash.includes('cs_patient=')) return;

        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const patientName = decodeURIComponent(params.get('cs_patient') || '').trim();
        const status = params.get('cs_status') || 'search_contact';

        if (!patientName) return;

        // Nettoyer l'URL
        try {
            history.replaceState(null, '', location.pathname + location.search);
        } catch (e) {}

        if (status === 'search_contact' || status === 'open_patient') {
            if (!location.href.includes('/contacts')) {
                location.href = 'https://app.caresquad.fr/contacts#cs_patient=' + encodeURIComponent(patientName) + '&cs_status=search_contact';
                return;
            }

            let attempts = 0;
            const searchInterval = setInterval(() => {
                attempts++;
                const searchInput = document.querySelector('input[placeholder*="contact" i], input[placeholder*="Rechercher" i], input[type="search"]');
                if (searchInput) {
                    clearInterval(searchInterval);

                    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
                    if (nativeInputValueSetter) {
                        nativeInputValueSetter.call(searchInput, patientName);
                    } else {
                        searchInput.value = patientName;
                    }
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                    searchInput.dispatchEvent(new Event('change', { bubbles: true }));

                    // Attente de l'apparition de la ligne de résultat
                    let rowAttempts = 0;
                    const rowInterval = setInterval(() => {
                        rowAttempts++;
                        const rows = document.querySelectorAll('tr.MuiTableRow-root, tr[role="row"], tbody tr, .MuiTableBody-root tr');
                        for (let row of rows) {
                            const text = row.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                            const tokens = patientName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' ').filter(t => t.length > 1);

                            if (tokens.length > 0 && tokens.every(t => text.includes(t))) {
                                clearInterval(rowInterval);
                                row.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                                row.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                                row.click();
                                return;
                            }
                        }

                        if (rowAttempts > 25) {
                            clearInterval(rowInterval);
                        }
                    }, 400);
                } else if (attempts > 30) {
                    clearInterval(searchInterval);
                }
            }, 350);
        }
    }

    // =========================================================================
    // MODULE 3 : WEDA -> MFM (CONSERVATION DU BOUTON EXISTANT)
    // =========================================================================

    function injectWedaToMfmButton() {
        let targetEl = document.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
        let parentTd = null;

        if (targetEl) {
            parentTd = targetEl.closest('td') || targetEl.parentElement;
        } else {
            const iframes = document.querySelectorAll('iframe');
            for (let iframe of iframes) {
                try {
                    const doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (doc) {
                        targetEl = doc.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
                        if (targetEl) {
                            parentTd = targetEl.closest('td') || targetEl.parentElement;
                            break;
                        }
                    }
                } catch (e) {}
            }
        }

        if (!parentTd || !targetEl) return;

        const targetDoc = targetEl.ownerDocument || document;
        const capsule = (typeof window.getOrCreateWedaPatientCapsule === 'function')
            ? window.getOrCreateWedaPatientCapsule(targetDoc)
            : null;

        let btn = targetDoc.getElementById('weda-mfm-history-btn') || document.getElementById('weda-mfm-history-btn');
        if (btn && btn.isConnected && (!capsule || btn.closest('#weda-capsule-primary'))) return;

        if (!btn) {
            btn = targetDoc.createElement('button');
            btn.id = 'weda-mfm-history-btn';
            btn.type = 'button';
            btn.title = "Ouvrir la fiche patient dans Made for Med et afficher l'historique";
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                let nom = '';
                let prenom = '';
                const nomEl = targetDoc.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom')
                    || document.querySelector('span[id*="LabelPatientNom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientNom');
                const prenomEl = targetDoc.querySelector('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom')
                    || document.querySelector('span[id*="LabelPatientPrenom"], #ContentPlaceHolder1_EtatCivilUCForm1_LabelPatientPrenom');
                if (nomEl) nom = nomEl.textContent.trim();
                if (prenomEl) prenom = prenomEl.textContent.trim();
                const fullName = `${nom} ${prenom}`.trim();

                if (!fullName) {
                    alert("Impossible de détecter le nom du patient dans WEDA.");
                    return;
                }

                const targetUrl = 'https://pro.madeformed.com/#mfm_patient=' + encodeURIComponent(fullName);
                window.open(targetUrl, '_blank');
            });
        }

        if (capsule) {
            btn.innerHTML = '📋';
            btn.style.cssText = 'background: #7B4FA8 !important;';
            capsule.insertPrimary(btn, 3);
        } else {
            btn.innerHTML = '📋 MFM';
            btn.style.cssText = `margin-left: 5px; color: #ffffff !important; padding: 0 8px; height: 24px; line-height: 24px; border-radius: 5px; font-weight: 600; cursor: pointer; font-size: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: all 0.15s ease-in-out; font-family: system-ui, -apple-system, sans-serif; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid rgba(0,0,0,0.1); vertical-align: middle; white-space: nowrap; text-decoration: none !important; background: #7B4FA8;`;
            btn.onmouseover = () => { btn.style.filter = 'brightness(1.15)'; };
            btn.onmouseout = () => { btn.style.filter = 'brightness(1)'; };
            if (parentTd.lastElementChild !== btn) {
                parentTd.appendChild(btn);
            }
        }
    }

    // =========================================================================
    // INITIALISATION & SURVEILLANCE
    // =========================================================================

    function boot() {
        if (isMadeformed()) {
            setInterval(() => {
                injectInMadeformedProfile();
                injectInMadeformedModals();
            }, 1000);
        } else if (isCaresquad()) {
            handleCaresquadNavigation();
            window.addEventListener('hashchange', handleCaresquadNavigation);
        } else if (isWeda()) {
            injectWedaToMfmButton();
            setInterval(injectWedaToMfmButton, 1500);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

        } finally {
            window.__PONTS_BUNDLE_EXEC_DEPTH__ = Math.max(0, (window.__PONTS_BUNDLE_EXEC_DEPTH__ || 1) - 1);
        }

    } catch (err) {
        console.error('[Ponts Extension] Erreur dans le module Pont_Madeformed_x_Caresquad :', err);
    }
})();
})();