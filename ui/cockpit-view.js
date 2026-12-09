// 动力装甲头盔第一人称主视界（经典磷光绿）
// - 可切换 T-60 / X-01 / T-51 原版面甲内框 + CRT 扫线与雪花
// - 无损挂载 #chat / #send_textarea / #qr--bar / #media_attachment_container
// - 贴边「棘轮刻度滚条」：左手大拇指上下搓动滚屏 + 惯性滑动 + 咔嗒机械声 + 震动反馈
// - window.visualViewport 软键盘弹出自适应聚焦模式
// - 顶部罗盘 + 悬浮同步歌词 + 左下 RADS + 右下 CORE 核融核心 + V.A.T.S. 轮盘 + 世界线分支
import { getSyncedLyric } from '../core/radio-lyrics.js';

const GEN_FRAMES = Array.from({ length: 14 }, (_, i) => `intelligence/${String(i + 1).padStart(2, '0')}.png`);
const IDLE_FRAMES = Array.from({ length: 7 }, (_, i) => `luck/${String(i + 1).padStart(2, '0')}.png`);
const SCENE_ORDER = ['red-rocket', 'vault-111', 'diamond-city', 'goodneighbor', 'prydwen', 'glowing-sea'];

const FUSION_CORE_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M9 2h6M7 9h10M7 15h10M12 10.5l-1.5 2h3L12 14.5"/></svg>`;

export class CockpitView {
    constructor(rootEl, app) {
        this.rootEl = rootEl;
        this.app = app;

        this.isGenerating = false;
        this.isVatsOpen = false;
        this.isWorldlineOpen = false;
        this.pureView = false;
        this.qrOpen = false;
        this._qrUserCollapsed = false;
        this._chatObserver = null;
        this._formObserver = null;
        this._qrSyncTimer = null;
        this._extraBars = [];

        this.chatPlaceholder = document.createComment('pa-chat-home');
        this.qrPlaceholder = document.createComment('pa-qr-home');
        this.taPlaceholder = document.createComment('pa-ta-home');
        this.attachPlaceholder = document.createComment('pa-attach-home');
        this.delMesPlaceholder = document.createComment('pa-delmes-home');
        this.mounted = { chat: false, qr: false, ta: false, attach: false, delMes: false };
        this._origPlaceholder = null;

        this.miniIdx = 0;
        this.miniTimer = null;
        this.lyricTimer = null;
        this.staticTimer = null;
        this.lastLyric = '';
        this.lastTrackUrl = '';

        // 陀螺仪 360° 罗盘状态（专注安卓端）
        this.gyroEnabled = true;
        this.gyroActive = false;
        this._gyroBound = false;
        this._gyroSource = null; // 'abs' | 'rel' | 'motion'
        this._gyroZeroOffset = 0;
        this._gyroRawHeading = 0;
        this._gyroHeading = 0;
        this._gyroTarget = 0;
        this._gyroRaf = 0;
        this._gyroLastMotionTs = 0;

        // 棘轮滚条状态
        this._rulerOffset = 0;
        this._rulerVelocity = 0;
        this._rulerInertiaRaf = 0;

        this.el = document.createElement('section');
        this.el.id = 'pa-cockpit-view';
        this.el.className = 'pa-cockpit';
        this.el.innerHTML = this._template();
        this.rootEl.appendChild(this.el);

        this._bindEvents();
        this._bindScrollRuler();
        this._bindEdgeSwipes();
        this._bindVisualViewport();
        this._initGyroCompass();
    }

    _template() {
        return `
            <!-- 动力装甲头盔面甲覆层 + CRT 扫线与闪屏 -->
            <div class="pa-scanline-layer" aria-hidden="true"></div>
            <div class="pa-static-flash" id="pa-static-flash" aria-hidden="true"></div>

            <!-- 顶部极细动力装甲罗盘与状态眉 -->
            <header class="pa-hud-top" id="pa-hud-top">
                <div class="pa-top-left-meta">
                    <span class="pa-live-dot" id="pa-live-dot"></span>
                    <strong id="pa-char-name">联邦通讯终端</strong>
                    <span class="pa-msg-count" id="pa-msg-count">0 条</span>
                </div>
                <button type="button" class="pa-compass-wrap" id="pa-compass-wrap" title="点击校准陀螺仪罗盘">
                    <span class="pa-compass-caret">▼</span>
                    <div class="pa-compass-track" id="pa-compass-track">
                        <span>S</span><span>·</span><span>SW</span><span>·</span><strong>W</strong><span>·</span><span>NW</span><span>·</span><strong>N</strong><span>·</span><span>NE</span><span>·</span><strong>E</strong><span>·</span><span>SE</span><span>·</span><span>S</span><span>·</span><span>SW</span><span>·</span><strong>W</strong><span>·</span><span>NW</span><span>·</span><strong>N</strong><span>·</span><span>NE</span><span>·</span><strong>E</strong><span>·</span><span>SE</span><span>·</span><span>S</span><span>·</span><span>SW</span><span>·</span><strong>W</strong><span>·</span><span>NW</span><span>·</span><strong>N</strong><span>·</span><span>NE</span><span>·</span><strong>E</strong><span>·</span><span>SE</span><span>·</span>
                    </div>
                </button>
                <div class="pa-top-right-meta">
                    <span class="pa-weather-ic" id="pa-weather-ic"></span>
                    <span id="pa-weather-text">红火箭 · 黄昏微风</span>
                </div>
            </header>

            <!-- 顶部悬浮同步歌词（开关控制） -->
            <div class="pa-float-lyric pa-hidden" id="pa-float-lyric">
                <span class="pa-lyric-note">♪</span>
                <span id="pa-lyric-text"></span>
            </div>

            <!-- 左侧拉耳（酒馆原生功能：预设/世界书/档案/API/人设） -->
            <div class="pa-left-rail">
                <button type="button" class="pa-edge-tab is-left" id="pa-tab-left" title="展开左副屏（酒馆预设/世界书/档案/设置）">
                    <span class="pa-tab-arrow">◄</span>
                    <span class="pa-tab-label">酒馆·功能</span>
                </button>
            </div>

            <!-- 右侧贴边「棘轮刻度滚条」 + 右侧拉耳（辐射独有：电台/地图/特长/调校） -->
            <div class="pa-right-rail">
                <div class="pa-scroll-ruler" id="pa-scroll-ruler" aria-label="棘轮刻度滚条（上下滑动翻页）">
                    <div class="pa-ruler-track" id="pa-ruler-track"></div>
                    <div class="pa-ruler-thumb"></div>
                </div>
                <button type="button" class="pa-edge-tab is-right" id="pa-tab-right" title="展开右副屏（电台/地图/特长/界面调校）">
                    <span class="pa-tab-label">辐射·终端</span>
                    <span class="pa-tab-arrow">►</span>
                </button>
            </div>

            <!-- 左下 RADS 表盘 + 一键展开/收起 QR 快捷回复 -->
            <button type="button" class="pa-corner-gauge is-bl is-clickable" id="pa-gauge-rads" title="点击展开/收起 QR 快捷回复（同时显示上下文辐射）">
                <svg class="pa-arc-svg" viewBox="0 0 64 38" width="58" height="34" aria-hidden="true">
                    <path d="M6 34 A26 26 0 0 1 58 34" fill="none" stroke="rgba(var(--pa-r),var(--pa-g),var(--pa-b),0.22)" stroke-width="4" stroke-linecap="round"/>
                    <path id="pa-rads-arc" d="M6 34 A26 26 0 0 1 58 34" fill="none" stroke="var(--pa-color)" stroke-width="4" stroke-linecap="round" stroke-dasharray="82" stroke-dashoffset="78"/>
                </svg>
                <div class="pa-gauge-val" id="pa-rads-val">0%</div>
                <div class="pa-gauge-tag">QR · RADS</div>
            </button>

            <!-- 右下 CORE 核融核心 + S.P.E.C.I.A.L. 小人 -->
            <div class="pa-corner-gauge is-br" id="pa-gauge-core" title="核融核心状态">
                <div class="pa-core-row">
                    <span class="pa-mini-vb" id="pa-mini-vb"></span>
                    <span class="pa-core-ic" id="pa-core-ic">${FUSION_CORE_SVG}</span>
                </div>
                <div class="pa-gauge-tag" id="pa-core-status">CORE OK</div>
            </div>

            <!-- 纯净背景模式下的浮动恢复按钮 -->
            <button type="button" class="pa-pure-restore pa-hidden" id="pa-pure-restore">恢复界面</button>

            <!-- 中央主舞台：未选角色时显示专属辐射全息磁带接入台，进入聊天后切回阅读区 -->
            <main class="pa-stage-main" id="pa-stage-main">
                <section class="pa-vault-lobby pa-hidden" id="pa-vault-lobby" aria-label="联邦全息带接入台"></section>
                <div class="pa-chat-glass" id="pa-chat-glass">
                    <div class="pa-chat-slot" id="pa-chat-slot"></div>
                </div>
            </main>

            <!-- 底部悬浮输入胶囊（无损挂载原生 #send_textarea / 附件区，QR 默认隐藏按需单行浮出） -->
            <footer class="pa-composer-dock" id="pa-composer-dock">
                <div class="pa-attach-slot" id="pa-attach-slot"></div>
                <div class="pa-qr-slot" id="pa-qr-slot"></div>
                <div class="pa-composer-bar">
                    <button type="button" class="pa-tool-btn" id="pa-btn-options" title="聊天选项">☰</button>
                    <button type="button" class="pa-tool-btn" id="pa-btn-wand" title="扩展魔棒">✦</button>
                    <div class="pa-ta-slot" id="pa-ta-slot"></div>
                    <button type="button" class="pa-vats-mini-btn" id="pa-btn-vats" title="V.A.T.S. 战术快捷">VATS</button>
                    <button type="button" class="pa-send-btn" id="pa-btn-send">发送</button>
                </div>
            </footer>

            <!-- 独立零冲突辐射浮层菜单（代理原生 ☰ 聊天选项 与 ✦ 扩展魔棒） -->
            <div class="pa-action-popover pa-hidden" id="pa-action-popover" role="menu"></div>

            <!-- V.A.T.S. 战术快捷轮盘 -->
            <div class="pa-modal-backdrop pa-hidden" id="pa-vats-overlay" role="dialog" aria-label="V.A.T.S. 战术轮盘">
                <div class="pa-vats-ring">
                    <svg class="pa-vats-reticle" viewBox="0 0 280 280" width="280" height="280" aria-hidden="true">
                        <circle cx="140" cy="140" r="126" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="12 7" opacity="0.6"/>
                        <circle cx="140" cy="140" r="68" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 6" opacity="0.45"/>
                        <line x1="140" y1="6" x2="140" y2="30" stroke="currentColor" stroke-width="2"/>
                        <line x1="140" y1="250" x2="140" y2="274" stroke="currentColor" stroke-width="2"/>
                        <line x1="6" y1="140" x2="30" y2="140" stroke="currentColor" stroke-width="2"/>
                        <line x1="250" y1="140" x2="274" y2="140" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    <div class="pa-vats-center">
                        <strong>V.A.T.S.</strong>
                        <small>95% HIT</small>
                    </div>
                    <button type="button" class="pa-vats-node pos-1" data-vats="continue"><b>95%</b><span>续写</span></button>
                    <button type="button" class="pa-vats-node pos-2" data-vats="regen"><b>92%</b><span>重绘</span></button>
                    <button type="button" class="pa-vats-node pos-3" data-vats="impersonate"><b>88%</b><span>代写</span></button>
                    <button type="button" class="pa-vats-node pos-4" data-vats="nextmap"><b>100%</b><span>切地标</span></button>
                    <button type="button" class="pa-vats-node pos-5" data-vats="newchat"><b>99%</b><span>新对话</span></button>
                    <button type="button" class="pa-vats-node pos-6" data-vats="worldline"><b id="pa-vats-wl-badge">1/1</b><span>世界线</span></button>
                </div>
            </div>

            <!-- 世界线分支弹窗 -->
            <div class="pa-modal-backdrop pa-hidden" id="pa-worldline-overlay" role="dialog" aria-label="世界线分支">
                <div class="pa-wl-panel">
                    <header class="pa-wl-head">
                        <strong id="pa-wl-title">世界线分支</strong>
                        <button type="button" class="pa-wl-close" id="pa-wl-close">✕</button>
                    </header>
                    <div class="pa-wl-body" id="pa-wl-body"></div>
                </div>
            </div>
        `;
    }

    _bindEvents() {
        this.el.querySelector('#pa-tab-left')?.addEventListener('click', () => {
            this.app.toggleDrawer('left');
        });
        this.el.querySelector('#pa-tab-right')?.addEventListener('click', () => {
            this.app.toggleDrawer('right');
        });
        this.el.querySelector('#pa-pure-restore')?.addEventListener('click', () => {
            this.setPureView(false);
        });

        this.el.querySelector('#pa-gauge-rads')?.addEventListener('click', () => {
            this.toggleQrBar();
        });
        this.el.querySelector('#pa-compass-wrap')?.addEventListener('click', () => {
            this.app.audio.playDialTick(true);
            this.calibrateGyro();
        });
        this.el.querySelector('#pa-btn-options')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleActionPopover('options');
        });
        this.el.querySelector('#pa-btn-wand')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleActionPopover('wand');
        });
        document.addEventListener('click', (e) => {
            if (!this._popoverType) return;
            if (e.target?.closest?.('#pa-action-popover, #pa-btn-options, #pa-btn-wand')) return;
            this.closeActionPopover();
        });

        this.el.querySelector('#pa-btn-vats')?.addEventListener('click', () => this.toggleVats());
        this.el.querySelector('#pa-vats-overlay')?.addEventListener('click', (e) => {
            if (e.target.id === 'pa-vats-overlay') this.closeVats();
        });
        this.el.querySelectorAll('[data-vats]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const act = btn.dataset.vats;
                this.closeVats(true);
                if (act === 'continue') { this.app.audio.playOk(); this.app.bridge.continueLast(); }
                else if (act === 'regen') { this.app.audio.playOk(); this.app.bridge.regenerateLast(); }
                else if (act === 'impersonate') { this.app.audio.playOk(); this.app.bridge.impersonateUser(); }
                else if (act === 'nextmap') {
                    const idx = SCENE_ORDER.indexOf(this.app.config.lobbyScene);
                    const next = SCENE_ORDER[(idx + 1) % SCENE_ORDER.length];
                    await this.app.switchScene(next);
                } else if (act === 'newchat') {
                    this.app.audio.playQuestActive();
                    await this.app.bridge.startNewChat(false);
                } else if (act === 'worldline') {
                    this.openWorldline();
                }
            });
        });

        this.el.querySelector('#pa-wl-close')?.addEventListener('click', () => this.closeWorldline());
        this.el.querySelector('#pa-worldline-overlay')?.addEventListener('click', (e) => {
            if (e.target.id === 'pa-worldline-overlay') this.closeWorldline();
        });

        this.el.querySelector('#pa-btn-send')?.addEventListener('click', () => {
            if (this.isGenerating) {
                this.app.audio.playSelectOff();
                this.app.bridge.stopGeneration();
                this.setGenerating(false);
                return;
            }
            const nativeSend = document.querySelector('#send_but');
            if (nativeSend) {
                this.app.audio.playPaTrigger();
                nativeSend.click();
                // 发信后收起软键盘，回归完整机甲视野
                const ta = document.querySelector('#send_textarea');
                if (ta) ta.blur();
            }
        });
    }

    // ==================== 贴边「棘轮刻度滚条」：纯 Pointer Events（修复安卓 Edge pointerdown/touchstart 互相覆盖）+ 绕过 CSS 缓存隐藏原生白滚动条 ====================
    _injectScrollbarKillStyle() {
        let st = document.getElementById('pa-scrollbar-kill');
        if (!st) {
            st = document.createElement('style');
            st.id = 'pa-scrollbar-kill';
            document.head.appendChild(st);
        }
        st.textContent = `
            body.pa-mobile-active #pa-chat-glass,
            body.pa-mobile-active #pa-chat-slot,
            body.pa-mobile-active #pa-chat-slot #chat,
            body.pa-mobile-active #chat {
                scrollbar-width: none !important;
                -ms-overflow-style: none !important;
            }
            body.pa-mobile-active #pa-chat-glass::-webkit-scrollbar,
            body.pa-mobile-active #pa-chat-slot::-webkit-scrollbar,
            body.pa-mobile-active #pa-chat-slot #chat::-webkit-scrollbar,
            body.pa-mobile-active #chat::-webkit-scrollbar {
                width: 0 !important;
                height: 0 !important;
                display: none !important;
                background: transparent !important;
            }
            body.pa-mobile-active #pa-chat-slot #chat::-webkit-scrollbar-thumb,
            body.pa-mobile-active #pa-chat-slot #chat::-webkit-scrollbar-track,
            body.pa-mobile-active #chat::-webkit-scrollbar-thumb,
            body.pa-mobile-active #chat::-webkit-scrollbar-track {
                display: none !important;
                background: transparent !important;
            }
            body.pa-mobile-active .pa-scroll-ruler {
                width: 26px !important;
                z-index: 25 !important;
                touch-action: none !important;
                user-select: none !important;
                -webkit-user-select: none !important;
            }
            body.pa-mobile-active .pa-scroll-ruler .pa-ruler-thumb {
                width: 18px !important;
                height: 10px !important;
            }
        `;
    }

    _getChatScroller() {
        const candidates = [
            this.el.querySelector('#pa-chat-slot #chat'),
            document.querySelector('#chat'),
            this.el.querySelector('#pa-chat-slot'),
            this.el.querySelector('#pa-chat-glass')
        ];
        for (const el of candidates) {
            if (el && (el.scrollHeight - el.clientHeight) > 2) return el;
        }
        const slot = this.el.querySelector('#pa-chat-slot');
        if (slot) {
            let best = null;
            let bestGap = 2;
            const nodes = slot.querySelectorAll('div, section, main, article');
            for (const el of nodes) {
                const gap = (el.scrollHeight || 0) - (el.clientHeight || 0);
                if (gap > bestGap) {
                    const ov = getComputedStyle(el).overflowY;
                    if (ov === 'auto' || ov === 'scroll' || ov === 'overlay') {
                        best = el;
                        bestGap = gap;
                    }
                }
            }
            if (best) return best;
        }
        return candidates[0] || candidates[1] || candidates[2] || null;
    }

    _syncRulerThumb() {
        const thumb = this.el.querySelector('#pa-scroll-ruler .pa-ruler-thumb');
        const scroller = this._getChatScroller();
        if (!thumb || !scroller) return;
        const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        const ratio = Math.max(0, Math.min(1, scroller.scrollTop / maxScroll));
        thumb.style.top = `${(8 + ratio * 84).toFixed(1)}%`;
    }

    _bindScrollRuler() {
        this._injectScrollbarKillStyle();
        const ruler = this.el.querySelector('#pa-scroll-ruler');
        const track = this.el.querySelector('#pa-ruler-track');
        const thumb = this.el.querySelector('#pa-scroll-ruler .pa-ruler-thumb');
        const compass = this.el.querySelector('#pa-compass-track');
        if (!ruler || !track) return;

        ruler.style.touchAction = 'none';

        let activePid = null;
        let lastY = 0;
        let tickAccum = 0;
        const TICK_STEP = 12;

        const scrubToClientY = (clientY, isStart = false) => {
            const rect = ruler.getBoundingClientRect();
            const pad = 10;
            const usable = Math.max(1, rect.height - pad * 2);
            const ratio = Math.max(0, Math.min(1, (clientY - rect.top - pad) / usable));

            const scroller = this._getChatScroller();
            if (scroller) {
                const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
                const targetTop = Math.round(ratio * maxScroll);
                if (scroller.style.scrollBehavior !== 'auto') scroller.style.scrollBehavior = 'auto';
                scroller.scrollTop = targetTop;
            }

            if (thumb) {
                thumb.style.top = `${(8 + ratio * 84).toFixed(1)}%`;
            }

            const dy = isStart ? 0 : (clientY - lastY);
            lastY = clientY;
            if (dy) {
                this._rulerOffset += dy;
                track.style.backgroundPositionY = `${this._rulerOffset.toFixed(1)}px`;
                tickAccum += dy;
                if (Math.abs(tickAccum) >= TICK_STEP) {
                    tickAccum = tickAccum % TICK_STEP;
                    this.app.audio.playDialTick(true);
                }
            }

            if (compass && !this.gyroActive) {
                compass.style.transform = `translate3d(${(-(ratio - 0.5) * 60).toFixed(1)}px, 0, 0)`;
            }
        };

        // 纯 Pointer Events（安卓 Edge / Chromium 下 pointerdown 先于 touchstart，绝不再混绑 touch 导致互相覆盖）
        ruler.addEventListener('pointerdown', (e) => {
            if (e.isPrimary === false) return;
            e.preventDefault();
            e.stopPropagation();
            activePid = e.pointerId;
            tickAccum = 0;
            ruler.classList.add('is-dragging');
            try { ruler.setPointerCapture(e.pointerId); } catch { /* ignore */ }
            this.app.audio.playDialTick(true);
            scrubToClientY(e.clientY, true);
        });

        const onPointerMove = (e) => {
            if (activePid === null || e.pointerId !== activePid) return;
            e.preventDefault();
            scrubToClientY(e.clientY, false);
        };

        const endPointer = (e) => {
            if (activePid === null || (e && e.pointerId !== undefined && e.pointerId !== activePid)) return;
            const pid = activePid;
            activePid = null;
            ruler.classList.remove('is-dragging');
            try {
                if (ruler.hasPointerCapture?.(pid)) ruler.releasePointerCapture(pid);
            } catch { /* ignore */ }
        };

        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', endPointer, { passive: true });
        window.addEventListener('pointercancel', endPointer, { passive: true });
        ruler.addEventListener('lostpointercapture', endPointer);
    }

    // ==================== 左右边缘向内滑动呼出副屏（避让安卓 0~20px 系统侧滑返回区） ====================
    _bindEdgeSwipes() {
        let sx = 0, sy = 0, edge = null;
        this.el.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return;
            const t = e.touches[0];
            if (t.target?.closest?.('#pa-scroll-ruler')) return;
            const w = window.innerWidth;
            if (t.clientX >= 20 && t.clientX <= 58) edge = 'left';
            else if (t.clientX <= w - 20 && t.clientX >= w - 58) edge = 'right';
            else edge = null;
            sx = t.clientX;
            sy = t.clientY;
        }, { passive: true });

        this.el.addEventListener('touchend', (e) => {
            if (!edge || !e.changedTouches.length) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - sx;
            const dy = Math.abs(t.clientY - sy);
            if (dy < 60) {
                if (edge === 'left' && dx > 44) this.app.openDrawer('left');
                else if (edge === 'right' && dx < -44) this.app.openDrawer('right');
            }
            edge = null;
        }, { passive: true });
    }

    // ==================== 零冲突辐射浮层菜单（☰ 聊天选项 / ✦ 扩展魔棒） ====================
    toggleActionPopover(type) {
        if (this._popoverType === type) {
            this.closeActionPopover();
            return;
        }
        const pop = this.el.querySelector('#pa-action-popover');
        if (!pop) return;
        const items = type === 'options'
            ? this.app.bridge.getOptionsMenuItems()
            : this.app.bridge.getExtensionsMenuItems();
        this._popoverType = type;
        this.app.audio.playClick();
        this.el.querySelector('#pa-btn-options')?.classList.toggle('is-on', type === 'options');
        this.el.querySelector('#pa-btn-wand')?.classList.toggle('is-on', type === 'wand');
        pop.classList.toggle('is-wand', type === 'wand');

        const title = type === 'options' ? '◈ 聊天选项' : '◈ 扩展魔棒';
        pop.innerHTML = `
            <div class="pa-pop-head"><span>${title}</span><button type="button" id="pa-pop-x">✕</button></div>
            <div class="pa-pop-list">
                ${items.length ? items.map((it, i) => `
                    <button type="button" class="pa-pop-item" data-pidx="${i}">
                        ${it.iconClass ? `<i class="${this._esc(it.iconClass)}"></i>` : '<span class="pa-pop-dot">▸</span>'}
                        <span class="pa-pop-txt">${this._esc(it.label)}</span>
                    </button>
                `).join('') : '<div class="pa-empty">无可用项</div>'}
            </div>
        `;
        pop.classList.remove('pa-hidden');
        pop.querySelector('#pa-pop-x')?.addEventListener('click', () => this.closeActionPopover());
        pop.querySelectorAll('[data-pidx]').forEach((b) => {
            b.addEventListener('click', () => {
                const target = items[Number(b.dataset.pidx)]?.el;
                this.closeActionPopover();
                this.app.audio.playOk();
                if (target) this.app.bridge.triggerNativeMenuItem(target);
            });
        });
    }

    closeActionPopover() {
        this._popoverType = null;
        const pop = this.el.querySelector('#pa-action-popover');
        pop?.classList.add('pa-hidden');
        pop?.classList.remove('is-wand');
        this.el.querySelector('#pa-btn-options')?.classList.remove('is-on');
        this.el.querySelector('#pa-btn-wand')?.classList.remove('is-on');
    }

    // ==================== 零冲突 QR 快捷回复（默认完全隐藏，点击左下角按需弹出单行胶囊条，绝不弹空大框） ====================
    toggleQrBar(forceState = null) {
        const items = this.app.bridge.getQuickReplyItems();
        const nextOpen = forceState === null ? !this.qrOpen : Boolean(forceState);
        const slot = this.el.querySelector('#pa-qr-slot');
        const gauge = this.el.querySelector('#pa-gauge-rads');
        const tag = gauge?.querySelector('.pa-gauge-tag');

        if (nextOpen && !items.length) {
            this.qrOpen = false;
            slot?.classList.remove('is-open');
            gauge?.classList.remove('is-qr-on');
            this.app.audio.playHackFail();
            if (tag) {
                tag.textContent = '暂无 QR';
                clearTimeout(this._qrHintTimer);
                this._qrHintTimer = setTimeout(() => this._syncQrAndFormBars(), 1200);
            }
            return;
        }

        this.qrOpen = nextOpen;
        if (this.qrOpen) {
            this._renderQrStrip(items);
        }
        slot?.classList.toggle('is-open', this.qrOpen);
        gauge?.classList.toggle('is-qr-on', this.qrOpen);
        this.app.audio.playClick();
    }

    _renderQrStrip(items) {
        const slot = this.el.querySelector('#pa-qr-slot');
        if (!slot) return;
        slot.innerHTML = `
            <div class="pa-qr-strip">
                <div class="pa-qr-pills">
                    ${items.map((it, i) => `<button type="button" class="pa-qr-pill" data-qr-idx="${i}" title="${this._esc(it.title)}">${this._esc(it.label)}</button>`).join('')}
                </div>
                <button type="button" class="pa-qr-x" id="pa-qr-x" title="收起快捷回复">✕</button>
            </div>
        `;
        slot.querySelector('#pa-qr-x')?.addEventListener('click', () => this.toggleQrBar(false));
        slot.querySelectorAll('[data-qr-idx]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const target = items[Number(btn.dataset.qrIdx)];
                this.app.audio.playOk();
                this.toggleQrBar(false);
                await this.app.bridge.triggerQuickReplyItem(target);
            });
        });
    }

    _syncQrAndFormBars() {
        if (this.app.isNativeMode) return;
        const items = this.app.bridge.getQuickReplyItems();
        const tag = this.el.querySelector('#pa-gauge-rads .pa-gauge-tag');
        if (tag) tag.textContent = items.length > 0 ? `QR(${items.length})` : 'QR · RAD';

        const slot = this.el.querySelector('#pa-qr-slot');
        if (this.qrOpen) {
            if (!items.length) {
                this.qrOpen = false;
                slot?.classList.remove('is-open');
                this.el.querySelector('#pa-gauge-rads')?.classList.remove('is-qr-on');
            } else {
                this._renderQrStrip(items);
            }
        }
    }

    // ==================== 软键盘自适应（悬浮小键盘不改 HUD 布局，仅系统停靠键盘真正压矮视口时贴边护屏） ====================
    refreshViewport(resetBase = false) {
        if (resetBase) this._baseLandscapeH = 0;
        if (typeof this._updateViewport === 'function') this._updateViewport();
    }

    _bindVisualViewport() {
        const vv = window.visualViewport;
        this._baseLandscapeH = 0;
        const isPortraitLike = (w, h) => h > w + 20 && !(w >= 680 && Math.min(w, h) >= 560);
        this._wasPortrait = isPortraitLike(window.innerWidth, window.innerHeight);
        const update = () => {
            if (this.app.isNativeMode) return;
            const vw = vv ? vv.width : window.innerWidth;
            const h = vv ? vv.height : window.innerHeight;
            const top = vv ? Math.max(0, vv.offsetTop) : 0;
            const activeEl = document.activeElement;
            const taFocused = activeEl?.id === 'send_textarea';
            const anyInputFocused = activeEl?.tagName === 'TEXTAREA' || activeEl?.tagName === 'INPUT';
            const isLandscape = !isPortraitLike(vw, h);

            document.documentElement.style.setProperty('--pa-vh', `${Math.round(h)}px`);
            document.documentElement.style.setProperty('--pa-vtop', `${Math.round(top)}px`);

            if (!isLandscape) {
                this._wasPortrait = true;
                this._baseLandscapeH = 0;
                document.body.classList.remove('pa-kb-open');
                document.body.classList.toggle('pa-ta-focused', taFocused);
                return;
            }

            if (this._wasPortrait) {
                this._wasPortrait = false;
                this._baseLandscapeH = h;
            } else if (!anyInputFocused && h > 220) {
                this._baseLandscapeH = Math.max(this._baseLandscapeH || 0, h);
            }
            if (!this._baseLandscapeH) this._baseLandscapeH = h;

            // 仅当系统停靠键盘真实压矮视口超过 110px 时才进入紧缩护屏；悬浮小键盘下不触发，保留完整界面
            const shrunk = (this._baseLandscapeH - h > 110) || (vv ? (window.innerHeight - vv.height > 110) : false);
            const kbOpen = Boolean(shrunk && anyInputFocused);
            document.body.classList.toggle('pa-kb-open', kbOpen);
            document.body.classList.toggle('pa-ta-focused', taFocused);
            if (kbOpen) {
                this.app.glStage?.setPaused(true);
            } else if (!this.app.boot?.isPortrait) {
                this.app.glStage?.setPaused(false);
            }
        };
        this._updateViewport = update;
        if (vv) {
            vv.addEventListener('resize', update, { passive: true });
            vv.addEventListener('scroll', update, { passive: true });
        }
        window.addEventListener('resize', update, { passive: true });
        window.addEventListener('orientationchange', () => {
            this._baseLandscapeH = 0;
            setTimeout(update, 160);
        }, { passive: true });
        document.addEventListener('focusin', (e) => {
            const tag = e.target?.tagName;
            if (e.target?.id === 'send_textarea') {
                this.closeActionPopover();
                e.target.rows = 1;
                update();
                setTimeout(update, 120);
                setTimeout(update, 320);
                const scroller = this._getChatScroller();
                if (scroller) requestAnimationFrame(() => { scroller.scrollTop = scroller.scrollHeight; });
            } else if (tag === 'INPUT' || tag === 'TEXTAREA') {
                update();
                setTimeout(update, 160);
            }
        });
        document.addEventListener('focusout', (e) => {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') {
                setTimeout(update, 120);
                setTimeout(update, 320);
            }
        });
        update();
    }

    // ==================== 安卓端 360° 陀螺仪体感罗盘（单源锁定 + 3D 矩阵横屏解算 + 一键归零校准） ====================
    setGyroEnabled(flag) {
        this.gyroEnabled = Boolean(flag);
        if (!this.gyroEnabled) {
            this.gyroActive = false;
            if (this._gyroRaf) { cancelAnimationFrame(this._gyroRaf); this._gyroRaf = 0; }
        } else {
            this.ensureGyroActive();
        }
    }

    ensureGyroActive() {
        this._attachGyroListener();
        if (this.gyroEnabled && this.gyroActive) {
            this._startGyroLoop();
        }
    }

    calibrateGyro() {
        this.ensureGyroActive();
        this._gyroZeroOffset = this._gyroRawHeading;
        this._gyroTarget = 0;
        this._startGyroLoop();
        const wrap = this.el.querySelector('#pa-compass-wrap');
        if (wrap) {
            wrap.classList.remove('is-cal');
            void wrap.offsetWidth;
            wrap.classList.add('is-cal');
            setTimeout(() => wrap.classList.remove('is-cal'), 420);
        }
    }

    _initGyroCompass() {
        this._attachGyroListener();
    }

    // 将安卓设备 Z-X'-Y'' 欧拉角转换为横屏竖握时的真实水平方位角（消除万向锁跳变）
    _computeLandscapeHeading(alpha, beta, gamma, screenAngle) {
        const rad = Math.PI / 180;
        const a = alpha * rad;
        const b = beta * rad;
        const g = gamma * rad;
        const cA = Math.cos(a), sA = Math.sin(a);
        const cB = Math.cos(b), sB = Math.sin(b);
        const cG = Math.cos(g), sG = Math.sin(g);

        // 设备背面（摄像头方向 -Z）在世界坐标系下的水平投影
        const vx = -cA * sG - sA * sB * cG;
        const vy = -sA * sG + cA * sB * cG;
        let heading;
        if (vx * vx + vy * vy > 0.04) {
            heading = Math.atan2(vx, vy) / rad;
        } else {
            // 机身接近完全水平平放时，平滑退回 alpha + 屏幕旋转角
            heading = (360 - alpha + screenAngle);
        }
        return (heading + 720) % 360;
    }

    _attachGyroListener() {
        if (this._gyroBound) return;
        this._gyroBound = true;
        this._gyroSource = null;

        const feedHeading = (rawDeg) => {
            this._gyroRawHeading = rawDeg;
            const calibrated = (rawDeg - this._gyroZeroOffset + 720) % 360;
            // 死区抑制，消除手指微抖
            const delta = Math.abs(((calibrated - this._gyroTarget + 540) % 360) - 180);
            if (!this.gyroActive || delta >= 0.35) {
                this.gyroActive = true;
                this._gyroTarget = calibrated;
                this._startGyroLoop();
            }
        };

        const handleOrient = (e, isAbsolute) => {
            if (!this.gyroEnabled || document.hidden || this.app.isNativeMode) return;
            const alpha = (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) ? e.alpha : null;
            const beta = (typeof e.beta === 'number' && Number.isFinite(e.beta)) ? e.beta : null;
            const gamma = (typeof e.gamma === 'number' && Number.isFinite(e.gamma)) ? e.gamma : null;
            if (alpha === null && beta === null && gamma === null) return;

            // 安卓 Chrome 会同时触发 deviceorientationabsolute 与 deviceorientation，必须严格单源锁定防互相打架
            if (isAbsolute && alpha !== null) {
                this._gyroSource = 'abs';
            } else if (!isAbsolute && this._gyroSource === 'abs') {
                return;
            } else if (!this._gyroSource || this._gyroSource === 'motion') {
                this._gyroSource = 'rel';
            }

            const screenAngle = Number(screen.orientation?.angle ?? 90) || 0;
            const raw = (alpha !== null && beta !== null && gamma !== null)
                ? this._computeLandscapeHeading(alpha, beta, gamma, screenAngle)
                : (alpha !== null ? (360 - alpha + screenAngle + 720) % 360 : (((beta || 0) * (screenAngle === 270 ? -2.2 : 2.2) + 720) % 360));
            feedHeading(raw);
        };

        window.addEventListener('deviceorientationabsolute', (e) => handleOrient(e, true), { passive: true });
        window.addEventListener('deviceorientation', (e) => handleOrient(e, false), { passive: true });

        // 无磁力计/方向传感器时，用陀螺仪角速度积分兜底
        window.addEventListener('devicemotion', (e) => {
            if (!this.gyroEnabled || document.hidden || this.app.isNativeMode) return;
            if (this._gyroSource === 'abs' || this._gyroSource === 'rel') return;
            const now = performance.now();
            const dt = this._gyroLastMotionTs ? Math.min(0.1, (now - this._gyroLastMotionTs) / 1000) : 0;
            this._gyroLastMotionTs = now;
            const r = e.rotationRate;
            const g = e.accelerationIncludingGravity;
            const screenAngle = Number(screen.orientation?.angle ?? 90) || 0;
            if (r && typeof r.beta === 'number' && Number.isFinite(r.beta) && Math.abs(r.beta) > 0.6 && dt > 0) {
                this._gyroSource = 'motion';
                const sign = screenAngle === 270 ? -1 : 1;
                const next = (this._gyroRawHeading + r.beta * dt * sign * 1.4 + 720) % 360;
                feedHeading(next);
            } else if (!this._gyroSource && g && typeof g.y === 'number' && Number.isFinite(g.y)) {
                this._gyroSource = 'motion';
                const sign = screenAngle === 270 ? -1 : 1;
                feedHeading((g.y * 16 * sign + 720) % 360);
            }
        }, { passive: true });
    }

    _startGyroLoop() {
        if (this._gyroRaf || !this.gyroEnabled || !this.gyroActive) return;
        const compass = this.el.querySelector('#pa-compass-track');
        if (!compass) return;
        const step = () => {
            if (!this.gyroEnabled || !this.gyroActive || document.hidden || this.app.isNativeMode) {
                this._gyroRaf = 0;
                return;
            }
            const diff = ((this._gyroTarget - this._gyroHeading + 540) % 360) - 180;
            if (Math.abs(diff) < 0.08) {
                this._gyroHeading = this._gyroTarget;
                this._gyroRaf = 0;
                return;
            }
            this._gyroHeading = (this._gyroHeading + diff * 0.20 + 360) % 360;
            // 3 组完整对称周期：0° 精准对准中间 N，跨越 ±180° 无缝零跳变且两端永不露白
            const pxPerCycle = Math.max(120, compass.scrollWidth / 3);
            const signed = ((this._gyroHeading + 180) % 360) - 180;
            const offset = (signed / 360) * pxPerCycle;
            compass.style.transform = `translate3d(${(-offset).toFixed(1)}px, 0, 0)`;
            this._gyroRaf = requestAnimationFrame(step);
        };
        this._gyroRaf = requestAnimationFrame(step);
    }

    // ==================== 视觉与状态更新 ====================

    setPureView(flag) {
        this.pureView = Boolean(flag);
        this.el.classList.toggle('is-pure-view', this.pureView);
        this.el.querySelector('#pa-pure-restore')?.classList.toggle('pa-hidden', !this.pureView);
        this.app.audio.playClick();
    }

    flashStatic(withSound = false) {
        const el = this.el.querySelector('#pa-static-flash');
        if (!el) return;
        el.classList.add('is-on');
        if (withSound) this.app.audio.playStaticBurst();
        clearTimeout(this.staticTimer);
        this.staticTimer = setTimeout(() => el.classList.remove('is-on'), 130);
    }

    updateWeatherHud() {
        const w = this.app.getSceneWeather();
        const base = this.app.loader.baseUrl;
        const ic = this.el.querySelector('#pa-weather-ic');
        const txt = this.el.querySelector('#pa-weather-text');
        if (ic) ic.style.setProperty('--ic', `url('${base}/assets/icons/weather/${w.icon}')`);
        if (txt) txt.textContent = `${w.name} · ${w.weather}`;
    }

    syncHud(forceScroll = false) {
        const info = this.app.bridge.getCurrentSessionInfo();
        const rad = this.app.bridge.getContextRadiationInfo();
        const pct = Math.round(rad.ratio * 100);

        const nameEl = this.el.querySelector('#pa-char-name');
        const cntEl = this.el.querySelector('#pa-msg-count');
        if (nameEl) nameEl.textContent = info.charName;
        if (cntEl) cntEl.textContent = `${info.messageCount} 条`;

        const radVal = this.el.querySelector('#pa-rads-val');
        const radArc = this.el.querySelector('#pa-rads-arc');
        if (radVal) radVal.textContent = `${pct}%`;
        if (radArc) radArc.setAttribute('stroke-dashoffset', String(Math.round(82 * (1 - rad.ratio))));

        this.renderVaultLobby(info);
        this._syncQrAndFormBars(true);

        const scroller = this._getChatScroller();
        if (scroller && info.hasActiveChat) {
            const nearBottom = (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight) < 160;
            if (forceScroll || nearBottom) {
                requestAnimationFrame(() => { scroller.scrollTop = scroller.scrollHeight; });
            }
        }
    }

    // ==================== 专属辐射风格「全息磁带接入大厅」（替代酒馆原版欢迎页） ====================
    renderVaultLobby(sessionInfo = null) {
        const lobby = this.el.querySelector('#pa-vault-lobby');
        const glass = this.el.querySelector('#pa-chat-glass');
        const dock = this.el.querySelector('#pa-composer-dock');
        if (!lobby || !glass || !dock) return;

        const info = sessionInfo || this.app.bridge.getCurrentSessionInfo();
        const showLobby = !info.hasActiveChat;
        lobby.classList.toggle('pa-hidden', !showLobby);
        glass.classList.toggle('pa-hidden', showLobby);
        dock.classList.toggle('pa-hidden', showLobby);
        this.el.classList.toggle('is-lobby-home', showLobby);
        if (!showLobby) return;

        const base = this.app.loader.baseUrl;
        const pins = this.app.config.pinnedChars || [];
        const allChars = this.app.bridge.getRecentCharacters(200, pins);
        const scenes = [
            { id: 'red-rocket',   name: '红火箭' },
            { id: 'vault-111',    name: '111避难所' },
            { id: 'diamond-city', name: '钻石城' },
            { id: 'goodneighbor', name: '芳邻镇' },
            { id: 'prydwen',      name: '普利德温号' },
            { id: 'glowing-sea',  name: '发光海' }
        ];

        if (!lobby.querySelector('#pa-lobby-deck')) {
            lobby.innerHTML = `
                <div class="pa-lobby-head">
                    <div class="pa-lobby-brand">
                        <span class="pa-lobby-emblem" style="--ic:url('${base}/assets/icons/vault_door_icon.svg')"></span>
                        <div>
                            <strong>VAULT-TEC // 联邦全息带接入台</strong>
                            <small>横向滑动磁带接入故事 · 共 <em id="pa-lobby-total">${allChars.length}</em> 盘</small>
                        </div>
                    </div>
                    <div class="pa-lobby-actions">
                        <input type="search" class="pa-lobby-search" id="pa-lobby-search" placeholder="检索磁带档案..." autocomplete="off"/>
                        <button type="button" class="pa-lobby-btn is-pri" id="pa-lobby-rand" title="随机空投一个角色档案">随机空投</button>
                        <button type="button" class="pa-lobby-btn" id="pa-lobby-manage" title="导入或编辑角色卡">导入/管理</button>
                    </div>
                </div>
                <div class="pa-tape-deck" id="pa-lobby-deck"></div>
                <div class="pa-lobby-foot">
                    <span class="pa-lobby-foot-tag">◈ 联邦地标实景</span>
                    <div class="pa-lobby-scenes" id="pa-lobby-scenes"></div>
                </div>
            `;
            lobby.querySelector('#pa-lobby-search')?.addEventListener('input', (e) => {
                this._lobbyQuery = e.target.value;
                this._paintLobbyCards();
            });
            lobby.querySelector('#pa-lobby-rand')?.addEventListener('click', async () => {
                const list = this.app.bridge.getCharacters();
                if (!list.length) { this.app.audio.playHackFail(); return; }
                const pick = list[Math.floor(Math.random() * list.length)];
                this.app.audio.playHolotapeInsert();
                this.flashStatic(true);
                await this.app.bridge.selectCharacter(pick.id);
            });
            lobby.querySelector('#pa-lobby-manage')?.addEventListener('click', () => {
                this.app.audio.playClick();
                this.app.bridge.openNativeDrawer('chars');
            });
        }

        const totalEl = lobby.querySelector('#pa-lobby-total');
        if (totalEl) totalEl.textContent = String(allChars.length);

        const scenesBox = lobby.querySelector('#pa-lobby-scenes');
        if (scenesBox) {
            const curSc = this.app.config.lobbyScene;
            scenesBox.innerHTML = scenes.map((s) => `
                <button type="button" class="pa-lobby-sc ${curSc === s.id ? 'is-on' : ''}" data-lsc="${s.id}">${s.name}</button>
            `).join('');
            scenesBox.querySelectorAll('[data-lsc]').forEach((b) => {
                b.addEventListener('click', async () => {
                    await this.app.switchScene(b.dataset.lsc);
                    this.renderVaultLobby(info);
                });
            });
        }

        this._paintLobbyCards();
    }

    _paintLobbyCards(force = false) {
        const deck = this.el.querySelector('#pa-lobby-deck');
        if (!deck) return;
        const pins = this.app.config.pinnedChars || [];
        const allChars = this.app.bridge.getRecentCharacters(200, pins);
        const q = (this._lobbyQuery || '').trim().toLowerCase();
        const list = q
            ? allChars.filter((c) => c.name.toLowerCase().includes(q) || (c.creator || '').toLowerCase().includes(q))
            : allChars;

        const sig = `${q}|${pins.join(',')}|${list.length}|${list.slice(0, 6).map((c) => `${c.id}:${c.dateLastChat}`).join(',')}`;
        if (!force && this._lobbySig === sig && deck.children.length) return;
        this._lobbySig = sig;

        if (!list.length) {
            deck.innerHTML = `<div class="pa-lobby-empty">未检测到匹配全息带 · 点击右上角「导入/管理」添加角色卡</div>`;
            return;
        }

        deck.innerHTML = list.map((c, idx) => `
            <article class="pa-tape-card ${c.pinned ? 'is-pin' : ''}" data-tape-id="${c.id}">
                <div class="pa-tape-top">
                    <span class="pa-tape-code">TAPE #${String(idx + 1).padStart(2, '0')}</span>
                    <button type="button" class="pa-tape-pin ${c.pinned ? 'is-on' : ''}" data-tape-pin="${this._esc(c.avatar)}" title="置顶">★</button>
                </div>
                <div class="pa-tape-cover">
                    ${c.avatarUrl ? `<img src="${c.avatarUrl}" alt="" loading="lazy"/>` : '<span class="pa-tape-fallback">◈</span>'}
                    <div class="pa-tape-scan"></div>
                </div>
                <div class="pa-tape-info">
                    <strong>${this._esc(c.name)}</strong>
                    <small>${this._esc(c.lastPlayedText)}</small>
                </div>
            </article>
        `).join('');

        deck.querySelectorAll('[data-tape-pin]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const av = btn.dataset.tapePin;
                const arr = Array.isArray(this.app.config.pinnedChars) ? [...this.app.config.pinnedChars] : [];
                const i = arr.indexOf(av);
                if (i >= 0) arr.splice(i, 1); else arr.unshift(av);
                this.app.config.pinnedChars = arr;
                this.app.saveConfig();
                this.app.audio.playSelectOn();
                this._paintLobbyCards();
            });
        });

        deck.querySelectorAll('[data-tape-id]').forEach((card) => {
            card.addEventListener('click', async () => {
                this.app.audio.playHolotapeInsert();
                this.flashStatic(true);
                await this.app.bridge.selectCharacter(Number(card.dataset.tapeId));
            });
        });
    }

    setGenerating(generating) {
        this.isGenerating = Boolean(generating);
        this.el.querySelector('#pa-live-dot')?.classList.toggle('is-gen', this.isGenerating);
        this.el.querySelector('#pa-core-ic')?.classList.toggle('is-gen', this.isGenerating);
        const st = this.el.querySelector('#pa-core-status');
        if (st) st.textContent = this.isGenerating ? 'RECEIVING' : 'CORE OK';
        const btn = this.el.querySelector('#pa-btn-send');
        if (btn) {
            btn.textContent = this.isGenerating ? '停止' : '发送';
            btn.classList.toggle('is-stop', this.isGenerating);
        }
        if (this.isGenerating) this.app.audio.startStreamScroll();
        else this.app.audio.stopStreamScroll();
        this._startMiniAnim();
    }

    // ==================== V.A.T.S. & 世界线 ====================
    toggleVats() {
        if (this.isVatsOpen) this.closeVats(false);
        else {
            this.isVatsOpen = true;
            const wl = this.app.bridge.getWorldlines();
            const badge = this.el.querySelector('#pa-vats-wl-badge');
            if (badge) badge.textContent = wl.items.length ? `${wl.currentIndex + 1}/${wl.items.length}` : '0/0';
            this.app.audio.playVatsOpen();
            this.el.querySelector('#pa-vats-overlay')?.classList.remove('pa-hidden');
        }
    }

    closeVats(silent = false) {
        if (!this.isVatsOpen) return;
        this.isVatsOpen = false;
        if (!silent) this.app.audio.playVatsClose();
        this.el.querySelector('#pa-vats-overlay')?.classList.add('pa-hidden');
    }

    openWorldline() {
        this.isWorldlineOpen = true;
        this.app.audio.playSelectOn();
        this._renderWorldlines();
        this.el.querySelector('#pa-worldline-overlay')?.classList.remove('pa-hidden');
    }

    closeWorldline(silent = false) {
        if (!this.isWorldlineOpen) return;
        this.isWorldlineOpen = false;
        if (!silent) this.app.audio.playSelectOff();
        this.el.querySelector('#pa-worldline-overlay')?.classList.add('pa-hidden');
    }

    _renderWorldlines() {
        const wl = this.app.bridge.getWorldlines();
        const titleEl = this.el.querySelector('#pa-wl-title');
        const bodyEl = this.el.querySelector('#pa-wl-body');
        if (!bodyEl) return;
        if (titleEl) titleEl.textContent = `${wl.charName} · 世界线 (${wl.items.length})`;
        if (!wl.hasActiveChat || wl.isGroup || !wl.items.length) {
            bodyEl.innerHTML = `<div class="pa-empty">${wl.isGroup ? '群聊无单角色世界线' : '当前无可用世界线'}</div>`;
            return;
        }
        bodyEl.innerHTML = wl.items.map((item) => `
            <button type="button" class="pa-wl-card ${item.isCurrent ? 'is-cur' : ''}" data-wl="${item.index}">
                <div class="pa-wl-card-top"><strong>${this._esc(item.label)}</strong>${item.isCurrent ? '<span>当前</span>' : ''}</div>
                <p>${this._esc(item.preview)}</p>
            </button>
        `).join('');

        bodyEl.querySelectorAll('[data-wl]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const idx = Number(btn.dataset.wl);
                const latest = this.app.bridge.getWorldlines();
                if (latest.messageCount <= 1) {
                    this.app.audio.playHolotapeInsert();
                    await this.app.bridge.switchWorldlineInPlace(idx);
                    this.closeWorldline(true);
                    this.syncHud(false);
                } else {
                    const chosen = latest.items[idx];
                    bodyEl.innerHTML = `
                        <div class="pa-wl-confirm">
                            <strong>保留当前存档并新开「${this._esc(chosen.label)}」？</strong>
                            <p>${this._esc(chosen.preview)}</p>
                            <div class="pa-wl-confirm-btns">
                                <button type="button" class="pa-btn" id="pa-wl-back">返回</button>
                                <button type="button" class="pa-btn is-pri" id="pa-wl-go">开启新线</button>
                            </div>
                        </div>
                    `;
                    bodyEl.querySelector('#pa-wl-back')?.addEventListener('click', () => this._renderWorldlines());
                    bodyEl.querySelector('#pa-wl-go')?.addEventListener('click', async () => {
                        this.app.audio.playQuestActive();
                        await this.app.bridge.startNewChatWithWorldline(idx);
                        this.closeWorldline(true);
                        this.syncHud(false);
                    });
                }
            });
        });
    }

    // ==================== 迷你小人动画 & 悬浮同步歌词 ====================
    _startMiniAnim() {
        if (this.miniTimer) clearInterval(this.miniTimer);
        this._paintMini();
        this.miniTimer = setInterval(() => {
            if (document.hidden || this.app.isNativeMode) return;
            const list = this.isGenerating ? GEN_FRAMES : IDLE_FRAMES;
            this.miniIdx = (this.miniIdx + 1) % list.length;
            this._paintMini();
        }, this.isGenerating ? 130 : 340);
    }

    _paintMini() {
        const el = this.el.querySelector('#pa-mini-vb');
        if (!el) return;
        const list = this.isGenerating ? GEN_FRAMES : IDLE_FRAMES;
        el.style.setProperty('--ic', `url('${this.app.loader.baseUrl}/assets/sprites/special/${list[this.miniIdx % list.length]}')`);
    }

    _startLyricLoop() {
        if (this.lyricTimer) clearInterval(this.lyricTimer);
        this.app.audio.setRadioTimeUpdateHandler(() => {
            if (!document.hidden && !this.app.isNativeMode) this._paintLyric();
        });
        this._paintLyric();
        this.lyricTimer = setInterval(() => {
            if (!document.hidden && !this.app.isNativeMode) this._paintLyric();
        }, 180);
    }

    _paintLyric() {
        const box = this.el.querySelector('#pa-float-lyric');
        const txt = this.el.querySelector('#pa-lyric-text');
        if (!box || !txt) return;
        const rd = this.app.rightDrawer;
        const show = this.app.config.showLyrics && rd?.radioOn && !rd?.radioPaused;
        box.classList.toggle('pa-hidden', !show);
        if (!show) return;
        const url = this.app.audio.currentTrackUrl || '';
        if (url !== this.lastTrackUrl) {
            this.lastTrackUrl = url;
            this.lastLyric = '';
        }
        const fileName = decodeURIComponent(url.split('/').pop() || '');
        const line = getSyncedLyric(
            fileName,
            this.app.audio.getRadioCurrentTime(),
            rd.nowPlayingTitle || '',
            this.app.audio.getRadioDuration(),
            this.app.config.lyricOffset ?? 2.5
        );
        if (line !== this.lastLyric) {
            this.lastLyric = line;
            txt.textContent = line;
        }
    }

    // ==================== 无损挂载 / 归还酒馆原生 DOM ====================
    mountNative() {
        this._mountOne('#chat', '#pa-chat-slot', this.chatPlaceholder, 'chat');
        this._mountOne('#media_attachment_container', '#pa-attach-slot', this.attachPlaceholder, 'attach');
        this._mountOne('#dialogue_del_mes', '#pa-attach-slot', this.delMesPlaceholder, 'delMes');
        if (this._mountOne('#send_textarea', '#pa-ta-slot', this.taPlaceholder, 'ta')) {
            const ta = document.querySelector('#send_textarea');
            if (ta) {
                ta.classList.add('pa-native-ta');
                ta.rows = 1;
                if (this._origPlaceholder === null) {
                    this._origPlaceholder = ta.getAttribute('placeholder') ?? '';
                }
                ta.setAttribute('placeholder', '输入联邦通讯指令...');
            }
        }
        this._syncQrAndFormBars();
        setTimeout(() => this._syncQrAndFormBars(), 600);
        setTimeout(() => this._syncQrAndFormBars(), 1800);
        this._bindFormObserver();
        this._bindStreamScroll();
        this.updateWeatherHud();
        this.syncHud(true);
        this._startMiniAnim();
        this._startLyricLoop();
    }

    _bindFormObserver() {
        if (this._formObserver) return;
        const schedule = () => {
            clearTimeout(this._qrSyncTimer);
            this._qrSyncTimer = setTimeout(() => this._syncQrAndFormBars(), 150);
        };
        this._formObserver = new MutationObserver(schedule);
        const obsOpts = { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] };
        const formSheld = document.querySelector('#form_sheld') || document.querySelector('#send_form');
        if (formSheld) this._formObserver.observe(formSheld, obsOpts);
    }

    _bindStreamScroll() {
        if (this._chatObserver) return;
        const chat = document.querySelector('#chat');
        if (!chat) return;
        if (!this._onChatScroll) {
            this._onChatScroll = () => this._syncRulerThumb();
            chat.addEventListener('scroll', this._onChatScroll, { passive: true });
        }
        let raf = 0;
        this._chatObserver = new MutationObserver(() => {
            this._syncRulerThumb();
            if (!this.isGenerating || raf) return;
            const scroller = this._getChatScroller();
            if (!scroller) return;
            const nearBottom = (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight) < 180;
            if (!nearBottom) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                scroller.scrollTop = scroller.scrollHeight;
                this._syncRulerThumb();
            });
        });
        this._chatObserver.observe(chat, { childList: true, subtree: true, characterData: true });
        this._syncRulerThumb();
    }

    restoreNative() {
        if (this.miniTimer) { clearInterval(this.miniTimer); this.miniTimer = null; }
        if (this.lyricTimer) { clearInterval(this.lyricTimer); this.lyricTimer = null; }
        if (this.staticTimer) { clearTimeout(this.staticTimer); this.staticTimer = null; }
        if (this._qrSyncTimer) { clearTimeout(this._qrSyncTimer); this._qrSyncTimer = null; }
        if (this._qrHintTimer) { clearTimeout(this._qrHintTimer); this._qrHintTimer = null; }
        if (this._gyroRaf) { cancelAnimationFrame(this._gyroRaf); this._gyroRaf = 0; }
        if (this._rulerInertiaRaf) { cancelAnimationFrame(this._rulerInertiaRaf); this._rulerInertiaRaf = 0; }
        if (this._chatObserver) { this._chatObserver.disconnect(); this._chatObserver = null; }
        if (this._formObserver) { this._formObserver.disconnect(); this._formObserver = null; }
        if (this._onChatScroll) {
            document.querySelector('#chat')?.removeEventListener('scroll', this._onChatScroll);
            this._onChatScroll = null;
        }
        this.app.audio.setRadioTimeUpdateHandler(null);
        this.qrOpen = false;
        this._qrUserCollapsed = false;
        this.closeActionPopover();
        const qrSlot = this.el.querySelector('#pa-qr-slot');
        if (qrSlot) {
            qrSlot.classList.remove('is-open');
            qrSlot.innerHTML = '';
        }
        this.el.querySelector('#pa-gauge-rads')?.classList.remove('is-qr-on');
        this.app.bridge.closeAllFloatingMenus();
        this.closeVats(true);
        this.closeWorldline(true);
        const ta = document.querySelector('#send_textarea');
        if (ta) {
            ta.classList.remove('pa-native-ta');
            if (this._origPlaceholder !== null) {
                ta.setAttribute('placeholder', this._origPlaceholder);
                this._origPlaceholder = null;
            }
        }
        this._restoreOne('#send_textarea', this.taPlaceholder, 'ta');
        this._restoreOne('#dialogue_del_mes', this.delMesPlaceholder, 'delMes');
        this._restoreOne('#media_attachment_container', this.attachPlaceholder, 'attach');
        this._restoreOne('#chat', this.chatPlaceholder, 'chat');
    }

    _mountOne(sel, slotSel, placeholder, key) {
        if (this.mounted[key]) return false;
        const el = document.querySelector(sel);
        const slot = this.el.querySelector(slotSel);
        if (!el || !slot || !el.parentNode) return false;
        el.parentNode.insertBefore(placeholder, el);
        slot.appendChild(el);
        this.mounted[key] = true;
        return true;
    }

    _restoreOne(sel, placeholder, key) {
        if (!this.mounted[key]) return;
        const el = document.querySelector(sel);
        if (el && placeholder.parentNode) {
            placeholder.parentNode.insertBefore(el, placeholder);
            placeholder.parentNode.removeChild(placeholder);
        }
        this.mounted[key] = false;
    }

    _esc(s) {
        return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
}
