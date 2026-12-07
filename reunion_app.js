
        function getReunionApiUrls() {
            if (location.protocol === 'chrome-extension:') {
                return ['http://localhost:8000/api/reunion', 'http://127.0.0.1:8000/api/reunion'];
            }
            return ['/api/reunion'];
        }
        async function fetchReunionApi(suffix, options) {
            const urls = getReunionApiUrls();
            let lastErr = null;
            for (const base of urls) {
                try {
                    const res = await fetch(base + (suffix || ''), options);
                    if (res) return res;
                } catch (e) {
                    lastErr = e;
                }
            }
            throw lastErr || new Error('Brice inaccessible');
        }

        let allItems = [];
        let activeType = 'ALL';
        const openContextIds = new Set();
        const deselectedIds = new Set();
        function isCardSelected(id) { return !deselectedIds.has(String(id)); }

        function showToast(msg) {
            const t = document.getElementById('toast');
            t.textContent = msg;
            t.style.display = 'block';
            clearTimeout(t._timer);
            t._timer = setTimeout(() => { t.style.display = 'none'; }, 3000);
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        function formatDateTime(ts) {
            if (!ts) return '';
            const d = new Date(ts);
            return d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        }

        function buildWedaOpenUrl(item) {
            const jobId = 'reunion_' + encodeURIComponent(item.id || Date.now());
            const pat = encodeURIComponent(item.patient_nom || '');
            const ddn = item.ddn ? `&ddn=${encodeURIComponent(item.ddn)}` : '';
            return `https://secure.weda.fr/FolderMedical/FindPatientForm.aspx#weda_idomed_job=${jobId}&pat=${pat}${ddn}`;
        }

        async function fetchItems() {
            // Ne pas re-rendre pendant qu'un utilisateur tape dans une note de réunion
            const activeEl = document.activeElement;
            if (activeEl && activeEl.tagName === 'TEXTAREA') return;

            try {
                const res = await fetchReunionApi('?t=' + Date.now(), { cache: 'no-store' });
                const data = await res.json();
                allItems = Array.isArray(data.items) ? data.items : [];
                document.getElementById('sync-status').textContent = 'Synchronisé · ' + new Date().toLocaleTimeString('fr-FR');
                render();
            } catch (e) {
                document.getElementById('sync-status').textContent = 'Erreur de connexion à Brice';
            }
        }

        async function postReunion(payload) {
            const res = await fetchReunionApi('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return res.json();
        }

        function getFilteredItems() {
            const statusFilter = document.getElementById('status-filter').value;
            const query = (document.getElementById('search-input').value || '').trim().toLowerCase();
            return allItems.filter(item => {
                const st = item.statut || 'a_voir';
                if (activeType !== 'ALL' && item.type !== activeType) return false;
                if (statusFilter === 'corbeille') {
                    if (st !== 'corbeille') return false;
                } else {
                    if (st === 'corbeille') return false;
                    if (statusFilter !== 'ALL' && st !== statusFilter) return false;
                }
                if (query) {
                    const hay = `${item.patient_nom || ''} ${item.ddn || ''} ${item.auteur || ''} ${item.note_reunion || ''}`.toLowerCase();
                    if (!hay.includes(query)) return false;
                }
                return true;
            }).sort((a, b) => ((b.priorite ? 1 : 0) - (a.priorite ? 1 : 0)) || ((b.created_at || 0) - (a.created_at || 0)));
        }

        function render() {
            const statusFilter = document.getElementById('status-filter').value;
            const inTrash = statusFilter === 'corbeille';
            const activeItems = allItems.filter(i => (i.statut || 'a_voir') !== 'corbeille');
            const trashItems = allItems.filter(i => i.statut === 'corbeille');

            document.getElementById('count-all').textContent = activeItems.length;
            document.getElementById('count-dj').textContent = activeItems.filter(i => i.type === 'DJ').length;
            const saspasEl = document.getElementById('count-saspas');
            if (saspasEl) saspasEl.textContent = activeItems.filter(i => i.type === 'SASPAS').length;
            document.getElementById('count-rcp').textContent = activeItems.filter(i => i.type === 'RCP').length;
            const trashEl = document.getElementById('count-trash');
            if (trashEl) trashEl.textContent = trashItems.length;

            const btnArch = document.getElementById('btn-archive-selected');
            const btnRest = document.getElementById('btn-restore-selected');
            const btnEmpty = document.getElementById('btn-empty-trash');
            if (btnArch) btnArch.style.display = inTrash ? 'none' : '';
            if (btnRest) btnRest.style.display = inTrash ? '' : 'none';
            if (btnEmpty) btnEmpty.style.display = inTrash ? '' : 'none';

            const filtered = getFilteredItems();

            const container = document.getElementById('cards-container');
            if (!filtered.length) {
                container.innerHTML = inTrash
                    ? `<div class="empty-state">La corbeille est vide.</div>`
                    : `<div class="empty-state">Aucun dossier dans cette vue. Utilisez les boutons <strong>DJ</strong> ou <strong>RCP</strong> dans WEDA pour ajouter un patient à l'ordre du jour.</div>`;
                return;
            }

            container.innerHTML = filtered.map(item => {
                const isVu = item.statut === 'vu';
                const isTrash = item.statut === 'corbeille';
                const isOpen = openContextIds.has(item.id);
                const wedaOpenUrl = buildWedaOpenUrl(item);
                const typeLabel = item.type === 'RCP' ? '👥 RCP' : (item.type === 'SASPAS' ? '🎓 SASPAS · Interne' : '🩺 DJ · Eva HENRY');
                const statutLabel = isTrash ? '🗑️ Corbeille' : (isVu ? '✅ Vu' : '⏳ À voir');
                const contextText = item.contexte_dossier || 'Aucun contexte extrait.';
                const charCount = contextText.length;

                return `
                    <div class="card type-${escapeHtml(item.type)} status-${escapeHtml(item.statut || 'a_voir')}" data-id="${escapeHtml(item.id)}">
                        <div class="card-top">
                            <div>
                                <div class="patient-title">
                                    <input type="checkbox" class="reu-card-cb" data-id="${escapeHtml(item.id)}" ${isCardSelected(item.id) ? 'checked' : ''} style="cursor:pointer;transform:scale(1.2);margin-right:4px;">
                                    <span class="pill pill-${escapeHtml(item.type)}">${typeLabel}</span>
                                    ${item.priorite ? `<span class="pill" style="background:#fef3c7;color:#b45309;border:1px solid #f59e0b;font-weight:700;">${escapeHtml(item.tag_priorite || '⭐ Prioritaire')}</span>` : ''}
                                    <span class="patient-name">${escapeHtml(item.patient_nom || 'Patient inconnu')}</span>
                                    ${item.ddn ? `<span style="color:#475569;font-size:13px;">(Né(e) le ${escapeHtml(item.ddn)})</span>` : ''}
                                    <span class="pill pill-${escapeHtml(item.statut || 'a_voir')}">${statutLabel}</span>
                                </div>
                                <div class="meta-line">
                                    <span>👤 Demandé par : <strong>${escapeHtml(item.auteur || 'Praticien')}</strong></span>
                                    <span>🕒 Ajouté le ${formatDateTime(item.created_at)}</span>
                                    ${item.pat_dk ? `<span>🆔 PatDk : <code>${escapeHtml(item.pat_dk)}</code></span>` : ''}
                                </div>
                            </div>
                            <div class="card-actions">
                                <a class="btn btn-primary" href="${escapeHtml(wedaOpenUrl)}" target="_blank" rel="noopener noreferrer" title="Ouvre WEDA, injecte l'identité et ouvre directement le dossier">🏥 Ouvrir dans WEDA</a>
                                <button class="btn-outline btn-toggle-ctx" data-id="${escapeHtml(item.id)}">${isOpen ? '🔼 Masquer dossier' : '👁️ Voir dossier'} (${charCount} car.)</button>
                                <button class="btn-outline btn-copy-ctx" data-id="${escapeHtml(item.id)}">📋 Copier dossier</button>
                                ${isTrash ? `
                                    <button class="btn-success btn-restore" data-id="${escapeHtml(item.id)}">♻️ Restaurer</button>
                                    <button class="btn-danger btn-purge" data-id="${escapeHtml(item.id)}" title="Supprimer définitivement">❌ Supprimer</button>
                                ` : `
                                    <button class="${isVu ? 'btn-outline' : 'btn-success'} btn-toggle-status" data-id="${escapeHtml(item.id)}">${isVu ? '↩️ Remettre à voir' : '✅ Marquer vu'}</button>
                                    <button class="btn-danger btn-delete" data-id="${escapeHtml(item.id)}" title="Envoyer à la corbeille">🗑️</button>
                                `}
                            </div>
                        </div>
                        <div class="context-box ${isOpen ? 'open' : ''}" id="ctx-${escapeHtml(item.id)}">${escapeHtml(contextText)}</div>
                        <div class="note-row">
                            <textarea placeholder="Note / Décision de concertation (partagée sur Brice)..." data-id="${escapeHtml(item.id)}">${escapeHtml(item.note_reunion || '')}</textarea>
                            <button class="btn-outline btn-save-note" data-id="${escapeHtml(item.id)}">💾 Enregistrer note</button>
                        </div>
                    </div>
                `;
            }).join('');

            container.querySelectorAll('.btn-toggle-ctx').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.dataset.id;
                    if (openContextIds.has(id)) openContextIds.delete(id);
                    else openContextIds.add(id);
                    render();
                });
            });

            container.querySelectorAll('.btn-copy-ctx').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const item = allItems.find(i => i.id === btn.dataset.id);
                    if (!item) return;
                    const full = `${item.patient_nom}${item.ddn ? ' (' + item.ddn + ')' : ''}\n[${item.type}]\n\n${item.contexte_dossier || ''}`;
                    await navigator.clipboard.writeText(full);
                    showToast('📋 Dossier complet copié !');
                });
            });

            container.querySelectorAll('.btn-toggle-status').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const item = allItems.find(i => i.id === btn.dataset.id);
                    if (!item) return;
                    const nextStatus = item.statut === 'vu' ? 'a_voir' : 'vu';
                    await postReunion({ action: 'update', id: item.id, statut: nextStatus });
                    await fetchItems();
                });
            });

            container.querySelectorAll('.btn-save-note').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const id = btn.dataset.id;
                    const card = btn.closest('.card');
                    const ta = card.querySelector('textarea');
                    await postReunion({ action: 'update', id, note_reunion: ta.value });
                    showToast('💾 Note enregistrée sur Brice');
                    ta.blur();
                    await fetchItems();
                });
            });

            container.querySelectorAll('.reu-card-cb').forEach(cb => {
                cb.addEventListener('change', () => {
                    const id = String(cb.dataset.id || '');
                    if (cb.checked) deselectedIds.delete(id);
                    else deselectedIds.add(id);
                });
            });

            container.querySelectorAll('.btn-delete').forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (!confirm('Déplacer ce patient dans la corbeille ?')) return;
                    await postReunion({ action: 'delete', id: btn.dataset.id });
                    showToast('🗑️ Dossier déplacé dans la corbeille');
                    await fetchItems();
                });
            });

            container.querySelectorAll('.btn-restore').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await postReunion({ action: 'restore', id: btn.dataset.id });
                    showToast('♻️ Dossier restauré');
                    await fetchItems();
                });
            });

            container.querySelectorAll('.btn-purge').forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (!confirm('Supprimer définitivement ce dossier de la corbeille ?')) return;
                    await postReunion({ action: 'purge', id: btn.dataset.id });
                    showToast('❌ Dossier supprimé définitivement');
                    await fetchItems();
                });
            });
        }

        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                activeType = tab.dataset.type;
                render();
            });
        });

        document.getElementById('status-filter').addEventListener('change', render);
        document.getElementById('search-input').addEventListener('input', render);

        document.getElementById('btn-toggle-sel').addEventListener('click', () => {
            const filtered = getFilteredItems();
            const allSel = filtered.length > 0 && filtered.every(i => isCardSelected(i.id));
            filtered.forEach(i => {
                if (allSel) deselectedIds.add(String(i.id));
                else deselectedIds.delete(String(i.id));
            });
            render();
        });

        document.getElementById('btn-copy-odj').addEventListener('click', async () => {
            const targetItems = getFilteredItems().filter(i => isCardSelected(i.id));
            const titleLabel = activeType === 'DJ' ? 'ORDRE DU JOUR DJ (Eva HENRY)' : activeType === 'SASPAS' ? 'ORDRE DU JOUR SASPAS (Interne)' : activeType === 'RCP' ? 'ORDRE DU JOUR RCP (Équipe)' : 'ORDRE DU JOUR RÉUNION';
            const lines = targetItems.map((item, idx) => {
                const note = item.note_reunion ? ` — Note: ${item.note_reunion}` : '';
                return `${idx + 1}. [${item.type}] ${item.patient_nom}${item.ddn ? ' (' + item.ddn + ')' : ''} [${item.statut === 'vu' ? 'Vu' : 'À voir'}] (par ${item.auteur || 'Praticien'})${note}`;
            });
            const text = `${titleLabel} (${new Date().toLocaleDateString('fr-FR')})\n\n` + (lines.join('\n') || 'Aucun patient.');
            await navigator.clipboard.writeText(text);
            showToast(`📄 ${titleLabel} copié (${targetItems.length} dossier(s)) !`);
        });

        document.getElementById('btn-archive-selected').addEventListener('click', async () => {
            const targets = getFilteredItems().filter(i => i.statut !== 'corbeille' && isCardSelected(i.id));
            if (!targets.length) { showToast('Aucun dossier coché à archiver.'); return; }
            if (!confirm(`Archiver ${targets.length} dossier(s) coché(s) vers la corbeille ?`)) return;
            await postReunion({ action: 'archive_batch', ids: targets.map(i => i.id) });
            showToast(`📦 ${targets.length} dossier(s) archivé(s) (récupérables dans la corbeille)`);
            await fetchItems();
        });

        document.getElementById('btn-open-trash').addEventListener('click', () => {
            const sel = document.getElementById('status-filter');
            sel.value = sel.value === 'corbeille' ? 'a_voir' : 'corbeille';
            render();
        });

        document.getElementById('btn-restore-selected').addEventListener('click', async () => {
            const targets = getFilteredItems().filter(i => i.statut === 'corbeille' && isCardSelected(i.id));
            if (!targets.length) { showToast('Aucun dossier coché à restaurer.'); return; }
            await postReunion({ action: 'restore', ids: targets.map(i => i.id) });
            showToast(`♻️ ${targets.length} dossier(s) restauré(s)`);
            await fetchItems();
        });

        document.getElementById('btn-empty-trash').addEventListener('click', async () => {
            if (!confirm('Vider définitivement toute la corbeille ? Cette action est irréversible.')) return;
            await postReunion({ action: 'purge', empty_trash: true });
            showToast('🔥 Corbeille vidée');
            await fetchItems();
        });

        document.getElementById('btn-clear-done').addEventListener('click', async () => {
            if (!confirm('Archiver tous les dossiers déjà marqués "Vu" vers la corbeille ?')) return;
            await postReunion({ action: 'clear_done' });
            showToast('🧹 Dossiers vus archivés (récupérables dans la corbeille)');
            await fetchItems();
        });

        fetchItems();
        setInterval(fetchItems, 5000);
    