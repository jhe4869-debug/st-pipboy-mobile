// SillyTavern 移动端无损桥接层
// - 无损挂载原生 #top-settings-holder 面板至机甲顶部下拉全息投影（关闭 100% 归还原位）
// - 集成实时状态读取（角色/人设/API/模型/预设/全局+角色+聊天世界书/魔法棒条目）
// - 集成聊天搜索跳楼层、历史存档切换、世界线分支切换、真实上下文 Token 辐射计数
export class SillyTavernBridge {
    constructor(audio = null) {
        this.audio = audio;
        this.modalEl = null;
        this.mountedPanel = null;
        this.mountedKey = null;
        this.panelPlaceholder = document.createComment('pa-native-panel-home');
        this.prevDisplay = '';
        this.hadClosedDrawer = false;
        this._markTimer = null;
    }

    getContext() {
        return window.SillyTavern?.getContext ? window.SillyTavern.getContext() : null;
    }

    _plain(str) {
        return String(str || '')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    getCharacters() {
        const ctx = this.getContext();
        if (!ctx?.characters) return [];
        return ctx.characters.map((c, idx) => ({
            id: idx,
            avatar: c.avatar,
            name: c.name || '未知档案',
            creator: c.creator || '避难所科技',
            description: c.description || '',
            dateLastChat: Number(c.date_last_chat || 0),
            chatName: c.chat || '',
            avatarUrl: c.avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(c.avatar)}` : ''
        }));
    }

    getRecentCharacters(limit = 16, pinnedIds = []) {
        const chars = this.getCharacters();
        const pinSet = new Set(pinnedIds.map(String));
        const withHistory = chars.filter((c) => c.dateLastChat > 0 || c.chatName || pinSet.has(c.avatar));
        const pool = withHistory.length ? withHistory : chars;
        pool.sort((a, b) => {
            const pa = pinSet.has(a.avatar) ? 1 : 0;
            const pb = pinSet.has(b.avatar) ? 1 : 0;
            if (pa !== pb) return pb - pa;
            return b.dateLastChat - a.dateLastChat;
        });
        return pool.slice(0, limit).map((c) => ({
            ...c,
            pinned: pinSet.has(c.avatar),
            lastPlayedText: c.dateLastChat ? this._formatTime(c.dateLastChat) : '已有存档'
        }));
    }

    getCurrentSessionInfo() {
        const ctx = this.getContext();
        const group = ctx?.groupId
            ? (ctx.groups || []).find((g) => String(g.id) === String(ctx.groupId))
            : null;
        const char = !group && ctx?.characterId !== undefined && ctx?.characterId !== null
            ? ctx?.characters?.[ctx.characterId]
            : null;
        const chat = ctx?.chat || [];
        const lastMsg = chat.length > 0 ? chat[chat.length - 1] : null;
        return {
            hasActiveChat: Boolean(char || group),
            isGroup: Boolean(group),
            charId: char ? ctx.characterId : null,
            charAvatar: char?.avatar || '',
            groupId: group ? group.id : null,
            charName: group ? `[群聊] ${group.name || '联邦频道'}` : (char?.name || '未接入档案'),
            avatarUrl: char?.avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(char.avatar)}` : '',
            messageCount: chat.length,
            lastSnippet: lastMsg ? this._plain(lastMsg.mes).slice(0, 80) : '暂无通讯记录'
        };
    }

    getUserPersonaInfo() {
        const ctx = this.getContext();
        const pu = ctx?.powerUserSettings || {};
        const personas = pu.personas || {};
        const sel = document.querySelector('#user_avatar_block .avatar-container.selected');
        const candidates = [
            ctx?.user_avatar,
            window.user_avatar,
            sel?.getAttribute('imgfile'),
            ctx?.chatMetadata?.persona,
            pu.default_persona,
            Object.keys(personas).find((k) => personas[k] === ctx?.name1)
        ];
        const file = candidates.find((f) => typeof f === 'string' && f.trim()) || '';
        return {
            name: ctx?.name1 || '避难所居民',
            avatarUrl: file ? `/thumbnail?type=persona&file=${encodeURIComponent(file)}` : ''
        };
    }

    getApiStatus() {
        const ctx = this.getContext();
        const mainApi = ctx?.mainApi || document.querySelector('#main_api')?.value || 'openai';
        const ccSource = document.querySelector('#chat_completion_source')?.value || '';

        const sourceToSelector = {
            openai: '#model_openai_select',
            claude: '#model_claude_select',
            makersuite: '#model_google_select',
            vertexai: '#model_vertexai_select',
            openrouter: '#model_openrouter_select',
            custom: '#custom_model_id',
            deepseek: '#model_deepseek_select',
            mistralai: '#model_mistralai_select',
            xai: '#model_xai_select',
            groq: '#model_groq_select',
            cohere: '#model_cohere_select',
            perplexity: '#model_perplexity_select',
            moonshot: '#model_moonshot_select',
            siliconflow: '#model_siliconflow_select',
            volcengine: '#model_volcengine_select'
        };

        const readSelectVal = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return '';
            const raw = (el.value || '').trim();
            if (!raw) return '';
            if (el.tagName === 'SELECT') {
                return el.options?.[el.selectedIndex]?.text?.trim() || raw;
            }
            return raw;
        };

        const statusText = document.querySelector('#online_status_text')?.textContent?.trim() || '';
        const rawOnline = typeof ctx?.onlineStatus === 'string' ? ctx.onlineStatus.trim() : '';
        const connected = Boolean(rawOnline && rawOnline !== 'no_connection')
            || (statusText && !statusText.includes('No connection') && !statusText.includes('未连接'));

        const cleanOnline = (rawOnline && !['no_connection', 'Connected', '已连接'].includes(rawOnline)) ? rawOnline : '';
        const cleanStatus = (statusText && !statusText.includes('No connection') && !statusText.includes('未连接') && !['Connected', '已连接'].includes(statusText)) ? statusText : '';

        let modelName = cleanOnline || cleanStatus;
        if (!modelName && mainApi === 'openai' && ccSource) {
            modelName = ccSource === 'custom'
                ? (readSelectVal('#custom_model_id') || readSelectVal('#model_custom_select'))
                : (sourceToSelector[ccSource] ? readSelectVal(sourceToSelector[ccSource]) : '');
        }
        if (!modelName) {
            modelName = document.querySelector('#chat_completion_source option:checked')?.textContent?.trim() || mainApi || '未选择模型';
        }

        let profileName = '';
        try {
            const cm = ctx?.extensionSettings?.connectionManager;
            const found = cm?.profiles?.find((p) => p.id === cm.selectedProfile);
            profileName = found?.name || '';
        } catch { /* ignore */ }
        if (!profileName) {
            profileName = document.querySelector('#connection_profiles option:checked')?.textContent?.trim() || '';
        }

        return {
            mainApi: ccSource || mainApi,
            profileName,
            modelName,
            connected,
            statusText: connected ? 'ONLINE' : 'OFFLINE'
        };
    }

    getPresets() {
        const ctx = this.getContext();
        const mainApi = ctx?.mainApi || document.querySelector('#main_api')?.value || 'openai';
        const apiSelectMap = {
            openai: '#settings_preset_openai',
            textgenerationwebui: '#settings_preset_textgenerationwebui',
            kobold: '#settings_preset_kobold',
            koboldhorde: '#settings_preset_kobold',
            novel: '#settings_preset_novel'
        };
        const preferred = apiSelectMap[mainApi];
        const select = (preferred && document.querySelector(preferred))
            || document.querySelector('#settings_preset_openai')
            || document.querySelector('#settings_preset_textgenerationwebui')
            || document.querySelector('#settings_preset_kobold')
            || document.querySelector('#settings_preset_novel');
        if (!select) return { current: '', list: [], selectEl: null };
        const list = Array.from(select.options || []).map((opt) => ({
            value: opt.value,
            label: opt.textContent?.trim() || opt.value,
            selected: opt.selected
        }));
        const current = list.find((item) => item.selected)?.label || '';
        return { current, list, selectEl: select };
    }

    selectPreset(value) {
        const { selectEl } = this.getPresets();
        if (!selectEl) return false;
        selectEl.value = value;
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        if (window.jQuery) window.jQuery(selectEl).val(value).trigger('change');
        return true;
    }

    getActiveWorldBooks() {
        const ctx = this.getContext();
        const TH = window.TavernHelper;
        const out = [];
        const isPlaceholder = (s) => !s || /^[-—–\s]*(none|无|请选择|select)/i.test(s);
        const add = (name, scope, value = '') => {
            const n = name && String(name).trim();
            if (n && !isPlaceholder(n) && !out.some((x) => x.name === n && x.scope === scope)) {
                out.push({ name: n, scope, value: value || n });
            }
        };

        // 全局世界书：严格以酒馆原生的 #world_info 真实选中项为准（过滤空值与占位项，避免误报）
        const wiSel = document.querySelector('#world_info');
        if (wiSel && wiSel.tagName === 'SELECT') {
            Array.from(wiSel.selectedOptions || []).forEach((o) => {
                if (o.disabled || !String(o.value || '').trim()) return;
                add(o.textContent, '全局', o.value);
            });
        } else {
            try {
                if (TH?.getGlobalWorldbookNames) {
                    (TH.getGlobalWorldbookNames() || []).forEach((n) => add(n, '全局'));
                }
            } catch { /* ignore */ }
        }

        // 角色绑定世界书（仅在已接入角色时读取）
        const ch = ctx && !ctx.groupId && ctx.characterId !== undefined && ctx.characterId !== null
            ? ctx.characters?.[ctx.characterId]
            : null;
        if (ch) {
            let gotChar = false;
            try {
                if (TH?.getCharWorldbookNames) {
                    const r = TH.getCharWorldbookNames('current');
                    add(r?.primary, '角色');
                    (r?.additional || []).forEach((n) => add(n, '角色'));
                    gotChar = true;
                }
            } catch { /* ignore */ }
            if (!gotChar) add(ch?.data?.extensions?.world, '角色');
        }

        // 当前聊天绑定世界书（仅在已进入聊天时读取）
        if (ctx?.chatId || ctx?.groupId) {
            let gotChat = false;
            try {
                if (TH?.getChatWorldbookName) {
                    add(TH.getChatWorldbookName('current'), '聊天');
                    gotChat = true;
                }
            } catch { /* ignore */ }
            if (!gotChat) add(ctx?.chatMetadata?.world_info, '聊天');
        }

        return out;
    }

    getWorldInfoList() {
        const select = document.querySelector('#world_info');
        if (!select) return [];
        return Array.from(select.options || [])
            .filter((opt) => opt.value !== '')
            .map((opt) => ({
                value: opt.value,
                name: opt.textContent?.trim() || opt.value,
                active: opt.selected
            }));
    }

    toggleWorldInfo(value) {
        const select = document.querySelector('#world_info');
        if (!select) return false;
        const opt = Array.from(select.options || []).find((o) => o.value === value || o.textContent?.trim() === value);
        if (!opt) return false;
        const nextSelected = !opt.selected;
        opt.selected = nextSelected;
        if (window.jQuery) {
            const $sel = window.jQuery(select);
            const vals = Array.from(select.selectedOptions || []).map((o) => o.value).filter(Boolean);
            $sel.val(vals).trigger('change');
        } else {
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return true;
    }



    // ==================== 搜索当前聊天 & 跳转楼层 ====================
    searchCurrentChat(query) {
        const q = String(query || '').trim();
        if (!q) return [];
        const ctx = this.getContext();
        const chat = ctx?.chat || [];
        const lq = q.toLowerCase();
        const hits = [];
        for (let i = chat.length - 1; i >= 0 && hits.length < 40; i--) {
            const m = chat[i];
            if (!m) continue;
            const text = this._plain(m.mes);
            const idx = text.toLowerCase().indexOf(lq);
            if (idx < 0) continue;
            const start = Math.max(0, idx - 26);
            const end = Math.min(text.length, idx + q.length + 34);
            hits.push({
                mesid: i,
                name: m.name || (m.is_user ? '我' : '角色'),
                before: (start > 0 ? '…' : '') + text.slice(start, idx),
                match: text.slice(idx, idx + q.length),
                after: text.slice(idx + q.length, end) + (end < text.length ? '…' : '')
            });
        }
        return hits;
    }

    async jumpToMessage(mesid, highlightQuery = '') {
        const find = () => document.querySelector(`#chat .mes[mesid="${mesid}"]`);
        let el = find();
        if (!el) {
            const ctx = this.getContext();
            if (typeof ctx?.executeSlashCommandsWithOptions === 'function') {
                try {
                    await ctx.executeSlashCommandsWithOptions(`/chat-jump ${mesid}`, { showOutput: false });
                } catch { /* ignore */ }
                for (let i = 0; i < 20 && !(el = find()); i++) {
                    await new Promise((r) => setTimeout(r, 80));
                }
            }
        }
        if (!el) return false;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.remove('pa-jump-flash');
        void el.offsetWidth;
        el.classList.add('pa-jump-flash');
        clearTimeout(this._markTimer);
        this._markTimer = setTimeout(() => el.classList.remove('pa-jump-flash'), 2200);
        return true;
    }

    // ==================== 历史存档列表与切换 ====================
    async getCharacterChats() {
        const ctx = this.getContext();
        if (!ctx) return [];
        const curId = String((typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : ctx.chatId) || '').replace(/\.jsonl$/, '');
        if (ctx.groupId) {
            const g = (ctx.groups || []).find((x) => String(x.id) === String(ctx.groupId));
            return ((g?.chats) || []).slice().reverse().map((id) => ({
                file: String(id),
                preview: String(id),
                date: '',
                isCurrent: String(id) === curId
            }));
        }
        const ch = ctx.characters?.[ctx.characterId];
        if (!ch?.avatar) return [];
        try {
            const res = await fetch('/api/characters/chats', {
                method: 'POST',
                headers: ctx.getRequestHeaders(),
                body: JSON.stringify({ avatar_url: ch.avatar })
            });
            if (!res.ok) return [];
            let data = await res.json();
            if (!Array.isArray(data)) data = Object.values(data || {});
            return data
                .filter((x) => x?.file_name)
                .map((x) => {
                    const file = String(x.file_name).replace(/\.jsonl$/, '');
                    return {
                        file,
                        preview: this._plain(x.mes).slice(0, 70) || file,
                        date: String(x.last_mes || ''),
                        isCurrent: file === curId
                    };
                });
        } catch {
            return [];
        }
    }

    async openChatFile(file) {
        const ctx = this.getContext();
        if (!ctx || !file) return false;
        try {
            if (ctx.groupId && typeof ctx.openGroupChat === 'function') {
                await ctx.openGroupChat(ctx.groupId, file);
                return true;
            }
            if (!ctx.groupId && typeof ctx.openCharacterChat === 'function') {
                await ctx.openCharacterChat(file);
                return true;
            }
        } catch {
            return false;
        }
        return false;
    }

    async selectCharacter(charId) {
        const ctx = this.getContext();
        try {
            if (typeof ctx?.selectCharacterById === 'function') {
                await ctx.selectCharacterById(charId);
                return true;
            }
            const el = document.querySelector(`.character_select[chid="${charId}"]`);
            if (el) {
                el.click();
                return true;
            }
        } catch { /* ignore */ }
        return false;
    }

    // ==================== 机甲顶部下拉原生面板全息弹窗 ====================
    openNativeDrawer(key) {
        this.closeNativeDrawer(true);

        const panelMap = {
            api:     { title: 'ROBCO // API 通讯链路', selectors: ['#rm_api_block'] },
            preset:  { title: 'ROBCO // 预设与提示词', selectors: ['#left-nav-panel'] },
            world:   { title: 'ROBCO // 联邦世界书',   selectors: ['#WorldInfo'] },
            persona: { title: 'ROBCO // 居民人设',     selectors: ['#PersonaManagement', '#persona-management-block'] },
            ext:     { title: 'ROBCO // 扩展与脚本',   selectors: ['#rm_extensions_block'] },
            chars:   { title: 'ROBCO // 角色与存档',   selectors: ['#right-nav-panel'] },
            format:  { title: 'ROBCO // 高级格式化',   selectors: ['#AdvancedFormatting'] },
            user:    { title: 'ROBCO // 用户设置',     selectors: ['#user-settings-block'] },
            bg:      { title: 'ROBCO // 背景管理',     selectors: ['#Backgrounds'] }
        };

        const info = panelMap[key];
        if (!info) return false;

        let panelEl = null;
        for (const sel of info.selectors) {
            panelEl = document.querySelector(sel);
            if (panelEl) break;
        }
        if (!panelEl || !panelEl.parentNode) {
            this.audio?.playHackFail();
            return false;
        }

        const modal = this._ensureModal();
        const titleEl = modal.querySelector('#pa-robco-title');
        const bodyEl = modal.querySelector('#pa-robco-body');
        if (titleEl) titleEl.textContent = info.title;

        this.prevDisplay = panelEl.style.display;
        this.hadClosedDrawer = panelEl.classList.contains('closedDrawer');
        panelEl.parentNode.insertBefore(this.panelPlaceholder, panelEl);
        bodyEl.appendChild(panelEl);

        if (this.hadClosedDrawer) {
            panelEl.classList.remove('closedDrawer');
            panelEl.classList.add('openDrawer');
        }
        panelEl.classList.add('pa-mounted-native-panel');
        if (panelEl.style.display === 'none') {
            panelEl.style.display = '';
        }
        this.mountedPanel = panelEl;
        this.mountedKey = key;
        modal.dataset.panelKey = key;
        bodyEl.scrollTop = 0;
        bodyEl.scrollLeft = 0;

        modal.classList.remove('pa-hidden');
        requestAnimationFrame(() => modal.classList.add('is-open'));
        this.audio?.playPanelOpen();
        return true;
    }

    closeNativeDrawer(silent = false) {
        if (this.mountedPanel) {
            this.mountedPanel.classList.remove('pa-mounted-native-panel');
            if (this.hadClosedDrawer) {
                this.mountedPanel.classList.remove('openDrawer');
                this.mountedPanel.classList.add('closedDrawer');
            }
            this.mountedPanel.style.display = this.prevDisplay;
            if (this.panelPlaceholder.parentNode) {
                this.panelPlaceholder.parentNode.insertBefore(this.mountedPanel, this.panelPlaceholder);
                this.panelPlaceholder.parentNode.removeChild(this.panelPlaceholder);
            }
            this.mountedPanel = null;
            this.mountedKey = null;
            this.hadClosedDrawer = false;
            if (!silent) this.audio?.playPanelClose();
        }
        if (this.modalEl) {
            this.modalEl.classList.remove('is-open');
            this.modalEl.classList.add('pa-hidden');
        }
    }

    isNativeDrawerOpen() {
        return Boolean(this.mountedPanel);
    }

    _ensureModal() {
        if (!this.modalEl) {
            const modal = document.createElement('div');
            modal.id = 'pa-robco-modal';
            modal.className = 'pa-robco-backdrop pa-hidden';
            modal.innerHTML = `
                <div class="pa-robco-sheet" role="dialog" aria-modal="true">
                    <header class="pa-robco-header">
                        <span id="pa-robco-title">ROBCO TERMINAL</span>
                        <button type="button" class="pa-robco-close" id="pa-robco-close">收起 ✕</button>
                    </header>
                    <div class="pa-robco-body" id="pa-robco-body"></div>
                </div>
            `;
            document.body.appendChild(modal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeNativeDrawer();
            });
            modal.querySelector('#pa-robco-close')?.addEventListener('click', () => this.closeNativeDrawer());
            this.modalEl = modal;
        }
        return this.modalEl;
    }

    // ==================== 聊天与生成控制 ====================
    stopGeneration() {
        const stopBtn = document.querySelector('#mes_stop');
        if (stopBtn) {
            stopBtn.click();
            return true;
        }
        const ctx = this.getContext();
        if (typeof ctx?.stopGeneration === 'function') {
            ctx.stopGeneration();
            return true;
        }
        return false;
    }

    regenerateLast() {
        const btn = document.querySelector('#option_regenerate');
        if (btn) { btn.click(); return true; }
        return false;
    }

    continueLast() {
        const btn = document.querySelector('#option_continue');
        if (btn) { btn.click(); return true; }
        return false;
    }

    impersonateUser() {
        const btn = document.querySelector('#option_impersonate');
        if (btn) { btn.click(); return true; }
        return false;
    }

    async startNewChat(deleteCurrent = false) {
        const ctx = this.getContext();
        if (typeof ctx?.doNewChat === 'function') {
            await ctx.doNewChat({ deleteCurrentChat: deleteCurrent });
            return true;
        }
        const btn = document.querySelector('#option_start_new_chat');
        if (btn) { btn.click(); return true; }
        return false;
    }

    // ==================== 零冲突原生菜单读取（不再受父级隐藏影响，100% 稳定读取与触发） ====================
    getOptionsMenuItems() {
        const root = document.querySelector('#options .options-content') || document.querySelector('#options');
        const items = [];
        const seen = new Set();
        if (root) {
            root.querySelectorAll('a, .option-div, [id^="option_"]').forEach((el) => {
                if (el.tagName === 'HR' || el.hidden || el.style.display === 'none' || el.classList.contains('displayNone') || el.classList.contains('hidden')) return;
                const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
                if (!label || seen.has(label)) return;
                seen.add(label);
                const target = el.tagName === 'A' ? el : (el.querySelector('a') || el);
                const iconEl = el.querySelector('i');
                items.push({ label: label.slice(0, 28), iconClass: iconEl ? iconEl.className : '', el: target });
            });
        }
        if (!items.length) {
            const fallbackIds = [
                ['#option_start_new_chat', '开始新聊天'],
                ['#option_select_chat', '管理历史存档'],
                ['#option_delete_mes', '删除消息'],
                ['#option_regenerate', '重新生成'],
                ['#option_continue', '继续生成'],
                ['#option_impersonate', '扮演用户'],
                ['#option_close_chat', '关闭当前聊天']
            ];
            fallbackIds.forEach(([sel, label]) => {
                const el = document.querySelector(sel);
                if (el) items.push({ label, iconClass: '', el });
            });
        }
        return items;
    }

    getExtensionsMenuItems() {
        const menu = document.querySelector('#extensionsMenu');
        if (!menu) return [];
        const items = [];
        const seen = new Set();
        const scan = (container) => {
            for (const el of container.children) {
                if (el.tagName === 'HR' || el.style.display === 'none' || el.classList.contains('displayNone')) continue;
                if (el.classList.contains('extension_container') && el.children.length) {
                    scan(el);
                    continue;
                }
                const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
                if (!label || seen.has(label)) continue;
                seen.add(label);
                const target = el.querySelector('a, .list-group-item, [role="button"]') || el;
                const iconEl = el.querySelector('i');
                items.push({ label: label.slice(0, 28), iconClass: iconEl ? iconEl.className : '', el: target });
            }
        };
        scan(menu);
        return items;
    }

    triggerNativeMenuItem(el) {
        if (!el) return false;
        try {
            el.click();
            return true;
        } catch {
            return false;
        }
    }

    // ==================== 零冲突 QR 快捷回复与扩展按钮代理读取（绝不拆离酒馆原生 #qr--bar） ====================
    getQuickReplyItems() {
        const items = [];
        const seen = new Set();
        const isHidden = (el) => {
            if (!el) return true;
            if (el.hidden || el.style?.display === 'none' || el.classList?.contains('displayNone') || el.classList?.contains('hidden')) return true;
            return false;
        };
        const pushDomBtn = (el) => {
            if (!el || isHidden(el)) return;
            const label = (el.querySelector?.('.qr--button-label')?.textContent || el.textContent || el.getAttribute?.('title') || '').replace(/\s+/g, ' ').trim();
            if (!label) return;
            const key = `dom:${label}`;
            if (seen.has(key)) return;
            seen.add(key);
            items.push({ label: label.slice(0, 26), title: el.getAttribute?.('title') || label, el });
        };

        // 1. 直接读取酒馆原生 Quick Reply 按钮（保留在原生 DOM 内，事件永不失联）
        document.querySelectorAll('#qr--bar .qr--button, .qr--bar .qr--button, .qr--buttons .qr--button').forEach((btn) => {
            const group = btn.closest?.('.qr--buttons');
            if (group && isHidden(group)) return;
            pushDomBtn(btn);
        });

        // 2. 扫描 #form_sheld / #send_form 下酒馆助手等第三方扩展注入的脚本按钮
        const coreIds = new Set([
            'send_form', 'nonQRFormItems', 'send_textarea', 'leftSendForm', 'rightSendForm',
            'send_but', 'mes_stop', 'options', 'extensionsMenu', 'media_attachment_container',
            'qr--bar', 'form_sheld', 'send_but_sheld', 'curEditTextarea', 'dialogue_del_mes',
            'qr--popoutTrigger', 'sd_gen_progress'
        ]);
        const containers = [document.querySelector('#form_sheld'), document.querySelector('#send_form')].filter(Boolean);
        for (const container of containers) {
            for (const child of Array.from(container.children || [])) {
                if (!child || child.nodeType !== 1 || coreIds.has(child.id) || isHidden(child)) continue;
                if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') continue;
                const idCls = `${child.id || ''} ${child.className || ''}`;
                if (!/qr|script|button|tavern|th[-_]/i.test(idCls)) continue;
                child.querySelectorAll('.qr--button, button, .menu_button, [role="button"]').forEach(pushDomBtn);
            }
        }

        // 3. 兜底：若原生栏未渲染出 DOM，直接通过 quickReplyApi 读取已启用的全局/聊天快捷回复
        if (!items.length) {
            try {
                const api = window.quickReplyApi;
                const ctx = this.getContext();
                const cfg = ctx?.extensionSettings?.quickReplyV2?.config;
                const chatCfg = ctx?.chatMetadata?.quick_reply?.config;
                const setNames = [];
                const addSet = (n) => { if (n && !setNames.includes(n)) setNames.push(n); };
                (cfg?.setList || []).forEach((s) => { if (s?.isVisible !== false) addSet(s?.set?.name || s?.name); });
                (chatCfg?.setList || []).forEach((s) => { if (s?.isVisible !== false) addSet(s?.set?.name || s?.name); });
                if (api?.listQuickReplies) {
                    for (const setName of setNames) {
                        const qrs = api.listQuickReplies(setName) || [];
                        for (const qr of qrs) {
                            const label = typeof qr === 'string' ? qr : (qr?.label || '');
                            if (!label || qr?.isHidden) continue;
                            const key = `api:${setName}:${label}`;
                            if (seen.has(key)) continue;
                            seen.add(key);
                            items.push({ label: label.slice(0, 26), title: qr?.title || label, setName, qrLabel: label });
                        }
                    }
                }
            } catch { /* ignore */ }
        }
        return items;
    }

    async triggerQuickReplyItem(item) {
        if (!item) return false;
        try {
            if (item.el && typeof item.el.click === 'function') {
                item.el.click();
                return true;
            }
            if (item.setName && item.qrLabel && window.quickReplyApi?.executeQuickReply) {
                await window.quickReplyApi.executeQuickReply(item.setName, item.qrLabel);
                return true;
            }
        } catch { /* ignore */ }
        return false;
    }

    closeAllFloatingMenus() {
        // 由 CockpitView 自身的 #pa-action-popover 统一管理
    }

    // ==================== 上下文辐射 RADS 计算 ====================
    getContextRadiationInfo() {
        const ctx = this.getContext();
        const chat = ctx?.chat || [];
        const mainApi = ctx?.mainApi || document.querySelector('#main_api')?.value || 'openai';
        const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 1024 ? n : 0; };

        let maxCtx = 0;
        if (mainApi === 'openai') {
            maxCtx = Math.max(
                num(document.querySelector('#openai_max_context_counter')?.value),
                num(ctx?.chatCompletionSettings?.openai_max_context),
                num(document.querySelector('#openai_max_context')?.value)
            );
        }
        if (!maxCtx) {
            for (const c of [ctx?.maxContext, document.querySelector('#max_context_counter')?.value, document.querySelector('#max_context')?.value]) {
                const n = num(c);
                if (n) { maxCtx = n; break; }
            }
        }
        if (!maxCtx) maxCtx = 128000;
        if (!chat.length) return { used: 0, max: maxCtx, ratio: 0 };

        let est = 0;
        for (let i = 0; i < chat.length; i++) {
            const m = chat[i];
            if (typeof m?.extra?.token_count === 'number' && m.extra.token_count > 0) {
                est += m.extra.token_count;
            } else {
                est += Math.ceil(this._plain(m?.mes).length * 0.45);
            }
        }
        return { used: est, max: maxCtx, ratio: Math.max(0, Math.min(1, est / maxCtx)) };
    }

    // ==================== 世界线分支 ====================
    getWorldlines() {
        const ctx = this.getContext();
        const info = this.getCurrentSessionInfo();
        const chat = ctx?.chat || [];
        const char = (!info.isGroup && ctx?.characterId !== undefined && ctx?.characterId !== null)
            ? ctx?.characters?.[ctx.characterId]
            : null;

        let rawList = [];
        let currentIndex = 0;
        const charFull = char ? [
            String(char.first_mes || char.data?.first_mes || chat[0]?.mes || ''),
            ...(Array.isArray(char.data?.alternate_greetings) ? char.data.alternate_greetings.map((s) => String(s || '')) : [])
        ] : [];
        if (chat.length > 0 && Array.isArray(chat[0]?.swipes) && chat[0].swipes.length > 0) {
            rawList = chat[0].swipes.map((s) => String(s || ''));
            if (charFull.length > rawList.length) {
                rawList = charFull;
            }
            currentIndex = Math.max(0, Math.min(Number(chat[0].swipe_id || 0), rawList.length - 1));
        } else if (charFull.length > 0) {
            rawList = charFull;
        } else if (chat.length > 0 && chat[0]?.mes) {
            rawList = [String(chat[0].mes)];
        }

        const items = rawList.map((raw, idx) => {
            const plain = this._plain(raw);
            return {
                index: idx,
                label: `世界线 ${String(idx + 1).padStart(2, '0')}`,
                preview: plain ? (plain.length > 96 ? `${plain.slice(0, 96)}…` : plain) : '（空白开场白）',
                isCurrent: idx === currentIndex
            };
        });

        return { hasActiveChat: info.hasActiveChat, isGroup: info.isGroup, charName: info.charName, messageCount: chat.length, currentIndex, items };
    }

    async switchWorldlineInPlace(index) {
        const ctx = this.getContext();
        const chat = ctx?.chat;
        if (!ctx || !Array.isArray(chat) || !chat.length) return false;
        const msg0 = chat[0];
        const char = ctx.characterId != null ? ctx.characters?.[ctx.characterId] : null;
        if (!Array.isArray(msg0.swipes) || msg0.swipes.length <= index) {
            const first = String(char?.first_mes || char?.data?.first_mes || msg0.mes || '');
            const alts = Array.isArray(char?.data?.alternate_greetings) ? char.data.alternate_greetings.map((s) => String(s || '')) : [];
            const full = [first, ...alts];
            if (full.length > (msg0.swipes?.length || 0)) msg0.swipes = full;
        }
        if (!Array.isArray(msg0.swipes) || index < 0 || index >= msg0.swipes.length) return false;

        msg0.swipe_id = index;
        msg0.mes = msg0.swipes[index];
        if (typeof ctx.updateMessageBlock === 'function') {
            ctx.updateMessageBlock(0, msg0);
        }
        if (ctx.eventSource?.emit && ctx.event_types?.MESSAGE_SWIPED) {
            try { await ctx.eventSource.emit(ctx.event_types.MESSAGE_SWIPED, 0); } catch { /* ignore */ }
        }
        if (typeof ctx.saveChat === 'function') {
            try { await ctx.saveChat(); } catch { /* ignore */ }
        }
        return true;
    }

    async startNewChatWithWorldline(index) {
        const ctx = this.getContext();
        if (!ctx) return false;
        if (typeof ctx.saveChat === 'function') {
            try { await ctx.saveChat(); } catch { /* ignore */ }
        }
        const waitChanged = new Promise((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                if (ctx.eventSource?.removeListener && ctx.event_types?.CHAT_CHANGED) {
                    ctx.eventSource.removeListener(ctx.event_types.CHAT_CHANGED, finish);
                }
                resolve();
            };
            if (ctx.eventSource?.on && ctx.event_types?.CHAT_CHANGED) {
                ctx.eventSource.on(ctx.event_types.CHAT_CHANGED, finish);
            }
            setTimeout(finish, 2000);
        });
        await this.startNewChat(false);
        await waitChanged;
        await new Promise((r) => setTimeout(r, 180));
        return this.switchWorldlineInPlace(index);
    }

    _formatTime(ts) {
        try {
            const d = new Date(ts);
            return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        } catch {
            return '最近游玩';
        }
    }
}
