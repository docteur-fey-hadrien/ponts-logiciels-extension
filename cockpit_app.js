

        const STORAGE_KEY = 'auto_hh_weda_deferred_queue_v2';
        const CLE_DELETED_IDS = 'auto_hh_weda_deleted_ids_v2';
        const CLE_THEME_PREF = 'auto_hh_cockpit_theme';
        let queue = [];
        let currentSelectedId = null;
        let activeFiltre = 'all';
        let activeFiltreStatut = 'undone';
        let activeFiltrePraticien = 'all';
        let activeTriDate = 'desc';
        let activeFiltreDate = '';

        function toLocalIsoDate(ts) {
            if (!ts && ts !== 0) return '';
            const d = new Date(ts);
            if (Number.isNaN(d.getTime())) return '';
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }

        function formatIsoDateShortFr(iso) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return String(iso || '');
            const [y, m, d] = iso.split('-').map(Number);
            const dt = new Date(y, m - 1, d);
            const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
            return `${days[dt.getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
        }

        function formatIsoDateFr(iso) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return String(iso || '');
            const [y, m, d] = iso.split('-');
            return `${d}/${m}/${y}`;
        }

        function expandIsoDateRange(fromIso, toIso) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fromIso || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(toIso || ''))) return [];
            let a = fromIso <= toIso ? fromIso : toIso;
            let b = fromIso <= toIso ? toIso : fromIso;
            const [ay, am, ad] = a.split('-').map(Number);
            const [by, bm, bd] = b.split('-').map(Number);
            const cur = new Date(ay, am - 1, ad);
            const end = new Date(by, bm - 1, bd);
            const out = [];
            while (cur <= end && out.length < 90) {
                out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
                cur.setDate(cur.getDate() + 1);
            }
            return out;
        }

        function buildDayCountsFromItems(items, getTsFn, maxDays = 14) {
            const counts = new Map();
            (items || []).forEach(it => {
                const ts = getTsFn ? getTsFn(it) : (it && (it.createdAt || it.created_at || it.updated_at));
                const iso = toLocalIsoDate(ts);
                if (iso) counts.set(iso, (counts.get(iso) || 0) + 1);
            });
            return Array.from(counts.entries())
                .sort((a, b) => b[0].localeCompare(a[0]))
                .slice(0, maxDays)
                .map(([iso, count]) => ({ iso, count }));
        }

        function formatSelectedDaysLabel(datesSet, rangeFrom, rangeTo) {
            if (datesSet && datesSet.size > 0) {
                return Array.from(datesSet).sort().map(formatIsoDateFr).join(', ');
            }
            if (rangeFrom || rangeTo) {
                if (rangeFrom && rangeTo) {
                    const lo = rangeFrom <= rangeTo ? rangeFrom : rangeTo;
                    const hi = rangeFrom <= rangeTo ? rangeTo : rangeFrom;
                    return lo === hi ? formatIsoDateFr(lo) : `Du ${formatIsoDateFr(lo)} au ${formatIsoDateFr(hi)}`;
                }
                if (rangeFrom) return `À partir du ${formatIsoDateFr(rangeFrom)}`;
                return `Jusqu'au ${formatIsoDateFr(rangeTo)}`;
            }
            return '';
        }

        function matchDateFilter(ts, periodVal, exactDateOrFilter) {
            const iso = toLocalIsoDate(ts);
            if (exactDateOrFilter) {
                if (exactDateOrFilter instanceof Set) {
                    if (exactDateOrFilter.size > 0) return Boolean(iso) && exactDateOrFilter.has(iso);
                } else if (Array.isArray(exactDateOrFilter)) {
                    if (exactDateOrFilter.length > 0) return Boolean(iso) && exactDateOrFilter.includes(iso);
                } else if (typeof exactDateOrFilter === 'object') {
                    const dates = exactDateOrFilter.dates;
                    const hasDates = dates instanceof Set ? dates.size > 0 : (Array.isArray(dates) && dates.length > 0);
                    if (hasDates) {
                        return Boolean(iso) && (dates instanceof Set ? dates.has(iso) : dates.includes(iso));
                    }
                    const from = String(exactDateOrFilter.from || '').trim();
                    const to = String(exactDateOrFilter.to || '').trim();
                    if (from || to) {
                        if (!iso) return false;
                        const lo = (from && to && from > to) ? to : from;
                        const hi = (from && to && from > to) ? from : to;
                        if (lo && iso < lo) return false;
                        if (hi && iso > hi) return false;
                        return true;
                    }
                } else if (typeof exactDateOrFilter === 'string') {
                    return Boolean(iso) && iso === exactDateOrFilter;
                }
            }
            if (!periodVal || periodVal === 'ALL') return true;
            if (!ts) return false;
            const d = new Date(ts);
            const now = new Date();
            const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            if (periodVal === 'TODAY') return d.getTime() >= startToday && d.getTime() < startToday + 86400000;
            if (periodVal === 'YESTERDAY') return d.getTime() >= startToday - 86400000 && d.getTime() < startToday;
            if (periodVal === '2D') return d.getTime() >= startToday - 86400000;
            if (periodVal === '3D') return d.getTime() >= startToday - 2 * 86400000;
            if (periodVal === '7D') return d.getTime() >= startToday - 6 * 86400000;
            if (periodVal === '30D') return d.getTime() >= startToday - 29 * 86400000;
            return true;
        }

        function createMultiDayController({ barId, dateInputId, periodSelectId, onChange, compact = false, maxDays = 14 }) {
            const state = {
                dates: new Set(),
                from: '',
                to: '',
                lastClickedIso: ''
            };

            const hasSelection = () => state.dates.size > 0 || Boolean(state.from || state.to);

            const getFilter = () => hasSelection()
                ? { dates: state.dates, from: state.from, to: state.to }
                : '';

            const getSignature = () => {
                if (state.dates.size > 0) return 'd:' + Array.from(state.dates).sort().join(',');
                if (state.from || state.to) return `r:${state.from || ''}..${state.to || ''}`;
                return '';
            };

            const getLabel = () => formatSelectedDaysLabel(state.dates, state.from, state.to);

            const clear = (silent = false) => {
                state.dates.clear();
                state.from = '';
                state.to = '';
                state.lastClickedIso = '';
                const inp = dateInputId ? document.getElementById(dateInputId) : null;
                if (inp) inp.value = '';
                if (!silent && typeof onChange === 'function') onChange();
            };

            const toggleDate = (iso, shiftKey = false) => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return;
                if (state.from || state.to) {
                    const expanded = (state.from && state.to)
                        ? expandIsoDateRange(state.from, state.to)
                        : [state.from || state.to].filter(Boolean);
                    state.from = '';
                    state.to = '';
                    state.dates = new Set(expanded);
                }
                if (shiftKey && state.lastClickedIso && state.lastClickedIso !== iso) {
                    expandIsoDateRange(state.lastClickedIso, iso).forEach(d => state.dates.add(d));
                } else if (state.dates.has(iso)) {
                    state.dates.delete(iso);
                } else {
                    state.dates.add(iso);
                }
                state.lastClickedIso = iso;
                if (typeof onChange === 'function') onChange();
            };

            const selectRecentDays = (n) => {
                state.from = '';
                state.to = '';
                state.dates.clear();
                const now = new Date();
                for (let i = 0; i < n; i++) {
                    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
                    const iso = toLocalIsoDate(dt.getTime());
                    if (iso) state.dates.add(iso);
                }
                state.lastClickedIso = toLocalIsoDate(now.getTime());
                if (typeof onChange === 'function') onChange();
            };

            const isIsoActive = (iso) => {
                if (state.dates.size > 0) return state.dates.has(iso);
                if (state.from || state.to) {
                    const lo = (state.from && state.to && state.from > state.to) ? state.to : state.from;
                    const hi = (state.from && state.to && state.from > state.to) ? state.from : state.to;
                    return (!lo || iso >= lo) && (!hi || iso <= hi);
                }
                return false;
            };

            const render = (availableDayCounts) => {
                const bar = barId ? document.getElementById(barId) : null;
                if (!bar) return;

                const countsMap = new Map();
                (availableDayCounts || []).forEach(entry => {
                    if (entry && entry.iso) countsMap.set(entry.iso, entry.count || 0);
                });
                state.dates.forEach(iso => {
                    if (!countsMap.has(iso)) countsMap.set(iso, 0);
                });

                const sortedDays = Array.from(countsMap.entries())
                    .sort((a, b) => b[0].localeCompare(a[0]))
                    .slice(0, Math.max(maxDays, state.dates.size));

                if (compact && sortedDays.length === 0 && !hasSelection()) {
                    bar.style.display = 'none';
                    bar.innerHTML = '';
                    return;
                }
                bar.style.display = '';
                bar.innerHTML = '';

                const lbl = document.createElement('span');
                lbl.className = 'multiday-label';
                lbl.textContent = compact ? '📅' : '📅 Multijours :';
                lbl.title = 'Clic : ajouter/retirer un jour · Maj+Clic : sélectionner toute la plage';
                bar.appendChild(lbl);

                [2, 3].forEach(n => {
                    const pBtn = document.createElement('button');
                    pBtn.type = 'button';
                    pBtn.className = 'multiday-preset-btn';
                    pBtn.textContent = `${n}j`;
                    pBtn.title = `Sélectionner les ${n} derniers jours`;
                    pBtn.addEventListener('click', () => selectRecentDays(n));
                    bar.appendChild(pBtn);
                });

                sortedDays.forEach(([iso, count]) => {
                    const active = isIsoActive(iso);
                    const chip = document.createElement('button');
                    chip.type = 'button';
                    chip.className = 'multiday-chip' + (active ? ' active' : '');
                    chip.title = `${formatIsoDateFr(iso)} — Clic : ajouter/retirer · Maj+Clic : plage`;
                    const labelSpan = document.createElement('span');
                    labelSpan.textContent = (active ? '✓ ' : '') + formatIsoDateShortFr(iso);
                    chip.appendChild(labelSpan);
                    if (count > 0) {
                        const cntSpan = document.createElement('span');
                        cntSpan.className = 'md-cnt';
                        cntSpan.textContent = `(${count})`;
                        chip.appendChild(cntSpan);
                    }
                    chip.addEventListener('click', (ev) => toggleDate(iso, !!ev.shiftKey));
                    bar.appendChild(chip);
                });

                if (!compact) {
                    const rangeWrap = document.createElement('span');
                    rangeWrap.className = 'multiday-range-wrap';

                    const spanDu = document.createElement('span');
                    spanDu.className = 'multiday-label';
                    spanDu.textContent = 'Du';
                    const inpFrom = document.createElement('input');
                    inpFrom.type = 'date';
                    inpFrom.className = 'multiday-range-input';
                    inpFrom.value = state.from || '';
                    inpFrom.title = 'Date de début de plage';

                    const spanAu = document.createElement('span');
                    spanAu.className = 'multiday-label';
                    spanAu.textContent = 'au';
                    const inpTo = document.createElement('input');
                    inpTo.type = 'date';
                    inpTo.className = 'multiday-range-input';
                    inpTo.value = state.to || '';
                    inpTo.title = 'Date de fin de plage';

                    const onRangeChange = () => {
                        state.dates.clear();
                        state.from = inpFrom.value || '';
                        state.to = inpTo.value || '';
                        if (typeof onChange === 'function') onChange();
                    };
                    inpFrom.addEventListener('change', onRangeChange);
                    inpTo.addEventListener('change', onRangeChange);

                    rangeWrap.appendChild(spanDu);
                    rangeWrap.appendChild(inpFrom);
                    rangeWrap.appendChild(spanAu);
                    rangeWrap.appendChild(inpTo);
                    bar.appendChild(rangeWrap);
                }

                if (hasSelection()) {
                    const clrBtn = document.createElement('button');
                    clrBtn.type = 'button';
                    clrBtn.className = 'multiday-clear-btn';
                    clrBtn.textContent = state.dates.size > 0
                        ? `✕ Effacer (${state.dates.size} j)`
                        : '✕ Effacer plage';
                    clrBtn.addEventListener('click', () => clear(false));
                    bar.appendChild(clrBtn);
                }
            };

            if (dateInputId) {
                const dateInp = document.getElementById(dateInputId);
                if (dateInp) {
                    dateInp.addEventListener('change', (e) => {
                        const val = e.target.value || '';
                        if (val) {
                            toggleDate(val, false);
                            e.target.value = '';
                        }
                    });
                }
            }

            if (periodSelectId) {
                const perSel = document.getElementById(periodSelectId);
                if (perSel) {
                    perSel.addEventListener('change', () => {
                        clear(true);
                        if (typeof onChange === 'function') onChange();
                    });
                }
            }

            return {
                getDates: () => state.dates,
                hasSelection,
                getFilter,
                getSignature,
                getLabel,
                clear,
                toggleDate,
                selectRecentDays,
                render
            };
        }
        let isEditMode = false;
        let reloadTimer = null;
        let lastQueueSignature = '';

        function normaliserPraticien(raw) {
            const s = String(raw || '').trim();
            if (!s) return 'Pro';
            const low = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (low.includes('fey') || low.includes('hadrien')) return 'Dr [NOM] Hadrien';
            if (low.includes('henry') || low.includes('eva')) return 'Dr HENRY Eva';
            if (low.includes('jurdic') || low.includes('coline')) return 'JURDIC Coline';
            if (low.includes('dehbi') || low.includes('ines')) return 'Ines DEHBI';
            if (low.includes('raguet') || low.includes('ombeline')) return 'Ombeline RAGUET';
            if (low.includes('silvente') || low.includes('lou')) return 'Lou SILVENTE';
            if (low.includes('docteur junior') || low === 'dj') return 'Docteur Junior';
            if (low.includes('dos reis') || low.includes('davide') || low.includes('reis')) return 'DOS REIS Davide';
            return s;
        }

        function fusionnerQueues(baseItems, incomingItems) {
            const deleted = getDeletedIdsLocal();
            const map = new Map();
            const ingest = (arr) => {
                if (!Array.isArray(arr)) return;
                arr.forEach(rawIt => {
                    if (!rawIt || !rawIt.id || deleted.has(rawIt.id)) return;
                    const it = {
                        ...rawIt,
                        patientIdentite: rawIt.patientIdentite || rawIt.searchName || [rawIt.patientNom || rawIt.nom, rawIt.patientPrenom || rawIt.prenom].filter(Boolean).join(' ').trim() || 'Patient',
                        texte: rawIt.texte || rawIt.noteDossier || ''
                    };
                    const exist = map.get(it.id);
                    if (!exist || (it.updatedAt || 0) >= (exist.updatedAt || 0)) {
                        map.set(it.id, it);
                    }
                });
            };
            ingest(baseItems);
            ingest(incomingItems);
            return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        }

        // Initialisation du thème (Sombre par défaut / Clair / Futuriste Turquoise)
        const THEME_MODES = ['dark', 'light', 'cyber'];
        function applyTheme(mode) {
            const m = THEME_MODES.includes(mode) ? mode : 'dark';
            document.body.classList.remove('light-theme', 'cyber-teal-theme');
            if (m === 'light') document.body.classList.add('light-theme');
            else if (m === 'cyber') document.body.classList.add('cyber-teal-theme');
            const btn = document.getElementById('btn-theme-toggle');
            if (btn) btn.textContent = m === 'light' ? '☀️' : (m === 'cyber' ? '💎' : '🌙');
            return m;
        }

        function initTheme() {
            applyTheme(localStorage.getItem(CLE_THEME_PREF) || 'dark');
        }

        function toggleTheme() {
            const current = document.body.classList.contains('cyber-teal-theme')
                ? 'cyber'
                : (document.body.classList.contains('light-theme') ? 'light' : 'dark');
            const next = THEME_MODES[(THEME_MODES.indexOf(current) + 1) % THEME_MODES.length];
            applyTheme(next);
            localStorage.setItem(CLE_THEME_PREF, next);
            const labels = {
                dark: '🌙 Thème Sombre activé',
                light: '☀️ Thème Clair activé',
                cyber: '💎 Thème Futuriste Turquoise activé'
            };
            showToast(labels[next] || 'Thème mis à jour', 'info');
        }

        // Système de notification Toast élégant
        function showToast(message, type = 'info') {
            const container = document.getElementById('toast-container');
            if (!container) return;
            const toast = document.createElement('div');
            toast.className = `toast toast-${type}`;
            const icon = type === 'success' ? '✅' : (type === 'error' ? '❌' : 'ℹ️');
            toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
            container.appendChild(toast);
            setTimeout(() => {
                toast.style.animation = 'toastFadeOut 0.25s forwards';
                setTimeout(() => { try { toast.remove(); } catch(e) {} }, 250);
            }, 2600);
        }

        function getDeletedIdsLocal() {
            try {
                const raw = localStorage.getItem(CLE_DELETED_IDS);
                const arr = raw ? JSON.parse(raw) : [];
                return new Set(Array.isArray(arr) ? arr : []);
            } catch(e) { return new Set(); }
        }

        function markIdDeletedLocal(id) {
            if (!id) return;
            try {
                const raw = localStorage.getItem(CLE_DELETED_IDS);
                let arr = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(arr)) arr = [];
                if (!arr.includes(id)) {
                    arr.push(id);
                    localStorage.setItem(CLE_DELETED_IDS, JSON.stringify(arr.slice(-500)));
                }
            } catch(e) {}
        }

        function getQueue() {
            try {
                const deleted = getDeletedIdsLocal();
                let items = [];
                if (window.WedaCockpit && typeof window.WedaCockpit.getEtat === 'function') {
                    items = window.WedaCockpit.getEtat().buffer || [];
                } else {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    items = raw ? JSON.parse(raw) : [];
                }
                if (deleted.size > 0) {
                    items = items.filter(it => it && it.id && !deleted.has(it.id));
                }
                return items;
            } catch(e) { return []; }
        }

                function htmlEnMarkdownTexte(htmlStr) {
            if (!htmlStr) return '';
            const temp = document.createElement('div');
            temp.innerHTML = htmlStr;

            function convertirNode(node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    return node.nodeValue || '';
                }
                if (node.nodeType !== Node.ELEMENT_NODE) {
                    return '';
                }

                const tag = (node.tagName || '').toLowerCase();
                let inner = '';
                for (let child of node.childNodes) {
                    inner += convertirNode(child);
                }

                if (tag === 'b' || tag === 'strong') {
                    const trimmed = inner.trim();
                    if (!trimmed) return inner;
                    const leading = inner.match(/^\s*/)[0];
                    const trailing = inner.match(/\s*$/)[0];
                    return `${leading}**${trimmed}**${trailing}`;
                }
                if (tag === 'i' || tag === 'em') {
                    const trimmed = inner.trim();
                    if (!trimmed) return inner;
                    const leading = inner.match(/^\s*/)[0];
                    const trailing = inner.match(/\s*$/)[0];
                    return `${leading}*${trimmed}*${trailing}`;
                }
                if (tag === 'u') {
                    const trimmed = inner.trim();
                    if (!trimmed) return inner;
                    const leading = inner.match(/^\s*/)[0];
                    const trailing = inner.match(/\s*$/)[0];
                    return `${leading}<u>${trimmed}</u>${trailing}`;
                }
                if (tag === 'br') {
                    return '\n';
                }
                if (tag === 'li') {
                    return `\n- ${inner.trim()}`;
                }
                if (tag === 'p' || tag === 'div') {
                    return `\n${inner.trim()}\n`;
                }
                if (/^h[1-6]$/.test(tag)) {
                    const level = '#'.repeat(parseInt(tag[1]));
                    return `\n\n${level} ${inner.trim()}\n\n`;
                }
                return inner;
            }

            const res = convertirNode(temp);
            return res.replace(/\n{3,}/g, '\n\n').trim();
        }

        function nettoyerHtmlPourWeda(htmlStr) {
            if (!htmlStr) return '';
            const allowedTags = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span', 'hr']);
            const temp = document.createElement('div');
            temp.innerHTML = htmlStr;

            function nettoyer(node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    return document.createTextNode(node.nodeValue || '');
                }
                if (node.nodeType !== Node.ELEMENT_NODE) {
                    return document.createDocumentFragment();
                }
                const tag = (node.tagName || '').toLowerCase();
                if (['script', 'style', 'iframe', 'button', 'input'].includes(tag)) {
                    return document.createDocumentFragment();
                }
                if (!allowedTags.has(tag)) {
                    const frag = document.createDocumentFragment();
                    for (let c of node.childNodes) frag.appendChild(nettoyer(c));
                    return frag;
                }
                const clone = document.createElement(tag);
                for (let c of node.childNodes) clone.appendChild(nettoyer(c));
                return clone;
            }

            const cleanFrag = nettoyer(temp);
            const wrapper = document.createElement('div');
            wrapper.appendChild(cleanFrag);
            return wrapper.innerHTML.trim();
        }

        function executerCommandeEditeur(cmd, val = null) {
            const editorDiv = document.getElementById('obs-editor-content');
            if (editorDiv) {
                editorDiv.focus();
                document.execCommand(cmd, false, val);
            }
        }

        function basculerModeTexteBrut(id) {
            const editorDiv = document.getElementById('obs-editor-content');
            const textarea = document.getElementById('obs-textarea-edit');
            const btnToggle = document.getElementById('btn-toggle-raw');

            if (editorDiv) {
                // Passage de l'Editeur Visuel vers Markdown
                const html = editorDiv.innerHTML;
                const md = htmlEnMarkdownTexte(html);
                const ta = document.createElement('textarea');
                ta.id = 'obs-textarea-edit';
                ta.className = 'obs-text-edit';
                ta.style.borderRadius = '0 0 var(--card-radius) var(--card-radius)';
                ta.style.minHeight = '380px';
                ta.value = md;
                editorDiv.replaceWith(ta);
                if (btnToggle) btnToggle.innerHTML = '👁️ Mode Visuel (Riche)';
            } else if (textarea) {
                // Passage de Markdown vers l'Editeur Visuel
                const md = textarea.value;
                const html = formaterTexteEnHtmlRiche(md);
                const div = document.createElement('div');
                div.id = 'obs-editor-content';
                div.className = 'obs-text-edit';
                div.contentEditable = 'true';
                div.spellcheck = true;
                div.style.borderRadius = '0 0 var(--card-radius) var(--card-radius)';
                div.style.minHeight = '380px';
                div.innerHTML = html;
                textarea.replaceWith(div);
                if (btnToggle) btnToggle.innerHTML = '📝 Mode Markdown';
            }
        }

        function formaterTexteEnHtmlRiche(text) {
            if (!text) return '';
            const lines = text.split(/\r?\n/);
            let htmlResult = [];
            let inList = false;

            function closeListIfOpen() {
                if (inList) {
                    htmlResult.push('</ul>');
                    inList = false;
                }
            }

            function formatInline(str) {
                let res = escapeHtml(str);
                res = res.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                res = res.replace(/__(.+?)__/g, '<strong>$1</strong>');
                res = res.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
                res = res.replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g, '<em>$1</em>');
                return res;
            }

            for (let i = 0; i < lines.length; i++) {
                let line = lines[i].trim();
                if (!line) {
                    closeListIfOpen();
                    continue;
                }
                const headerMatch = line.match(/^(#{1,6})\s+(.+)$/);
                if (headerMatch) {
                    closeListIfOpen();
                    const level = Math.min(6, headerMatch[1].length + 2);
                    htmlResult.push(`<h${level} style="margin: 6px 0 2px 0;"><strong>${formatInline(headerMatch[2])}</strong></h${level}>`);
                    continue;
                }
                const titleMatch = line.match(/^([A-ZÀ-Ý0-9\s\-_'\/]{3,}\s*:)\s*(.*)$/);
                if (titleMatch && !line.startsWith('http') && !line.includes('**')) {
                    closeListIfOpen();
                    const titlePart = `<strong>${escapeHtml(titleMatch[1])}</strong>`;
                    const restPart = titleMatch[2] ? ` ${formatInline(titleMatch[2])}` : '';
                    htmlResult.push(`<p style="margin: 0 0 3px 0; line-height: 1.4;">${titlePart}${restPart}</p>`);
                    continue;
                }
                const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
                if (bulletMatch) {
                    if (!inList) {
                        htmlResult.push('<ul style="margin: 2px 0 4px 18px; padding: 0;">');
                        inList = true;
                    }
                    htmlResult.push(`<li style="margin: 0 0 2px 0; line-height: 1.35;">${formatInline(bulletMatch[1])}</li>`);
                    continue;
                }
                closeListIfOpen();
                htmlResult.push(`<p style="margin: 0 0 3px 0; line-height: 1.4;">${formatInline(line)}</p>`);
            }
            closeListIfOpen();
            return htmlResult.join('');
        }

        // --- SYNCHRONISATION SERVEUR HUB & RÉSEAU (ISOLÉ PAR POSTE / IP) ---

        function getApiNotesUrl() {
            return location.protocol === 'chrome-extension:' ? 'http://localhost:8000/api/notes-rangement' : '/api/notes-rangement';
        }

        function getHubBaseUrls() {
            return location.protocol === 'chrome-extension:' ? ['http://localhost:8000', 'http://127.0.0.1:8000'] : [''];
        }

        async function persisterQueueVersServeur(items, actionOverride = null) {
            try {
                await fetch(getApiNotesUrl(), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                    body: JSON.stringify({
                        action: actionOverride || 'save',
                        sessionId: 'cockpit_session_' + Date.now(),
                        items: items || [],
                        updatedAt: Date.now()
                    })
                });
            } catch(e) {}
        }

        async function synchroniserSuppressionBatchNotes(idsSupprimes) {
            try {
                if (!idsSupprimes || idsSupprimes.length === 0) return;
                persisterQueueVersServeur(queue);
            } catch(e) {}
        }

        async function synchroniserModificationBatchNote(id, patch) {
            try {
                persisterQueueVersServeur(queue);
            } catch(e) {}
        }

        function saveQueue(items) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
                if (window.WedaCockpit && typeof window.WedaCockpit.sauvegarderDeferredQueue === 'function') {
                    try { window.WedaCockpit.sauvegarderDeferredQueue(items); } catch(e) {}
                }
                window.dispatchEvent(new CustomEvent('AUTO_HH_NOTIF_QUEUE', { detail: { count: items.length } }));
                persisterQueueVersServeur(items);
            } catch(e) {}
        }

        let isSyncingWithServer = false;

        async function chargerDonneesReseau(force = false) {
            for (const base of getHubBaseUrls()) {
                try {
                    const resp = await fetch(base + '/api/notes-rangement?t=' + Date.now(), { cache: 'no-store' });
                    if (resp.ok) {
                        const data = await resp.json();
                        if (data && Array.isArray(data.items)) {
                            const local = getQueue();
                            const merged = fusionnerQueues(data.items, local);
                            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch(e) {}
                            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                                try { chrome.storage.local.set({ [STORAGE_KEY]: merged }); } catch(e) {}
                            }
                            if (window.WedaCockpit && typeof window.WedaCockpit.sauvegarderDeferredQueue === 'function') {
                                try { window.WedaCockpit.sauvegarderDeferredQueue(merged, true); } catch(e) {}
                            }
                        }
                        break;
                    }
                } catch(e) {}
            }
            rechargerDonnees(force);
        }

        let isRecharging = false;
        function rechargerDonnees(force = false) {
            if (isRecharging) return;
            isRecharging = true;
            try {
                const freshQueue = getQueue();
                const currentSig = `${activeFiltre}:${activeFiltreStatut}:${activeTriDate}:${activeFiltreDate}:${currentSelectedId}:` + JSON.stringify(freshQueue.map(it => `${it.id}:${it.status}:${it.updatedAt || 0}:${it.selectionne}`));

                queue = freshQueue;
                actualiserStats();

                // Si le contenu n'a pas bougé et qu'on ne force pas, éviter les rafraîchissements inutiles
                if (!force && currentSig === lastQueueSignature && !isEditMode) {
                    return;
                }
                lastQueueSignature = currentSig;

                rendreListe();
                if (isEditMode) return; // Ne pas écraser la saisie en cours de l'utilisateur

                if (currentSelectedId) {
                    const item = queue.find(it => it.id === currentSelectedId);
                    if (item) rendreDetail(item);
                    else {
                        currentSelectedId = queue.length > 0 ? queue[0].id : null;
                        if (currentSelectedId) rendreDetail(queue[0]);
                        else rendreDetailVide();
                    }
                } else if (queue.length > 0) {
                    currentSelectedId = queue[0].id;
                    rendreDetail(queue[0]);
                } else {
                    rendreDetailVide();
                }
            } finally {
                isRecharging = false;
            }
        }

        function rechargerDonneesDebounced() {
            if (reloadTimer) clearTimeout(reloadTimer);
            reloadTimer = setTimeout(() => {
                rechargerDonnees(false);
            }, 120);
        }

        function selectionnerPatient(id) {
            currentSelectedId = id;
            isEditMode = false;
            document.querySelectorAll('.patient-card').forEach(c => {
                c.classList.toggle('active', c.dataset.id === id);
            });
            const item = queue.find(it => it.id === id);
            if (item) rendreDetail(item);
            else rendreDetailVide();
        }

        function estItemDebriefSoir(item) {
            return !!(item && (item.debriefOnly === true || (item.source || '').toLowerCase().includes('flash')));
        }

        function actualiserStats() {
            const total = queue.length;
            const pending = queue.filter(it => !estItemDebriefSoir(it) && (it.status === 'en_attente' || it.status === 'pending')).length;
            const errors = queue.filter(it => !estItemDebriefSoir(it) && (it.status === 'erreur' || it.status === 'error')).length;
            const done = queue.filter(it => it.status === 'termine' || it.status === 'done').length;
            const readyToRun = queue.filter(it => !estItemDebriefSoir(it) && it.selectionne && it.status !== 'termine' && it.status !== 'done').length;
            const totalSelected = queue.filter(it => it.selectionne).length;

            document.getElementById('stat-total').textContent = total;
            document.getElementById('stat-pending').textContent = pending + (errors > 0 ? ` (+${errors} err)` : '');
            document.getElementById('stat-done').textContent = done;

            // Compteurs par onglet de filtre
            const cAll = queue.length;
            const cHeidi = queue.filter(it => (it.source || '').toLowerCase().includes('heidi')).length;
            const cBio = queue.filter(it => (it.source || '').toLowerCase().includes('bio') || (it.tags || []).includes('Bio')).length;
            const cCourrier = queue.filter(it => it.type !== 'courrier_dmp' && ((it.source || '').toLowerCase().includes('courrier') || (it.tags || []).includes('Courrier'))).length;
            const cDmp = queue.filter(it => it.type === 'courrier_dmp' || (it.source || '').toLowerCase().includes('dmp')).length;
            const cDebrief = queue.filter(estItemDebriefSoir).length;

            const elAll = document.getElementById('count-all');
            const elHeidi = document.getElementById('count-heidi');
            const elBio = document.getElementById('count-bio');
            const elCourrier = document.getElementById('count-courrier');
            const elDmp = document.getElementById('count-dmp');
            const elDebrief = document.getElementById('count-debrief');

            if (elAll) elAll.textContent = cAll;
            if (elHeidi) elHeidi.textContent = cHeidi;
            if (elBio) elBio.textContent = cBio;
            if (elCourrier) elCourrier.textContent = cCourrier;
            if (elDmp) elDmp.textContent = cDmp;
            if (elDebrief) elDebrief.textContent = cDebrief;

            const isStDone = it => it.status === 'termine' || it.status === 'done';
            const isStErr = it => it.status === 'erreur' || it.status === 'error';
            const isStPending = it => !isStDone(it) && !isStErr(it);
            const hasBatchInProgress = queue.some(it => it.status === 'en_cours' || it.status === 'in_progress')
                || (() => {
                    try {
                        const b = typeof GM_getValue === 'function' ? GM_getValue('weda_orch_batch_active_v1', null) : null;
                        return !!(b && b.active && (Date.now() - Number(b.updatedAt || b.startedAt || 0) < 180000));
                    } catch (e) { return false; }
                })();
            const batchBanner = document.getElementById('cockpit-batch-warning-banner');
            if (batchBanner) batchBanner.style.display = hasBatchInProgress ? 'flex' : 'none';
            const elStAll = document.getElementById('count-st-all');
            const elStPend = document.getElementById('count-st-pending');
            const elStDone = document.getElementById('count-st-done');
            const elStErr = document.getElementById('count-st-error');
            const elStUndone = document.getElementById('count-st-undone');
            if (elStAll) elStAll.textContent = total;
            if (elStPend) elStPend.textContent = queue.filter(isStPending).length;
            if (elStDone) elStDone.textContent = done;
            if (elStErr) elStErr.textContent = queue.filter(isStErr).length;
            if (elStUndone) elStUndone.textContent = queue.filter(it => !estItemDebriefSoir(it) && !isStDone(it)).length;

            const zMain = document.getElementById('zone-count-main');
            if (zMain) zMain.textContent = total;
            const zLocal = document.getElementById('zone-count-local');
            if (zLocal) zLocal.textContent = cBio + cCourrier + queue.filter(it => (it.source || '').toLowerCase().includes('reunion') || (it.source || '').toLowerCase().includes('réunion')).length;

            actualiserMenuPraticiens();

            const btnRun = document.getElementById('btn-run-all');
            if (btnRun) {
                btnRun.textContent = `▶️ Lancer le Rangement (${readyToRun})`;
                btnRun.disabled = readyToRun === 0;
                btnRun.style.opacity = readyToRun === 0 ? '0.6' : '1';
                btnRun.style.cursor = readyToRun === 0 ? 'not-allowed' : 'pointer';
            }

            const btnRetryErrors = document.getElementById('btn-retry-all-errors');
            if (btnRetryErrors) {
                if (errors > 0) {
                    btnRetryErrors.style.display = 'inline-flex';
                    const cntSpan = document.getElementById('count-errors-btn');
                    if (cntSpan) cntSpan.textContent = errors;
                } else {
                    btnRetryErrors.style.display = 'none';
                }
            }

            // Mise à jour badge et compteurs menu suppression
            const btnDelBadge = document.getElementById('btn-delete-badge');
            if (btnDelBadge) {
                if (totalSelected > 0) {
                    btnDelBadge.style.display = 'inline-block';
                    btnDelBadge.textContent = `${totalSelected} sel.`;
                } else {
                    btnDelBadge.style.display = 'none';
                }
            }

            const menuSelCount = document.getElementById('menu-sel-count');
            if (menuSelCount) menuSelCount.textContent = totalSelected;

            const menuAllCount = document.getElementById('menu-all-count');
            if (menuAllCount) menuAllCount.textContent = total;

            const menuDoneCount = document.getElementById('menu-done-count');
            if (menuDoneCount) menuDoneCount.textContent = done;

            const menuDelSel = document.getElementById('menu-del-sel');
            if (menuDelSel) {
                menuDelSel.classList.toggle('disabled', totalSelected === 0);
            }

            const sidebarSelCount = document.getElementById('sidebar-sel-count');
            if (sidebarSelCount) sidebarSelCount.textContent = totalSelected;

            const btnSidebarDelSel = document.getElementById('btn-sidebar-del-sel');
            if (btnSidebarDelSel) {
                btnSidebarDelSel.disabled = totalSelected === 0;
            }

            const btnSidebarDelAll = document.getElementById('btn-sidebar-del-all');
            if (btnSidebarDelAll) {
                btnSidebarDelAll.disabled = total === 0;
            }

            actualiserCheckboxToutCocher();
        }

        function extraireInitiales(nomComplet) {
            if (!nomComplet) return 'PT';
            const parts = nomComplet.replace(/[^a-zA-ZÀ-ÿ\s]/g, '').trim().split(/\s+/);
            if (parts.length >= 2) {
                return (parts[0][0] + parts[1][0]).toUpperCase();
            }
            return parts[0].substring(0, 2).toUpperCase() || 'PT';
        }

        function clearSearch() {
            const box = document.getElementById('search-box');
            if (box) box.value = '';
            const clearBtn = document.getElementById('search-clear-btn');
            if (clearBtn) clearBtn.style.display = 'none';
            filtrerListe();
        }

        function extrairePraticienDepuisTexte(texte) {
            if (!texte) return '';
            const low = String(texte).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (/\bfey\b/.test(low) || /\bhadrien\s+fey\b/.test(low)) return 'Dr [NOM] Hadrien';
            if (/\bhenry\b/.test(low) || /\beva\s+henry\b/.test(low)) return 'Dr HENRY Eva';
            if (/\bjurdic\b/.test(low) || /\bcoline\b/.test(low)) return 'JURDIC Coline';
            if (/\bdos\s+reis\b/.test(low) || /\bdavide\b/.test(low)) return 'DOS REIS Davide';
            return '';
        }

        function changerFiltrePraticien(val) {
            activeFiltrePraticien = val;
            const debriefLabel = document.getElementById('label-praticien-debrief');
            if (debriefLabel) {
                debriefLabel.textContent = val === 'all' ? 'Tous' : val;
            }
            filtrerListe();
        }

        function actualiserMenuPraticiens() {
            const select = document.getElementById('select-praticien');
            if (!select) return;
            const EQUIPE_ORDRE = ['Dr [NOM] Hadrien', 'Dr HENRY Eva', 'JURDIC Coline', 'DOS REIS Davide'];
            const praticiens = new Set(EQUIPE_ORDRE);
            queue.forEach(item => {
                let p = (item.praticien || '').trim() || extrairePraticienDepuisTexte(item.texte);
                if (p) praticiens.add(normaliserPraticien(p));
            });

            const autres = Array.from(praticiens).filter(p => !EQUIPE_ORDRE.includes(p)).sort();
            const ordonnes = [...EQUIPE_ORDRE, ...autres];

            const currentVal = activeFiltrePraticien || 'all';
            select.innerHTML = '<option value="all">👨‍⚕️ Tous les praticiens</option>';
            ordonnes.forEach(prat => {
                const opt = document.createElement('option');
                opt.value = prat;
                opt.textContent = `👤 ${prat}`;
                if (prat === currentVal) opt.selected = true;
                select.appendChild(opt);
            });
            if (activeFiltrePraticien !== 'all' && !praticiens.has(activeFiltrePraticien)) {
                activeFiltrePraticien = 'all';
                select.value = 'all';
                const debriefLabel = document.getElementById('label-praticien-debrief');
                if (debriefLabel) debriefLabel.textContent = 'Tous';
            }
        }

        function getTousPraticiensEquipe() {
            const base = ['Dr [NOM] Hadrien', 'Dr HENRY Eva', 'JURDIC Coline', 'DOS REIS Davide'];
            const set = new Set(base);
            if (Array.isArray(queue)) {
                queue.forEach(item => {
                    const p = (item && item.praticien || '').trim() || extrairePraticienDepuisTexte(item && item.texte);
                    if (p) set.add(normaliserPraticien(p));
                });
            }
            if (Array.isArray(window.__cockpitZonesPraticiens)) {
                window.__cockpitZonesPraticiens.forEach(p => {
                    if (p) set.add(normaliserPraticien(p));
                });
            }
            const autres = Array.from(set).filter(p => !base.includes(p) && p !== 'Pro').sort();
            return [...base, ...autres];
        }

        function buildPraticienOptionsHtml(currentVal) {
            const norm = normaliserPraticien(currentVal || 'Dr [NOM] Hadrien');
            const list = getTousPraticiensEquipe();
            if (norm && !list.includes(norm)) list.push(norm);
            return list.map(p => `<option value="${escapeHtml(p)}"${p === norm ? ' selected' : ''}>👨‍⚕️ ${escapeHtml(p)}</option>`).join('')
                + '<option value="__OTHER__">✏️ Autre praticien...</option>';
        }

        function resoudreNouveauPraticienSelect(selectEl) {
            if (!selectEl) return null;
            const prev = selectEl.getAttribute('data-prev') || '';
            if (selectEl.value === '__OTHER__') {
                const saisi = prompt('Nom du médecin / praticien à attribuer :', prev);
                if (!saisi || !saisi.trim()) {
                    selectEl.value = prev;
                    return null;
                }
                return normaliserPraticien(saisi.trim());
            }
            return normaliserPraticien(selectEl.value);
        }

        function changerPraticienQueueItem(id, newPrat, skipZoneSync = false) {
            const item = queue.find(it => it.id === id);
            if (!item || !newPrat) return false;
            const patch = {
                praticien: newPrat,
                updatedAt: Date.now()
            };
            Object.assign(item, patch);
            if (window.WedaCockpit && typeof window.WedaCockpit.modifierObservation === 'function') {
                try { window.WedaCockpit.modifierObservation(id, patch); } catch (e) {}
            }
            window.postMessage({ type: 'COCKPIT_MODIFIER_ITEM', id: id, patch: patch }, '*');
            saveQueue(queue);
            synchroniserModificationBatchNote(id, patch);
            actualiserMenuPraticiens();
            rendreListe();
            if (currentSelectedId === id) rendreDetail(item);
            if (!skipZoneSync && typeof window.__cockpitSyncPraticienFromQueue === 'function') {
                window.__cockpitSyncPraticienFromQueue(id, newPrat);
            }
            if (!skipZoneSync && typeof window.__cockpitRefreshZones === 'function') {
                window.__cockpitRefreshZones();
            }
            if (!skipZoneSync) {
                showToast(`👨‍⚕️ Médecin attribué : ${newPrat}`, 'success');
            }
            return true;
        }

        function filtrerListe() {
            const search = (document.getElementById('search-box')?.value || '').trim();
            const clearBtn = document.getElementById('search-clear-btn');
            if (clearBtn) clearBtn.style.display = search.length > 0 ? 'block' : 'none';
            rendreListe();
            actualiserCheckboxToutCocher();
        }

        function matchFiltresListe(item, skipDate = false) {
            if (activeFiltre === 'heidi' && !(item.source || '').toLowerCase().includes('heidi')) return false;
            if (activeFiltre === 'bio' && !((item.source || '').toLowerCase().includes('bio') || (item.tags || []).includes('Bio'))) return false;
            if (activeFiltre === 'courrier' && (item.type === 'courrier_dmp' || !((item.source || '').toLowerCase().includes('courrier') || (item.tags || []).includes('Courrier')))) return false;
            if (activeFiltre === 'dmp' && !(item.type === 'courrier_dmp' || (item.source || '').toLowerCase().includes('dmp'))) return false;
            if (activeFiltre === 'debrief' && !estItemDebriefSoir(item)) return false;

            const st = String(item.status || '').toLowerCase();
            const isDone = st === 'termine' || st === 'done';
            const isErr = st === 'erreur' || st === 'error';
            if (activeFiltreStatut === 'pending' && (isDone || isErr)) return false;
            if (activeFiltreStatut === 'done' && !isDone) return false;
            if (activeFiltreStatut === 'error' && !isErr) return false;
            if (activeFiltreStatut === 'undone' && (isDone || estItemDebriefSoir(item))) return false;

            if (activeFiltrePraticien !== 'all') {
                const rawPrat = (item.praticien || extrairePraticienDepuisTexte(item.texte) || '').trim();
                const normPrat = normaliserPraticien(rawPrat);
                const cibleNorm = normaliserPraticien(activeFiltrePraticien);
                if (normPrat !== cibleNorm && !rawPrat.toLowerCase().includes(activeFiltrePraticien.toLowerCase())) {
                    return false;
                }
            }

            if (!skipDate) {
                if (typeof mainMultiDay !== 'undefined' && mainMultiDay.hasSelection()) {
                    if (!matchDateFilter(item.createdAt, 'ALL', mainMultiDay.getFilter())) return false;
                } else if (activeFiltreDate && !matchDateFilter(item.createdAt, 'ALL', activeFiltreDate)) {
                    return false;
                }
            }

            const search = (document.getElementById('search-box')?.value || '').toLowerCase().trim();
            if (search) {
                const identite = (item.patientIdentite || '').toLowerCase();
                const texte = (item.texte || '').toLowerCase();
                const prat = (item.praticien || '').toLowerCase();
                if (!identite.includes(search) && !texte.includes(search) && !prat.includes(search)) return false;
            }
            return true;
        }

        function rendreListe() {
            const container = document.getElementById('queue-container');
            container.innerHTML = '';

            if (typeof mainMultiDay !== 'undefined') {
                const baseForDays = queue.filter(it => matchFiltresListe(it, true));
                mainMultiDay.render(buildDayCountsFromItems(baseForDays, it => it.createdAt, 6));
            }

            const filtered = queue.filter(it => matchFiltresListe(it, false));
            filtered.sort((a, b) => activeTriDate === 'asc'
                ? ((a.createdAt || 0) - (b.createdAt || 0))
                : ((b.createdAt || 0) - (a.createdAt || 0))
            );

            if (filtered.length === 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 48px 16px; color: var(--text-muted); font-size: 13.5px;">
                        <span style="font-size: 32px; display: block; margin-bottom: 8px;">🍃</span>
                        Aucun dossier ne correspond à ce filtre
                    </div>
                `;
                return;
            }

            if (activeFiltre === 'debrief') {
                filtered.sort((a, b) => {
                    const pa = (a.praticien || extrairePraticienDepuisTexte(a.texte) || 'Dr [NOM] Hadrien').toLowerCase();
                    const pb = (b.praticien || extrairePraticienDepuisTexte(b.texte) || 'Dr [NOM] Hadrien').toLowerCase();
                    if (pa !== pb) return pa.localeCompare(pb);
                    return (b.createdAt || 0) - (a.createdAt || 0);
                });
                const banner = document.createElement('div');
                banner.style.cssText = 'padding:10px 12px; margin-bottom:8px; border-radius:10px; background:rgba(139,92,246,0.12); border:1px solid rgba(139,92,246,0.35); display:flex; flex-direction:column; gap:8px;';
                banner.innerHTML = `
                    <div style="font-size:12px; color:#ddd6fe; font-weight:600;">
                        🌙 Zone Débrief du soir (hors rangement WEDA) — ${filtered.length} dossier(s)
                    </div>
                    <button type="button" class="btn btn-debrief-ia" style="width:100%; justify-content:center; padding:7px 10px; font-size:12px;" data-inline-click="copierDebriefingPraticien(true)">
                        📦 Extraire le lot Débrief (${activeFiltrePraticien === 'all' ? 'Trié par praticien' : escapeHtml(activeFiltrePraticien)})
                    </button>
                `;
                container.appendChild(banner);
            }

            const buildQueueCardElement = (item) => {
                const card = document.createElement('div');
                const isSelected = item.selectionne !== false;
                card.className = 'patient-card' + (item.id === currentSelectedId ? ' active' : '') + (!isSelected ? ' unselected' : '');
                card.dataset.id = item.id;
                card.onclick = () => { selectionnerPatient(item.id); };

                const source = item.source || 'Heidi';
                let tagClass = 'tag-heidi';
                let tagIcon = '🎙️';
                if (item.type === 'courrier_dmp' || source.toLowerCase().includes('dmp')) { tagClass = 'tag-dmp'; tagIcon = '📤'; }
                else if (source.toLowerCase().includes('bio')) { tagClass = 'tag-bio'; tagIcon = '🧬'; }
                else if (source.toLowerCase().includes('courrier')) { tagClass = 'tag-courrier'; tagIcon = '📄'; }
                else if (source.toLowerCase().includes('batch')) { tagClass = 'tag-batch'; tagIcon = '⚡'; }

                const timeStr = item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                const isDone = item.status === 'termine' || item.status === 'done';
                const isInProgress = item.status === 'en_cours' || item.status === 'in_progress';
                const isError = item.status === 'erreur' || item.status === 'error';
                const isDebriefFlash = estItemDebriefSoir(item);
                const statusClass = isDebriefFlash ? 'status-termine' : (isDone ? 'status-termine' : (isInProgress ? 'status-en-cours' : (isError ? 'status-erreur' : 'status-attente')));
                const statusLabel = isDebriefFlash ? '🌙 Débrief Soir' : (isDone ? '✅ Rangé' : (isInProgress ? '🤖 En cours' : (isError ? '❌ Erreur' : '⏳ En attente')));

                const initiales = extraireInitiales(item.patientIdentite);
                const nbAtcdAuto = extraireAtcdCourrierPourCockpit(item.texte).length;
                const atcdBadgeHtml = item.atcdImported
                    ? (item.atcdImported.error
                        ? `<span class="status-badge" style="background:rgba(245,158,11,0.16); color:#fbbf24; border:1px solid rgba(245,158,11,0.4);">⚠️ ATCD : ${escapeHtml(item.atcdImported.error)}</span>`
                        : (Number(item.atcdImported.added || 0) > 0
                            ? `<span class="status-badge" style="background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.4);">🧬 +${Number(item.atcdImported.added)} ATCD</span>`
                            : `<span class="status-badge" style="background:rgba(56,189,248,0.14); color:#7dd3fc; border:1px solid rgba(56,189,248,0.35);">🧬 ATCD déjà présents</span>`))
                    : (nbAtcdAuto > 0
                        ? `<span class="status-badge" style="background:rgba(139,92,246,0.18); color:#c4b5fd; border:1px solid rgba(139,92,246,0.45);">🧬 +${nbAtcdAuto} ATCD auto</span>`
                        : '');

                card.innerHTML = `
                    <div class="card-top">
                        <span class="source-tag ${tagClass}">${tagIcon} ${escapeHtml(source)}</span>
                        <span class="card-time">${timeStr}</span>
                    </div>
                    <div class="card-patient-row">
                        <input type="checkbox" class="card-checkbox" ${isSelected ? 'checked' : ''} data-inline-click="event.stopPropagation(); toggleItemSelection('${item.id}', this.checked)" title="Sélectionner / Décocher pour le traitement ou suppression">
                        <div class="patient-avatar">${initiales}</div>
                        <div class="card-patient-info">
                            <div class="card-name" style="${isError ? 'color: #fca5a5;' : ''}">${escapeHtml(item.patientIdentite || 'Patient Inconnu')}</div>
                            ${item.patientDdn ? `<div class="card-sub">📅 Né(e) le ${escapeHtml(item.patientDdn)}</div>` : ''}
                            ${isError ? `<div style="font-size: 11px; color: #f87171; font-weight: 700; margin-top: 3px;">⚠️ ${escapeHtml(item.erreurMessage || 'Patient non trouvé dans WEDA')}</div>` : ''}
                        </div>
                    </div>
                    <div class="card-preview">${escapeHtml(item.texte || '')}</div>
                    <div class="card-bottom">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span class="status-badge ${statusClass}">${statusLabel}</span>
                            ${atcdBadgeHtml}
                            <select class="cockpit-praticien-select" data-zone="main" data-id="${escapeHtml(item.id)}" data-prev="${escapeHtml(normaliserPraticien(item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien'))}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien')}</select>
                        </div>
                        <div class="card-quick-actions">
                            ${isError ? `<button class="btn-card-action" title="Relancer ce dossier" data-inline-click="event.stopPropagation(); relancerItem('${item.id}')" style="color: #fbbf24;">🔄</button>` : ''}
                            <button class="btn-card-action" title="Copier le texte" data-inline-click="event.stopPropagation(); copierTexte('${item.id}', this)">📋</button>
                            <button class="btn-card-action" title="Supprimer du cockpit" data-inline-click="event.stopPropagation(); supprimerItem('${item.id}')">🗑️</button>
                        </div>
                    </div>
                `;
                return card;
            };

            if (activeFiltreStatut === 'all' && activeFiltre !== 'debrief') {
                const isDoneItem = it => it.status === 'termine' || it.status === 'done';
                const pendingGroup = filtered.filter(it => !isDoneItem(it));
                const doneGroup = filtered.filter(it => isDoneItem(it));
                if (pendingGroup.length > 0) {
                    const h1 = document.createElement('div');
                    h1.className = 'queue-section-header pending';
                    h1.innerHTML = `<span>⏳ À RANGER</span><span>${pendingGroup.length}</span>`;
                    container.appendChild(h1);
                    pendingGroup.forEach(it => container.appendChild(buildQueueCardElement(it)));
                }
                if (doneGroup.length > 0) {
                    const h2 = document.createElement('div');
                    h2.className = 'queue-section-header done';
                    h2.innerHTML = `<span>✅ DÉJÀ RANGÉS</span><span>${doneGroup.length}</span>`;
                    container.appendChild(h2);
                    doneGroup.forEach(it => container.appendChild(buildQueueCardElement(it)));
                }
                return;
            }

            filtered.forEach(item => {
                container.appendChild(buildQueueCardElement(item));
            });
        }

        function rendreDetail(item) {
            const container = document.getElementById('detail-container');
            const source = item.source || 'Heidi';
            const timeStr = item.createdAt ? new Date(item.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '';
            const initiales = extraireInitiales(item.patientIdentite);

            let contenuHtml = item.html || '';
            if (!contenuHtml && item.texte) {
                contenuHtml = formaterTexteEnHtmlRiche(item.texte);
            }

            const isDone = item.status === 'termine' || item.status === 'done';
            const isError = item.status === 'erreur' || item.status === 'error';
            const nbAtcdDetail = extraireAtcdCourrierPourCockpit(item.texte).length;
            const atcdDetailChipHtml = item.atcdImported
                ? (item.atcdImported.error
                    ? `<span class="detail-chip" style="border-color: rgba(245, 158, 11, 0.45); color: #fbbf24;">⚠️ ATCD : ${escapeHtml(item.atcdImported.error)}</span>`
                    : `<span class="detail-chip" style="border-color: rgba(16, 185, 129, 0.45); color: #34d399;">🧬 ATCD : +${Number(item.atcdImported.added || 0)} intégré(s), ${Number(item.atcdImported.skipped || 0)} déjà présent(s)</span>`)
                : (nbAtcdDetail > 0
                    ? `<span class="detail-chip" style="border-color: rgba(139, 92, 246, 0.45); color: #c4b5fd;">🧬 +${nbAtcdDetail} nouvel(aux) ATCD détecté(s)</span>`
                    : '');

            container.innerHTML = `
                <div class="detail-header">
                    <div class="detail-patient-meta">
                        <div class="detail-avatar-large">${initiales}</div>
                        <div class="detail-titles">
                            <div class="detail-patient-name">
                                <span>${escapeHtml(item.patientIdentite || 'Patient')}</span>
                            </div>
                            <div class="detail-chips">
                                <span class="detail-chip">🏷️ Source : <b>${escapeHtml(source)}</b></span>
                                ${item.patientDdn ? `<span class="detail-chip">📅 Né(e) le : <b>${escapeHtml(item.patientDdn)}</b></span>` : ''}
                                <span class="detail-chip">🕒 Reçu : <b>${timeStr}</b></span>
                                <select class="cockpit-praticien-select" data-zone="main" data-id="${escapeHtml(item.id)}" data-prev="${escapeHtml(normaliserPraticien(item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien'))}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien')}</select>
                                <span class="detail-chip" style="${isDone ? 'border-color: rgba(16, 185, 129, 0.4); color: var(--success);' : (isError ? 'border-color: rgba(239, 68, 68, 0.4); color: #f87171;' : '')}">
                                    ${isDone ? '✅ Rangé dans WEDA' : (isError ? '❌ Erreur de recherche' : '⏳ En attente de rangement')}
                                </span>
                                ${atcdDetailChipHtml}
                                ${isError ? `<span class="detail-chip" style="border-color: rgba(239, 68, 68, 0.4); color: #f87171; font-weight: 700;">⚠️ ${escapeHtml(item.erreurMessage || 'Patient non trouvé dans WEDA')}</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="detail-actions">
                        ${isError ? `
                            <button class="btn btn-warning" data-inline-click="relancerItem('${item.id}')" style="background: rgba(245, 158, 11, 0.2); border: 1px solid rgba(245, 158, 11, 0.5); color: #fbbf24; font-weight: 700;">
                                🔄 Relancer la procédure
                            </button>
                        ` : ''}
                        ${nbAtcdDetail > 0 ? `
                            <button class="btn btn-secondary" data-inline-click="integrerAtcdCourrierSeul('${item.id}')" style="border-color: rgba(139, 92, 246, 0.55); color: #c4b5fd; font-weight: 700;" title="Ouvrir le volet Antécédents WEDA en mode ajout incrémental sans table rase (avec déduplication)">
                                🧬 Intégrer ATCD (${nbAtcdDetail})
                            </button>
                        ` : ''}
                        <button class="btn btn-secondary" data-inline-click="toggleEditMode('${item.id}')">
                            ${isEditMode ? '👁️ Aperçu' : '✏️ Modifier Note'}
                        </button>
                        <button class="btn btn-secondary" data-inline-click="copierTexte('${item.id}', this)">
                            📋 Copier
                        </button>
                        <button class="btn ${isDone ? 'btn-secondary' : 'btn-primary'}" data-inline-click="rangerItemSeul('${item.id}')" style="${isDone ? 'border-color: rgba(245, 158, 11, 0.45); color: #fbbf24;' : ''}">
                            ${isDone ? '🔁 Déjà rangé (Forcer)' : '⚡ Ranger ce dossier'}
                        </button>
                    </div>
                </div>

                <div class="detail-content">
                    <!-- Boîte Identité modifiable -->
                    <div class="glass-panel">
                        <div class="panel-header">
                            <h4 class="panel-title">👤 Identité Patient & Vérification WEDA</h4>
                            <span style="font-size: 11.5px; color: var(--text-muted);">Saisissez le nom exact pour le rapprochement dossier</span>
                        </div>
                        <div class="identity-inputs-grid" style="grid-template-columns: 1.8fr 1.1fr 1.2fr auto;">
                            <div class="input-group">
                                <label class="input-label" for="edit-nom-input">Nom & Prénom</label>
                                <input type="text" id="edit-nom-input" class="form-input" value="${escapeHtml(item.patientIdentite || '')}" placeholder="Ex : DUPONT Jean">
                            </div>
                            <div class="input-group">
                                <label class="input-label" for="edit-ddn-input">Date de naissance</label>
                                <input type="text" id="edit-ddn-input" class="form-input" value="${escapeHtml(item.patientDdn || '')}" placeholder="JJ/MM/AAAA">
                            </div>
                            <div class="input-group">
                                <label class="input-label" for="edit-praticien-input">Praticien référent</label>
                                <input type="text" id="edit-praticien-input" class="form-input" list="datalist-praticiens-equipe" value="${escapeHtml(normaliserPraticien(item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien'))}" placeholder="Dr [NOM] Hadrien / JURDIC Coline">
                            </div>
                            <div style="display: flex; align-items: flex-end; height: 100%;">
                                <button class="btn btn-primary" data-inline-click="sauvegarderIdentiteDetail('${item.id}')" style="padding: 9px 16px;">
                                    💾 Enregistrer
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- 🤝 Panneau Concertations en Aval & Ponts Inter-Logiciels -->
                    <div class="concertation-panel">
                        <div class="panel-header" style="margin-bottom: 10px;">
                            <h4 class="panel-title" style="color: #38bdf8; display: flex; align-items: center; gap: 7px;">
                                🤝 Concertations en Aval & Ponts Inter-Logiciels
                            </h4>
                            <span style="font-size: 11.5px; color: var(--text-muted);">
                                Envoi 1-clic vers Idomed (IPA), CareSquad (RDV / SMS), MadeForMed, WEDA ou Heidi
                            </span>
                        </div>
                        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px; margin-bottom: 8px;">
                            <div class="input-group">
                                <label class="input-label" for="concert-consigne-input">Consigne / Suivi / Message de concertation (extrait ou libre)</label>
                                <textarea id="concert-consigne-input" class="form-input" style="min-height: 58px; resize: vertical; font-family: inherit; font-size: 12.5px;" placeholder="Ex: Revoir dans 3 mois avec contrôle bio / Suivi conjoint IPA domicile...">${escapeHtml(extraireConsigneAvalAuto(item))}</textarea>
                            </div>
                            <div class="input-group">
                                <label class="input-label" for="concert-motif-select">Motif RDV CareSquad</label>
                                <select id="concert-motif-select" class="form-input" style="height: 38px;">
                                    <option value="Réévaluation (20 min)">🔄 Réévaluation (20 min)</option>
                                    <option value="Visite médecin à domicile (45 min)">🏠 Visite médecin (45 min)</option>
                                    <option value="Visite domicile IPA (60 min)">👩‍⚕️ Visite IPA (60 min)</option>
                                    <option value="Planification rapide (15 min)">⚡ RDV rapide (15 min)</option>
                                    <option value="Planification rapide (20 min)">📅 RDV rapide (20 min)</option>
                                    <option value="Planification rapide (30 min)">🕒 RDV rapide (30 min)</option>
                                    <option value="Renouvellement d'ordonnance">💊 Renouvellement Ordo</option>
                                </select>
                                <div style="margin-top: 6px; font-size: 11px; color: var(--text-muted);">
                                    ${(item.concertationsEnvitees && item.concertationsEnvitees.length > 0) ? '✅ Envoyé : ' + item.concertationsEnvitees.map(escapeHtml).join(', ') : 'Aucune concertation envoyée'}
                                </div>
                            </div>
                        </div>
                        <div class="concert-actions-row">
                            <button type="button" class="btn-bridge btn-bridge-idomed" data-inline-click="envoyerConcertationIdomed('${item.id}')">
                                💬 Idomed (IPA / Équipe)
                            </button>
                            <button type="button" class="btn-bridge btn-bridge-cs-rdv" data-inline-click="envoyerConcertationCaresquadRdv('${item.id}')">
                                📅 CareSquad (Planifier RDV)
                            </button>
                            <button type="button" class="btn-bridge btn-bridge-cs-sms" data-inline-click="envoyerConcertationCaresquadSms('${item.id}')">
                                📱 CareSquad (Tampon SMS/Mail)
                            </button>
                            <button type="button" class="btn-bridge btn-bridge-mfm" data-inline-click="ouvrirPatientMadeformed('${item.id}')">
                                🟣 MadeForMed (Fiche)
                            </button>
                            <button type="button" class="btn-bridge btn-bridge-weda" data-inline-click="ouvrirPatientWedaDirect('${item.id}')">
                                📂 Dossier WEDA
                            </button>
                            <button type="button" class="btn-bridge btn-bridge-heidi" data-inline-click="preparerPatientDansHeidiDirect('${item.id}')">
                                🎙️ Session Heidi
                            </button>
                        </div>
                    </div>

                    <!-- Visualiseur / Éditeur de texte -->
                    <div class="obs-container">
                        <div class="panel-header" style="margin-bottom: 8px;">
                            <h4 class="panel-title">📝 Note Médicale & Observation Clinique</h4>
                            <span style="font-size: 12px; color: var(--text-muted);">
                                ${isEditMode ? 'Mode édition actif' : 'Rendu formaté tel qu\'inséré dans le dossier'}
                            </span>
                        </div>
                        ${isEditMode ? `
                            <div class="editor-toolbar">
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('bold')" title="Gras (Ctrl+B)"><b>G</b></button>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('italic')" title="Italique (Ctrl+I)"><i>I</i></button>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('underline')" title="Souligné (Ctrl+U)"><u>S</u></button>
                                <span class="tb-sep"></span>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('insertUnorderedList')" title="Liste à puces">• Liste</button>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('insertOrderedList')" title="Liste numérotée">1. Numéros</button>
                                <span class="tb-sep"></span>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('formatBlock', '<h3>')" title="Titre de section">Titre</button>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('formatBlock', '<p>')" title="Paragraphe standard">Paragraphe</button>
                                <button type="button" class="btn-tb" data-inline-mousedown="event.preventDefault(); executerCommandeEditeur('removeFormat')" title="Effacer le style">Effacer style</button>
                                <button type="button" class="btn-tb btn-tb-mode" data-inline-click="basculerModeTexteBrut('${item.id}')" id="btn-toggle-raw" title="Basculer entre l'éditeur visuel et la saisie Markdown">📝 Mode Markdown</button>
                            </div>
                            <div id="obs-editor-content" class="obs-text-edit" contenteditable="true" spellcheck="true">${contenuHtml}</div>
                            <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px;">
                                <button class="btn btn-secondary" data-inline-click="toggleEditMode('${item.id}')">Annuler</button>
                                <button class="btn btn-primary" data-inline-click="sauvegarderTexteDetail('${item.id}')">💾 Enregistrer les modifications</button>
                            </div>
                        ` : `
                            <div class="obs-text-view">${contenuHtml}</div>
                        `}
                    </div>
                </div>
            `;
        }

        function rendreDetailVide() {
            document.getElementById('detail-container').innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📂</div>
                    <h3>Aucune observation sélectionnée</h3>
                    <p>Sélectionnez un patient dans la colonne de gauche pour afficher son compte rendu, vérifier ses constantes ou ranger son observation.</p>
                </div>
            `;
        }

        function toggleEditMode(id) {
            isEditMode = !isEditMode;
            const item = queue.find(it => it.id === id);
            if (item) rendreDetail(item);
        }

        function sauvegarderIdentiteDetail(id) {
            const nomInput = document.getElementById('edit-nom-input');
            const ddnInput = document.getElementById('edit-ddn-input');
            const pratInput = document.getElementById('edit-praticien-input');
            const item = queue.find(it => it.id === id);
            if (!item) return;

            const nouvNom = nomInput?.value.trim() || item.patientIdentite;
            const nouvDdn = ddnInput?.value.trim() || '';
            const nouvPrat = normaliserPraticien(pratInput?.value.trim() || item.praticien || 'Dr [NOM] Hadrien');
            const parts = nouvNom.split(/\s+/);
            const patch = {
                patientIdentite: nouvNom,
                patientDdn: nouvDdn,
                praticien: nouvPrat,
                patientNom: parts[0] || '',
                patientPrenom: parts.slice(1).join(' ') || '',
                status: 'en_attente',
                erreurMessage: null,
                selectionne: true,
                updatedAt: Date.now()
            };
            item.praticien = nouvPrat;

            delete item.erreurMessage;
            item.status = 'en_attente';
            item.selectionne = true;

            if (window.WedaCockpit && typeof window.WedaCockpit.modifierObservation === 'function') {
                try { window.WedaCockpit.modifierObservation(id, patch); } catch(e) {}
            }
            window.postMessage({ type: 'COCKPIT_MODIFIER_ITEM', id: id, patch: patch }, '*');
            Object.assign(item, patch);
            saveQueue(queue);
            synchroniserModificationBatchNote(id, patch);
            rechargerDonnees();
            showToast('Identité mise à jour et dossier remis en attente !', 'success');
        }

        function sauvegarderTexteDetail(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;

            let nouvHtml = '';
            let nouvTexte = '';

            const textarea = document.getElementById('obs-textarea-edit');
            const editorDiv = document.getElementById('obs-editor-content');

            if (textarea) {
                // Saisie en mode Markdown / Texte brut
                nouvTexte = textarea.value;
                nouvHtml = formaterTexteEnHtmlRiche(nouvTexte);
            } else if (editorDiv) {
                // Saisie en mode Éditeur Visuel (WYSIWYG)
                nouvHtml = nettoyerHtmlPourWeda(editorDiv.innerHTML);
                nouvTexte = htmlEnMarkdownTexte(nouvHtml);
            } else {
                nouvTexte = item.texte || '';
                nouvHtml = item.html || '';
            }

            const patch = {
                texte: nouvTexte,
                html: nouvHtml,
                updatedAt: Date.now()
            };

            if (window.WedaCockpit && typeof window.WedaCockpit.modifierObservation === 'function') {
                try { window.WedaCockpit.modifierObservation(id, patch); } catch(e) {}
            }
            window.postMessage({ type: 'COCKPIT_MODIFIER_ITEM', id: id, patch: patch }, '*');
            Object.assign(item, patch);
            saveQueue(queue);
            synchroniserModificationBatchNote(id, patch);
            isEditMode = false;
            rechargerDonnees();
            showToast('Texte de la note enregistré !', 'success');
        }

        async function copierDebriefingPraticien(onlyDebriefZone = false) {
            const praticienCible = activeFiltrePraticien === 'all' ? 'Tous les praticiens' : activeFiltrePraticien;
            const filtrerDebriefUniquement = !!onlyDebriefZone || activeFiltre === 'debrief';
            
            // Filtrer les consultations associées (et trier par praticien puis chronologiquement)
            const itemsDebrief = queue.filter(item => {
                if (filtrerDebriefUniquement && !estItemDebriefSoir(item)) return false;
                if (activeFiltrePraticien !== 'all') {
                    const itemPrat = (item.praticien || extrairePraticienDepuisTexte(item.texte) || '').toLowerCase().trim();
                    const ciblePrat = activeFiltrePraticien.toLowerCase().trim();
                    if (!itemPrat.includes(ciblePrat) && !ciblePrat.includes(itemPrat)) {
                        if (!(item.texte || '').toLowerCase().includes(ciblePrat)) return false;
                    }
                }
                if (typeof mainMultiDay !== 'undefined' && mainMultiDay.hasSelection()) {
                    if (!matchDateFilter(item.createdAt, 'ALL', mainMultiDay.getFilter())) return false;
                }
                return true;
            }).sort((a, b) => {
                const pa = (a.praticien || extrairePraticienDepuisTexte(a.texte) || 'Dr [NOM] Hadrien').toLowerCase();
                const pb = (b.praticien || extrairePraticienDepuisTexte(b.texte) || 'Dr [NOM] Hadrien').toLowerCase();
                if (pa !== pb) return pa.localeCompare(pb);
                return (a.createdAt || 0) - (b.createdAt || 0);
            });

            if (itemsDebrief.length === 0) {
                showToast(`⚠️ Aucune observation trouvée pour ${praticienCible}`, 'warning');
                return;
            }

            const now = new Date();
            const multiDateLabel = (typeof mainMultiDay !== 'undefined' && mainMultiDay.hasSelection()) ? mainMultiDay.getLabel() : '';
            const dateStr = multiDateLabel || now.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

            let output = `========================================================================\n`;
            output += `📋 SYNTHÈSE & DÉBRIEFING DE LA JOURNÉE CLINIQUE (POUR HEIDI / IA)\n`;
            output += `Praticien : ${praticienCible}\n`;
            output += `Date : ${dateStr}\n`;
            output += `Nombre de dossiers / consultations : ${itemsDebrief.length}\n`;
            output += `========================================================================\n\n`;

            output += `[CONSIGNES POUR L'IA (Heidi Scribe / Superviseur Médical)] :\n`;
            output += `Tu es un médecin généraliste enseignant et superviseur clinique.\n`;
            output += `Ci-dessous figurent l'ensemble des observations médicales ${multiDateLabel ? 'des dates sélectionnées' : 'de la journée'} pour ce praticien.\n`;
            output += `Rédige un débriefing clinique structuré, clair et pédagogique :\n`;
            output += `1. 📊 BILAN CLINIQUE DE LA TOURNÉE : Panorama global des motifs pris en charge et charge de travail.\n`;
            output += `2. ⚠️ POINTS DE VIGILANCE & DIAGNOSTICS DIFFÉRENTIELS : Alertes sur les dossiers à risque ou diagnostics à surveiller.\n`;
            output += `3. 💊 REVUE DES THÉRAPEUTIQUES : Analyse des prescriptions initiées ou modifiées (justesse, tolérance, interactions).\n`;
            output += `4. 📝 SUIVIS & COURRIERS À SURVEILLER : Liste des examens complémentaires et avis spécialisés attendus.\n`;
            output += `5. 🎓 DÉBRIEFING PÉDAGOGIQUE (INTERNE) : 3 enseignements pratiques clés tirés de ces situations.\n\n`;
            output += `======================= OBSERVATIONS DÉTAILLÉES =======================\n\n`;

            itemsDebrief.forEach((item, idx) => {
                const time = item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
                const prat = item.praticien || extrairePraticienDepuisTexte(item.texte) || 'Dr [NOM] Hadrien';
                const idLabel = item.patientIdentite || 'Patient Inconnu';
                const ddnLabel = item.patientDdn ? ` (Né(e) le ${item.patientDdn})` : '';

                output += `------------------------------------------------------------------------\n`;
                output += `🔹 [DOSSIER ${idx + 1}/${itemsDebrief.length}] - PATIENT : ${idLabel}${ddnLabel}\n`;
                output += `Heure : ${time} | Praticien : ${prat} | Source : ${item.source || 'Heidi'}\n`;
                output += `------------------------------------------------------------------------\n`;
                output += `${(item.texte || '').trim()}\n\n`;
            });

            output += `========================================================================\n`;
            output += `FIN DE LA TRANSMISSION GROUPÉE (${itemsDebrief.length} DOSSIERS)\n`;

            try {
                await copierTextePressePapier(output);
                showToast(`📋 ${itemsDebrief.length} dossier(s) de ${praticienCible} copiés pour débriefing IA !`, 'success');
            } catch (err) {
                console.error('Erreur clipboard', err);
                showToast('Erreur copie presse-papier', 'error');
            }
        }

        const RANGED_FINGERPRINTS_KEY = 'auto_hh_weda_ranged_fingerprints_v1';

        function calculerEmpreinteNote(patientIdentite, texte) {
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

        function getRangedFingerprints() {
            try {
                const raw = localStorage.getItem(RANGED_FINGERPRINTS_KEY);
                const list = raw ? JSON.parse(raw) : [];
                return Array.isArray(list) ? list : [];
            } catch (e) {
                return [];
            }
        }

        function enregistrerEmpreinteRangee(item) {
            if (!item) return;
            const fp = calculerEmpreinteNote(item.patientIdentite || item.patientNom, item.texte);
            if (!fp) return;
            try {
                const now = Date.now();
                const cutoff = now - (30 * 24 * 60 * 60 * 1000);
                let list = getRangedFingerprints().filter(entry => entry && entry.hash && entry.hash !== fp && (entry.timestamp || 0) >= cutoff);
                list.unshift({ hash: fp, patient: item.patientIdentite || '', timestamp: now });
                if (list.length > 500) list = list.slice(0, 500);
                localStorage.setItem(RANGED_FINGERPRINTS_KEY, JSON.stringify(list));
            } catch (e) {}
        }

        function estDejaRangeParEmpreinte(item) {
            if (!item) return false;
            const fp = calculerEmpreinteNote(item.patientIdentite || item.patientNom, item.texte);
            if (!fp) return false;
            const inRegistry = getRangedFingerprints().some(entry => entry && entry.hash === fp);
            if (inRegistry) return true;
            return queue.some(other => other && other.id !== item.id && (other.status === 'termine' || other.status === 'done') && calculerEmpreinteNote(other.patientIdentite || other.patientNom, other.texte) === fp);
        }

        async function copierTextePressePapier(texte, html = null) {
            if (navigator.clipboard && window.isSecureContext) {
                try {
                    if (html && typeof ClipboardItem !== 'undefined') {
                        const blobHtml = new Blob([html], { type: 'text/html' });
                        const blobText = new Blob([texte || ''], { type: 'text/plain' });
                        await navigator.clipboard.write([
                            new ClipboardItem({
                                'text/html': blobHtml,
                                'text/plain': blobText
                            })
                        ]);
                        return;
                    }
                } catch(e) {}
                return navigator.clipboard.writeText(texte);
            }
            return new Promise((resolve, reject) => {
                try {
                    if (html) {
                        const richBox = document.createElement('div');
                        richBox.setAttribute('contenteditable', 'true');
                        richBox.style.position = 'fixed';
                        richBox.style.left = '-9999px';
                        richBox.style.top = '0';
                        richBox.style.opacity = '0';
                        richBox.innerHTML = html;
                        document.body.appendChild(richBox);
                        const sel = window.getSelection();
                        const range = document.createRange();
                        range.selectNodeContents(richBox);
                        sel.removeAllRanges();
                        sel.addRange(range);
                        const reussiRich = document.execCommand('copy');
                        sel.removeAllRanges();
                        document.body.removeChild(richBox);
                        if (reussiRich) {
                            resolve();
                            return;
                        }
                    }
                    const ta = document.createElement('textarea');
                    ta.value = texte;
                    ta.style.position = 'fixed';
                    ta.style.left = '-9999px';
                    ta.style.top = '-9999px';
                    document.body.appendChild(ta);
                    ta.focus();
                    ta.select();
                    const reussi = document.execCommand('copy');
                    document.body.removeChild(ta);
                    if (reussi) resolve();
                    else reject(new Error('execCommand copy failed'));
                } catch (err) {
                    reject(err);
                }
            });
        }

        function copierTexte(id, btn) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const texte = item.texte || '';
            const html = (item.html && item.html.trim()) ? item.html : formaterTexteEnHtmlRiche(texte);
            copierTextePressePapier(texte, html).then(() => {
                if (btn) {
                    const orig = btn.textContent;
                    btn.textContent = '✅ Copié !';
                    setTimeout(() => { btn.textContent = orig; }, 1500);
                }
                showToast('Texte copié dans le presse-papier', 'success');
            }).catch(err => {
                console.error('Erreur copie:', err);
                showToast('Erreur copie presse-papier : ' + err.message, 'error');
            });
        }

        function relancerItem(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            item.status = 'en_attente';
            delete item.erreurMessage;
            item.selectionne = true;
            item.updatedAt = Date.now();
            const patch = { status: 'en_attente', erreurMessage: null, selectionne: true, updatedAt: Date.now() };
            if (window.WedaCockpit && typeof window.WedaCockpit.modifierObservation === 'function') {
                try { window.WedaCockpit.modifierObservation(id, patch); } catch(e) {}
            }
            window.postMessage({ type: 'COCKPIT_MODIFIER_ITEM', id: id, patch: patch }, '*');
            saveQueue(queue);
            rechargerDonnees(true);
            showToast(`🔄 Dossier ${item.patientIdentite || ''} relancé !`, 'info');
            rangerItemSeul(id);
        }

        function relancerToutesErreurs() {
            const erreurs = queue.filter(it => it.status === 'erreur' || it.status === 'error');
            if (erreurs.length === 0) {
                showToast('Aucun dossier en erreur.', 'info');
                return;
            }
            erreurs.forEach(it => {
                it.status = 'en_attente';
                delete it.erreurMessage;
                it.selectionne = true;
                it.updatedAt = Date.now();
            });
            saveQueue(queue);
            if (window.WedaCockpit && typeof window.WedaCockpit.sauvegarderDeferredQueue === 'function') {
                try { window.WedaCockpit.sauvegarderDeferredQueue(queue); } catch(e) {}
            }
            window.postMessage({ type: 'COCKPIT_SAVE_QUEUE', items: queue }, '*');
            rechargerDonnees(true);
            showToast(`🔄 ${erreurs.length} dossier(s) remis en attente. Démarrage de la procédure...`, 'success');
            lancerRangementWeda();
        }

        function supprimerItem(id) {
            if (!confirm('Voulez-vous supprimer cette observation du Cockpit ?')) return;
            markIdDeletedLocal(id);
            queue = queue.filter(it => it.id !== id);
            if (currentSelectedId === id) {
                currentSelectedId = queue.length > 0 ? queue[0].id : null;
            }
            if (window.WedaCockpit && typeof window.WedaCockpit.supprimerObservation === 'function') {
                try { window.WedaCockpit.supprimerObservation(id); } catch(e) {}
            } else {
                window.postMessage({ type: 'COCKPIT_SUPPRIMER_ITEM', id: id }, '*');
            }
            saveQueue(queue);
            synchroniserSuppressionBatchNotes([id]);
            rechargerDonnees(true);
            showToast('Observation supprimée', 'info');
        }

        function toggleDeleteMenu(e) {
            if (e) e.stopPropagation();
            const menu = document.getElementById('delete-menu');
            if (!menu) return;
            const isShowing = menu.style.display === 'flex';
            menu.style.display = isShowing ? 'none' : 'flex';
        }

        function closeDeleteMenu() {
            const menu = document.getElementById('delete-menu');
            if (menu) menu.style.display = 'none';
        }

        document.addEventListener('click', (e) => {
            const wrapper = document.getElementById('dropdown-delete-wrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                closeDeleteMenu();
            }
        });

        function getVisibleItems() {
            return queue.filter(matchFiltresListe);
        }

        function setFiltreStatut(statut, btn) {
            activeFiltreStatut = statut || 'all';
            document.querySelectorAll('.status-filter-tab').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
            filtrerListe();
        }

        function changerTriDate(val) {
            activeTriDate = (val === 'asc') ? 'asc' : 'desc';
            filtrerListe();
        }

        function syncMainDateFilterSig() {
            activeFiltreDate = (typeof mainMultiDay !== 'undefined') ? mainMultiDay.getSignature() : '';
            const clrBtn = document.getElementById('btn-main-date-clear');
            if (clrBtn) clrBtn.style.display = activeFiltreDate ? '' : 'none';
        }
        const mainMultiDay = createMultiDayController({
            barId: 'main-multiday-bar',
            dateInputId: 'filter-main-date',
            periodSelectId: null,
            compact: true,
            maxDays: 6,
            onChange: () => {
                syncMainDateFilterSig();
                filtrerListe();
            }
        });
        document.getElementById('btn-main-date-clear')?.addEventListener('click', () => {
            mainMultiDay.clear();
        });

        function selectionnerNonRanges() {
            queue.forEach(item => {
                const st = String(item.status || '').toLowerCase();
                const isDone = st === 'termine' || st === 'done';
                item.selectionne = !isDone && !estItemDebriefSoir(item);
            });
            saveQueue(queue);
            rendreListe();
            actualiserCheckboxToutCocher();
            actualiserStats();
        }

        function toggleItemSelection(id, checked) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            item.selectionne = !!checked;
            item.updatedAt = Date.now();
            saveQueue(queue);
            actualiserStats();

            const card = document.querySelector(`.patient-card[data-id="${id}"]`);
            if (card) {
                card.classList.toggle('unselected', !item.selectionne);
            }
        }

        function toggleSelectAllVisible(checked) {
            const visible = getVisibleItems();
            if (visible.length === 0) return;
            visible.forEach(it => {
                it.selectionne = !!checked;
                it.updatedAt = Date.now();
            });
            saveQueue(queue);
            rendreListe();
            actualiserStats();
        }

        function actualiserCheckboxToutCocher() {
            const chk = document.getElementById('chk-select-all');
            const lbl = document.getElementById('label-select-all');
            if (!chk) return;
            const visible = getVisibleItems();
            if (visible.length === 0) {
                chk.checked = false;
                chk.indeterminate = false;
                chk.disabled = true;
                if (lbl) lbl.textContent = 'Tout cocher';
                return;
            }
            chk.disabled = false;
            const nbSelected = visible.filter(it => it.selectionne).length;
            if (nbSelected === 0) {
                chk.checked = false;
                chk.indeterminate = false;
                if (lbl) lbl.textContent = `Tout cocher (${visible.length})`;
            } else if (nbSelected === visible.length) {
                chk.checked = true;
                chk.indeterminate = false;
                if (lbl) lbl.textContent = `Tout décocher (${nbSelected}/${visible.length})`;
            } else {
                chk.checked = false;
                chk.indeterminate = true;
                if (lbl) lbl.textContent = `Sélection (${nbSelected}/${visible.length})`;
            }
        }

        function supprimerSelection() {
            closeDeleteMenu();
            const toDelete = queue.filter(it => it.selectionne && it.status !== 'en_cours');
            if (toDelete.length === 0) {
                showToast('Aucun dossier sélectionné à supprimer', 'info');
                return;
            }
            const msg = toDelete.length === 1 
                ? `Supprimer définitivement l'observation sélectionnée ("${toDelete[0].patientIdentite || 'Patient'}") du Cockpit ?`
                : `Supprimer définitivement les ${toDelete.length} observations sélectionnées du Cockpit ?`;
            if (!confirm(msg)) return;

            toDelete.forEach(it => markIdDeletedLocal(it.id));
            queue = queue.filter(it => !it.selectionne || it.status === 'en_cours');

            if (currentSelectedId && !queue.some(it => it.id === currentSelectedId)) {
                currentSelectedId = queue.length > 0 ? queue[0].id : null;
            }

            if (window.WedaCockpit && typeof window.WedaCockpit.supprimerSelection === 'function') {
                try { window.WedaCockpit.supprimerSelection(); } catch(e) {}
            } else {
                window.postMessage({ type: 'COCKPIT_SUPPRIMER_SELECTION' }, '*');
            }
            saveQueue(queue);
            synchroniserSuppressionBatchNotes(toDelete.map(it => it.id));
            rechargerDonnees(true);
            showToast(`${toDelete.length} dossier(s) supprimé(s) du Cockpit`, 'success');
        }

        function supprimerTout() {
            closeDeleteMenu();
            const toDelete = queue.filter(it => it.status !== 'en_cours');
            if (toDelete.length === 0) {
                showToast('Le Cockpit est déjà vide', 'info');
                return;
            }
            if (!confirm(`⚠️ ATTENTION : Voulez-vous vraiment supprimer L'ENSEMBLE des ${toDelete.length} observations du Cockpit ?\n\nCette action videra complètement la file d'attente.`)) return;

            toDelete.forEach(it => markIdDeletedLocal(it.id));
            queue = queue.filter(it => it.status === 'en_cours');
            currentSelectedId = queue.length > 0 ? queue[0].id : null;

            if (window.WedaCockpit && typeof window.WedaCockpit.supprimerTout === 'function') {
                try { window.WedaCockpit.supprimerTout(); } catch(e) {}
            } else {
                window.postMessage({ type: 'COCKPIT_SUPPRIMER_TOUT' }, '*');
            }
            saveQueue(queue);
            synchroniserSuppressionBatchNotes(toDelete.map(it => it.id));
            rechargerDonnees(true);
            showToast(`File d'attente vidée (${toDelete.length} dossiers supprimés)`, 'success');
        }

        function viderRanges() {
            closeDeleteMenu();
            const toDelete = queue.filter(it => it.status === 'termine' || it.status === 'done');
            if (toDelete.length === 0) {
                showToast('Aucun dossier rangé à nettoyer', 'info');
                return;
            }
            if (!confirm(`Supprimer définitivement les ${toDelete.length} observation(s) déjà rangée(s) ?`)) return;
            toDelete.forEach(it => markIdDeletedLocal(it.id));
            queue = queue.filter(it => it.status !== 'termine' && it.status !== 'done');
            if (currentSelectedId && !queue.some(it => it.id === currentSelectedId)) {
                currentSelectedId = queue.length > 0 ? queue[0].id : null;
            }
            if (window.WedaCockpit && typeof window.WedaCockpit.viderTermines === 'function') {
                try { window.WedaCockpit.viderTermines(); } catch(e) {}
            } else {
                window.postMessage({ type: 'COCKPIT_VIDER_TERMINES' }, '*');
            }
            saveQueue(queue);
            synchroniserSuppressionBatchNotes(toDelete.map(it => it.id));
            rechargerDonnees(true);
            showToast(`${toDelete.length} dossier(s) rangé(s) nettoyé(s)`, 'success');
        }

        function setFiltre(filtre, btn) {
            activeFiltre = filtre;
            document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filtrerListe();
        }

        async function preparerEtOuvrirWorkerWedaFallback(item, isBatch, totalCount) {
            const jobId = 'job_' + String(item.id).replace(/^job_/, '');
            const jobData = {
                jobId,
                status: 'pending',
                createdAt: Date.now(),
                patDk: item.patDk || null,
                patientNom: item.patientNom || '',
                patientPrenom: item.patientPrenom || '',
                patientIdentite: item.patientIdentite || '',
                texte: item.texte || '',
                html: item.html || '',
                tagsToApply: item.tags || [],
                isBatch: !!isBatch
            };
            const mutexData = {
                owner: jobId,
                source: 'Cockpit ' + (item.source || (isBatch ? 'Batch' : 'Unitaire')),
                label: `Rangement : ${item.patientIdentite}`,
                timestamp: Date.now()
            };
            const engineState = {
                running: true,
                startTime: Date.now(),
                updatedAt: Date.now(),
                currentIndex: 0,
                total: totalCount || 1,
                currentId: item.id
            };

            try {
                localStorage.setItem('auto_hh_transfer_job_stable_' + jobId, JSON.stringify(jobData));
                localStorage.setItem('auto_hh_weda_worker_mutex_stable', JSON.stringify(mutexData));
                localStorage.setItem('auto_hh_cockpit_engine_state_v2', JSON.stringify(engineState));
            } catch(e) {}

            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                try {
                    await chrome.storage.local.set({
                        [STORAGE_KEY]: queue,
                        [CLE_DELETED_IDS]: Array.from(getDeletedIdsLocal()),
                        ['auto_hh_transfer_job_stable_' + jobId]: jobData,
                        'auto_hh_weda_worker_mutex_stable': mutexData,
                        'auto_hh_cockpit_engine_state_v2': engineState
                    });
                } catch(e) {}
            }

            window.postMessage({ type: isBatch ? 'COCKPIT_RUN_BATCH' : 'COCKPIT_RUN_ITEM', id: item.id }, '*');

            const targetUrl = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#WEDA_QUEUE_WORKER=' + encodeURIComponent(jobId) + (isBatch ? '&batch=1' : '&batch=0');
            if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
                chrome.tabs.create({ url: targetUrl, active: true });
            } else {
                window.open(targetUrl, '_blank');
            }
            rechargerDonnees(true);
            showToast(isBatch ? 'Onglet WEDA ouvert pour le traitement' : `Traitement WEDA ouvert pour ${item.patientIdentite}`, 'info');
        }

        async function lancerRangementWeda() {
            queue.forEach(it => {
                if (it.status === 'termine' || it.status === 'done') {
                    enregistrerEmpreinteRangee(it);
                }
            });
            let doublonsIgnores = 0;
            const aTraiter = queue.filter(it => {
                if (estItemDebriefSoir(it) || !it.selectionne || it.status === 'termine' || it.status === 'done') return false;
                if (estDejaRangeParEmpreinte(it)) {
                    it.status = 'termine';
                    it.updatedAt = Date.now();
                    doublonsIgnores++;
                    return false;
                }
                return true;
            });
            if (doublonsIgnores > 0) {
                saveQueue(queue);
                showToast(`🛡️ ${doublonsIgnores} doublon(s) déjà rangé(s) ignoré(s) automatiquement.`, 'info');
            }
            if (aTraiter.length === 0) {
                showToast('Aucune nouvelle observation en attente de rangement.', 'info');
                return;
            }
            // Repasser ceux en cours ou erreur en 'en_attente'
            aTraiter.forEach(it => {
                if (it.status !== 'en_attente') it.status = 'en_attente';
            });
            saveQueue(queue);

            if (window.WedaCockpit && typeof window.WedaCockpit.lancerRangementSoir === 'function') {
                window.WedaCockpit.lancerRangementSoir();
                rechargerDonnees(true);
                showToast('Rangement batch WEDA démarré !', 'success');
                return;
            }

            // Fallback autonome
            await preparerEtOuvrirWorkerWedaFallback(aTraiter[0], true, aTraiter.length);
        }

        function extraireAtcdCourrierPourCockpit(texte) {
            const raw = String(texte || '').replace(/\r\n/g, '\n');
            if (!raw) return [];
            const lines = raw.split('\n');
            const items = [];
            let inSection = false;
            const rxDirect = /^(?:atcd\s*(?:a|à)\s*mettre\s*(?:a|à)\s*jour|nouve(?:l|aux|lle|lles)\s+(?:atcd|ant[ée]c[ée]dents?)(?:\s*(?:a|à)\s*(?:mettre\s*(?:a|à)\s*jour|int[ée]grer|ajouter))?)\s*(?:\(\s*([^)]+)\s*\)|\[\s*([^\]]+)\s*\])\s*[:\-–—]?\s*(.+)$/i;
            const rxTag = /^(?:\(\s*(CHIR|MED|ALLERGIE|ALL|FAM|PATHO|CHRONIQUE|ALD|GYNECO|OBST)\s*\)|\[\s*(CHIR|MED|ALLERGIE|ALL|FAM|PATHO|CHRONIQUE|ALD|GYNECO|OBST)\s*\])\s*[:\-–—]?\s*(.+)$/i;
            const rxSec = /^(?:nouve(?:l|aux|lle|lles)\s+(?:atcd|ant[ée]c[ée]dents?)|atcd\s*(?:a|à)\s*mettre\s*(?:a|à)\s*jour)\s*:?\s*$/i;
            for (const rawLine of lines) {
                const clean = rawLine.replace(/^\s*[-*•]+\s*/, '').replace(/\*{1,3}|_{1,2}|`/g, '').replace(/\s*\.?\s*!{2,}\s*$/, '').replace(/\.+\s*$/, '').trim();
                if (!clean) continue;
                if (/^-{3,}$|^={3,}$|^Fin de la consigne\.?$/i.test(clean)) { inSection = false; continue; }
                if (rxSec.test(clean)) { inSection = true; continue; }
                let tag = '';
                let body = '';
                const mDir = clean.match(rxDirect);
                if (mDir) { tag = mDir[1] || mDir[2] || ''; body = (mDir[3] || '').trim(); }
                else if (inSection) {
                    const mTag = clean.match(rxTag);
                    if (mTag) { tag = mTag[1] || mTag[2] || ''; body = (mTag[3] || '').trim(); }
                    else if (/^[-*•]\s+/.test(rawLine.trim())) { tag = 'MED'; body = clean; }
                    else { inSection = false; }
                } else {
                    const mTag = clean.match(rxTag);
                    if (mTag) { tag = mTag[1] || mTag[2] || ''; body = (mTag[3] || '').trim(); }
                }
                if (!body || /^(?:omettre|aucun|ras|n[ée]ant|sans objet|pas de nouvel)/i.test(body)) continue;
                if (/\[(?:AAAA|Intitul[ée]|CHIR\s*\/)/i.test(body)) continue;
                let date = '';
                const mDate = body.match(/^((?:19|20)\d{2}(?:\/\d{2}(?:\/\d{2})?)?|\d{2}\/\d{2}\/(?:19|20)\d{2})\s*[:\-–—]\s*(.+)$/);
                if (mDate) { date = mDate[1].trim(); body = mDate[2].trim(); }
                const tagUp = String(tag || '').toUpperCase();
                let rubrique = 'medicaux';
                if (tagUp.includes('CHIR')) rubrique = 'chirurgicaux';
                else if (tagUp.includes('FAM')) rubrique = 'familiaux';
                else if (tagUp.includes('ALL')) rubrique = 'allergies_med';
                else if (tagUp.includes('PATHO') || tagUp.includes('CHRON') || tagUp.includes('ALD')) rubrique = 'pathologies';
                else if (tagUp.includes('GYN')) rubrique = 'gyneco';
                else if (tagUp.includes('OBS')) rubrique = 'obstetrique';
                const nom = (rubrique === 'pathologies' || rubrique === 'familiaux' || !date) ? body : `${date} - ${body}`;
                items.push({ id: 'atcd_cp_' + (items.length + 1), rubrique, nom: nom.slice(0, 120), date, commentaire: '', lienFamilial: '', gras: rubrique === 'allergies_med', cim10: null });
            }
            return items;
        }

        function compterAtcdCourrierDansTexte(texte) {
            return extraireAtcdCourrierPourCockpit(texte).length;
        }

        async function integrerAtcdCourrierSeul(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const atcdItems = extraireAtcdCourrierPourCockpit(item.texte);
            if (atcdItems.length === 0) {
                showToast('Aucun nouvel antécédent formaté détecté dans cette note.', 'warning');
                return;
            }
            const job = {
                id: 'wdi_cp_atcd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                route: 'weda_atcd',
                titre: 'Import ATCD Courrier',
                identite: item.patientIdentite || '',
                patDk: item.patDk || '',
                patientDdn: item.patientDdn || '',
                assocUrl: '',
                sourceBatchItemId: item.id,
                autoSaveAndReturn: false,
                atcdPlan: {
                    wipeExisting: false,
                    deduplicateExisting: true,
                    items: atcdItems,
                    modeDeVie: null
                },
                status: 'pending',
                createdAt: Date.now()
            };
            try { localStorage.setItem('TM_WEDA_DIRECT_IMPORT_JOB', JSON.stringify(job)); } catch (e) {}
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                try { await chrome.storage.local.set({ TM_WEDA_DIRECT_IMPORT_JOB: job }); } catch (e) {}
            }
            const targetUrl = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#AUTO_IMPORT_ROUTE=weda_atcd';
            if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
                chrome.tabs.create({ url: targetUrl, active: true });
            } else {
                window.open(targetUrl, '_blank');
            }
            showToast(`🧬 Import ATCD (${atcdItems.length}) ouvert dans WEDA pour ${item.patientIdentite}`, 'info');
        }

        async function rangerItemSeul(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;

            if (item.status === 'en_cours' && (Date.now() - (item.updatedAt || 0)) < 90000) {
                showToast(`⏳ Rangement déjà en cours pour ${item.patientIdentite || 'ce patient'}...`, 'warning');
                return;
            }

            if (item.status === 'termine' || item.status === 'done' || estDejaRangeParEmpreinte(item)) {
                const msg = `⚠️ Cette observation semble déjà avoir été rangée dans le dossier WEDA de ${item.patientIdentite || 'ce patient'}.\n\nVoulez-vous vraiment l'insérer à nouveau ?`;
                if (!window.confirm(msg)) return;
            }

            enregistrerEmpreinteRangee(item);
            item.status = 'en_attente';
            item.selectionne = true;
            item.updatedAt = Date.now();
            saveQueue(queue);

            if (window.WedaCockpit && typeof window.WedaCockpit.rangerImmediatement === 'function') {
                window.WedaCockpit.rangerImmediatement(id);
                rechargerDonnees(true);
                showToast(`Rangement lancé pour ${item.patientIdentite}`, 'success');
                return;
            }

            await preparerEtOuvrirWorkerWedaFallback(item, false, 1);
        }

        function importerManuellement() {
            const existingModal = document.getElementById('cockpit-import-modal');
            if (existingModal) existingModal.remove();

            const modal = document.createElement('div');
            modal.id = 'cockpit-import-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(15, 23, 42, 0.75);
                backdrop-filter: blur(6px); z-index: 99999;
                display: flex; align-items: center; justify-content: center;
                font-family: inherit;
            `;

            modal.innerHTML = `
                <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 14px; width: 560px; max-width: 95vw; max-height: 90vh; overflow-y: auto; padding: 22px; box-shadow: var(--shadow-xl); display: flex; flex-direction: column; gap: 14px; color: var(--text-main);">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--sky); display: flex; align-items: center; gap: 8px;">
                            <span>📥</span> Importer une Note ou un Lot Batch
                        </h3>
                        <button id="btn-close-modal-import" style="background: transparent; border: none; color: var(--text-muted); font-size: 18px; cursor: pointer;">✕</button>
                    </div>

                    <p style="margin: 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.45;">
                        Collez ci-dessous une observation unitaire ou un lot multi-patients issu d'Heidi (<b>Batch Bio</b>, <b>Courriers</b>, <b>Supervision</b> ou <b>Tableau Markdown</b>). Le système découpe et attribue automatiquement chaque dossier.
                    </p>

                    <div style="display: flex; flex-direction: column; gap: 6px;">
                        <label style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Identité patient (optionnel si présente dans le texte) :</label>
                        <input type="text" id="modal-import-patient" placeholder="Ex: DUPONT Jean" class="form-input" style="width: 100%;">
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 6px;">
                        <label style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Texte de l'observation ou lot batch :</label>
                        <textarea id="modal-import-texte" placeholder="Collez ici votre texte unitaire ou tout le lot de consignes Heidi..." class="form-input" style="min-height: 160px; resize: vertical; width: 100%; font-family: inherit; line-height: 1.4;"></textarea>
                    </div>

                    <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
                        <button type="button" id="btn-cancel-modal-import" class="btn btn-secondary">Annuler</button>
                        <button type="button" id="btn-submit-modal-import" class="btn btn-primary">➕ Analyser & Ajouter au Cockpit</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const closeModal = () => { modal.remove(); };
            modal.querySelector('#btn-close-modal-import').onclick = closeModal;
            modal.querySelector('#btn-cancel-modal-import').onclick = closeModal;
            modal.onclick = (e) => { if (e.target === modal) closeModal(); };

            const patInput = modal.querySelector('#modal-import-patient');
            const textInput = modal.querySelector('#modal-import-texte');
            textInput.focus();

            modal.querySelector('#btn-submit-modal-import').onclick = () => {
                const patient = (patInput.value || '').trim();
                const texte = (textInput.value || '').trim();

                if (!patient && !texte) {
                    alert('Veuillez renseigner au moins une identité ou coller du texte.');
                    return;
                }

                // 1. Parsing Tableau Markdown
                const lines = texte.split(/\r?\n/).filter(l => l.trim().startsWith('|') && l.trim().endsWith('|'));
                if (lines.length >= 2 && lines.some(l => l.includes('---'))) {
                    let ajoutes = 0;
                    lines.forEach(line => {
                        if (line.includes('---') || /(?:Priorité|Validation|Conduite|Intitulé|Type d'examen)/i.test(line)) return;
                        const cells = line.split('|').map(c => c.trim()).filter(Boolean);
                        if (cells.length < 2) return;

                        const cellId = cells[0].length > 4 && !cells[0].includes('URGENT') && !cells[0].includes('ROUTINE') ? cells[0] : (cells[1] || '');
                        const mDdn = cellId.match(/(\d{2}\/\d{2}\/\d{4})/);
                        const cleanNom = cellId.replace(/[\*\_#]/g, '').trim();

                        const noteCells = cells.slice(1).filter(c => c !== cellId && c.length > 5);
                        const noteTexte = noteCells.join('\n\n') || cellId;

                        if (cleanNom && cleanNom.length >= 2) {
                            const lower = noteTexte.toLowerCase();
                            const isBio = lower.includes('bio') || lower.includes('hprim') || lower.includes('prélèvement');
                            const isCourrier = lower.includes('courrier') || lower.includes('compte rendu') || lower.includes('radio') || lower.includes('écho');

                            const parts = cleanNom.split(/\s+/);
                            queue.unshift({
                                id: 'batch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                                source: isBio ? 'Batch Bio' : (isCourrier ? 'Batch Courrier' : 'Batch Notes'),
                                type: isBio ? 'biologie' : (isCourrier ? 'courrier' : 'consultation'),
                                patientNom: parts[0] || '',
                                patientPrenom: parts.slice(1).join(' ') || '',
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
                        saveQueue(queue);
                        rechargerDonnees(true);
                        closeModal();
                        showToast(`✅ ${ajoutes} observation(s) importée(s) depuis le tableau Markdown !`, 'success');
                        return;
                    }
                }

                // 2. Parsing Blocs de Consignes (Batch Bio, Supervision, Courriers)
                const hasBatchMarkers = /(?:Identit[ée]|Patient|Note\s*dossier|D[ée]but\s+de\s+la\s+consigne|BATCH\s+BIO)/i.test(texte);
                if (hasBatchMarkers) {
                    const headerKw = '(?:Identit[ée]s?(?:\\s*(?:[.\\/&\\-–—]|du|de\\s+la|\\s+de)?\\s*(?:patients?|r[ée]sidents?|\\(patients?\\)|\\(r[ée]sidents?\\)))?|(?:Patient|R[ée]sident)s?)';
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
                        .replace(/Fin\s+de\s+la\s+consigne\.?[\s\S]*/gi, '')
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

                        let rawNom = firstLine.replace(/^[\s*_#:\-]+/, '').split(/(?:Note\s*dossier|Message|,?\s*n[ée]|\()/i)[0].trim();
                        rawNom = rawNom.replace(/[\*\_#]/g, '').trim();
                        const nomPropre = rawNom || patient || 'Patient Inconnu';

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
                            queue.unshift({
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
                        saveQueue(queue);
                        rechargerDonnees(true);
                        closeModal();
                        showToast(`✅ ${ajoutes} observation(s) multi-patients ajoutée(s) au Cockpit !`, 'success');
                        return;
                    }
                }

                // 3. Cas unitaire simple
                const parts = (patient || 'Patient Manuel').split(/\s+/);
                queue.unshift({
                    id: 'manual_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                    source: 'Manuel',
                    type: 'consultation',
                    patientNom: parts[0] || '',
                    patientPrenom: parts.slice(1).join(' ') || '',
                    patientIdentite: (patient || 'Patient Manuel').trim(),
                    texte: texte.trim(),
                    html: formaterTexteEnHtmlRiche(texte.trim()),
                    tags: ['Manuel'],
                    selectionne: true,
                    status: 'en_attente',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                saveQueue(queue);
                rechargerDonnees(true);
                closeModal();
                showToast('Observation ajoutée au Cockpit !', 'success');
            };
        }

        function escapeHtml(str) {
            if (!str) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        window.rechargerDonnees = rechargerDonnees;
        window.rechargerDonneesDebounced = rechargerDonneesDebounced;
        window.selectionnerPatient = selectionnerPatient;
        window.toggleTheme = toggleTheme;
        window.supprimerSelection = supprimerSelection;
        window.supprimerTout = supprimerTout;
        window.toggleItemSelection = toggleItemSelection;
        window.toggleSelectAllVisible = toggleSelectAllVisible;
        window.toggleDeleteMenu = toggleDeleteMenu;

        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY || e.key === CLE_DELETED_IDS) rechargerDonneesDebounced();
        });
        window.addEventListener('AUTO_HH_NOTIF_QUEUE', rechargerDonneesDebounced);

        window.chargerDonneesReseau = chargerDonneesReseau;

        // Initialisation immédiate locale puis réseau
        // Initialisation 100% Locale Poste Dédié (aucun mélange inter-postes)
        initTheme();
        rechargerDonnees(true);
        chargerDonneesReseau(true);
        window.addEventListener('focus', () => chargerDonneesReseau(false));
        setInterval(() => chargerDonneesReseau(false), 4000);
    


        // =====================================================================
        // MODULE EXTENSION CHROME : SYNCHRO STORAGE NATIF, AMONT HEIDI & AVAL
        // =====================================================================

        const DAY_PREP_KEY = 'auto_hh_day_prep_queue_v1';
        const CLE_CONTEXT_PREFIX = 'auto_hh_context_job_stable_';
        let dayPrepQueue = [];
        let batchWedaPrepRunning = false;
        let batchHeidiPrepRunning = false;

        // 1. Pont de synchronisation native chrome.storage.local <-> localStorage
        const hasChromeStorage = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local);

        async function syncFromChromeStorage() {
            if (!hasChromeStorage) return;
            try {
                const data = await chrome.storage.local.get([STORAGE_KEY, CLE_DELETED_IDS, DAY_PREP_KEY]);
                if (data[CLE_DELETED_IDS]) {
                    const delArr = typeof data[CLE_DELETED_IDS] === 'string' ? JSON.parse(data[CLE_DELETED_IDS]) : data[CLE_DELETED_IDS];
                    if (Array.isArray(delArr)) {
                        localStorage.setItem(CLE_DELETED_IDS, JSON.stringify(delArr));
                    }
                }
                if (data[STORAGE_KEY]) {
                    const qArr = typeof data[STORAGE_KEY] === 'string' ? JSON.parse(data[STORAGE_KEY]) : data[STORAGE_KEY];
                    if (Array.isArray(qArr)) {
                        const merged = fusionnerQueues(qArr, getQueue());
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
                    }
                }
                if (data[DAY_PREP_KEY]) {
                    const pArr = typeof data[DAY_PREP_KEY] === 'string' ? JSON.parse(data[DAY_PREP_KEY]) : data[DAY_PREP_KEY];
                    if (Array.isArray(pArr)) {
                        dayPrepQueue = pArr;
                        localStorage.setItem(DAY_PREP_KEY, JSON.stringify(pArr));
                    }
                }
                actualiserCompteurPrepaAmont();
                rechargerDonnees(true);
            } catch (e) {
                console.warn('[Cockpit Ext] Erreur syncFromChromeStorage :', e);
            }
        }

        // Surcharger saveQueue pour écrire aussi dans chrome.storage.local et sur http://localhost:8000
        const origSaveQueue = saveQueue;
        saveQueue = function (items) {
            origSaveQueue(items);
            if (hasChromeStorage) {
                try {
                    const delIds = Array.from(getDeletedIdsLocal());
                    chrome.storage.local.set({
                        [STORAGE_KEY]: items,
                        [CLE_DELETED_IDS]: delIds
                    });
                } catch (e) {}
            }
            // Persister aussi sur Brice si le Cockpit tourne en chrome-extension://
            if (location.protocol === 'chrome-extension:') {
                fetch('http://localhost:8000/api/notes-rangement', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                    body: JSON.stringify({
                        action: 'save',
                        sessionId: 'cockpit_ext_' + Date.now(),
                        items: items || [],
                        updatedAt: Date.now()
                    })
                }).catch(() => {});
            }
        };

        function getDayPrepQueue() {
            try {
                const raw = localStorage.getItem(DAY_PREP_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) dayPrepQueue = parsed;
                }
            } catch (e) {}
            return dayPrepQueue;
        }

        function saveDayPrepQueue(list) {
            dayPrepQueue = Array.isArray(list) ? list : [];
            try {
                localStorage.setItem(DAY_PREP_KEY, JSON.stringify(dayPrepQueue));
            } catch (e) {}
            if (hasChromeStorage) {
                try {
                    chrome.storage.local.set({ [DAY_PREP_KEY]: dayPrepQueue });
                } catch (e) {}
            }
            actualiserCompteurPrepaAmont();
            rendreListePrepaAmontModal();
        }

        function actualiserCompteurPrepaAmont() {
            const list = getDayPrepQueue();
            const el = document.getElementById('count-prep-amont');
            if (el) el.textContent = list.length;
        }

        if (hasChromeStorage) {
            chrome.storage.onChanged.addListener((changes, area) => {
                if (area !== 'local') return;
                if (changes[STORAGE_KEY]) {
                    const nv = changes[STORAGE_KEY].newValue;
                    if (Array.isArray(nv)) {
                        const merged = fusionnerQueues(nv, getQueue());
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
                        rechargerDonneesDebounced();
                    }
                }
                if (changes[DAY_PREP_KEY]) {
                    const nv = changes[DAY_PREP_KEY].newValue;
                    if (Array.isArray(nv)) {
                        dayPrepQueue = nv;
                        localStorage.setItem(DAY_PREP_KEY, JSON.stringify(nv));
                        actualiserCompteurPrepaAmont();
                        rendreListePrepaAmontModal();
                    }
                }
                // Surveillance des jobs contexte WEDA en cours pour la Prépa Amont
                for (const [k, change] of Object.entries(changes)) {
                    if (k.startsWith(CLE_CONTEXT_PREFIX) && change.newValue) {
                        const job = change.newValue;
                        const target = dayPrepQueue.find(p => p && p.wedaJobId && (CLE_CONTEXT_PREFIX + p.wedaJobId) === k);
                        if (target) {
                            if (job.status === 'context_ready' && job.contexte) {
                                target.wedaStatus = 'ready';
                                target.wedaContext = job.contexte;
                                if (job.patientNom) target.nom = job.patientNom;
                                if (job.patientPrenom) target.prenom = job.patientPrenom;
                                if (job.patientIdentite) target.identite = job.patientIdentite;
                                const mDdn = job.contexte.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
                                if (mDdn && !target.ddn) target.ddn = mDdn[1];
                                target.updatedAt = Date.now();
                                saveDayPrepQueue(dayPrepQueue);
                                showToast(`✅ Contexte WEDA extrait pour ${target.identite}`, 'success');
                            } else if (job.status === 'error') {
                                target.wedaStatus = 'error';
                                target.wedaError = job.message || 'Erreur WEDA';
                                saveDayPrepQueue(dayPrepQueue);
                            }
                        }
                    }
                }
            });
            syncFromChromeStorage();
        }

        // 2. EXTRACTION INTELLIGENTE & CONCERTATIONS EN AVAL (IDOMED / CARESQUAD / MFM / WEDA / HEIDI)

        function extraireConsigneAvalAuto(item) {
            if (!item) return '';
            if (item.consigneAval) return item.consigneAval;
            const txt = item.texte || '';
            if (!txt) return '';

            // 1. Balise explicite "Début de la consigne ... Fin de la consigne"
            const mConsigne = txt.match(/D[ée]but\s+de\s+la\s+consigne\s*:?([\s\S]*?)(?:Fin\s+de\s+la\s+consigne|$)/i);
            if (mConsigne && mConsigne[1].trim()) return mConsigne[1].trim();

            // 2. Balise "Concernant ... :"
            const mConcernant = txt.match(/((?:Concernant|A\s+propos\s+de)\s+[^\n\r]+[\s\S]{5,280})/i);
            if (mConcernant && mConcernant[1].trim()) return mConcernant[1].trim();

            // 3. Section Plan de soins / Conduite à tenir / Conclusion / Suivi
            const mPlan = txt.match(/(?:Plan\s+de\s+soins|Conduite\s+[àa]\s+tenir|Conclusion|Suivi\s+pr[ée]vu|Consignes?)\s*:?\s*\r?\n([\s\S]{10,360})/i);
            if (mPlan && mPlan[1].trim()) {
                return mPlan[1].trim().split(/\r?\n\r?\n/)[0].trim();
            }

            // 4. Dernières lignes pertinentes (hors phrase médico-légale Heidi)
            const lines = txt.split(/\r?\n/)
                .map(l => l.trim())
                .filter(l => l.length > 4 && !l.includes("Observation générée avec l'outil d'IA Heidi"));
            if (lines.length > 0) {
                return lines.slice(-2).join(' — ').substring(0, 260);
            }
            return '';
        }

        function marquerConcertationEnvoyee(item, label) {
            if (!item) return;
            if (!Array.isArray(item.concertationsEnvitees)) item.concertationsEnvitees = [];
            if (!item.concertationsEnvitees.includes(label)) {
                item.concertationsEnvitees.push(label);
            }
            const consigneInput = document.getElementById('concert-consigne-input');
            if (consigneInput) item.consigneAval = consigneInput.value.trim();
            item.updatedAt = Date.now();
            saveQueue(queue);
            rendreDetail(item);
        }

        function envoyerConcertationIdomed(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const consigne = (document.getElementById('concert-consigne-input')?.value || extraireConsigneAvalAuto(item) || '').trim();
            const ddnStr = item.patientDdn ? ` (né(e) le ${item.patientDdn})` : '';
            const message = `Concernant ${item.patientIdentite || 'Patient'}${ddnStr} : ${consigne}`;

            copierTextePressePapier(message);
            try {
                localStorage.setItem('IDOMED_PENDING_MSG', JSON.stringify({ message, timestamp: Date.now() }));
                if (hasChromeStorage) {
                    chrome.storage.local.set({ 'IDOMED_PENDING_MSG': { message, timestamp: Date.now() } });
                }
            } catch (e) {}

            const idomedUrl = 'https://web.idomed.fr/threads/Xx9pBZ8hLqWvbFC41WwSpbxsNG3vIozF7hn9BxD2PQYnefq1HYj32Q#idomed_msg=' + encodeURIComponent(message);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    type: 'PONTS_DISPATCH_TO_SOFTWARE',
                    targetSoftware: 'idomed',
                    targetUrl: idomedUrl,
                    payload: {
                        action: 'INJECT_IDOMED_CONCERTATION',
                        patientIdentite: item.patientIdentite,
                        patientDdn: item.patientDdn,
                        consigne,
                        formattedMessage: message
                    }
                });
            } else {
                window.open(idomedUrl, '_blank');
            }
            marquerConcertationEnvoyee(item, '💬 Idomed');
            showToast(`💬 Concertation envoyée vers Idomed pour ${item.patientIdentite}`, 'success');
        }

        function envoyerConcertationCaresquadRdv(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const consigne = (document.getElementById('concert-consigne-input')?.value || extraireConsigneAvalAuto(item) || '').trim();
            const motifLabel = document.getElementById('concert-motif-select')?.value || 'Réévaluation (20 min)';

            copierTextePressePapier(`${item.patientIdentite} — ${motifLabel} : ${consigne}`);

            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    type: 'PONTS_DISPATCH_TO_SOFTWARE',
                    targetSoftware: 'caresquad',
                    targetUrl: 'https://app.caresquad.fr/tasks',
                    payload: {
                        action: 'INJECT_CARESQUAD_CONCERTATION',
                        patientIdentite: item.patientIdentite,
                        patientDdn: item.patientDdn,
                        motifLabel,
                        consigne
                    }
                });
            } else {
                window.open('https://app.caresquad.fr/tasks', '_blank');
            }
            marquerConcertationEnvoyee(item, '📅 CareSquad RDV');
            showToast(`📅 Demande RDV (${motifLabel}) transmise vers CareSquad !`, 'success');
        }

        function envoyerConcertationCaresquadSms(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const consigne = (document.getElementById('concert-consigne-input')?.value || extraireConsigneAvalAuto(item) || '').trim();

            const smsItem = {
                id: 'sms_' + Date.now(),
                patientName: item.patientIdentite || 'Patient',
                birthDate: item.patientDdn || '',
                message: consigne,
                status: 'pending',
                createdAt: Date.now()
            };

            fetch('http://localhost:8000/api/caresquad-sms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                body: JSON.stringify({
                    action: 'add',
                    items: [smsItem]
                })
            }).catch(() => {});

            copierTextePressePapier(consigne);
            marquerConcertationEnvoyee(item, '📱 SMS CareSquad');
            showToast(`📱 Consigne ajoutée au Tampon SMS/Mail CareSquad pour ${item.patientIdentite} !`, 'success');
        }

        function ouvrirPatientMadeformed(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const url = 'https://pro.madeformed.com/#mfm_patient=' + encodeURIComponent(item.patientIdentite || '');
            window.open(url, '_blank');
            showToast(`🟣 Ouverture fiche MadeForMed : ${item.patientIdentite}`, 'info');
        }

        function ouvrirPatientWedaDirect(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            const url = item.patDk
                ? `https://secure.weda.fr/FolderMedical/PatientViewForm.aspx?PatDk=${encodeURIComponent(item.patDk)}`
                : `https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#mfm_weda_pat=${encodeURIComponent(item.patientIdentite || '')}`;
            window.open(url, '_blank');
            showToast(`📂 Ouverture dossier WEDA : ${item.patientIdentite}`, 'info');
        }

        function preparerPatientDansHeidiDirect(id) {
            const item = queue.find(it => it.id === id);
            if (!item) return;
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    type: 'PONTS_DISPATCH_TO_SOFTWARE',
                    targetSoftware: 'heidi',
                    targetUrl: 'https://scribe.heidihealth.com/',
                    payload: {
                        action: 'PREP_SESSION_AMONT',
                        item: {
                            id: item.id,
                            identite: item.patientIdentite,
                            nom: item.patientNom,
                            prenom: item.patientPrenom,
                            ddn: item.patientDdn || '',
                            patDk: item.patDk || null,
                            wedaContext: item.texte || ''
                        },
                        runTopo: false
                    }
                });
                showToast(`🎙️ Envoi vers Heidi Scribe pour ${item.patientIdentite}`, 'success');
            } else {
                window.open('https://scribe.heidihealth.com/', '_blank');
            }
        }

        async function ouvrirSyntheseConcertations() {
            if (queue.length === 0) {
                showToast('⚠️ Aucun dossier dans le Cockpit pour générer la synthèse des concertations.', 'warning');
                return;
            }
            const nowStr = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            let out = `========================================================================\n`;
            out += `🤝 SYNTHÈSE DES CONCERTATIONS EN AVAL (IDOMED / CARESQUAD / ÉQUIPE)\n`;
            out += `Date : ${nowStr} | Total dossiers : ${queue.length}\n`;
            out += `========================================================================\n\n`;

            queue.forEach((it, i) => {
                const ddn = it.patientDdn ? ` (${it.patientDdn})` : '';
                const consigne = (it.consigneAval || extraireConsigneAvalAuto(it) || 'Pas de consigne spécifique').trim();
                const statut = (it.concertationsEnvitees && it.concertationsEnvitees.length > 0) ? `[${it.concertationsEnvitees.join(', ')}]` : '[À concerter]';
                out += `${i + 1}. Concernant ${it.patientIdentite || 'Patient'}${ddn} ${statut} :\n`;
                out += `   ➔ ${consigne}\n\n`;
            });

            await copierTextePressePapier(out);
            showToast(`🤝 Synthèse de ${queue.length} concertation(s) copiée dans le presse-papier !`, 'success');
        }

        // =====================================================================
        // 3. MODALE "☀️ PRÉPARATION DE LA JOURNÉE EN AMONT (SESSIONS HEIDI)"
        // =====================================================================

        function ouvrirModalePrepaAmont() {
            let modal = document.getElementById('ponts-prep-amont-modal');
            if (modal) modal.remove();

            modal = document.createElement('div');
            modal.id = 'ponts-prep-amont-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(9, 13, 22, 0.82);
                backdrop-filter: blur(8px); z-index: 99998;
                display: flex; align-items: center; justify-content: center;
                padding: 20px; font-family: inherit;
            `;

            modal.innerHTML = `
                <div style="background: var(--bg-panel); border: 1px solid var(--border-hover); border-radius: 16px; width: 920px; max-width: 96vw; max-height: 92vh; display: flex; flex-direction: column; box-shadow: var(--shadow-lg); color: var(--text-main); overflow: hidden;">
                    <div style="padding: 18px 24px; background: var(--bg-sidebar); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                        <div>
                            <h2 style="margin: 0; font-size: 18px; font-weight: 800; display: flex; align-items: center; gap: 10px; color: #fbbf24;">
                                <span>☀️</span> Préparation de la Journée en Amont (Contextes WEDA & Sessions Heidi)
                            </h2>
                            <p style="margin: 4px 0 0 0; font-size: 12.5px; color: var(--text-muted);">
                                1. Aspirez l'agenda du jour (MadeForMed / CareSquad) ou collez votre liste ➔ 2. Pré-chargez les contextes WEDA ➔ 3. Créez les sessions Heidi en amont.
                            </p>
                        </div>
                        <button type="button" data-inline-click="fermerModalePrepaAmont()" style="background: transparent; border: none; color: var(--text-muted); font-size: 20px; cursor: pointer;">✕</button>
                    </div>

                    <div style="padding: 14px 24px; background: var(--bg-card); border-bottom: 1px solid var(--border-color); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;">
                        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                            <button type="button" class="btn btn-primary" data-inline-click="aspirerAgendaPourPrepaAmont()">
                                📅 Aspirer l'Agenda ouvert (MFM / CareSquad)
                            </button>
                            <button type="button" class="btn btn-secondary" data-inline-click="basculerZoneAjoutManuelPrepa()">
                                ➕ Ajouter Patients / Tournée
                            </button>
                            <button type="button" class="btn btn-danger" data-inline-click="viderListePrepaAmont()" style="padding: 8px 12px;">
                                🗑️ Vider
                            </button>
                        </div>
                        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                            <label style="font-size: 12px; color: var(--text-secondary); display: inline-flex; align-items: center; gap: 5px; cursor: pointer; margin-right: 6px;">
                                <input type="checkbox" id="chk-prep-auto-topo" checked>
                                <span>Générer Topo Ask Heidi</span>
                            </label>
                            <button type="button" class="btn" style="background: #0284c7; color: #fff;" data-inline-click="lancerExtractionWedaBatchAmont()">
                                📂 1. Extraire Contextes WEDA (Tous)
                            </button>
                            <button type="button" class="btn btn-prep-amont" data-inline-click="lancerPreparationHeidiBatchAmont()">
                                🎙️ 2. Préparer Sessions Heidi (Tous)
                            </button>
                        </div>
                    </div>

                    <!-- Zone d'ajout rapide de patients (masquée par défaut) -->
                    <div id="prep-manual-add-box" style="display: none; padding: 14px 24px; background: var(--bg-input); border-bottom: 1px solid var(--border-color);">
                        <div style="font-size: 12px; font-weight: 700; color: var(--sky); margin-bottom: 6px;">
                            Collez une liste de patients (1 par ligne, ex: "08:30 DUPONT Jean - Renouvellement" ou simplement "MARTIN Marie") :
                        </div>
                        <div style="display: flex; gap: 10px;">
                            <textarea id="prep-manual-textarea" class="form-input" style="flex: 1; min-height: 75px; font-family: inherit;" placeholder="08:30 DUPONT Jean - Suivi HTA&#10;09:00 MARTIN Marie - Visite domicile&#10;BERNARD Paul"></textarea>
                            <button type="button" class="btn btn-primary" data-inline-click="validerAjoutManuelPrepa()" style="align-self: flex-end;">
                                ➕ Ajouter à la journée
                            </button>
                        </div>
                    </div>

                    <!-- Liste des patients de la journée -->
                    <div id="prep-amont-list-container" style="padding: 18px 24px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 10px;">
                    </div>
                </div>
            `;

            document.body.appendChild(modal);
            rendreListePrepaAmontModal();
        }

        function fermerModalePrepaAmont() {
            const m = document.getElementById('ponts-prep-amont-modal');
            if (m) m.remove();
        }

        function basculerZoneAjoutManuelPrepa() {
            const box = document.getElementById('prep-manual-add-box');
            if (!box) return;
            box.style.display = box.style.display === 'none' ? 'block' : 'none';
            if (box.style.display === 'block') {
                document.getElementById('prep-manual-textarea')?.focus();
            }
        }

        function validerAjoutManuelPrepa() {
            const ta = document.getElementById('prep-manual-textarea');
            if (!ta || !ta.value.trim()) return;
            const lines = ta.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            const list = getDayPrepQueue();
            let added = 0;

            lines.forEach(line => {
                let heure = '';
                let rest = line;
                const mTime = rest.match(/^(\d{1,2}[:h]\d{2})\s*[-–—:]?\s*(.+)$/);
                if (mTime) {
                    heure = mTime[1].replace('h', ':').padStart(5, '0');
                    rest = mTime[2].trim();
                }
                let identite = rest;
                let motif = 'Consultation programmée';
                if (rest.includes(' - ')) {
                    const splitM = rest.split(' - ');
                    identite = splitM[0].trim();
                    motif = splitM.slice(1).join(' - ').trim();
                }
                if (!identite) return;
                const parts = identite.split(/\s+/);
                list.push({
                    id: 'prep_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                    identite,
                    nom: parts[0] || '',
                    prenom: parts.slice(1).join(' ') || '',
                    ddn: '',
                    heure,
                    motif,
                    source: 'Manuel',
                    wedaStatus: 'pending',
                    wedaContext: '',
                    heidiStatus: 'pending',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                added++;
            });

            list.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
            ta.value = '';
            document.getElementById('prep-manual-add-box').style.display = 'none';
            saveDayPrepQueue(list);
            showToast(`☀️ ${added} patient(s) ajouté(s) à la préparation de journée !`, 'success');
        }

        function aspirerAgendaPourPrepaAmont() {
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({ type: 'PONTS_ASPIRER_AGENDA_OUVERT' }, (res) => {
                    if (!res || !Array.isArray(res.patients) || res.patients.length === 0) {
                        showToast("⚠️ Aucun RDV détecté. Assurez-vous d'avoir un onglet Agenda MadeForMed ou CareSquad ouvert.", "warning");
                        return;
                    }
                    const list = getDayPrepQueue();
                    let added = 0;
                    res.patients.forEach(p => {
                        const identite = (p.identite || '').trim();
                        if (!identite) return;
                        if (!list.some(it => it && it.identite && it.identite.toLowerCase() === identite.toLowerCase())) {
                            const parts = identite.split(/\s+/);
                            list.push({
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
                    list.sort((a, b) => (a.heure || '99:99').localeCompare(b.heure || '99:99'));
                    saveDayPrepQueue(list);
                    showToast(`☀️ ${res.patients.length} RDV trouvés (${added} nouveaux ajoutés) !`, 'success');
                });
            } else {
                showToast("Ouvrez le Cockpit via l'extension Chrome pour aspirer l'agenda multi-onglets.", 'info');
            }
        }

        function viderListePrepaAmont() {
            if (!confirm('Vider toute la liste de préparation de journée ?')) return;
            saveDayPrepQueue([]);
            showToast('Liste de préparation vidée', 'info');
        }

        function supprimerItemPrepaAmont(id) {
            const list = getDayPrepQueue().filter(it => it && it.id !== id);
            saveDayPrepQueue(list);
        }

        function extraireContexteWedaUnitaireAmont(id) {
            const list = getDayPrepQueue();
            const item = list.find(it => it && it.id === id);
            if (!item) return;

            const jobId = 'ctx_prep_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            item.wedaJobId = jobId;
            item.wedaStatus = 'loading';
            item.updatedAt = Date.now();
            saveDayPrepQueue(list);

            const jobObj = {
                jobId,
                status: 'pending',
                message: 'Job contexte amont créé',
                createdAt: Date.now(),
                updatedAt: Date.now(),
                patientNom: item.nom || '',
                patientPrenom: item.prenom || '',
                patientIdentite: item.identite || '',
                wedaUrl: item.wedaUrl || 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx',
                suiteClicks: 0
            };

            const jobKey = CLE_CONTEXT_PREFIX + jobId;
            localStorage.setItem(jobKey, JSON.stringify(jobObj));
            if (hasChromeStorage) {
                chrome.storage.local.set({ [jobKey]: jobObj });
            }

            const workerUrl = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#AUTO_HH_WEDA_WORKER=' + encodeURIComponent(jobId);
            if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
                chrome.tabs.create({ url: workerUrl, active: false });
            } else {
                window.open(workerUrl, '_blank');
            }
            showToast(`📂 Extraction du contexte WEDA lancée en arrière-plan pour ${item.identite}...`, 'info');
        }

        async function lancerExtractionWedaBatchAmont() {
            const list = getDayPrepQueue();
            const toFetch = list.filter(it => it && it.wedaStatus !== 'ready');
            if (toFetch.length === 0) {
                showToast('✅ Tous les patients ont déjà leur contexte WEDA en cache !', 'success');
                return;
            }
            showToast(`📂 Lancement de l'extraction séquentielle WEDA pour ${toFetch.length} patient(s)...`, 'info');
            for (let i = 0; i < toFetch.length; i++) {
                const it = toFetch[i];
                extraireContexteWedaUnitaireAmont(it.id);
                // Attendre que le job se termine (max 22s par patient) avant de passer au suivant
                const startWait = Date.now();
                while (Date.now() - startWait < 22000) {
                    await new Promise(r => setTimeout(r, 900));
                    const curList = getDayPrepQueue();
                    const curItem = curList.find(x => x && x.id === it.id);
                    if (!curItem || curItem.wedaStatus === 'ready' || curItem.wedaStatus === 'error') {
                        break;
                    }
                }
            }
            showToast('☀️ Extraction batch des contextes WEDA terminée !', 'success');
        }

        function preparerSessionHeidiUnitaireAmont(id) {
            const list = getDayPrepQueue();
            const item = list.find(it => it && it.id === id);
            if (!item) return;

            const runTopo = !!document.getElementById('chk-prep-auto-topo')?.checked;
            item.heidiStatus = 'loading';
            saveDayPrepQueue(list);

            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    type: 'PONTS_DISPATCH_TO_SOFTWARE',
                    targetSoftware: 'heidi',
                    targetUrl: 'https://scribe.heidihealth.com/',
                    payload: {
                        action: 'PREP_SESSION_AMONT',
                        item,
                        runTopo
                    }
                });
                showToast(`🎙️ Création de la session Heidi lancée pour ${item.identite}`, 'success');
            } else {
                window.open('https://scribe.heidihealth.com/', '_blank');
            }
        }

        async function lancerPreparationHeidiBatchAmont() {
            const list = getDayPrepQueue();
            const toPrep = list.filter(it => it && it.heidiStatus !== 'ready');
            if (toPrep.length === 0) {
                showToast('✅ Toutes les sessions Heidi sont déjà préparées !', 'success');
                return;
            }
            const runTopo = !!document.getElementById('chk-prep-auto-topo')?.checked;
            const delayPerSession = runTopo ? 24000 : 7500;
            showToast(`🎙️ Préparation séquentielle de ${toPrep.length} session(s) dans Heidi...`, 'info');

            for (let i = 0; i < toPrep.length; i++) {
                preparerSessionHeidiUnitaireAmont(toPrep[i].id);
                if (i < toPrep.length - 1) {
                    await new Promise(r => setTimeout(r, delayPerSession));
                }
            }
        }

        function rendreListePrepaAmontModal() {
            const container = document.getElementById('prep-amont-list-container');
            if (!container) return;
            const list = getDayPrepQueue();

            if (list.length === 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 48px 20px; color: var(--text-muted); border: 1px dashed var(--border-color); border-radius: 12px;">
                        <div style="font-size: 36px; margin-bottom: 10px;">☀️</div>
                        <h3 style="margin: 0 0 6px 0; color: var(--text-main);">Aucun patient dans la file de préparation amont</h3>
                        <p style="margin: 0; font-size: 13px;">Cliquez sur <b>"📅 Aspirer l'Agenda ouvert"</b> ou <b>"➕ Ajouter Patients / Tournée"</b> pour préparer vos sessions Heidi à l'avance.</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = list.map((it) => {
                const wedaBadge = it.wedaStatus === 'ready'
                    ? `<span style="background:rgba(16,185,129,0.16);color:#10b981;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;">✅ Contexte WEDA prêt (${(it.wedaContext || '').length} car.)</span>`
                    : (it.wedaStatus === 'loading'
                        ? `<span style="background:rgba(56,189,248,0.16);color:#38bdf8;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;">🔄 Extraction WEDA...</span>`
                        : (it.wedaStatus === 'error'
                            ? `<span style="background:rgba(239,68,68,0.16);color:#f87171;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;">⚠️ ${escapeHtml(it.wedaError || 'Erreur WEDA')}</span>`
                            : `<span style="background:rgba(255,255,255,0.06);color:var(--text-muted);padding:3px 8px;border-radius:6px;font-size:11.5px;">⏳ Contexte WEDA à extraire</span>`));

                const heidiBadge = it.heidiStatus === 'ready'
                    ? `<span style="background:rgba(16,185,129,0.16);color:#10b981;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;">🎙️ Session Heidi prête</span>`
                    : (it.heidiStatus === 'loading'
                        ? `<span style="background:rgba(245,158,11,0.18);color:#fbbf24;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:700;">🔄 Préparation Heidi...</span>`
                        : `<span style="background:rgba(255,255,255,0.06);color:var(--text-muted);padding:3px 8px;border-radius:6px;font-size:11.5px;">⏳ Heidi non créé</span>`);

                return `
                    <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                        <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 240px;">
                            <div style="background: rgba(2,132,199,0.2); color: #38bdf8; font-weight: 800; font-size: 13px; padding: 6px 10px; border-radius: 8px; min-width: 58px; text-align: center;">
                                ${escapeHtml(it.heure || '--:--')}
                            </div>
                            <div>
                                <div style="font-weight: 700; font-size: 14.5px; color: var(--text-main);">
                                    ${escapeHtml(it.identite)}
                                    ${it.ddn ? `<span style="font-size: 12px; color: var(--text-muted); font-weight: 500;"> (né(e) le ${escapeHtml(it.ddn)})</span>` : ''}
                                </div>
                                <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
                                    🎯 ${escapeHtml(it.motif || 'Consultation')} • Source : ${escapeHtml(it.source || 'Agenda')}
                                </div>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            ${wedaBadge}
                            ${heidiBadge}
                            <button type="button" class="btn btn-secondary" style="padding: 6px 10px; font-size: 12px;" data-inline-click="extraireContexteWedaUnitaireAmont('${it.id}')" title="Extraire le contexte WEDA de ce patient">
                                📂 WEDA
                            </button>
                            <button type="button" class="btn btn-prep-amont" style="padding: 6px 12px; font-size: 12px;" data-inline-click="preparerSessionHeidiUnitaireAmont('${it.id}')" title="Créer la session Heidi avec contexte WEDA pour ce patient">
                                🎙️ Préparer Heidi
                            </button>
                            <button type="button" class="btn-card-action" data-inline-click="supprimerItemPrepaAmont('${it.id}')" title="Retirer de la liste">
                                🗑️
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // =====================================================================
        // 4. DÉLÉGATEUR D'ÉVÉNEMENTS CSP-SAFE (ZÉRO EVAL, 100% MANIFEST V3)
        // =====================================================================

        function parseQuotedArg(expr) {
            const m = expr.match(/['"]([^'"]*)['"]/);
            return m ? m[1] : '';
        }

        function executeInlineExpression(expr, targetEl, event) {
            if (!expr) return;
            const parts = expr.split(';').map(s => s.trim()).filter(Boolean);
            for (const part of parts) {
                if (part === 'event.stopPropagation()') {
                    if (event) event.stopPropagation();
                    continue;
                }
                if (part === 'event.preventDefault()') {
                    if (event) event.preventDefault();
                    continue;
                }
                if (part.startsWith('toggleTheme(')) { toggleTheme(); }
                else if (part.startsWith('importerManuellement(')) { importerManuellement(); }
                else if (part.startsWith('toggleDeleteMenu(')) { toggleDeleteMenu(event); }
                else if (part.startsWith('supprimerSelection(')) { supprimerSelection(); }
                else if (part.startsWith('supprimerTout(')) { supprimerTout(); }
                else if (part.startsWith('viderRanges(')) { viderRanges(); }
                else if (part.startsWith('relancerToutesErreurs(')) { relancerToutesErreurs(); }
                else if (part.startsWith('copierDebriefingPraticien(')) { copierDebriefingPraticien(part.includes('true')); }
                else if (part.startsWith('lancerRangementWeda(')) { lancerRangementWeda(); }
                else if (part.startsWith('filtrerListe(')) { filtrerListe(); }
                else if (part.startsWith('clearSearch(')) { clearSearch(); }
                else if (part.startsWith('setFiltre(')) {
                    const f = parseQuotedArg(part);
                    setFiltre(f, targetEl);
                }
                else if (part.startsWith('setFiltreStatut(')) {
                    const s = parseQuotedArg(part);
                    setFiltreStatut(s, targetEl);
                }
                else if (part.startsWith('changerTriDate(')) {
                    changerTriDate(targetEl.value);
                }
                else if (part.startsWith('selectionnerNonRanges(')) {
                    selectionnerNonRanges();
                }
                else if (part.startsWith('switchCockpitZone(')) {
                    switchCockpitZone(parseQuotedArg(part));
                }
                else if (part.startsWith('changerFiltrePraticien(')) {
                    changerFiltrePraticien(targetEl.value);
                }
                else if (part.startsWith('toggleSelectAllVisible(')) {
                    toggleSelectAllVisible(targetEl.checked);
                }
                else if (part.startsWith('toggleItemSelection(')) {
                    const id = parseQuotedArg(part);
                    toggleItemSelection(id, targetEl.checked);
                }
                else if (part.startsWith('relancerItem(')) {
                    relancerItem(parseQuotedArg(part));
                }
                else if (part.startsWith('copierTexte(')) {
                    copierTexte(parseQuotedArg(part), targetEl);
                }
                else if (part.startsWith('supprimerItem(')) {
                    supprimerItem(parseQuotedArg(part));
                }
                else if (part.startsWith('toggleEditMode(')) {
                    toggleEditMode(parseQuotedArg(part));
                }
                else if (part.startsWith('rangerItemSeul(')) {
                    rangerItemSeul(parseQuotedArg(part));
                }
                else if (part.startsWith('integrerAtcdCourrierSeul(')) {
                    integrerAtcdCourrierSeul(parseQuotedArg(part));
                }
                else if (part.startsWith('sauvegarderIdentiteDetail(')) {
                    sauvegarderIdentiteDetail(parseQuotedArg(part));
                }
                else if (part.startsWith('sauvegarderTexteDetail(')) {
                    sauvegarderTexteDetail(parseQuotedArg(part));
                }
                else if (part.startsWith('basculerModeTexteBrut(')) {
                    basculerModeTexteBrut(parseQuotedArg(part));
                }
                else if (part.startsWith('executerCommandeEditeur(')) {
                    const args = [...part.matchAll(/['"]([^'"]*)['"]/g)].map(m => m[1]);
                    executerCommandeEditeur(args[0], args[1] || null);
                }
                else if (part.startsWith('ouvrirModalePrepaAmont')) { ouvrirModalePrepaAmont(); }
                else if (part.startsWith('fermerModalePrepaAmont')) { fermerModalePrepaAmont(); }
                else if (part.startsWith('aspirerAgendaPourPrepaAmont')) { aspirerAgendaPourPrepaAmont(); }
                else if (part.startsWith('basculerZoneAjoutManuelPrepa')) { basculerZoneAjoutManuelPrepa(); }
                else if (part.startsWith('validerAjoutManuelPrepa')) { validerAjoutManuelPrepa(); }
                else if (part.startsWith('viderListePrepaAmont')) { viderListePrepaAmont(); }
                else if (part.startsWith('supprimerItemPrepaAmont(')) { supprimerItemPrepaAmont(parseQuotedArg(part)); }
                else if (part.startsWith('extraireContexteWedaUnitaireAmont(')) { extraireContexteWedaUnitaireAmont(parseQuotedArg(part)); }
                else if (part.startsWith('lancerExtractionWedaBatchAmont')) { lancerExtractionWedaBatchAmont(); }
                else if (part.startsWith('preparerSessionHeidiUnitaireAmont(')) { preparerSessionHeidiUnitaireAmont(parseQuotedArg(part)); }
                else if (part.startsWith('lancerPreparationHeidiBatchAmont')) { lancerPreparationHeidiBatchAmont(); }
                else if (part.startsWith('ouvrirSyntheseConcertations')) { ouvrirSyntheseConcertations(); }
                else if (part.startsWith('envoyerConcertationIdomed(')) { envoyerConcertationIdomed(parseQuotedArg(part)); }
                else if (part.startsWith('envoyerConcertationCaresquadRdv(')) { envoyerConcertationCaresquadRdv(parseQuotedArg(part)); }
                else if (part.startsWith('envoyerConcertationCaresquadSms(')) { envoyerConcertationCaresquadSms(parseQuotedArg(part)); }
                else if (part.startsWith('ouvrirPatientMadeformed(')) { ouvrirPatientMadeformed(parseQuotedArg(part)); }
                else if (part.startsWith('ouvrirPatientWedaDirect(')) { ouvrirPatientWedaDirect(parseQuotedArg(part)); }
                else if (part.startsWith('preparerPatientDansHeidiDirect(')) { preparerPatientDansHeidiDirect(parseQuotedArg(part)); }
            }
        }

        document.addEventListener('click', (e) => {
            if (e.target && e.target.closest && e.target.closest('.cockpit-praticien-select')) {
                e.stopPropagation();
                return;
            }
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn) {
                executeInlineExpression(actionBtn.getAttribute('data-action'), actionBtn, e);
                return;
            }
            const inlineEl = e.target.closest('[data-inline-click]');
            if (inlineEl) {
                executeInlineExpression(inlineEl.getAttribute('data-inline-click'), inlineEl, e);
            }
        });

        document.addEventListener('change', (e) => {
            const pratSel = e.target && e.target.matches && e.target.matches('.cockpit-praticien-select') ? e.target : null;
            if (pratSel) {
                const newPrat = resoudreNouveauPraticienSelect(pratSel);
                if (!newPrat) return;
                const zone = pratSel.getAttribute('data-zone') || 'main';
                const id = pratSel.getAttribute('data-id') || '';
                if (zone === 'main') {
                    changerPraticienQueueItem(id, newPrat);
                } else if (typeof window.__cockpitZonePraticienChange === 'function') {
                    window.__cockpitZonePraticienChange(zone, pratSel, newPrat);
                }
                return;
            }
            const inlineEl = e.target.closest('[data-inline-change]');
            if (inlineEl) {
                executeInlineExpression(inlineEl.getAttribute('data-inline-change'), inlineEl, e);
            }
        });

        document.addEventListener('input', (e) => {
            const inlineEl = e.target.closest('[data-inline-input]');
            if (inlineEl) {
                executeInlineExpression(inlineEl.getAttribute('data-inline-input'), inlineEl, e);
            }
        });

        document.addEventListener('mousedown', (e) => {
            if (e.target && e.target.closest && e.target.closest('.cockpit-praticien-select')) {
                e.stopPropagation();
                return;
            }
            const inlineEl = e.target.closest('[data-inline-mousedown]');
            if (inlineEl) {
                executeInlineExpression(inlineEl.getAttribute('data-inline-mousedown'), inlineEl, e);
            }
        });

        // Ouverture automatique de la vue Prépa Amont si demandé dans l'URL (?view=prep)
        setTimeout(() => {
            actualiserCompteurPrepaAmont();
            const params = new URLSearchParams(location.search);
            if (params.get('view') === 'prep') {
                ouvrirModalePrepaAmont();
            }
        }, 250);

        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
            chrome.runtime.onMessage.addListener((msg) => {
                if (msg && msg.type === 'PONTS_SWITCH_COCKPIT_VIEW' && msg.view === 'prep') {
                    ouvrirModalePrepaAmont();
                }
            });
        }

        // =============================================================
        // 5. ZONES SPÉCIFIQUES (BIO/COURRIERS, OBS PROS, RÉUNION, PREPA DOCS)
        // =============================================================
        (function initCockpitZones() {
            const LS_PROS = 'ponts_pros_observations_v1';
            const LS_REUNION = 'ponts_reunion_prep_v1';
            const LS_COPIED = 'ponts_reunion_copied_v1';
            const LS_DOCS = 'ponts_prepared_docs_v1';
            const LS_HIDDEN = 'ponts_hidden_zone_items_v1';
            const openLocalIds = new Set();
            const openProsIds = new Set();

            function getHiddenMap() {
                try {
                    const p = JSON.parse(localStorage.getItem(LS_HIDDEN) || '{}');
                    return {
                        local: Array.isArray(p.local) ? p.local : [],
                        pros: Array.isArray(p.pros) ? p.pros : []
                    };
                } catch (e) {
                    return { local: [], pros: [] };
                }
            }
            function saveHiddenMap(map) {
                try { localStorage.setItem(LS_HIDDEN, JSON.stringify(map)); } catch (e) {}
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    try { chrome.storage.local.set({ [LS_HIDDEN]: map }); } catch (e) {}
                }
            }
            function isItemHidden(zoneKey, id) {
                if (!id) return false;
                return getHiddenMap()[zoneKey].includes(id);
            }
            function toggleItemHidden(zoneKey, id) {
                if (!id) return;
                const map = getHiddenMap();
                const arr = map[zoneKey] || [];
                const idx = arr.indexOf(id);
                if (idx >= 0) arr.splice(idx, 1);
                else arr.push(id);
                map[zoneKey] = arr;
                saveHiddenMap(map);
            }
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                try {
                    chrome.storage.local.get([LS_HIDDEN]).then(st => {
                        if (st && st[LS_HIDDEN]) localStorage.setItem(LS_HIDDEN, JSON.stringify(st[LS_HIDDEN]));
                    }).catch(() => {});
                } catch (e) {}
            }

            function esc(s) {
                return String(s || '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
            }

            async function fetchHub(path, options) {
                const bases = location.protocol === 'chrome-extension:' ? ['http://localhost:8000', 'http://127.0.0.1:8000'] : [''];
                for (const b of bases) {
                    try {
                        const res = await fetch(b + path, options);
                        if (res && res.ok) return await res.json();
                    } catch (e) {}
                }
                return null;
            }

            function buildReunionWedaUrl(pat, ddn, id) {
                const jobId = 'reunion_' + encodeURIComponent(id || Date.now());
                const p = encodeURIComponent(String(pat || '').trim());
                const d = ddn ? `&ddn=${encodeURIComponent(String(ddn).trim())}` : '';
                return `https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#weda_idomed_job=${jobId}&pat=${p}${d}`;
            }

            function isSameDayTs(ts) {
                if (!ts) return false;
                const d = new Date(ts);
                const now = new Date();
                return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
            }

            // --- NAVIGATION ZONES ---
            window.switchCockpitZone = function(zoneName) {
                const z = zoneName || 'main';
                document.querySelectorAll('.zone-tab-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-zone') === z));
                const layoutEl = document.querySelector('.layout');
                if (layoutEl) layoutEl.style.display = (z === 'main') ? '' : 'none';
                document.querySelectorAll('.cockpit-zone-panel').forEach(p => {
                    p.classList.toggle('active', p.id === 'zone-panel-' + z);
                });
                if (z === 'local-imports') renderLocalImports();
                if (z === 'pros-obs') loadProsObs();
                if (z === 'reunion-prep') loadReunionPrep();
                if (z === 'prepared-docs') loadPreparedDocs();
            };

            document.querySelectorAll('#cockpit-zones-nav .zone-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => window.switchCockpitZone(btn.getAttribute('data-zone')));
            });

            // --- ZONE 1 : BIO, COURRIERS & CR RÉUNIONS (LOCAL) ---
            const localMultiDay = createMultiDayController({
                barId: 'local-multiday-bar',
                dateInputId: 'filter-local-date',
                periodSelectId: 'filter-local-period',
                compact: false,
                maxDays: 12,
                onChange: () => renderLocalImports()
            });

            function getFilteredLocalImports(skipDate = false) {
                const typeF = document.getElementById('filter-local-import-type')?.value || 'ALL';
                const statusF = document.getElementById('filter-local-import-status')?.value || 'ALL';
                const hiddenF = document.getElementById('filter-local-hidden')?.value || 'ACTIVE';
                const periodF = document.getElementById('filter-local-period')?.value || 'ALL';
                const dateF = localMultiDay.getFilter();
                const sortF = document.getElementById('filter-local-sort')?.value || 'desc';
                const q = (document.getElementById('filter-local-import-search')?.value || '').toLowerCase().trim();
                const allItems = Array.isArray(queue) ? queue : [];
                let hiddenCount = 0;
                const baseItems = allItems.filter(it => {
                    const src = String(it.source || '').toLowerCase();
                    const tags = Array.isArray(it.tags) ? it.tags.map(t => String(t).toLowerCase()) : [];
                    const isBio = src.includes('bio') || tags.includes('bio');
                    const isCourrier = src.includes('courrier') || tags.includes('courrier');
                    const isReunion = src.includes('reunion') || src.includes('réunion') || tags.includes('reunion');
                    if (!isBio && !isCourrier && !isReunion) return false;
                    if (!skipDate && !matchDateFilter(it.createdAt, periodF, dateF)) return false;
                    if (!skipDate && isItemHidden('local', it.id)) hiddenCount++;
                    if (typeF === 'BIO' && !isBio) return false;
                    if (typeF === 'COURRIER' && !isCourrier) return false;
                    if (typeF === 'REUNION' && !isReunion) return false;

                    const st = String(it.status || '').toLowerCase();
                    const isDone = st === 'termine' || st === 'done';
                    const isErr = st === 'erreur' || st === 'error';
                    if (statusF === 'pending' && (isDone || isErr)) return false;
                    if (statusF === 'done' && !isDone) return false;
                    if (statusF === 'error' && !isErr) return false;

                    if (q) {
                        const hay = `${it.patientIdentite || ''} ${it.texte || ''} ${it.source || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                });

                if (!skipDate) {
                    const hiddenOpt = document.querySelector('#filter-local-hidden option[value="HIDDEN"]');
                    if (hiddenOpt) hiddenOpt.textContent = `🙈 Cachés (${hiddenCount})`;
                }

                return baseItems.filter(it => {
                    const hid = isItemHidden('local', it.id);
                    if (hiddenF === 'ACTIVE' && hid) return false;
                    if (hiddenF === 'HIDDEN' && !hid) return false;
                    return true;
                }).sort((a, b) => sortF === 'asc' ? ((a.createdAt || 0) - (b.createdAt || 0)) : ((b.createdAt || 0) - (a.createdAt || 0)));
            }

            const zoneDeselected = {
                'local-imports': new Set(),
                'pros-obs': new Set(),
                'reunion-prep': new Set(),
                'prepared-docs': new Set()
            };
            function isZoneItemSelected(zone, id) { return !zoneDeselected[zone]?.has(String(id)); }
            function bindZoneCheckboxes(container, zone) {
                if (!container) return;
                container.querySelectorAll('.zone-item-cb').forEach(cb => {
                    cb.addEventListener('change', () => {
                        const id = String(cb.dataset.id || '');
                        if (cb.checked) zoneDeselected[zone].delete(id);
                        else zoneDeselected[zone].add(id);
                    });
                });
            }

            function renderLocalImports() {
                localMultiDay.render(buildDayCountsFromItems(getFilteredLocalImports(true), it => it.createdAt, 12));
                const items = getFilteredLocalImports(false);
                const box = document.getElementById('list-local-imports');
                const toggleAllBtn = document.getElementById('btn-local-toggle-all-ctx');
                if (toggleAllBtn) {
                    const anyClosed = items.some(it => !openLocalIds.has(it.id));
                    toggleAllBtn.textContent = anyClosed ? '👁️ Tout déplier' : '🔼 Tout replier';
                }
                if (!box) return;
                if (!items.length) {
                    box.innerHTML = '<div style="opacity:0.65;padding:14px;">Aucun import Bio, Courrier ou CR Réunion pour ce filtre.</div>';
                    return;
                }
                box.innerHTML = items.map(it => {
                    const pat = String(it.patientIdentite || [it.patientNom, it.patientPrenom].filter(Boolean).join(' ') || 'Patient').trim();
                    const txt = String(it.texte || '').trim();
                    const st = String(it.status || '').toLowerCase();
                    const isDone = st === 'termine' || st === 'done';
                    const isErr = st === 'erreur' || st === 'error';
                    const stBadge = isDone ? '✅ Rangé' : (isErr ? '❌ Erreur' : '⏳ En attente');
                    const curPrat = normaliserPraticien(it.praticien || extrairePraticienDepuisTexte(txt) || 'Dr [NOM] Hadrien');
                    const wedaUrl = buildReunionWedaUrl(pat, it.patientDdn, it.id);
                    const isOpen = openLocalIds.has(it.id);
                    const isHid = isItemHidden('local', it.id);
                    return `
                        <div class="zone-item-row ${isHid ? 'is-vu' : ''}">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                    <input type="checkbox" class="zone-item-cb" data-zone="local-imports" data-id="${esc(it.id)}" ${isZoneItemSelected('local-imports', it.id) ? 'checked' : ''} style="cursor:pointer;transform:scale(1.15);">
                                    <b>${esc(pat)}</b>
                                    <span style="opacity:0.75;font-size:12px;">(${esc(it.source || 'Import')})</span>
                                    <select class="cockpit-praticien-select" data-zone="local-imports" data-id="${esc(it.id)}" data-prev="${esc(curPrat)}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(curPrat)}</select>
                                    <span style="font-size:11.5px;">${stBadge}</span>
                                </div>
                                <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                                    <small style="opacity:0.65;">${it.createdAt ? new Date(it.createdAt).toLocaleString('fr-FR') : ''}</small>
                                    <button type="button" class="btn btn-secondary btn-local-toggle-ctx" data-id="${esc(it.id)}" style="padding:3px 8px;font-size:11.5px;">${isOpen ? '🔼 Masquer' : '👁️ Voir'} (${txt.length})</button>
                                    <button type="button" class="btn btn-secondary btn-local-toggle-hide" data-id="${esc(it.id)}" style="padding:3px 8px;font-size:11.5px;">${isHid ? '↩️ Réafficher' : '🙈 Cacher'}</button>
                                    <button type="button" class="btn btn-secondary btn-local-open-main" data-id="${esc(it.id)}" style="padding:3px 8px;font-size:11.5px;">📂 File</button>
                                    <button type="button" class="btn btn-secondary btn-local-copy" data-id="${esc(it.id)}" style="padding:3px 8px;font-size:11.5px;">📋</button>
                                    <a href="${esc(wedaUrl)}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:3px 8px;font-size:11.5px;text-decoration:none;">🏥 WEDA</a>
                                </div>
                            </div>
                            <div class="reunion-context-box ${isOpen ? 'open' : ''}">${esc(txt)}</div>
                        </div>
                    `;
                }).join('');

                bindZoneCheckboxes(box, 'local-imports');
                box.querySelectorAll('.btn-local-toggle-ctx').forEach(b => {
                    b.addEventListener('click', () => {
                        const id = b.getAttribute('data-id');
                        if (openLocalIds.has(id)) openLocalIds.delete(id);
                        else openLocalIds.add(id);
                        renderLocalImports();
                    });
                });
                box.querySelectorAll('.btn-local-toggle-hide').forEach(b => {
                    b.addEventListener('click', () => {
                        toggleItemHidden('local', b.getAttribute('data-id'));
                        renderLocalImports();
                    });
                });
                box.querySelectorAll('.btn-local-open-main').forEach(b => {
                    b.addEventListener('click', () => {
                        const id = b.getAttribute('data-id');
                        window.switchCockpitZone('main');
                        if (typeof selectionnerPatient === 'function') selectionnerPatient(id);
                    });
                });
                box.querySelectorAll('.btn-local-copy').forEach(b => {
                    b.addEventListener('click', async () => {
                        const it = (queue || []).find(x => x.id === b.getAttribute('data-id'));
                        if (!it) return;
                        await navigator.clipboard.writeText(`${it.patientIdentite || ''}\n\n${it.texte || ''}`);
                        showToast('📋 Texte copié !', 'success');
                    });
                });
            }
            document.getElementById('filter-local-import-type')?.addEventListener('change', renderLocalImports);
            document.getElementById('filter-local-import-status')?.addEventListener('change', renderLocalImports);
            document.getElementById('filter-local-hidden')?.addEventListener('change', renderLocalImports);
            document.getElementById('filter-local-sort')?.addEventListener('change', renderLocalImports);
            document.getElementById('filter-local-import-search')?.addEventListener('input', renderLocalImports);
            document.getElementById('btn-local-toggle-all-ctx')?.addEventListener('click', () => {
                const items = getFilteredLocalImports();
                const anyClosed = items.some(it => !openLocalIds.has(it.id));
                items.forEach(it => { if (anyClosed) openLocalIds.add(it.id); else openLocalIds.delete(it.id); });
                renderLocalImports();
            });
            document.getElementById('btn-local-toggle-sel')?.addEventListener('click', () => {
                const items = getFilteredLocalImports();
                const allSel = items.length > 0 && items.every(it => isZoneItemSelected('local-imports', it.id));
                items.forEach(it => {
                    if (allSel) zoneDeselected['local-imports'].add(String(it.id));
                    else zoneDeselected['local-imports'].delete(String(it.id));
                });
                renderLocalImports();
            });
            document.getElementById('btn-local-copy-selected')?.addEventListener('click', async () => {
                const items = getFilteredLocalImports().filter(it => isZoneItemSelected('local-imports', it.id));
                if (!items.length) { showToast('Aucun élément coché à copier.', 'info'); return; }
                const txt = items.map(it => {
                    const pat = String(it.patientIdentite || [it.patientNom, it.patientPrenom].filter(Boolean).join(' ') || 'Patient').trim();
                    return `### ${pat} (${it.source || 'Import'})\n${String(it.texte || '').trim()}`;
                }).join('\n\n---\n\n');
                await navigator.clipboard.writeText(txt);
                showToast(`✅ ${items.length} élément(s) copié(s) !`, 'success');
            });
            document.getElementById('btn-refresh-local-imports')?.addEventListener('click', () => { chargerDonneesReseau(true); renderLocalImports(); });

            // --- ZONE 2 : OBSERVATIONS TOUS PROS (OUTIL UNIQUE DÉBRIEFING ÉQUIPE HEIDI) ---
            let prosCache = [];
            async function loadProsObs() {
                const modeEl = document.getElementById('pros-storage-mode');
                const net = await fetchHub('/api/pros-observations?t=' + Date.now(), { cache: 'no-store' });
                if (net && Array.isArray(net.items)) {
                    prosCache = net.items.slice();
                    try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                    if (modeEl) modeEl.textContent = '(🟢 Réseau Brice)';
                } else {
                    try { prosCache = JSON.parse(localStorage.getItem(LS_PROS) || '[]'); } catch (e) { prosCache = []; }
                    if (modeEl) modeEl.textContent = '(💾 Repli local)';
                }

                // Absorber toutes les observations issues de Heidi (Flash + consultations Heidi de queue)
                if (Array.isArray(queue)) {
                    const seenIds = new Set(prosCache.map(i => i && i.id).filter(Boolean));
                    const isHeidiOrFlash = it => estItemDebriefSoir(it) || (it.source || '').toLowerCase().includes('heidi') || (it.type || '').toLowerCase() === 'heidi';
                    queue.filter(isHeidiOrFlash).forEach(it => {
                        const text = String(it.texte || it.contenu || it.text || it.resume || it.note || '').trim();
                        if (!text) return;
                        const id = it.id || ('heidi_' + (it.createdAt || Date.now()));
                        if (!seenIds.has(id)) {
                            seenIds.add(id);
                            prosCache.push({
                                id,
                                author: normaliserPraticien(it.praticien || extrairePraticienDepuisTexte(text) || it.author || 'Dr [NOM] Hadrien'),
                                patient: String(it.patientIdentite || [it.patientNom, it.patientPrenom].filter(Boolean).join(' ') || it.patient || 'Patient').trim(),
                                patientDdn: it.patientDdn || '',
                                text,
                                source: it.source || 'Heidi',
                                debriefOnly: !!it.debriefOnly,
                                createdAt: it.createdAt || it.timestamp || Date.now()
                            });
                        }
                    });
                }

                prosCache = prosCache
                    .filter(i => i && String(i.text || '').trim().length > 0)
                    .map(i => ({ ...i, author: normaliserPraticien(i.author) }))
                    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

                const zPros = document.getElementById('zone-count-pros');
                if (zPros) zPros.textContent = prosCache.length;

                refreshFilterProsAuthor();
                renderProsObs();
            }

            function refreshFilterProsAuthor() {
                const canonical = ['Dr [NOM] Hadrien', 'Dr HENRY Eva', 'JURDIC Coline', 'Ines DEHBI', 'Ombeline RAGUET', 'Lou SILVENTE', 'Docteur Junior', 'DOS REIS Davide'];
                const others = Array.from(new Set(prosCache.map(i => i.author).filter(a => a && a !== 'Pro' && !canonical.includes(a)))).sort();
                const allAuthors = [...canonical, ...others];
                window.__cockpitZonesPraticiens = allAuthors;
                const sel = document.getElementById('filter-pros-author');
                if (sel) {
                    const cur = sel.value;
                    sel.innerHTML = '<option value="ALL">Tous les pros</option>' + allAuthors.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('');
                    if (allAuthors.includes(cur)) sel.value = cur;
                }
            }

            const prosMultiDay = createMultiDayController({
                barId: 'pros-multiday-bar',
                dateInputId: 'filter-pros-date',
                periodSelectId: 'filter-pros-period',
                compact: false,
                maxDays: 14,
                onChange: () => renderProsObs()
            });

            let prosViewMode = 'table';
            let prosRoleFilter = 'ALL';
            let prosComplexOnly = false;
            let prosWeekOffset = 0;
            let prosWeekModeActive = false;

            function getWeekRangeFromOffset(offset) {
                const now = new Date();
                const day = now.getDay();
                const diffToMon = (day === 0 ? -6 : 1 - day);
                const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon + (offset * 7));
                start.setHours(0, 0, 0, 0);
                const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
                end.setHours(23, 59, 59, 999);
                return { start, end };
            }

            function getRolePraticien(author) {
                const s = String(author || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                if (!s) return 'Titulaires';
                if (/\bipa\b|infirmi[e]?re\s+pratique/.test(s)) return 'IPA';
                if (/docteur\s+junior|\bdj\b/.test(s)) return 'DJ';
                if (/jurdic|dehbi|raguet|silvente|dos\s+reis|interne/.test(s)) return 'Internes';
                if (/fey|henry|titulaire/.test(s)) return 'Titulaires';
                return 'Internes';
            }

            function parserObservationStandardisee(text) {
                const raw = String(text || '').trim();
                const clean = raw.replace(/\r/g, '');
                const mMotif = clean.match(/(?:^|\n)\s*(?:#+\s*|\*{1,2})?(?:MOTIF(?:\s+DE\s+CONSULTATION)?|RAISON)\s*[:\-–]\s*([^\n]+)/i);
                const mSynthese = clean.match(/(?:^|\n)\s*(?:#+\s*|\*{1,2})?(?:SYNTH[ÈE]SE\s*(?:RAPIDE|CLINIQUE)?|HISTOIRE|ANAMN[ÈE]SE|CLINIQUE)\s*[:\-–]\s*([\s\S]*?)(?=(?:\n\s*(?:#+\s*|\*{1,2})?(?:CONDUITE\s*[ÀA]\s*TENIR|CAT|PLAN|D[ÉE]CISION|TRAITEMENT|VIGILANCE)\b)|$)/i);
                const mCat = clean.match(/(?:^|\n)\s*(?:#+\s*|\*{1,2})?(?:CONDUITE\s*[ÀA]\s*TENIR|CAT|PLAN(?:\s+DE\s+PRISE\s+EN\s+CHARGE)?|D[ÉE]CISION(?:S)?)\s*[:\-–]?\s*([\s\S]*?)$/i);

                const firstLine = clean.split('\n').find(l => l.trim().length > 3) || '';
                const motif = (mMotif ? mMotif[1] : firstLine).replace(/[\*_#]/g, '').trim().slice(0, 120);
                const synthese = (mSynthese ? mSynthese[1] : clean.slice(0, 260)).replace(/[\*_#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
                const cat = (mCat ? mCat[1] : '').replace(/[\*_#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);

                const flags = [];
                if (/hospitalis|urgenc|samu|\b15\b|sau\b|r[ée]anim/i.test(clean)) flags.push('Urgence/Hospit');
                if (/complexe|atypique|doute|vigilance|supervision|avis\s+(?:ma[îi]tre|senior|sp[ée])/i.test(clean)) flags.push('Cas complexe/Vigilance');
                if (/\b(?:troponine|d-?dim[èe]re|hba1c\s*[>:]\s*[89]|dfg\s*[<:]\s*4[05]|crp\s*[>:]\s*50|an[ée]mie|hyperkali[ée]m)/i.test(clean)) flags.push('Bio critique');
                if (clean.length > 1300) flags.push('Dossier dense');
                return { motif, synthese, cat, isComplex: flags.length > 0, flags };
            }
            window.__cockpitParserObservationStandardisee = parserObservationStandardisee;

            function getFilteredProsObs(skipDate = false) {
                const authorF = document.getElementById('filter-pros-author')?.value || 'ALL';
                const periodF = document.getElementById('filter-pros-period')?.value || 'TODAY';
                const dateF = prosMultiDay.getFilter();
                const sortF = document.getElementById('filter-pros-sort')?.value || 'desc';
                const hiddenF = document.getElementById('filter-pros-hidden')?.value || 'ACTIVE';
                const q = (document.getElementById('filter-pros-search')?.value || '').toLowerCase().trim();
                const wk = prosWeekModeActive ? getWeekRangeFromOffset(prosWeekOffset) : null;
                let hiddenCount = 0;
                const base = prosCache.filter(i => {
                    if (authorF !== 'ALL' && i.author !== authorF) return false;
                    if (prosRoleFilter !== 'ALL' && getRolePraticien(i.author) !== prosRoleFilter) return false;
                    if (!skipDate) {
                        if (wk) {
                            const ts = Number(i.createdAt || 0);
                            if (ts < wk.start.getTime() || ts > wk.end.getTime()) return false;
                        } else if (!matchDateFilter(i.createdAt, periodF, dateF)) {
                            return false;
                        }
                    }
                    if (prosComplexOnly && !parserObservationStandardisee(i.text).isComplex) return false;
                    if (q) {
                        const hay = `${i.patient || ''} ${i.text || ''} ${i.author || ''} ${i.source || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    if (!skipDate && isItemHidden('pros', i.id)) hiddenCount++;
                    return true;
                });
                if (!skipDate) {
                    const hiddenOpt = document.querySelector('#filter-pros-hidden option[value="HIDDEN"]');
                    if (hiddenOpt) hiddenOpt.textContent = `📦 Archives (${hiddenCount})`;
                    const archCountEl = document.getElementById('pros-archive-count');
                    if (archCountEl) archCountEl.textContent = hiddenCount;
                }
                return base.filter(i => {
                    const hid = isItemHidden('pros', i.id);
                    if (hiddenF === 'ACTIVE' && hid) return false;
                    if (hiddenF === 'HIDDEN' && !hid) return false;
                    return true;
                }).sort((a, b) => sortF === 'asc' ? ((a.createdAt || 0) - (b.createdAt || 0)) : ((b.createdAt || 0) - (a.createdAt || 0)));
            }

            function renderProsObs() {
                const authorF = document.getElementById('filter-pros-author')?.value || 'ALL';
                const hiddenF = document.getElementById('filter-pros-hidden')?.value || 'ACTIVE';
                const wkRange = getWeekRangeFromOffset(prosWeekOffset);
                const wkLabelEl = document.getElementById('pros-week-label');
                if (wkLabelEl) {
                    wkLabelEl.textContent = prosWeekModeActive
                        ? `Semaine du ${wkRange.start.toLocaleDateString('fr-FR')} au ${wkRange.end.toLocaleDateString('fr-FR')}`
                        : 'Filtre période libre';
                }
                const viewModeBtn = document.getElementById('btn-pros-view-mode');
                if (viewModeBtn) {
                    viewModeBtn.textContent = prosViewMode === 'table' ? '📄 Vue cartes' : '📊 Tableau Débrief';
                }

                const prosForDays = prosCache.filter(i => {
                    if (authorF !== 'ALL' && i.author !== authorF) return false;
                    if (prosRoleFilter !== 'ALL' && getRolePraticien(i.author) !== prosRoleFilter) return false;
                    const hid = isItemHidden('pros', i.id);
                    if (hiddenF === 'ACTIVE' && hid) return false;
                    if (hiddenF === 'HIDDEN' && !hid) return false;
                    return true;
                });
                prosMultiDay.render(buildDayCountsFromItems(prosForDays, i => i.createdAt, 14));

                const list = getFilteredProsObs(false);
                const inArchives = hiddenF === 'HIDDEN';
                const btnArchSel = document.getElementById('btn-pros-archive-selected');
                const btnRestSel = document.getElementById('btn-pros-restore-selected');
                const btnOpenArch = document.getElementById('btn-pros-open-archives');
                if (btnArchSel) btnArchSel.style.display = inArchives ? 'none' : '';
                if (btnRestSel) btnRestSel.style.display = inArchives ? '' : 'none';
                if (btnOpenArch) {
                    btnOpenArch.classList.toggle('btn-primary', inArchives);
                    btnOpenArch.classList.toggle('btn-secondary', !inArchives);
                }
                const box = document.getElementById('list-pros-obs');
                const toggleAllBtn = document.getElementById('btn-pros-toggle-all-ctx');
                if (toggleAllBtn) {
                    const anyClosed = list.some(i => !openProsIds.has(i.id));
                    toggleAllBtn.textContent = anyClosed ? '👁️ Tout déplier' : '🔼 Tout replier';
                }
                if (!box) return;
                if (!list.length) {
                    box.innerHTML = inArchives
                        ? '<div style="opacity:0.65;padding:12px;">Aucune observation archivée pour ce filtre.</div>'
                        : '<div style="opacity:0.65;padding:12px;">Aucune observation pour ce filtre (essaie de passer la période sur "Toutes dates" ou la semaine précédente).</div>';
                    return;
                }

                if (prosViewMode === 'table') {
                    const tableSorted = [...list].sort((a, b) => {
                        const ca = parserObservationStandardisee(a.text).isComplex ? 1 : 0;
                        const cb = parserObservationStandardisee(b.text).isComplex ? 1 : 0;
                        if (ca !== cb) return cb - ca;
                        return (b.createdAt || 0) - (a.createdAt || 0);
                    });
                    const rowsHtml = tableSorted.map(i => {
                        const pat = String(i.patient || 'Patient').trim();
                        const curPrat = normaliserPraticien(i.author || 'Dr [NOM] Hadrien');
                        const role = getRolePraticien(curPrat);
                        const parsed = parserObservationStandardisee(i.text);
                        const isOpen = openProsIds.has(i.id);
                        const wedaUrl = buildReunionWedaUrl(pat, i.patientDdn, i.id);
                        return `
                            <tr class="${parsed.isComplex ? 'pros-complex-row' : ''}">
                                <td style="width:42px;text-align:center;">
                                    <input type="checkbox" class="zone-item-cb" data-zone="pros-obs" data-id="${esc(i.id)}" ${isZoneItemSelected('pros-obs', i.id) ? 'checked' : ''} style="cursor:pointer;">
                                </td>
                                <td style="width:105px;white-space:nowrap;">
                                    <div>${i.createdAt ? new Date(i.createdAt).toLocaleDateString('fr-FR') : '—'}</div>
                                    <small style="opacity:0.7;">${i.createdAt ? new Date(i.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}</small>
                                </td>
                                <td style="width:160px;">
                                    <div style="font-weight:700;">${esc(curPrat)}</div>
                                    <small style="opacity:0.75;">${esc(role)}</small>
                                </td>
                                <td style="width:190px;">
                                    <div style="font-weight:700;">${esc(pat)}</div>
                                    ${parsed.isComplex ? `<div style="margin-top:4px;"><span class="pros-complex-badge">🔥 ${esc(parsed.flags.join(' · '))}</span></div>` : ''}
                                </td>
                                <td>
                                    <div style="font-weight:700;margin-bottom:3px;">${esc(parsed.motif || 'Observation')}</div>
                                    <div style="opacity:0.9;font-size:12px;">${esc(parsed.synthese || '')}</div>
                                    ${isOpen ? `<div class="reunion-context-box open" style="margin-top:6px;">${esc(i.text)}</div>` : ''}
                                </td>
                                <td style="width:230px;font-size:12px;">${parsed.cat ? esc(parsed.cat) : '<span style="opacity:0.55;">— Voir texte</span>'}</td>
                                <td style="width:155px;white-space:nowrap;text-align:right;">
                                    <button type="button" class="btn btn-secondary btn-pros-toggle-ctx" data-id="${esc(i.id)}" style="padding:3px 7px;font-size:11px;">${isOpen ? '🔼' : '👁️'}</button>
                                    <button type="button" class="btn btn-secondary btn-pros-copy-one" data-id="${esc(i.id)}" style="padding:3px 7px;font-size:11px;">📋</button>
                                    <a href="${esc(wedaUrl)}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:3px 7px;font-size:11px;text-decoration:none;">🏥</a>
                                </td>
                            </tr>
                        `;
                    }).join('');

                    box.innerHTML = `
                        <div class="pros-debrief-table-wrap">
                            <table class="pros-debrief-table">
                                <thead>
                                    <tr>
                                        <th></th>
                                        <th>Date</th>
                                        <th>Praticien</th>
                                        <th>Patient / Statut</th>
                                        <th>Synthèse rapide</th>
                                        <th>Conduite à tenir / Plan</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>${rowsHtml}</tbody>
                            </table>
                        </div>
                    `;
                } else {
                    box.innerHTML = list.map(i => {
                        const pat = String(i.patient || 'Patient').trim();
                        const curPrat = normaliserPraticien(i.author || 'Dr [NOM] Hadrien');
                        const wedaUrl = buildReunionWedaUrl(pat, i.patientDdn, i.id);
                        const srcBadge = i.debriefOnly ? '🌙 Flash' : (i.source ? esc(i.source) : 'Heidi');
                        const isOpen = openProsIds.has(i.id);
                        const isHid = isItemHidden('pros', i.id);
                        return `
                            <div class="zone-item-row ${isHid ? 'is-vu' : ''}">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                        <input type="checkbox" class="zone-item-cb" data-zone="pros-obs" data-id="${esc(i.id)}" ${isZoneItemSelected('pros-obs', i.id) ? 'checked' : ''} style="cursor:pointer;transform:scale(1.15);">
                                        <b>${esc(pat)}</b>
                                        <select class="cockpit-praticien-select" data-zone="pros-obs" data-id="${esc(i.id)}" data-prev="${esc(curPrat)}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(curPrat)}</select>
                                        <span style="font-size:11px;opacity:0.75;padding:1px 6px;border-radius:6px;background:rgba(56,189,248,0.12);">${srcBadge}</span>
                                    </div>
                                    <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                                        <small style="opacity:0.65;">${i.createdAt ? new Date(i.createdAt).toLocaleString('fr-FR') : ''}</small>
                                        <button type="button" class="btn btn-secondary btn-pros-toggle-ctx" data-id="${esc(i.id)}" style="padding:3px 8px;font-size:11.5px;">${isOpen ? '🔼 Masquer' : '👁️ Voir'} (${String(i.text || '').length})</button>
                                        <button type="button" class="btn btn-secondary btn-pros-toggle-hide" data-id="${esc(i.id)}" style="padding:3px 8px;font-size:11.5px;">${isHid ? '♻️ Restaurer' : '📦 Archiver'}</button>
                                        <button type="button" class="btn btn-secondary btn-pros-copy-one" data-id="${esc(i.id)}" style="padding:3px 8px;font-size:11.5px;">📋</button>
                                        <a href="${esc(wedaUrl)}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:3px 8px;font-size:11.5px;text-decoration:none;">🏥 WEDA</a>
                                    </div>
                                </div>
                                <div class="reunion-context-box ${isOpen ? 'open' : ''}">${esc(i.text)}</div>
                            </div>
                        `;
                    }).join('');
                }

                bindZoneCheckboxes(box, 'pros-obs');
                box.querySelectorAll('.btn-pros-toggle-ctx').forEach(b => {
                    b.addEventListener('click', () => {
                        const id = b.getAttribute('data-id');
                        if (openProsIds.has(id)) openProsIds.delete(id);
                        else openProsIds.add(id);
                        renderProsObs();
                    });
                });
                box.querySelectorAll('.btn-pros-toggle-hide').forEach(b => {
                    b.addEventListener('click', () => {
                        toggleItemHidden('pros', b.getAttribute('data-id'));
                        renderProsObs();
                    });
                });
                box.querySelectorAll('.btn-pros-copy-one').forEach(b => {
                    b.addEventListener('click', async () => {
                        const it = prosCache.find(x => x.id === b.getAttribute('data-id'));
                        if (!it) return;
                        await navigator.clipboard.writeText(`${it.patient} — ${it.author}\n${it.text}`);
                        showToast('📋 Observation copiée !', 'success');
                    });
                });
            }

            document.getElementById('btn-add-pros-obs')?.addEventListener('click', async () => {
                const author = normaliserPraticien(document.getElementById('new-pros-author')?.value.trim() || 'Dr [NOM] Hadrien');
                const patient = document.getElementById('new-pros-patient')?.value.trim() || 'Patient';
                const text = document.getElementById('new-pros-text')?.value.trim();
                if (!text) return;
                const item = { id: 'pro_' + Date.now(), author, patient, text, source: 'Saisie Équipe', createdAt: Date.now() };
                prosCache.unshift(item);
                try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                await fetchHub('/api/pros-observations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'add', item }) });
                document.getElementById('new-pros-text').value = '';
                loadProsObs();
            });
            document.getElementById('filter-pros-author')?.addEventListener('change', renderProsObs);
            document.getElementById('filter-pros-period')?.addEventListener('change', () => {
                prosWeekModeActive = false;
                renderProsObs();
            });
            document.getElementById('filter-pros-sort')?.addEventListener('change', renderProsObs);
            document.getElementById('filter-pros-hidden')?.addEventListener('change', renderProsObs);
            document.getElementById('filter-pros-search')?.addEventListener('input', renderProsObs);
            document.getElementById('btn-pros-view-mode')?.addEventListener('click', () => {
                prosViewMode = (prosViewMode === 'table') ? 'cards' : 'table';
                renderProsObs();
            });
            document.getElementById('chk-pros-complex-only')?.addEventListener('change', (ev) => {
                prosComplexOnly = !!ev.target.checked;
                renderProsObs();
            });
            document.querySelectorAll('#pros-role-pills .pros-role-pill').forEach(btn => {
                btn.addEventListener('click', () => {
                    prosRoleFilter = btn.getAttribute('data-role') || 'ALL';
                    document.querySelectorAll('#pros-role-pills .pros-role-pill').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    renderProsObs();
                });
            });
            document.getElementById('btn-pros-week-prev')?.addEventListener('click', () => {
                prosWeekOffset = prosWeekModeActive ? (prosWeekOffset - 1) : -1;
                prosWeekModeActive = true;
                renderProsObs();
            });
            document.getElementById('btn-pros-week-curr')?.addEventListener('click', () => {
                prosWeekOffset = 0;
                prosWeekModeActive = !prosWeekModeActive;
                renderProsObs();
            });
            document.getElementById('btn-pros-week-next')?.addEventListener('click', () => {
                prosWeekOffset = prosWeekModeActive ? (prosWeekOffset + 1) : 0;
                prosWeekModeActive = true;
                renderProsObs();
            });
            document.getElementById('btn-pros-archive-selected')?.addEventListener('click', () => {
                const list = getFilteredProsObs().filter(i => !isItemHidden('pros', i.id) && isZoneItemSelected('pros-obs', i.id));
                if (!list.length) { showToast('Aucune observation cochée à archiver.', 'info'); return; }
                const map = getHiddenMap();
                const set = new Set(map.pros || []);
                list.forEach(i => set.add(i.id));
                map.pros = Array.from(set);
                saveHiddenMap(map);
                showToast(`📦 ${list.length} observation(s) archivée(s)`, 'success');
                renderProsObs();
            });
            document.getElementById('btn-pros-open-archives')?.addEventListener('click', () => {
                const sel = document.getElementById('filter-pros-hidden');
                if (!sel) return;
                sel.value = sel.value === 'HIDDEN' ? 'ACTIVE' : 'HIDDEN';
                renderProsObs();
            });
            document.getElementById('btn-pros-restore-selected')?.addEventListener('click', () => {
                const list = getFilteredProsObs().filter(i => isItemHidden('pros', i.id) && isZoneItemSelected('pros-obs', i.id));
                if (!list.length) { showToast('Aucune observation cochée à restaurer.', 'info'); return; }
                const restoreSet = new Set(list.map(i => i.id));
                const map = getHiddenMap();
                map.pros = (map.pros || []).filter(id => !restoreSet.has(id));
                saveHiddenMap(map);
                showToast(`♻️ ${list.length} observation(s) restaurée(s)`, 'success');
                renderProsObs();
            });
            document.getElementById('btn-pros-toggle-all-ctx')?.addEventListener('click', () => {
                const list = getFilteredProsObs();
                const anyClosed = list.some(i => !openProsIds.has(i.id));
                list.forEach(i => { if (anyClosed) openProsIds.add(i.id); else openProsIds.delete(i.id); });
                renderProsObs();
            });
            document.getElementById('btn-pros-toggle-sel')?.addEventListener('click', () => {
                const list = getFilteredProsObs();
                const allSel = list.length > 0 && list.every(i => isZoneItemSelected('pros-obs', i.id));
                list.forEach(i => {
                    if (allSel) zoneDeselected['pros-obs'].add(String(i.id));
                    else zoneDeselected['pros-obs'].delete(String(i.id));
                });
                renderProsObs();
            });
            document.getElementById('btn-refresh-pros-obs')?.addEventListener('click', loadProsObs);
            document.getElementById('btn-copy-pros-obs')?.addEventListener('click', async () => {
                const list = getFilteredProsObs().filter(i => isZoneItemSelected('pros-obs', i.id));
                if (!list.length) { showToast('Aucune observation cochée à copier.', 'info'); return; }
                const authorF = document.getElementById('filter-pros-author')?.value || 'ALL';
                const periodSel = document.getElementById('filter-pros-period');
                const periodOptText = periodSel && periodSel.selectedOptions && periodSel.selectedOptions[0]
                    ? periodSel.selectedOptions[0].textContent.trim()
                    : new Date().toLocaleDateString('fr-FR');
                const periodLabel = prosMultiDay.hasSelection() ? prosMultiDay.getLabel() : periodOptText;
                const interneHeader = authorF !== 'ALL' ? `Interne : ${authorF}\n` : '';
                const header = `DÉBRIEFING ÉQUIPE (${authorF === 'ALL' ? 'Tous les pros' : authorF}) — ${periodLabel}\n${interneHeader}Consigne : Synthétise les points cliniques clés, alertes, suivis et actions à prévoir par patient.\n${'='.repeat(60)}\n\n`;
                const body = list.map(i => {
                    const ddnPart = i.patientDdn ? ` (Né(e) le ${i.patientDdn})` : '';
                    const datePart = i.createdAt ? ` (${new Date(i.createdAt).toLocaleDateString('fr-FR')})` : '';
                    return `### ${i.patient || 'Patient'}${ddnPart} — ${i.author || 'Pro'}${datePart}\n${i.text || ''}`;
                }).join('\n\n---\n\n');
                await navigator.clipboard.writeText(header + body);
                showToast(`✅ ${list.length} observation(s) copiée(s) pour débriefing (${periodLabel}) !`, 'success');
            });

            // --- PRÉPARATION PROACTIVE DÉBRIEFING INTERNE (OPTION A : CARESQUAD + WEDA) ---
            const CARESQUAD_PRO_IDS = {
                'Dr [NOM] Hadrien': '4a534c5c-3e5f-4fc2-a0bc-0f168cb6ae62',
                'Ines DEHBI': 'd77ece42-29fc-48e6-888e-ff188e575aec',
                'Ombeline RAGUET': 'cd637389-e341-42fb-93ee-a98081f45255',
                'Docteur Junior': '2f87859c-bd34-497b-853c-3578f6181956',
                'Dr HENRY Eva': '2f87859c-bd34-497b-853c-3578f6181956',
                'Lou SILVENTE': 'e5a283c5-75d1-46e0-9c81-62a1ef255f64',
                'DOS REIS Davide': '59ae01a6-1089-4812-aae9-fb3ecdf90f85',
                'JURDIC Coline': ''
            };
            let debriefAutoRunning = false;
            let debriefAutoAbort = false;

            function setDebriefAutoBanner(visible, textHtml) {
                const banner = document.getElementById('pros-debrief-auto-banner');
                const txt = document.getElementById('pros-debrief-auto-text');
                if (txt && textHtml !== undefined) txt.textContent = textHtml;
                if (banner) banner.style.display = visible ? 'flex' : 'none';
            }

            function identitesCorrespondentDebrief(nameA, nameB) {
                const tokenize = (s) => String(s || '')
                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                    .toUpperCase()
                    .replace(/\b(?:M|MR|MME|MLLE|DR|DOCTEUR|MONSIEUR|MADAME|PATIENT)\b/g, ' ')
                    .replace(/[^A-Z0-9]+/g, ' ')
                    .trim()
                    .split(/\s+/)
                    .filter(t => t.length >= 2);
                const tA = tokenize(nameA);
                const tB = tokenize(nameB);
                if (!tA.length || !tB.length) return false;
                const shorter = tA.length <= tB.length ? tA : tB;
                const longerSet = new Set(tA.length <= tB.length ? tB : tA);
                return shorter.every(t => longerSet.has(t));
            }

            function getSelectedProsDatesFr() {
                const flt = prosMultiDay.getFilter();
                if (flt && typeof flt === 'object') {
                    if (flt.dates instanceof Set && flt.dates.size > 0) {
                        return Array.from(flt.dates).sort().map(formatIsoDateFr);
                    }
                    if (flt.from || flt.to) {
                        const lo = flt.from || flt.to;
                        const hi = flt.to || flt.from;
                        return expandIsoDateRange(lo, hi).map(formatIsoDateFr);
                    }
                }
                const periodVal = document.getElementById('filter-pros-period')?.value || 'TODAY';
                const now = new Date();
                const out = [];
                if (periodVal === 'YESTERDAY') {
                    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
                    out.push(formatIsoDateFr(toLocalIsoDate(dt.getTime())));
                    return out;
                }
                let daysCount = 1;
                if (periodVal === '2D') daysCount = 2;
                else if (periodVal === '3D') daysCount = 3;
                else if (periodVal === '7D' || periodVal === '30D' || periodVal === 'ALL') daysCount = 7;
                for (let i = daysCount - 1; i >= 0; i--) {
                    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
                    out.push(formatIsoDateFr(toLocalIsoDate(dt.getTime())));
                }
                return out;
            }

            function parseDateFrMiddayTs(dateFr) {
                const m = String(dateFr || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
                if (m) {
                    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12, 0, 0, 0);
                    if (!Number.isNaN(d.getTime())) return d.getTime();
                }
                return Date.now();
            }

            async function attendreResultatCareSquadDebriefRdv(jobId, timeoutMs = 75000) {
                const deadline = Date.now() + timeoutMs;
                const resKey = 'ponts_cs_debrief_rdv_res_' + jobId;
                while (Date.now() < deadline && !debriefAutoAbort) {
                    if (hasChromeStorage) {
                        try {
                            const st = await chrome.storage.local.get([resKey]);
                            if (st && st[resKey] && st[resKey].status === 'ready') {
                                return st[resKey];
                            }
                        } catch (e) {}
                    }
                    try {
                        const hubRes = await fetchHub('/api/debrief-rdv-jobs?jobId=' + encodeURIComponent(jobId) + '&t=' + Date.now(), { cache: 'no-store' });
                        if (hubRes && hubRes.job && hubRes.job.status === 'ready') {
                            return hubRes.job;
                        }
                    } catch (e) {}
                    await new Promise(r => setTimeout(r, 1500));
                }
                return null;
            }

            async function extraireContexteWedaPourDebrief(rdv, timeoutMs = 30000) {
                const parts = String(rdv.identite || '').trim().split(/\s+/).filter(Boolean);
                const jobId = 'ctx_debrief_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                const jobKey = CLE_CONTEXT_PREFIX + jobId;
                const jobObj = {
                    jobId,
                    status: 'pending',
                    message: 'Extraction contexte débriefing',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    patientIdentite: rdv.identite || '',
                    patientNom: rdv.nom || parts[0] || '',
                    patientPrenom: rdv.prenom || parts.slice(1).join(' ') || '',
                    patientDdn: rdv.ddn || '',
                    wedaUrl: 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx',
                    suiteClicks: 0
                };
                try { localStorage.setItem(jobKey, JSON.stringify(jobObj)); } catch (e) {}
                if (hasChromeStorage) {
                    try { await chrome.storage.local.set({ [jobKey]: jobObj }); } catch (e) {}
                }
                const workerUrl = 'https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#AUTO_HH_WEDA_WORKER=' + encodeURIComponent(jobId);
                if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
                    chrome.tabs.create({ url: workerUrl, active: false });
                } else {
                    window.open(workerUrl, '_blank');
                }

                const deadline = Date.now() + timeoutMs;
                while (Date.now() < deadline && !debriefAutoAbort) {
                    let cur = null;
                    if (hasChromeStorage) {
                        try {
                            const st = await chrome.storage.local.get([jobKey]);
                            if (st && st[jobKey]) cur = st[jobKey];
                        } catch (e) {}
                    }
                    if (!cur) {
                        try {
                            const raw = localStorage.getItem(jobKey);
                            if (raw) cur = JSON.parse(raw);
                        } catch (e) {}
                    }
                    if (cur && (cur.status === 'context_ready' || cur.status === 'homonym' || cur.status === 'error' || cur.status === 'cancelled')) {
                        return cur;
                    }
                    await new Promise(r => setTimeout(r, 900));
                }
                return debriefAutoAbort ? { status: 'cancelled' } : { status: 'timeout' };
            }

            async function lancerPrepDebriefInterneAuto() {
                if (debriefAutoRunning) {
                    showToast('⏳ Une préparation proactive est déjà en cours.', 'info');
                    return;
                }
                const authorSel = document.getElementById('filter-pros-author');
                const selectedPro = authorSel?.value || 'ALL';
                if (selectedPro === 'ALL') {
                    showToast('⚠️ Sélectionnez d’abord un interne précis (1 interne à la fois pour éviter toute troncature IA).', 'warning');
                    if (authorSel) authorSel.focus();
                    return;
                }

                const datesFr = getSelectedProsDatesFr();
                const proId = CARESQUAD_PRO_IDS[selectedPro] || '';
                const btn = document.getElementById('btn-pros-fetch-cs-weda');

                debriefAutoRunning = true;
                debriefAutoAbort = false;
                if (btn) btn.disabled = true;
                setDebriefAutoBanner(true, `🤖 Interrogation de l'automate CareSquad pour ${selectedPro} (${datesFr.join(', ')})...`);

                try {
                    const csJobId = 'debrief_rdv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                    if (hasChromeStorage) {
                        try {
                            await chrome.storage.local.set({
                                ['ponts_cs_debrief_rdv_req_' + csJobId]: { jobId: csJobId, pro: selectedPro, proId, dates: datesFr, createdAt: Date.now() }
                            });
                        } catch (e) {}
                    }
                    const csUrl = `https://app.caresquad.fr/chat#cs_debrief_rdv_job=${encodeURIComponent(csJobId)}&pro=${encodeURIComponent(selectedPro)}&proId=${encodeURIComponent(proId)}&dates=${encodeURIComponent(datesFr.join(','))}&cs_debrief_worker=1`;
                    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
                        chrome.tabs.create({ url: csUrl, active: false });
                    } else {
                        window.open(csUrl, '_blank');
                    }

                    const csRes = await attendreResultatCareSquadDebriefRdv(csJobId, 75000);
                    if (debriefAutoAbort) {
                        setDebriefAutoBanner(true, '🛑 Préparation interrompue par l’utilisateur.');
                        return;
                    }
                    if (!csRes || !Array.isArray(csRes.patients)) {
                        setDebriefAutoBanner(true, `⚠️ Délai dépassé pour la réponse CareSquad (${selectedPro}). Vérifiez que l'onglet CareSquad Chat est bien connecté.`);
                        showToast('⚠️ Aucune réponse reçue de CareSquad dans le délai imparti.', 'warning');
                        return;
                    }

                    const rdvs = csRes.patients;
                    if (rdvs.length === 0) {
                        setDebriefAutoBanner(true, `ℹ️ Aucun patient trouvé dans CareSquad pour ${selectedPro} sur ${datesFr.join(', ')}.`);
                        showToast(`ℹ️ Aucun RDV trouvé sur CareSquad pour ${selectedPro}.`, 'info');
                        return;
                    }

                    await loadProsObs();
                    const existingCandidates = prosCache.filter(it => {
                        const iso = toLocalIsoDate(it.createdAt);
                        const dFr = iso ? formatIsoDateFr(iso) : '';
                        const dateMatch = !datesFr.length || !dFr || datesFr.includes(dFr);
                        const authMatch = normaliserPraticien(it.author) === normaliserPraticien(selectedPro);
                        return dateMatch && authMatch;
                    });

                    const missingRdvs = rdvs.filter(rdv => !existingCandidates.some(ex => identitesCorrespondentDebrief(ex.patient, rdv.identite)));
                    const alreadyCount = rdvs.length - missingRdvs.length;

                    if (missingRdvs.length === 0) {
                        setDebriefAutoBanner(true, `✅ ${rdvs.length} RDV CareSquad vérifiés : tous les dossiers sont déjà présents dans le partage !`);
                        showToast(`✅ Les ${rdvs.length} dossier(s) sont déjà dans le partage !`, 'success');
                        return;
                    }

                    let addedCount = 0;
                    const homonymsList = [];
                    const errorsList = [];

                    for (let i = 0; i < missingRdvs.length; i++) {
                        if (debriefAutoAbort) break;
                        const rdv = missingRdvs[i];
                        setDebriefAutoBanner(true, `📂 Extraction WEDA (${i + 1}/${missingRdvs.length}) pour ${rdv.identite}${rdv.ddn ? ' (' + rdv.ddn + ')' : ''} — ${alreadyCount} déjà présent(s)...`);

                        const wedaRes = await extraireContexteWedaPourDebrief(rdv, 30000);
                        if (debriefAutoAbort || wedaRes?.status === 'cancelled') break;

                        if (wedaRes && wedaRes.status === 'context_ready' && wedaRes.contexte) {
                            const newItem = {
                                id: 'weda_debrief_' + Date.now() + '_' + i,
                                author: normaliserPraticien(selectedPro),
                                patient: wedaRes.patientIdentite || rdv.identite,
                                patientDdn: wedaRes.patientDdn || rdv.ddn || '',
                                text: `${rdv.heure ? '[' + rdv.heure + '] ' : ''}${rdv.motif ? 'Motif : ' + rdv.motif + '\n\n' : ''}${wedaRes.contexte}`,
                                source: 'WEDA (Complément Débrief)',
                                createdAt: parseDateFrMiddayTs(rdv.dateFr)
                            };
                            prosCache.unshift(newItem);
                            try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                            await fetchHub('/api/pros-observations', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'add', item: newItem })
                            });
                            addedCount++;
                            renderProsObs();
                        } else if (wedaRes && wedaRes.status === 'homonym') {
                            homonymsList.push(rdv.identite);
                        } else {
                            errorsList.push(rdv.identite);
                        }
                    }

                    const summaryParts = [`${rdvs.length} RDV`, `${alreadyCount} déjà dans le partage`, `${addedCount} complété(s) depuis WEDA`];
                    if (homonymsList.length) summaryParts.push(`⚠️ ${homonymsList.length} homonyme(s) à cliquer dans WEDA (${homonymsList.join(', ')})`);
                    if (errorsList.length) summaryParts.push(`❌ ${errorsList.length} non récupéré(s) (${errorsList.join(', ')})`);
                    if (debriefAutoAbort) summaryParts.unshift('🛑 Interrompu');

                    setDebriefAutoBanner(true, summaryParts.join(' | '));
                    showToast(`✅ Préparation débrief ${selectedPro} : +${addedCount} dossier(s) WEDA ajouté(s)`, addedCount > 0 ? 'success' : 'info');
                } finally {
                    debriefAutoRunning = false;
                    if (btn) btn.disabled = false;
                }
            }

            document.getElementById('btn-pros-fetch-cs-weda')?.addEventListener('click', lancerPrepDebriefInterneAuto);
            document.getElementById('btn-pros-debrief-auto-stop')?.addEventListener('click', async () => {
                debriefAutoAbort = true;
                const stopTs = Date.now();
                try { localStorage.setItem('AUTO_HH_EMERGENCY_STOP_TS', String(stopTs)); } catch (e) {}
                if (hasChromeStorage) {
                    try { await chrome.storage.local.set({ AUTO_HH_EMERGENCY_STOP_TS: stopTs }); } catch (e) {}
                }
                setDebriefAutoBanner(true, '🛑 Arrêt demandé — interruption immédiate des extractions WEDA...');
                showToast('🛑 Extraction débriefing interrompue !', 'warning');
            });

            // --- ZONE 3 : PRÉPARATION RÉUNION (DJ / RCP / SASPAS COLINE) ---
            let reunionCache = [];
            const openReunionCtxIds = new Set();
            const LS_REUNION_AUTO_TRASH = 'ponts_reunion_auto_trash_v1';

            function getAutoTrashList() {
                try {
                    const arr = JSON.parse(localStorage.getItem(LS_REUNION_AUTO_TRASH) || '[]');
                    return Array.isArray(arr) ? arr : [];
                } catch (e) { return []; }
            }
            function saveAutoTrashList(arr) {
                try { localStorage.setItem(LS_REUNION_AUTO_TRASH, JSON.stringify(Array.isArray(arr) ? arr : [])); } catch (e) {}
            }
            function updateReunionTrashBadge() {
                const trashCount = reunionCache.filter(i => i.statut === 'corbeille').length + getAutoTrashList().length;
                const badgeEl = document.getElementById('reunion-trash-count');
                if (badgeEl) badgeEl.textContent = trashCount;
            }

            function getCopiedMap() {
                try { return JSON.parse(localStorage.getItem(LS_COPIED) || '{}'); } catch (e) { return {}; }
            }
            function saveCopiedMap(map) {
                try { localStorage.setItem(LS_COPIED, JSON.stringify(map)); } catch (e) {}
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    try { chrome.storage.local.set({ [LS_COPIED]: map }); } catch (e) {}
                }
            }
            function updateCopiedBadges() {
                const map = getCopiedMap();
                ['DJ', 'RCP', 'SASPAS'].forEach(t => {
                    const b = document.getElementById('badge-copied-' + t);
                    if (b) {
                        if (map[t]) {
                            const h = typeof map[t] === 'number' ? new Date(map[t]).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
                            b.textContent = h ? `✅ Déjà copié (${h})` : '✅ Déjà copié';
                            b.style.display = 'inline-block';
                        } else {
                            b.style.display = 'none';
                        }
                    }
                });
            }

            async function postReunionHub(payload) {
                return await fetchHub('/api/reunion', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }

            async function loadReunionPrep() {
                const modeEl = document.getElementById('reunion-storage-mode');
                const net = await fetchHub('/api/reunion?t=' + Date.now(), { cache: 'no-store' });
                if (net && Array.isArray(net.items)) {
                    reunionCache = net.items;
                    try { localStorage.setItem(LS_REUNION, JSON.stringify(reunionCache)); } catch (e) {}
                    if (modeEl) modeEl.textContent = '(🟢 Réseau Brice)';
                } else {
                    try { reunionCache = JSON.parse(localStorage.getItem(LS_REUNION) || '[]'); } catch (e) { reunionCache = []; }
                    if (modeEl) modeEl.textContent = '(💾 Repli local)';
                }
                const zReu = document.getElementById('zone-count-reunion');
                if (zReu) zReu.textContent = reunionCache.filter(i => (i.statut || 'a_voir') !== 'vu' && (i.statut || 'a_voir') !== 'corbeille').length;
                updateReunionTrashBadge();
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    try {
                        const st = await chrome.storage.local.get([LS_COPIED]);
                        if (st && st[LS_COPIED]) localStorage.setItem(LS_COPIED, JSON.stringify(st[LS_COPIED]));
                    } catch (e) {}
                }
                updateCopiedBadges();
                renderAllReunionZones();
            }

            const reunionMultiDay = createMultiDayController({
                barId: 'reunion-multiday-bar',
                dateInputId: 'filter-reunion-date',
                periodSelectId: 'filter-reunion-period',
                compact: false,
                maxDays: 14,
                onChange: () => renderAllReunionZones()
            });

            function getZoneEntries(rtype, skipDate = false) {
                const statusF = document.getElementById('filter-reunion-status')?.value || 'a_voir';
                const periodF = document.getElementById('filter-reunion-period')?.value || 'ALL';
                const dateF = reunionMultiDay.getFilter();
                const sortF = document.getElementById('filter-reunion-sort')?.value || 'desc';
                const q = (document.getElementById('filter-reunion-search')?.value || '').toLowerCase().trim();

                // 1. Dossiers directs issus de /api/reunion
                const apiItems = reunionCache
                    .filter(i => (i.type || 'DJ').toUpperCase() === rtype)
                    .map(i => ({ ...i, _fromApi: true }));

                const autoTrash = getAutoTrashList();
                const autoTrashIds = new Set(autoTrash.map(x => String(x.id)));

                if (statusF === 'corbeille') {
                    const trashedApi = apiItems.filter(i => i.statut === 'corbeille');
                    const trashedAuto = autoTrash
                        .filter(x => (x.type || 'DJ').toUpperCase() === rtype)
                        .map(x => ({ ...x, _fromApi: false, _isAutoTrash: true, statut: 'corbeille' }));
                    return [...trashedApi, ...trashedAuto].filter(item => {
                        if (q) {
                            const hay = `${item.patient_nom || item.patient || ''} ${item.ddn || ''} ${item.auteur || ''} ${item.note_reunion || ''} ${item.contexte_dossier || ''}`.toLowerCase();
                            if (!hay.includes(q)) return false;
                        }
                        return true;
                    }).sort((a, b) => (b.deleted_at || b.created_at || 0) - (a.deleted_at || a.created_at || 0));
                }

                // 2. Enrichissement automatique : DJ <- observations Dr HENRY Eva ; SASPAS <- observations JURDIC Coline
                // Source commune (prosCache sur Brice, tous postes) + file locale (queue)
                const autoObs = [];
                if (rtype === 'DJ' || rtype === 'SASPAS') {
                    const targetAuthor = rtype === 'DJ' ? 'Dr HENRY Eva' : 'JURDIC Coline';
                    const seenNames = new Set(apiItems.filter(x => x.statut !== 'corbeille').map(x => String(x.patient_nom || x.patient || '').toLowerCase().trim()));
                    const pushAutoEntry = (rawId, prat, pat, ddn, texte, ts) => {
                        const autoId = 'auto_' + rtype + '_' + rawId;
                        if (autoTrashIds.has(autoId)) return;
                        if (normaliserPraticien(prat) !== targetAuthor) return;
                        const cleanPat = String(pat || 'Patient').trim();
                        const lowPat = cleanPat.toLowerCase();
                        if (!cleanPat || seenNames.has(lowPat)) return;
                        seenNames.add(lowPat);
                        autoObs.push({
                            id: autoId,
                            _sourceId: String(rawId || ''),
                            type: rtype,
                            patient_nom: cleanPat,
                            ddn: ddn || '',
                            auteur: targetAuthor,
                            contexte_dossier: texte || '',
                            note_reunion: '',
                            statut: 'a_voir',
                            created_at: ts || Date.now(),
                            _fromApi: false
                        });
                    };
                    if (Array.isArray(prosCache)) {
                        prosCache.forEach(p => {
                            if (!p) return;
                            pushAutoEntry(p.id, p.author || extrairePraticienDepuisTexte(p.text), p.patient, p.patientDdn, p.text, p.createdAt);
                        });
                    }
                    const qItems = Array.isArray(queue) ? queue : [];
                    qItems.forEach(it => {
                        if (!it) return;
                        pushAutoEntry(it.id, it.praticien || extrairePraticienDepuisTexte(it.texte), it.patientIdentite, it.patientDdn, it.texte, it.createdAt);
                    });
                }

                return [...apiItems, ...autoObs].filter(item => {
                    const st = item.statut || 'a_voir';
                    if (st === 'corbeille') return false;
                    if (statusF !== 'ALL' && st !== statusF) return false;
                    if (!skipDate && !matchDateFilter(item.created_at || item.updated_at, periodF, dateF)) return false;
                    if (q) {
                        const hay = `${item.patient_nom || item.patient || ''} ${item.ddn || ''} ${item.auteur || ''} ${item.note_reunion || ''} ${item.contexte_dossier || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                }).sort((a, b) => {
                    const prioDiff = (b.priorite ? 1 : 0) - (a.priorite ? 1 : 0);
                    if (prioDiff !== 0) return prioDiff;
                    return sortF === 'asc'
                        ? ((a.created_at || 0) - (b.created_at || 0))
                        : ((b.created_at || 0) - (a.created_at || 0));
                });
            }

            function renderReunionZone(rtype) {
                const box = document.getElementById('list-reunion-' + rtype);
                if (!box) return;
                const list = getZoneEntries(rtype);
                if (!list.length) {
                    box.innerHTML = '<div style="opacity:0.6;font-size:12.5px;padding:8px;">Aucun dossier pour ce filtre.</div>';
                    return;
                }
                box.innerHTML = list.map(i => {
                    const pat = String(i.patient_nom || i.patient || 'Patient').trim();
                    const note = String(i.note_reunion || i.note || '').trim();
                    const ctx = String(i.contexte_dossier || i.cr || i.contenu || i.contexte || i.context || i.text || '').trim();
                    const curPrat = normaliserPraticien(i.auteur || 'Dr [NOM] Hadrien');
                    const wedaUrl = buildReunionWedaUrl(pat, i.ddn, i.id);
                    const isVu = i.statut === 'vu';
                    const isTrash = (i.statut === 'corbeille' || !!i._isAutoTrash);
                    const isOpen = openReunionCtxIds.has(i.id);
                    const prioBadge = i.priorite ? `<span style="background:rgba(245,158,11,0.2);color:#fbbf24;border:1px solid rgba(245,158,11,0.45);font-size:10.5px;padding:1px 6px;border-radius:999px;font-weight:700;">${esc(i.tag_priorite || '⭐ Prio')}</span>` : '';
                    return `
                        <div class="zone-item-row ${isVu ? 'is-vu' : ''}" data-reunion-id="${esc(i.id)}">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                                <div>
                                    <input type="checkbox" class="zone-item-cb" data-zone="reunion-prep" data-id="${esc(i.id)}" ${isZoneItemSelected('reunion-prep', i.id) ? 'checked' : ''} style="margin-right:6px;cursor:pointer;transform:scale(1.15);">
                                    ${prioBadge}
                                    <b>${esc(pat)}</b>
                                    ${i.ddn ? `<small style="opacity:0.7;"> (${esc(i.ddn)})</small>` : ''}
                                    <div style="font-size:11px;opacity:0.85;margin-top:3px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                        <select class="cockpit-praticien-select" data-zone="reunion-prep" data-id="${esc(i.id)}" data-from-api="${i._fromApi ? '1' : '0'}" data-source-id="${esc(i._sourceId || '')}" data-prev="${esc(curPrat)}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(curPrat)}</select>
                                        <span>${i.created_at ? '🕒 ' + new Date(i.created_at).toLocaleDateString('fr-FR') : ''}${!i._fromApi ? ' · <i>Auto</i>' : ''}${isTrash ? ' · <span style="color:#f87171;">🗑️ Corbeille</span>' : ''}</span>
                                    </div>
                                </div>
                                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                                    <a href="${esc(wedaUrl)}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:3px 7px;font-size:11px;text-decoration:none;" title="Ouvre WEDA et va directement au dossier patient">🏥 WEDA</a>
                                    ${ctx ? `<button type="button" class="btn btn-secondary btn-reu-toggle-ctx" data-id="${esc(i.id)}" style="padding:3px 7px;font-size:11px;">${isOpen ? '🔼 Masquer' : '👁️ Voir'} (${ctx.length})</button>` : ''}
                                    <button type="button" class="btn btn-secondary btn-reu-copy-one" data-id="${esc(i.id)}" data-rtype="${rtype}" style="padding:3px 7px;font-size:11px;" title="Copier ce dossier">📋</button>
                                    ${isTrash ? `
                                        <button type="button" class="btn btn-primary btn-reu-restore" data-id="${esc(i.id)}" data-auto="${i._isAutoTrash ? '1' : '0'}" style="padding:3px 7px;font-size:11px;" title="Restaurer ce dossier">♻️ Restaurer</button>
                                        <button type="button" class="btn btn-danger btn-reu-purge" data-id="${esc(i.id)}" data-auto="${i._isAutoTrash ? '1' : '0'}" style="padding:3px 7px;font-size:11px;" title="Supprimer définitivement">❌</button>
                                    ` : `
                                        ${i._fromApi ? `<button type="button" class="btn btn-secondary btn-reu-toggle-vu" data-id="${esc(i.id)}" style="padding:3px 7px;font-size:11px;">${isVu ? '↩️' : '✅'}</button>` : ''}
                                        ${i._fromApi ? `<button type="button" class="btn btn-danger btn-reu-del" data-id="${esc(i.id)}" style="padding:3px 7px;font-size:11px;" title="Envoyer à la corbeille">🗑️</button>` : ''}
                                    `}
                                </div>
                            </div>
                            ${ctx ? `<div class="reunion-context-box ${isOpen ? 'open' : ''}">${esc(ctx)}</div>` : ''}
                            ${i._fromApi ? `
                                <div class="reunion-note-row">
                                    <textarea class="reu-note-ta" data-id="${esc(i.id)}" placeholder="Note / Décision de concertation...">${esc(note)}</textarea>
                                    <button type="button" class="btn btn-secondary btn-reu-save-note" data-id="${esc(i.id)}" style="padding:5px 8px;font-size:11.5px;">💾</button>
                                </div>
                            ` : (note ? `<div style="font-size:12px;margin-top:5px;">${esc(note)}</div>` : '')}
                        </div>
                    `;
                }).join('');

                bindZoneCheckboxes(box, 'reunion-prep');
                box.querySelectorAll('.btn-reu-toggle-ctx').forEach(b => {
                    b.addEventListener('click', () => {
                        const id = b.getAttribute('data-id');
                        if (openReunionCtxIds.has(id)) openReunionCtxIds.delete(id);
                        else openReunionCtxIds.add(id);
                        renderReunionZone(rtype);
                    });
                });
                box.querySelectorAll('.btn-reu-copy-one').forEach(b => {
                    b.addEventListener('click', async () => {
                        const it = list.find(x => x.id === b.getAttribute('data-id'));
                        if (!it) return;
                        const txt = `${it.patient_nom || it.patient}${it.ddn ? ' (' + it.ddn + ')' : ''}\n${it.note_reunion ? 'Note : ' + it.note_reunion + '\n' : ''}\n${it.contexte_dossier || ''}`;
                        await navigator.clipboard.writeText(txt.trim());
                        showToast('📋 Dossier réunion copié !', 'success');
                    });
                });
                box.querySelectorAll('.btn-reu-toggle-vu').forEach(b => {
                    b.addEventListener('click', async () => {
                        const it = reunionCache.find(x => x.id === b.getAttribute('data-id'));
                        if (!it) return;
                        const next = it.statut === 'vu' ? 'a_voir' : 'vu';
                        await postReunionHub({ action: 'update', id: it.id, statut: next });
                        loadReunionPrep();
                    });
                });
                box.querySelectorAll('.btn-reu-save-note').forEach(b => {
                    b.addEventListener('click', async () => {
                        const id = b.getAttribute('data-id');
                        const row = b.closest('.zone-item-row');
                        const ta = row?.querySelector('.reu-note-ta');
                        if (!ta) return;
                        await postReunionHub({ action: 'update', id, note_reunion: ta.value });
                        showToast('💾 Note enregistrée sur Brice', 'success');
                        loadReunionPrep();
                    });
                });
                box.querySelectorAll('.btn-reu-del').forEach(b => {
                    b.addEventListener('click', async () => {
                        if (!confirm('Déplacer ce dossier dans la corbeille ?')) return;
                        await postReunionHub({ action: 'delete', id: b.getAttribute('data-id') });
                        showToast('🗑️ Déplacé dans la corbeille', 'info');
                        loadReunionPrep();
                    });
                });
                box.querySelectorAll('.btn-reu-restore').forEach(b => {
                    b.addEventListener('click', async () => {
                        const id = b.getAttribute('data-id');
                        if (b.getAttribute('data-auto') === '1') {
                            saveAutoTrashList(getAutoTrashList().filter(x => String(x.id) !== String(id)));
                        } else {
                            await postReunionHub({ action: 'restore', id });
                        }
                        showToast('♻️ Dossier restauré', 'success');
                        loadReunionPrep();
                    });
                });
                box.querySelectorAll('.btn-reu-purge').forEach(b => {
                    b.addEventListener('click', async () => {
                        if (!confirm('Supprimer définitivement ce dossier de la corbeille ?')) return;
                        const id = b.getAttribute('data-id');
                        if (b.getAttribute('data-auto') === '1') {
                            saveAutoTrashList(getAutoTrashList().filter(x => String(x.id) !== String(id)));
                        } else {
                            await postReunionHub({ action: 'purge', id });
                        }
                        showToast('❌ Dossier supprimé définitivement', 'info');
                        loadReunionPrep();
                    });
                });
            }

            function renderAllReunionZones() {
                const viewF = document.getElementById('filter-reunion-view')?.value || 'ALL';
                const statusF = document.getElementById('filter-reunion-status')?.value || 'a_voir';
                const inTrash = statusF === 'corbeille';
                const btnArchSel = document.getElementById('btn-reunion-archive-selected');
                const btnRestoreBatch = document.getElementById('btn-reunion-restore-batch');
                const btnEmptyTrash = document.getElementById('btn-reunion-empty-trash');
                const btnOpenTrash = document.getElementById('btn-reunion-open-trash');
                if (btnArchSel) btnArchSel.style.display = inTrash ? 'none' : '';
                if (btnRestoreBatch) btnRestoreBatch.style.display = inTrash ? '' : 'none';
                if (btnEmptyTrash) btnEmptyTrash.style.display = inTrash ? '' : 'none';
                if (btnOpenTrash) {
                    btnOpenTrash.classList.toggle('btn-primary', inTrash);
                    btnOpenTrash.classList.toggle('btn-secondary', !inTrash);
                }
                updateReunionTrashBadge();
                const dayRtypes = viewF === 'ALL' ? ['DJ', 'RCP', 'SASPAS'] : [viewF];
                const allReuForDays = dayRtypes.flatMap(t => getZoneEntries(t, true));
                reunionMultiDay.render(buildDayCountsFromItems(allReuForDays, it => it.created_at || it.updated_at, 14));
                ['DJ', 'RCP', 'SASPAS'].forEach(t => {
                    const col = document.getElementById('reunion-col-' + t);
                    if (col) col.style.display = (viewF === 'ALL' || viewF === t) ? '' : 'none';
                    renderReunionZone(t);
                });
            }

            async function archiveCheckedReunionItems(rtypes) {
                const targets = [];
                rtypes.forEach(t => {
                    getZoneEntries(t).forEach(item => {
                        if (item.statut === 'corbeille' || item._isAutoTrash) return;
                        if (isZoneItemSelected('reunion-prep', item.id)) targets.push(item);
                    });
                });
                if (!targets.length) {
                    showToast('Aucun dossier coché à archiver.', 'info');
                    return;
                }
                if (!confirm(`Archiver ${targets.length} dossier(s) coché(s) vers la corbeille ?`)) return;
                const apiIds = targets.filter(i => i._fromApi).map(i => i.id);
                const autoItems = targets.filter(i => !i._fromApi);
                if (apiIds.length) {
                    await postReunionHub({ action: 'archive_batch', ids: apiIds });
                }
                if (autoItems.length) {
                    const curTrash = getAutoTrashList();
                    const seen = new Set(curTrash.map(x => String(x.id)));
                    const nowTs = Date.now();
                    autoItems.forEach(x => {
                        if (!seen.has(String(x.id))) {
                            curTrash.push({ ...x, statut: 'corbeille', _isAutoTrash: true, deleted_at: nowTs });
                        }
                    });
                    saveAutoTrashList(curTrash);
                }
                showToast(`📦 ${targets.length} dossier(s) archivé(s) (récupérables dans la corbeille)`, 'success');
                loadReunionPrep();
            }

            async function addReunionItem(rtype, patId, noteId) {
                const pat = document.getElementById(patId)?.value.trim();
                const note = document.getElementById(noteId)?.value.trim();
                if (!pat && !note) return;
                const payload = {
                    action: 'add',
                    type: rtype,
                    patient_nom: pat || 'Patient',
                    note_reunion: note || '',
                    contexte_dossier: note || '',
                    auteur: rtype === 'SASPAS' ? 'JURDIC Coline' : 'Équipe'
                };
                await postReunionHub(payload);
                if (document.getElementById(patId)) document.getElementById(patId).value = '';
                if (document.getElementById(noteId)) document.getElementById(noteId).value = '';
                loadReunionPrep();
            }

            document.getElementById('btn-add-dj')?.addEventListener('click', () => addReunionItem('DJ', 'add-dj-patient', 'add-dj-note'));
            document.getElementById('btn-add-rcp')?.addEventListener('click', () => addReunionItem('RCP', 'add-rcp-patient', 'add-rcp-note'));
            document.getElementById('btn-add-saspas')?.addEventListener('click', () => addReunionItem('SASPAS', 'add-saspas-patient', 'add-saspas-note'));
            document.getElementById('filter-reunion-view')?.addEventListener('change', renderAllReunionZones);
            document.getElementById('filter-reunion-status')?.addEventListener('change', renderAllReunionZones);
            document.getElementById('filter-reunion-sort')?.addEventListener('change', renderAllReunionZones);
            document.getElementById('filter-reunion-search')?.addEventListener('input', renderAllReunionZones);
            document.getElementById('btn-refresh-reunion-prep')?.addEventListener('click', loadReunionPrep);
            document.getElementById('btn-reunion-clear-done')?.addEventListener('click', async () => {
                if (!confirm('Archiver tous les dossiers déjà marqués "Vu" vers la corbeille ?')) return;
                await postReunionHub({ action: 'clear_done' });
                showToast('🧹 Dossiers vus archivés (récupérables dans la corbeille)', 'success');
                loadReunionPrep();
            });
            document.getElementById('btn-reunion-archive-selected')?.addEventListener('click', () => {
                const viewF = document.getElementById('filter-reunion-view')?.value || 'ALL';
                const rtypes = viewF === 'ALL' ? ['DJ', 'RCP', 'SASPAS'] : [viewF];
                archiveCheckedReunionItems(rtypes);
            });
            document.getElementById('btn-reunion-open-trash')?.addEventListener('click', () => {
                const sel = document.getElementById('filter-reunion-status');
                if (!sel) return;
                sel.value = sel.value === 'corbeille' ? 'a_voir' : 'corbeille';
                renderAllReunionZones();
            });
            document.getElementById('btn-reunion-restore-batch')?.addEventListener('click', async () => {
                const viewF = document.getElementById('filter-reunion-view')?.value || 'ALL';
                const rtypes = viewF === 'ALL' ? ['DJ', 'RCP', 'SASPAS'] : [viewF];
                const targets = [];
                rtypes.forEach(t => {
                    getZoneEntries(t).forEach(item => {
                        if ((item.statut === 'corbeille' || item._isAutoTrash) && isZoneItemSelected('reunion-prep', item.id)) {
                            targets.push(item);
                        }
                    });
                });
                if (!targets.length) { showToast('Aucun dossier coché à restaurer.', 'info'); return; }
                const apiIds = targets.filter(i => !i._isAutoTrash).map(i => i.id);
                const autoIds = new Set(targets.filter(i => i._isAutoTrash).map(i => String(i.id)));
                if (apiIds.length) await postReunionHub({ action: 'restore', ids: apiIds });
                if (autoIds.size) saveAutoTrashList(getAutoTrashList().filter(x => !autoIds.has(String(x.id))));
                showToast(`♻️ ${targets.length} dossier(s) restauré(s)`, 'success');
                loadReunionPrep();
            });
            document.getElementById('btn-reunion-empty-trash')?.addEventListener('click', async () => {
                if (!confirm('Vider définitivement toute la corbeille de réunion ? Cette action est irréversible.')) return;
                await postReunionHub({ action: 'purge', empty_trash: true });
                saveAutoTrashList([]);
                showToast('🔥 Corbeille vidée', 'info');
                loadReunionPrep();
            });

            ['DJ', 'RCP', 'SASPAS'].forEach(t => {
                document.getElementById('btn-toggle-sel-' + t)?.addEventListener('click', () => {
                    const list = getZoneEntries(t);
                    const allSel = list.length > 0 && list.every(i => isZoneItemSelected('reunion-prep', i.id));
                    list.forEach(i => {
                        if (allSel) zoneDeselected['reunion-prep'].add(String(i.id));
                        else zoneDeselected['reunion-prep'].delete(String(i.id));
                    });
                    renderReunionZone(t);
                });
                document.getElementById('btn-archive-sel-' + t)?.addEventListener('click', () => archiveCheckedReunionItems([t]));
                document.getElementById('btn-copy-all-' + t)?.addEventListener('click', async () => {
                    const list = getZoneEntries(t).filter(i => isZoneItemSelected('reunion-prep', i.id));
                    if (!list.length) { showToast(`Aucun élément coché à copier en zone ${t}`, 'info'); return; }
                    const txt = `=== RÉUNION ${t} (${new Date().toLocaleDateString('fr-FR')}) ===\n\n` + list.map((i, idx) => {
                        const pat = i.patient_nom || i.patient || 'Patient';
                        const ddn = i.ddn ? ` (${i.ddn})` : '';
                        const note = i.note_reunion ? `\nNote réunion : ${i.note_reunion}` : '';
                        const ctx = i.contexte_dossier ? `\nContexte / Observation :\n${i.contexte_dossier}` : '';
                        return `${idx + 1}. ${pat}${ddn}${note}${ctx}`;
                    }).join('\n\n' + '-'.repeat(45) + '\n\n');
                    await navigator.clipboard.writeText(txt);
                    const map = getCopiedMap();
                    map[t] = Date.now();
                    saveCopiedMap(map);
                    updateCopiedBadges();
                    showToast(`✅ Zone ${t} copiée (${list.length} dossier(s))`, 'success');
                });
                document.getElementById('btn-reset-copied-' + t)?.addEventListener('click', () => {
                    const map = getCopiedMap();
                    delete map[t];
                    saveCopiedMap(map);
                    updateCopiedBadges();
                });
            });

            // --- ZONE 4 : DOCUMENTS PRÉPARÉS (WEDA → HEIDI) ---
            let preparedDocsCache = [];
            const openPreparedCtxIds = new Set();

            async function loadPreparedDocs() {
                const modeEl = document.getElementById('prepared-docs-mode');
                const net = await fetchHub('/api/prepared-docs?t=' + Date.now(), { cache: 'no-store' });
                let localDocs = [];
                try { localDocs = JSON.parse(localStorage.getItem(LS_DOCS) || '[]'); } catch (e) {}
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    try {
                        const st = await chrome.storage.local.get(['ponts_prepared_docs_v1']);
                        if (Array.isArray(st.ponts_prepared_docs_v1) && st.ponts_prepared_docs_v1.length > 0) {
                            const m = new Map();
                            [...localDocs, ...st.ponts_prepared_docs_v1].forEach(d => { if (d && d.id) m.set(d.id, d); });
                            localDocs = Array.from(m.values());
                        }
                    } catch (e) {}
                }
                if (net && Array.isArray(net.items)) {
                    const map = new Map();
                    [...net.items, ...localDocs].forEach(d => { if (d && d.id) map.set(d.id, d); });
                    preparedDocsCache = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                    if (modeEl) modeEl.textContent = '(🟢 Réseau + Local)';
                } else {
                    preparedDocsCache = localDocs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                    if (modeEl) modeEl.textContent = '(💾 Local)';
                }
                const zDocs = document.getElementById('zone-count-docs');
                if (zDocs) zDocs.textContent = preparedDocsCache.filter(d => d.status !== 'lancé').length;
                renderPreparedDocs();
            }

            function getFilteredPreparedDocs() {
                const periodF = document.getElementById('filter-docs-period')?.value || 'ALL';
                const dateF = document.getElementById('filter-docs-date')?.value || '';
                const sortF = document.getElementById('filter-docs-sort')?.value || 'desc';
                const q = (document.getElementById('filter-docs-search')?.value || '').toLowerCase().trim();
                return preparedDocsCache.filter(d => {
                    if (!matchDateFilter(d.createdAt, periodF, dateF)) return false;
                    if (q) {
                        const hay = `${d.patientIdentite || ''} ${d.docType || ''} ${d.consigne || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                }).sort((a, b) => sortF === 'asc' ? ((a.createdAt || 0) - (b.createdAt || 0)) : ((b.createdAt || 0) - (a.createdAt || 0)));
            }

            function renderPreparedDocs() {
                const box = document.getElementById('list-prepared-docs');
                if (!box) return;
                const docs = getFilteredPreparedDocs();
                if (!docs.length) {
                    box.innerHTML = '<div style="opacity:0.65;padding:12px;">Aucun document préparé pour ce filtre (utilise le bouton "📝 Préparer doc" dans la capsule patient WEDA).</div>';
                    return;
                }
                box.innerHTML = docs.map(d => {
                    const isOpen = openPreparedCtxIds.has(d.id);
                    const ctxLen = (d.contexte || '').length;
                    const curPrat = normaliserPraticien(d.praticien || 'Dr [NOM] Hadrien');
                    return `
                        <div class="zone-item-row">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                    <input type="checkbox" class="zone-item-cb" data-zone="prepared-docs" data-id="${esc(d.id)}" ${isZoneItemSelected('prepared-docs', d.id) ? 'checked' : ''} style="cursor:pointer;transform:scale(1.15);">
                                    <b>${esc(d.patientIdentite || 'Patient')}</b>
                                    ${d.patientDdn ? `<small style="opacity:0.7;"> (${esc(d.patientDdn)})</small>` : ''}
                                    <span style="background:#0284c7;color:#fff;font-size:11px;padding:2px 7px;border-radius:6px;">${esc(d.docType || 'Autre')}</span>
                                    <select class="cockpit-praticien-select" data-zone="prepared-docs" data-id="${esc(d.id)}" data-prev="${esc(curPrat)}" title="Changer le médecin attribué">${buildPraticienOptionsHtml(curPrat)}</select>
                                    <span style="font-size:11px;opacity:0.75;">${d.status === 'lancé' ? '✅ Lancé' : '⏳ En attente'}</span>
                                    ${d.createdAt ? `<small style="opacity:0.65;">🕒 ${new Date(d.createdAt).toLocaleString('fr-FR')}</small>` : ''}
                                </div>
                                <div style="display:flex;gap:6px;">
                                    <button type="button" class="btn btn-secondary btn-doc-toggle-ctx" data-id="${esc(d.id)}" style="padding:4px 9px;font-size:11.5px;">${isOpen ? '🔼 Masquer' : '👁️ Contexte'} (${ctxLen})</button>
                                    <button type="button" class="btn btn-primary btn-launch-doc" data-id="${esc(d.id)}" style="padding:4px 10px;font-size:12px;">🚀 Lancer</button>
                                    <button type="button" class="btn btn-danger btn-del-doc" data-id="${esc(d.id)}" style="padding:4px 8px;font-size:12px;">🗑️</button>
                                </div>
                            </div>
                            <div style="font-size:12.5px;margin-top:6px;"><b>Consigne :</b> ${esc(d.consigne || '')}</div>
                            <div class="reunion-context-box ${isOpen ? 'open' : ''}">${esc(d.contexte || '')}</div>
                        </div>
                    `;
                }).join('');

                bindZoneCheckboxes(box, 'prepared-docs');
                box.querySelectorAll('.btn-doc-toggle-ctx').forEach(b => {
                    b.addEventListener('click', () => {
                        const id = b.getAttribute('data-id');
                        if (openPreparedCtxIds.has(id)) openPreparedCtxIds.delete(id);
                        else openPreparedCtxIds.add(id);
                        renderPreparedDocs();
                    });
                });
                box.querySelectorAll('.btn-launch-doc').forEach(b => {
                    b.addEventListener('click', () => launchPreparedDoc(b.getAttribute('data-id')));
                });
                box.querySelectorAll('.btn-del-doc').forEach(b => {
                    b.addEventListener('click', async () => {
                        const id = b.getAttribute('data-id');
                        preparedDocsCache = preparedDocsCache.filter(x => x.id !== id);
                        try { localStorage.setItem(LS_DOCS, JSON.stringify(preparedDocsCache)); } catch (e) {}
                        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                            chrome.storage.local.set({ ponts_prepared_docs_v1: preparedDocsCache }).catch(() => {});
                        }
                        await fetchHub('/api/prepared-docs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', id }) });
                        renderPreparedDocs();
                    });
                });
            }

            async function launchPreparedDoc(id) {
                const doc = preparedDocsCache.find(x => x.id === id);
                if (!doc) return;
                const task = {
                    id: doc.id,
                    patientIdentite: doc.patientIdentite,
                    patientDdn: doc.patientDdn || '',
                    docType: doc.docType || 'Autre',
                    consigne: doc.consigne || '',
                    contexte: doc.contexte || '',
                    timestamp: Date.now()
                };
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    await chrome.storage.local.set({ HEIDI_PREPARED_DOC_TASK: task });
                }
                try { localStorage.setItem('HEIDI_PREPARED_DOC_TASK', JSON.stringify(task)); } catch (e) {}
                window.open('https://scribe.heidihealth.com/fr-FR/scribe/sessions/new', '_blank');
                doc.status = 'lancé';
                try { localStorage.setItem(LS_DOCS, JSON.stringify(preparedDocsCache)); } catch (e) {}
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    chrome.storage.local.set({ ponts_prepared_docs_v1: preparedDocsCache }).catch(() => {});
                }
                await fetchHub('/api/prepared-docs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'update', id: doc.id, status: 'lancé' }) });
                renderPreparedDocs();
            }

            document.getElementById('filter-docs-period')?.addEventListener('change', renderPreparedDocs);
            document.getElementById('filter-docs-date')?.addEventListener('change', renderPreparedDocs);
            document.getElementById('filter-docs-sort')?.addEventListener('change', renderPreparedDocs);
            document.getElementById('filter-docs-search')?.addEventListener('input', renderPreparedDocs);
            document.getElementById('btn-docs-toggle-sel')?.addEventListener('click', () => {
                const docs = getFilteredPreparedDocs();
                const allSel = docs.length > 0 && docs.every(d => isZoneItemSelected('prepared-docs', d.id));
                docs.forEach(d => {
                    if (allSel) zoneDeselected['prepared-docs'].add(String(d.id));
                    else zoneDeselected['prepared-docs'].delete(String(d.id));
                });
                renderPreparedDocs();
            });
            document.getElementById('btn-launch-series-docs')?.addEventListener('click', async () => {
                const pending = getFilteredPreparedDocs().filter(d => d.status !== 'lancé' && isZoneItemSelected('prepared-docs', d.id));
                const statusEl = document.getElementById('prepared-docs-series-status');
                if (pending.length === 0) {
                    if (statusEl) statusEl.textContent = 'Aucun document coché en attente à envoyer.';
                    return;
                }
                for (let i = 0; i < pending.length; i++) {
                    if (statusEl) statusEl.textContent = `⏳ Envoi en série ${i + 1}/${pending.length} : ${pending[i].patientIdentite}...`;
                    await launchPreparedDoc(pending[i].id);
                    if (i < pending.length - 1) {
                        await new Promise(r => setTimeout(r, 14000));
                    }
                }
                if (statusEl) statusEl.textContent = `✅ Série terminée (${pending.length} document(s) lancé(s)).`;
            });
            document.getElementById('btn-refresh-prepared-docs')?.addEventListener('click', loadPreparedDocs);

            window.__cockpitSyncPraticienFromQueue = function(id, newPrat) {
                if (!id || !newPrat) return;
                let touched = false;
                prosCache.forEach(p => {
                    if (p && String(p.id) === String(id)) {
                        p.author = newPrat;
                        touched = true;
                    }
                });
                if (touched) {
                    try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                    refreshFilterProsAuthor();
                    fetchHub('/api/pros-observations', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'update', id: id, author: newPrat })
                    }).catch(() => {});
                }
            };

            window.__cockpitRefreshZones = function() {
                renderLocalImports();
                renderProsObs();
                renderAllReunionZones();
                renderPreparedDocs();
            };

            window.__cockpitZonePraticienChange = async function(zone, selectEl, newPrat) {
                const id = selectEl.getAttribute('data-id') || '';
                if (!id || !newPrat) return;

                if (zone === 'local-imports') {
                    changerPraticienQueueItem(id, newPrat);
                    renderLocalImports();
                    return;
                }

                if (zone === 'pros-obs') {
                    const pItem = prosCache.find(x => x && String(x.id) === String(id));
                    if (pItem) {
                        pItem.author = newPrat;
                        try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                    }
                    await fetchHub('/api/pros-observations', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'update', id, author: newPrat })
                    });
                    if (Array.isArray(queue) && queue.some(x => x && String(x.id) === String(id))) {
                        changerPraticienQueueItem(id, newPrat, true);
                    }
                    refreshFilterProsAuthor();
                    renderProsObs();
                    renderAllReunionZones();
                    showToast(`👨‍⚕️ Médecin attribué : ${newPrat}`, 'success');
                    return;
                }

                if (zone === 'reunion-prep') {
                    const fromApi = selectEl.getAttribute('data-from-api') === '1';
                    if (fromApi) {
                        const rItem = reunionCache.find(x => x && String(x.id) === String(id));
                        if (rItem) {
                            rItem.auteur = newPrat;
                            try { localStorage.setItem(LS_REUNION, JSON.stringify(reunionCache)); } catch (e) {}
                        }
                        await postReunionHub({ action: 'update', id, auteur: newPrat });
                        renderAllReunionZones();
                        showToast(`👨‍⚕️ Médecin attribué : ${newPrat}`, 'success');
                    } else {
                        const srcId = selectEl.getAttribute('data-source-id') || '';
                        if (srcId) {
                            const pItem = prosCache.find(x => x && String(x.id) === String(srcId));
                            if (pItem) {
                                pItem.author = newPrat;
                                try { localStorage.setItem(LS_PROS, JSON.stringify(prosCache)); } catch (e) {}
                                await fetchHub('/api/pros-observations', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ action: 'update', id: srcId, author: newPrat })
                                });
                            }
                            if (Array.isArray(queue) && queue.some(x => x && String(x.id) === String(srcId))) {
                                changerPraticienQueueItem(srcId, newPrat, true);
                            }
                        }
                        refreshFilterProsAuthor();
                        renderProsObs();
                        renderAllReunionZones();
                        showToast(`👨‍⚕️ Médecin attribué : ${newPrat}`, 'success');
                    }
                    return;
                }

                if (zone === 'prepared-docs') {
                    const docItem = preparedDocsCache.find(x => x && String(x.id) === String(id));
                    if (docItem) {
                        docItem.praticien = newPrat;
                        try { localStorage.setItem(LS_DOCS, JSON.stringify(preparedDocsCache)); } catch (e) {}
                        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                            chrome.storage.local.set({ ponts_prepared_docs_v1: preparedDocsCache }).catch(() => {});
                        }
                    }
                    await fetchHub('/api/prepared-docs', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'update', id, praticien: newPrat })
                    });
                    renderPreparedDocs();
                    showToast(`👨‍⚕️ Médecin attribué : ${newPrat}`, 'success');
                }
            };

            // Mise à jour initiale des compteurs des onglets de zones
            setTimeout(() => {
                loadProsObs();
                loadReunionPrep();
                loadPreparedDocs();
                const params = new URLSearchParams(location.search);
                const zParam = params.get('zone');
                if (zParam) window.switchCockpitZone(zParam);
            }, 400);
        })();
    