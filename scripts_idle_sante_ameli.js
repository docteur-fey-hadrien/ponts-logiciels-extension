// PONTS LOGICIELS — BUNDLE DOCUMENT_IDLE (sante_ameli)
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
})();