// 左副屏（酒馆·功能）：集中所有酒馆原生相关功能
// - 中枢：当前角色 / 人设 / API与模型 / 预设快切 / 已挂载世界书（含一键卸载全局书）/ 扩展正则等快捷入口 / 魔棒快捷
// - 档案：搜索当前聊天 / 历史存档与新建 / 辐射角色档案库（检索与置顶）
const SPECIAL_SETS = {
    strength:   Array.from({ length: 5 }, (_, i) => `strength/${String(i).padStart(2, '0')}.png`),
    charisma:   Array.from({ length: 7 }, (_, i) => `charisma/${i}.png`),
    perception: Array.from({ length: 7 }, (_, i) => `perception/${i}.png`),
    agility:    Array.from({ length: 4 }, (_, i) => `agility/${i}.png`)
};

const NATIVE_SHORTCUTS = [
    { key: 'ext',    label: '扩展与正则' },
    { key: 'format', label: '高级格式化' },
    { key: 'bg',     label: '原生背景' },
    { key: 'user',   label: '用户设置' }
];

export class LeftDrawer {
    constructor(rootEl, app) {
        this.rootEl = rootEl;
        this.app = app;
        this.isOpen = false;
        this.activeTab = 'ST'; // ST (酒馆中枢) | OPS (档案与聊天)
        this.subView = null;   // null | 'SEARCH' | 'CHATS'
        this.animIdx = 0;
        this.animTimer = null;

        this.el = document.createElement('aside');
        this.el.id = 'pa-left-drawer';
        this.el.className = 'pa-drawer is-left';
        this.el.innerHTML = `
            <header class="pa-drawer-head">
                <nav class="pa-drawer-tabs">
                    <button type="button" data-ltab="ST" class="is-active">酒馆中枢</button>
                    <button type="button" data-ltab="OPS">档案·存档</button>
                </nav>
                <button type="button" class="pa-drawer-close" id="pa-left-close">✕</button>
            </header>
            <div class="pa-right-quickbar">
                <button type="button" id="pa-act-lobby" title="返回辐射全息磁带大厅">档案大厅</button>
                <button type="button" id="pa-act-native" title="退回酒馆原生竖屏界面（不影响原有美化）">原生界面</button>
            </div>
            <div class="pa-drawer-body" id="pa-left-body"></div>
        `;
        this.rootEl.appendChild(this.el);

        this.el.querySelector('#pa-left-close')?.addEventListener('click', () => this.app.closeDrawers());
        this.el.querySelectorAll('[data-ltab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.app.audio.playTabSwitch();
                this.subView = null;
                this.setTab(btn.dataset.ltab);
            });
        });
        this.el.querySelector('#pa-act-lobby')?.addEventListener('click', () => {
            this.app.audio.playClick();
            this.app.closeDrawers();
            document.querySelector('#option_close_chat')?.click();
        });
        this.el.querySelector('#pa-act-native')?.addEventListener('click', () => {
            this.app.closeDrawers();
            this.app.setNativeMode(true);
        });
    }

    open() {
        this.isOpen = true;
        this.el.classList.add('is-open');
        this.render();
        this._startSpecialAnim();
    }

    close() {
        this.isOpen = false;
        this.el.classList.remove('is-open');
        this._stopSpecialAnim();
    }

    setTab(tab) {
        this.activeTab = tab;
        this.el.querySelectorAll('[data-ltab]').forEach((b) => b.classList.toggle('is-active', b.dataset.ltab === tab));
        this.render();
    }

    _startSpecialAnim() {
        if (this.animTimer) return;
        this.animTimer = setInterval(() => {
            if (!this.isOpen || document.hidden) return;
            const el = this.el.querySelector('[data-pa-special]');
            if (!el) return;
            const set = SPECIAL_SETS[el.dataset.paSpecial];
            if (!set?.length) return;
            this.animIdx = (this.animIdx + 1) % set.length;
            el.style.setProperty('--ic', `url('${this.app.loader.baseUrl}/assets/sprites/special/${set[this.animIdx]}')`);
        }, 165);
    }

    _stopSpecialAnim() {
        if (this.animTimer) { clearInterval(this.animTimer); this.animTimer = null; }
    }

    _badgeHtml(key, title) {
        const first = SPECIAL_SETS[key]?.[0] || '';
        return `<div class="pa-special-row"><span class="pa-special-ic" data-pa-special="${key}" style="--ic:url('${this.app.loader.baseUrl}/assets/sprites/special/${first}')"></span><strong>${title}</strong></div>`;
    }

    render() {
        const body = this.el.querySelector('#pa-left-body');
        if (!body) return;
        if (this.activeTab === 'ST') {
            this._renderStHub(body);
        } else {
            if (this.subView === 'SEARCH') this._renderSearch(body);
            else if (this.subView === 'CHATS') this._renderChats(body);
            else this._renderOps(body);
        }
    }

    // ==================== 酒馆原生功能总控 ====================
    _renderStHub(body) {
        const base = this.app.loader.baseUrl;
        const info = this.app.bridge.getCurrentSessionInfo();
        const user = this.app.bridge.getUserPersonaInfo();
        const api = this.app.bridge.getApiStatus();
        const preset = this.app.bridge.getPresets();
        const books = this.app.bridge.getActiveWorldBooks();
        const rad = this.app.bridge.getContextRadiationInfo();
        const magics = this.app.bridge.getExtensionsMenuItems();

        const armorImg = rad.ratio >= 0.75 ? 'pa_condition_red.webp' : 'pa_condition_green.webp';
        body.innerHTML = `
            <div class="pa-armor-card">
                <img class="pa-armor-frame-img" src="${base}/assets/pa/${armorImg}" alt="HUD"/>
                <div class="pa-armor-meta">
                    ${this._badgeHtml('strength', '酒馆系统总控')}
                    <small>上下文负载 ${Math.round(rad.ratio * 100)}% (${rad.used}/${rad.max})</small>
                </div>
            </div>

            <div class="pa-st-group">
                <button type="button" class="pa-st-row" id="pa-goto-ops">
                    <span class="pa-av">${info.avatarUrl ? `<img src="${info.avatarUrl}" alt=""/>` : '◈'}</span>
                    <div class="pa-st-tx"><small>当前角色 · 切换档案</small><strong>${this._esc(info.charName)}</strong></div>
                    <span class="pa-st-go">›</span>
                </button>
                <button type="button" class="pa-st-row" data-native="persona">
                    <span class="pa-av">${user.avatarUrl ? `<img src="${user.avatarUrl}" alt=""/>` : '☺'}</span>
                    <div class="pa-st-tx"><small>居民人设</small><strong>${this._esc(user.name)}</strong></div>
                    <span class="pa-st-go">›</span>
                </button>
                <button type="button" class="pa-st-row" data-native="api">
                    <span class="pa-api-dot ${api.connected ? 'is-ok' : 'is-bad'}"></span>
                    <div class="pa-st-tx">
                        <small>API · ${this._esc(api.profileName || api.mainApi)}</small>
                        <strong>${api.connected ? this._esc(api.modelName) : '未连接 API'}</strong>
                    </div>
                    <span class="pa-st-go">›</span>
                </button>
            </div>

            <div class="pa-st-block">
                <div class="pa-st-block-head">
                    <span>当前预设</span>
                    <button type="button" class="pa-link-btn" data-native="preset">管理 ›</button>
                </div>
                ${preset.list.length ? `
                    <select class="pa-select" id="pa-quick-preset">
                        ${preset.list.map((p) => `<option value="${this._esc(p.value)}" ${p.selected ? 'selected' : ''}>${this._esc(p.label)}</option>`).join('')}
                    </select>
                ` : `<div class="pa-muted">${this._esc(preset.current || '点击右上角管理预设')}</div>`}
            </div>

            <div class="pa-st-block">
                <div class="pa-st-block-head">
                    <span>已挂载世界书 (${books.length})</span>
                    <button type="button" class="pa-link-btn" data-native="world">编辑 ›</button>
                </div>
                <div class="pa-tag-wrap">
                    ${books.length ? books.map((b) => `
                        <span class="pa-tag"><em>${b.scope}</em>${this._esc(b.name)}${b.scope === '全局' ? `<button type="button" class="pa-tag-x" data-unwi="${this._esc(b.value)}" title="取消勾选全局世界书">×</button>` : ''}</span>
                    `).join('') : '<span class="pa-muted">未挂载世界书</span>'}
                </div>
            </div>

            <div class="pa-shortcut-grid">
                ${NATIVE_SHORTCUTS.map((s) => `<button type="button" class="pa-shortcut-btn" data-native="${s.key}">${s.label}</button>`).join('')}
            </div>

            ${magics.length ? `
                <div class="pa-st-block">
                    <div class="pa-st-block-head"><span>扩展魔棒快捷 (${magics.length})</span></div>
                    <div class="pa-magic-wrap">
                        ${magics.slice(0, 12).map((m, i) => `<button type="button" class="pa-magic-pill" data-mg="${i}">${this._esc(m.label)}</button>`).join('')}
                    </div>
                </div>
            ` : ''}
        `;

        body.querySelector('#pa-goto-ops')?.addEventListener('click', () => {
            this.app.audio.playTabSwitch();
            this.subView = null;
            this.setTab('OPS');
        });
        body.querySelectorAll('[data-native]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.app.closeDrawers(true);
                this.app.bridge.openNativeDrawer(btn.dataset.native);
            });
        });
        body.querySelectorAll('[data-unwi]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.app.bridge.toggleWorldInfo(btn.dataset.unwi);
                this.app.audio.playSelectOff();
                setTimeout(() => this.render(), 100);
            });
        });
        body.querySelector('#pa-quick-preset')?.addEventListener('change', (e) => {
            this.app.audio.playHackPass();
            this.app.bridge.selectPreset(e.target.value);
        });
        body.querySelectorAll('[data-mg]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const item = magics[Number(btn.dataset.mg)];
                this.app.audio.playClick();
                this.app.closeDrawers();
                if (item) this.app.bridge.triggerNativeMenuItem(item.el);
            });
        });
    }

    // ==================== 避难所角色档案库 & 聊天检索/存档 ====================
    _renderOps(body) {
        const cur = this.app.bridge.getCurrentSessionInfo();
        const pins = this.app.config.pinnedChars || [];
        const allChars = this.app.bridge.getRecentCharacters(120, pins);

        body.innerHTML = `
            <div class="pa-ops-grid">
                <button type="button" class="pa-ops-btn" data-ops="search"><b>⌕</b><span>搜索聊天</span></button>
                <button type="button" class="pa-ops-btn" data-ops="chats"><b>☰</b><span>存档/新建</span></button>
                <button type="button" class="pa-ops-btn" data-ops="worldline"><b>⑂</b><span>世界线</span></button>
                <button type="button" class="pa-ops-btn" data-ops="vats"><b>◎</b><span>V.A.T.S.</span></button>
            </div>
            <div class="pa-sec-head">
                ${this._badgeHtml('charisma', `避难所档案库 (${allChars.length})`)}
                <button type="button" class="pa-link-btn" id="pa-open-native-chars">原生编辑 ›</button>
            </div>
            <input type="search" class="pa-input" id="pa-char-filter" placeholder="检索角色档案名..." value="${this._esc(this._charFilter || '')}" autocomplete="off"/>
            <div class="pa-recent-list" id="pa-char-list"></div>
        `;

        const renderList = () => {
            const listEl = body.querySelector('#pa-char-list');
            if (!listEl) return;
            const latestPins = this.app.config.pinnedChars || [];
            const latestChars = this.app.bridge.getRecentCharacters(120, latestPins);
            const q = (this._charFilter || '').trim().toLowerCase();
            const shown = q
                ? latestChars.filter((c) => c.name.toLowerCase().includes(q) || (c.creator || '').toLowerCase().includes(q))
                : latestChars.slice(0, 24);
            listEl.innerHTML = shown.length ? shown.map((r) => `
                <div class="pa-recent-item ${cur.charId === r.id ? 'is-cur' : ''}" data-char-id="${r.id}">
                    <span class="pa-av">${r.avatarUrl ? `<img src="${r.avatarUrl}" alt="" loading="lazy"/>` : '◈'}</span>
                    <div class="pa-recent-tx">
                        <strong>${this._esc(r.name)}</strong>
                        <small>${this._esc(r.lastPlayedText)}</small>
                    </div>
                    <button type="button" class="pa-pin-btn ${r.pinned ? 'is-on' : ''}" data-pin="${this._esc(r.avatar)}" title="置顶">★</button>
                </div>
            `).join('') : '<div class="pa-empty">未找到匹配角色档案</div>';

            listEl.querySelectorAll('[data-pin]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const av = btn.dataset.pin;
                    const list = Array.isArray(this.app.config.pinnedChars) ? [...this.app.config.pinnedChars] : [];
                    const idx = list.indexOf(av);
                    if (idx >= 0) list.splice(idx, 1); else list.unshift(av);
                    this.app.config.pinnedChars = list;
                    this.app.saveConfig();
                    this.app.audio.playSelectOn();
                    renderList();
                });
            });
            listEl.querySelectorAll('[data-char-id]').forEach((row) => {
                row.addEventListener('click', async () => {
                    this.app.audio.playHolotapeInsert();
                    this.app.closeDrawers();
                    await this.app.bridge.selectCharacter(Number(row.dataset.charId));
                });
            });
        };

        renderList();
        body.querySelector('#pa-open-native-chars')?.addEventListener('click', () => {
            this.app.closeDrawers(true);
            this.app.bridge.openNativeDrawer('chars');
        });
        body.querySelector('#pa-char-filter')?.addEventListener('input', (e) => {
            this._charFilter = e.target.value;
            renderList();
        });
        body.querySelectorAll('[data-ops]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const act = btn.dataset.ops;
                this.app.audio.playClick();
                if (act === 'search') { this.subView = 'SEARCH'; this.render(); }
                else if (act === 'chats') { this.subView = 'CHATS'; this.render(); }
                else if (act === 'worldline') { this.app.closeDrawers(); this.app.cockpit.openWorldline(); }
                else if (act === 'vats') { this.app.closeDrawers(); this.app.cockpit.toggleVats(); }
            });
        });
    }

    _renderSearch(body) {
        body.innerHTML = `
            <div class="pa-sub-head">
                <button type="button" class="pa-back-btn" id="pa-srch-back">‹ 返回</button>
                ${this._badgeHtml('perception', '搜索当前聊天')}
            </div>
            <input type="search" class="pa-input" id="pa-srch-input" placeholder="输入关键词搜索楼层..." autocomplete="off"/>
            <div class="pa-srch-hits" id="pa-srch-hits"><div class="pa-empty">输入关键词以检索当前对话</div></div>
        `;
        body.querySelector('#pa-srch-back')?.addEventListener('click', () => {
            this.app.audio.playClick();
            this.subView = null;
            this.render();
        });
        const inp = body.querySelector('#pa-srch-input');
        const hitsBox = body.querySelector('#pa-srch-hits');
        let timer = null;
        inp?.addEventListener('input', () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                const q = inp.value.trim();
                const hits = this.app.bridge.searchCurrentChat(q);
                if (!q) { hitsBox.innerHTML = '<div class="pa-empty">输入关键词以检索当前对话</div>'; return; }
                if (!hits.length) { hitsBox.innerHTML = '<div class="pa-empty">未找到匹配记录</div>'; return; }
                hitsBox.innerHTML = hits.map((h) => `
                    <button type="button" class="pa-hit-row" data-mid="${h.mesid}">
                        <div class="pa-hit-who">#${h.mesid} · ${this._esc(h.name)}</div>
                        <div class="pa-hit-sn">${this._esc(h.before)}<mark>${this._esc(h.match)}</mark>${this._esc(h.after)}</div>
                    </button>
                `).join('');
                hitsBox.querySelectorAll('[data-mid]').forEach((b) => {
                    b.addEventListener('click', async () => {
                        this.app.audio.playOk();
                        this.app.closeDrawers();
                        await this.app.bridge.jumpToMessage(Number(b.dataset.mid), q);
                    });
                });
            }, 220);
        });
    }

    async _renderChats(body) {
        body.innerHTML = `
            <div class="pa-sub-head">
                <button type="button" class="pa-back-btn" id="pa-chat-back">‹ 返回</button>
                ${this._badgeHtml('agility', '存档与新对话')}
            </div>
            <button type="button" class="pa-btn is-pri is-full" id="pa-new-chat-btn">+ 开启新对话（保留当前存档）</button>
            <div class="pa-chat-hist" id="pa-chat-hist"><div class="pa-empty">读取历史全息带...</div></div>
        `;
        body.querySelector('#pa-chat-back')?.addEventListener('click', () => {
            this.app.audio.playClick();
            this.subView = null;
            this.render();
        });
        body.querySelector('#pa-new-chat-btn')?.addEventListener('click', async () => {
            this.app.audio.playQuestActive();
            this.app.closeDrawers();
            await this.app.bridge.startNewChat(false);
        });
        const list = await this.app.bridge.getCharacterChats();
        const box = body.querySelector('#pa-chat-hist');
        if (!box) return;
        if (!list.length) { box.innerHTML = '<div class="pa-empty">暂无历史存档</div>'; return; }
        box.innerHTML = list.map((c) => `
            <button type="button" class="pa-hist-row ${c.isCurrent ? 'is-cur' : ''}" data-cfile="${this._esc(c.file)}">
                <strong>${c.isCurrent ? '▶ ' : ''}${this._esc(c.preview)}</strong>
                <small>${this._esc(c.date || c.file)}</small>
            </button>
        `).join('');
        box.querySelectorAll('[data-cfile]').forEach((b) => {
            b.addEventListener('click', async () => {
                this.app.audio.playHolotapeInsert();
                this.app.closeDrawers();
                await this.app.bridge.openChatFile(b.dataset.cfile);
            });
        });
    }

    _esc(s) {
        return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
}
