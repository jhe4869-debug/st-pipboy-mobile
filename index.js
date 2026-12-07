import { AssetLoader } from './core/asset-loader.js';
import { AudioSynth } from './core/audio-synth.js';
import { SillyTavernBridge } from './core/st-bridge.js';
import { GLStage } from './render/gl-stage.js';
import { BootOverlay } from './ui/boot-overlay.js';
import { CockpitView } from './ui/cockpit-view.js';
import { LeftDrawer } from './ui/left-drawer.js';
import { RightDrawer } from './ui/right-drawer.js';

const EXTENSION_KEY = 'st-pipboy-mobile';
const BASE_URL = new URL('./', import.meta.url).href.replace(/\/$/, '');

const DEFAULT_CONFIG = {
    enabled: true,
    bgSource: 'wasteland',          // 'wasteland' | 'native'
    lobbyScene: 'red-rocket',
    readingStyle: 'glass',          // 'glass' (毛玻璃浮空卡片) | 'panel' (战术终端框)
    uiFont: 'terminal',             // 'pixel' | 'terminal' | 'clean'
    phosphorRGB: [18, 255, 18],     // 经典磷光绿
    glassAlpha: 0.68,
    chatFontSize: 14,
    scanlineIntensity: 0.20,
    quality: 'high',                // 'high' (30fps) | 'medium' (20fps) | 'static'
    soundEnabled: true,
    hapticEnabled: true,
    gyroCompass: true,
    autoFullscreen: true,
    bootAnimEnabled: true,
    showLyrics: true,
    lyricOffset: 2.5,               // 默认提前 2.5 秒防歌词慢半拍，可在电台微调
    radioVolume: 55,
    radioShuffle: false,
    pinnedChars: []
};

export const SCENE_WEATHER = {
    'red-rocket':   { name: '红火箭维修站', weather: '黄昏微风', icon: 'dawn_dusk.png' },
    'vault-111':    { name: '111 号避难所', weather: '冷雾阴云', icon: 'fog.png' },
    'diamond-city': { name: '钻石城档案局', weather: '多云晴朗', icon: 'partially-cloudy-day.png' },
    'goodneighbor': { name: '芳邻镇',       weather: '霓虹细雨', icon: 'raining.png' },
    'prydwen':      { name: '普利德温号',   weather: '高空强风', icon: 'windy.png' },
    'glowing-sea':  { name: '发光海',       weather: '核暴雷雨', icon: 'heavy-thunderstorm.png' }
};

class PipBoyMobileApp {
    constructor() {
        this.isNativeMode = false;
        this.activeDrawer = null; // 'left' | 'right' | null
        this.loader = new AssetLoader(BASE_URL);
        this.audio = new AudioSynth(
            () => this.config?.soundEnabled ?? true,
            () => this.config?.hapticEnabled ?? true,
            BASE_URL
        );
        this.bridge = new SillyTavernBridge(this.audio);
        this.config = this._loadConfig();
    }

    _loadConfig() {
        let localSaved = {};
        try {
            localSaved = JSON.parse(localStorage.getItem('pipos_mobile_cfg') || '{}') || {};
        } catch {
            localSaved = {};
        }
        const ctx = this.bridge.getContext();
        const stSaved = ctx?.extensionSettings?.[EXTENSION_KEY] || {};
        const localTs = Number(localSaved?._savedAt || 0);
        const stTs = Number(stSaved?._savedAt || 0);
        const merged = localTs > stTs
            ? Object.assign({}, DEFAULT_CONFIG, stSaved, localSaved)
            : Object.assign({}, DEFAULT_CONFIG, localSaved, stSaved);
        if (!Array.isArray(merged.phosphorRGB) || merged.phosphorRGB.length !== 3) {
            merged.phosphorRGB = [...DEFAULT_CONFIG.phosphorRGB];
        }
        return merged;
    }

    getSceneWeather() {
        return SCENE_WEATHER[this.config.lobbyScene] || SCENE_WEATHER['red-rocket'];
    }

    saveConfig() {
        this.config._savedAt = Date.now();
        try {
            localStorage.setItem('pipos_mobile_cfg', JSON.stringify(this.config));
        } catch { /* ignore */ }
        const ctx = this.bridge.getContext();
        if (ctx?.extensionSettings) {
            ctx.extensionSettings[EXTENSION_KEY] = Object.assign({}, this.config);
            if (typeof ctx.saveSettingsDebounced === 'function') {
                ctx.saveSettingsDebounced();
            }
        }
        this.applyVisualConfig();
    }

    applyVisualConfig() {
        const [r, g, b] = this.config.phosphorRGB || [18, 255, 18];
        const root = document.documentElement;
        root.style.setProperty('--pa-r', String(r));
        root.style.setProperty('--pa-g', String(g));
        root.style.setProperty('--pa-b', String(b));
        root.style.setProperty('--pa-color', `rgb(${r}, ${g}, ${b})`);
        root.style.setProperty('--pa-dim', `rgba(${r}, ${g}, ${b}, 0.60)`);
        root.style.setProperty('--pa-glow', `rgba(${r}, ${g}, ${b}, 0.34)`);
        root.style.setProperty('--pa-glass-a', String(this.config.glassAlpha ?? 0.68));
        root.style.setProperty('--pa-chat-fs', `${this.config.chatFontSize || 14}px`);

        const mode = this.config.uiFont || 'terminal';
        if (mode === 'clean') {
            root.style.setProperty('--pa-font', "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif");
        } else if (mode === 'pixel') {
            root.style.setProperty('--pa-font', "'OverseerPip', 'OverseerPipZH', 'JetBrains Mono', monospace");
        } else {
            root.style.setProperty('--pa-font', "'OverseerPip', 'PingFang SC', 'SF Mono', system-ui, sans-serif");
        }

        this.glStage?.setPhosphorColor(r / 255, g / 255, b / 255);
        this.glStage?.setScanlineIntensity(this.config.scanlineIntensity ?? 0.20);
        this.glStage?.setQuality(this.config.quality || 'high');
        if (!this.isNativeMode) {
            this.glStage?.setUseNativeBg(this.config.bgSource === 'native');
            document.body.classList.toggle('pa-reading-glass', (this.config.readingStyle || 'glass') === 'glass');
        }
        this.cockpit?.setGyroEnabled(this.config.gyroCompass !== false);
        this.boot?.invalidateColorCache();
    }

    async mount() {
        // 防冲突保护：若同一酒馆同时启用了桌面版 st-pipboy-os，先令桌面版安全退回原生释放 #chat
        if (window.__PIPOS_APP__ && typeof window.__PIPOS_APP__.transitionTo === 'function') {
            try { await window.__PIPOS_APP__.transitionTo('NATIVE'); } catch { /* ignore */ }
        }
        this.rootEl = document.createElement('div');
        this.rootEl.id = 'pa-mobile-root';
        document.body.appendChild(this.rootEl);

        this.glStage = new GLStage(this.rootEl, this.loader);
        await this.glStage.init();

        this.cockpit = new CockpitView(this.rootEl, this);

        this.scrimEl = document.createElement('div');
        this.scrimEl.id = 'pa-drawer-scrim';
        this.scrimEl.className = 'pa-drawer-scrim';
        this.scrimEl.addEventListener('click', () => this.closeDrawers());
        this.rootEl.appendChild(this.scrimEl);

        if (this.config.enabled === false) {
            this.isNativeMode = true;
        }

        this.leftDrawer = new LeftDrawer(this.rootEl, this);
        this.rightDrawer = new RightDrawer(this.rootEl, this);
        this.boot = new BootOverlay(this.rootEl, this);

        this.injectTopBarReentry();
        this.bindSillyTavernEvents();
        this._bindAutoFullscreenOnce();

        if (this.isNativeMode) {
            this.rootEl.classList.add('pa-hidden');
            this.glStage.setPaused(true);
            return;
        }

        this.applyVisualConfig();
        await this.glStage.loadScene(this.config.lobbyScene);
        document.body.classList.add('pa-mobile-active');
        this.cockpit.mountNative();
        if (this.config.lobbyScene === 'glowing-sea') {
            this.audio.startRadStorm();
        }

        const isPortrait = this.boot.checkOrientation();
        if (this.config.bootAnimEnabled && !isPortrait) {
            this.boot.playBoot();
        }
    }

    async enterFullscreenLandscape() {
        try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                await document.documentElement.requestFullscreen();
            }
            if (screen.orientation?.lock) {
                await screen.orientation.lock('landscape').catch(() => {});
            }
        } catch { /* iOS Safari 等受限时静默忽略 */ }
    }

    async exitFullscreenAndUnlock() {
        try {
            if (screen.orientation?.unlock) screen.orientation.unlock();
        } catch { /* ignore */ }
        try {
            if (document.fullscreenElement && document.exitFullscreen) {
                await document.exitFullscreen();
            }
        } catch { /* ignore */ }
    }

    _bindAutoFullscreenOnce() {
        if (this._autoFsBound) return;
        this._autoFsBound = true;
        let ran = false;
        const trigger = () => {
            if (ran || this.isNativeMode) return;
            ran = true;
            window.removeEventListener('touchend', trigger, true);
            window.removeEventListener('click', trigger, true);
            if (this.config.autoFullscreen !== false && !document.fullscreenElement) {
                this.enterFullscreenLandscape();
            }
            if (this.config.gyroCompass !== false && !this.cockpit?.gyroActive) {
                this.cockpit?.requestGyroPermission();
            }
        };
        window.addEventListener('touchend', trigger, { passive: true, capture: true });
        window.addEventListener('click', trigger, { passive: true, capture: true });
    }

    async switchScene(sceneId) {
        this.audio.playMapZoom();
        this.cockpit?.flashStatic(false);
        this.config.bgSource = 'wasteland';
        this.config.lobbyScene = sceneId;
        this.saveConfig();
        if (sceneId === 'glowing-sea') this.audio.startRadStorm();
        else this.audio.stopRadStorm();
        await this.glStage.loadScene(sceneId);
        this.cockpit?.updateWeatherHud();
    }

    // ==================== 左右可隐藏副屏互斥控制 ====================
    toggleDrawer(side) {
        if (this.activeDrawer === side) this.closeDrawers();
        else this.openDrawer(side);
    }

    openDrawer(side) {
        if (this.activeDrawer === side) return;
        this.closeDrawers(true);
        this.cockpit?.closeActionPopover();
        this.activeDrawer = side;
        this.scrimEl.classList.add('is-on');
        if (side === 'left') this.leftDrawer.open();
        else if (side === 'right') this.rightDrawer.open();
        this.audio.playPanelOpen();
    }

    closeDrawers(silent = false) {
        if (!this.activeDrawer) return;
        this.activeDrawer = null;
        this.scrimEl.classList.remove('is-on');
        this.leftDrawer.close();
        this.rightDrawer.close();
        if (!silent) this.audio.playPanelClose();
    }

    setNativeMode(toNative) {
        this.isNativeMode = Boolean(toNative);
        this.config.enabled = !this.isNativeMode;
        this.saveConfig();
        document.body.classList.toggle('pa-mobile-active', !this.isNativeMode);
        if (this.isNativeMode) {
            this.audio.playPaExit();
            this.closeDrawers(true);
            this.boot?.cancelBoot();
            this.boot?.checkOrientation();
            this.bridge.closeNativeDrawer(true);
            this.bridge.closeAllFloatingMenus();
            this.cockpit.restoreNative();
            this.audio.stopRadStorm();
            this.audio.stopTravis();
            this.audio.stopStreamScroll();
            this.audio.stopRadio();
            if (this.rightDrawer) {
                this.rightDrawer.radioOn = false;
                this.rightDrawer.radioPaused = false;
            }
            this.rootEl.classList.add('pa-hidden');
            this.glStage.setPaused(true);
            // 彻底清除所有插件挂在 body 上的类名，绝不影响玩家原有的酒馆美化主题
            document.body.classList.remove('pa-reading-glass', 'pa-use-native-bg', 'pa-kb-open', 'pa-ta-focused', 'pa-is-portrait');
            // 退出全屏并解除横屏锁定，方便直接回到竖屏
            this.exitFullscreenAndUnlock();
        } else {
            this.rootEl.classList.remove('pa-hidden');
            this.cockpit.refreshViewport?.(true);
            this.cockpit.mountNative();
            if (!this.glStage.hasTex.bg) {
                this.glStage.loadScene(this.config.lobbyScene);
            }
            if (this.config.lobbyScene === 'glowing-sea') {
                this.audio.startRadStorm();
            }
            if (this.config.autoFullscreen !== false) this.enterFullscreenLandscape();
            const portrait = this.boot.checkOrientation();
            this.glStage.setPaused(portrait);
            if (!portrait && this.config.bootAnimEnabled) {
                this.boot.playBoot();
            } else {
                this.audio.playPaEnter();
            }
        }
    }

    bindSillyTavernEvents() {
        const ctx = this.bridge.getContext();
        if (!ctx?.eventSource || !ctx?.event_types) return;
        const { eventSource, event_types } = ctx;

        const onStart = (type, options, dryRun) => {
            if (dryRun || type === 'quiet' || options?.quiet_prompt) return;
            this.cockpit?.setGenerating(true);
        };
        const onEnd = () => {
            this.cockpit?.setGenerating(false);
            this.cockpit?.syncHud(false);
            if (this.leftDrawer?.isOpen) this.leftDrawer.render();
        };
        const onRefresh = () => {
            this.cockpit?.syncHud(false);
            if (this.leftDrawer?.isOpen) this.leftDrawer.render();
        };

        if (event_types.GENERATION_STARTED) eventSource.on(event_types.GENERATION_STARTED, onStart);
        if (event_types.GENERATION_STOPPED) eventSource.on(event_types.GENERATION_STOPPED, onEnd);
        if (event_types.GENERATION_ENDED) eventSource.on(event_types.GENERATION_ENDED, onEnd);
        if (event_types.MESSAGE_SENT) eventSource.on(event_types.MESSAGE_SENT, () => this.cockpit?.syncHud(true));
        if (event_types.MESSAGE_RECEIVED) eventSource.on(event_types.MESSAGE_RECEIVED, onEnd);
        if (event_types.CHAT_CHANGED) {
            eventSource.on(event_types.CHAT_CHANGED, () => {
                if (this.bridge.mountedKey === 'chars') {
                    this.bridge.closeNativeDrawer(true);
                }
                this.cockpit?.setGenerating(false);
                this.cockpit?.syncHud(true);
                if (this.rightDrawer?.isOpen) this.rightDrawer.render();
                if (this.leftDrawer?.isOpen) this.leftDrawer.render();
            });
        }
        [
            'APP_READY', 'CHARACTER_EDITED', 'CHARACTER_DELETED', 'CHARACTER_DUPLICATED',
            'SETTINGS_UPDATED', 'ONLINE_STATUS_CHANGED', 'PRESET_CHANGED', 'WORLDINFO_SETTINGS_UPDATED', 'PERSONA_CHANGED'
        ].forEach((k) => {
            if (event_types[k]) eventSource.on(event_types[k], onRefresh);
        });
    }

    injectTopBarReentry() {
        const holder = document.querySelector('#top-settings-holder');
        if (!holder || document.querySelector('#pa-reentry-btn')) return;
        const btn = document.createElement('div');
        btn.id = 'pa-reentry-btn';
        btn.title = '进入动力装甲横屏终端';
        btn.innerHTML = `<span style="font-family:monospace;font-weight:700;color:#12ff12;">[T-60 HUD]</span>`;
        btn.style.cssText = 'cursor:pointer;padding:6px 10px;display:flex;align-items:center;';
        btn.onclick = () => this.setNativeMode(false);
        holder.appendChild(btn);
    }
}

jQuery(async () => {
    const app = new PipBoyMobileApp();
    window.__PA_MOBILE_APP__ = app;
    await app.mount();
});
