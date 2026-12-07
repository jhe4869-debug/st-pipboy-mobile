// 右副屏（辐射·终端）：集中本插件独有功能
// - 电台：34 首原版废土原声 + FFT 实时频谱 + 同步歌词微调
// - 地图：联邦 6 大动态地标雷达图
// - 特长：6 大废土成就与原版小曲
// - 调校：配色、毛玻璃/终端框、字体、功耗、陀螺仪、全屏与音效
const SPECIAL_SETS = {
    perception: Array.from({ length: 7 }, (_, i) => `perception/${i}.png`),
    endurance:  Array.from({ length: 4 }, (_, i) => `endurance/${i}.png`)
};

const COLOR_PRESETS = [
    { id: 'green', label: '经典绿', rgb: [18, 255, 18] },
    { id: 'amber', label: '机甲琥珀', rgb: [255, 184, 51] },
    { id: 'ice',   label: '避难所蓝', rgb: [92, 224, 255] },
    { id: 'red',   label: '核警猩红', rgb: [255, 92, 72] }
];

const RADIO_STATIONS = [
    { id: 'all', label: '全部' },
    { id: 'dcr', label: '钻石城' },
    { id: 'classical', label: '古典' },
    { id: 'institute', label: '学院' },
    { id: 'minutemen', label: '义勇军' },
    { id: 'magnolia', label: '木兰花' },
    { id: 'nv', label: '新维加斯' }
];

const RADIO_TRACKS = [
    { station: 'dcr', title: 'Atom Bomb Baby', artist: 'Diamond City Radio', freq: 89.2, file: 'Atom Bomb Baby - Diamond City Radio - Fallout 4.mp3' },
    { station: 'dcr', title: 'The Wanderer', artist: 'Dion · FO4', freq: 89.8, file: 'The Wanderer - Dion And Belmonts.mp3' },
    { station: 'dcr', title: 'The End of the World', artist: 'Skeeter Davis', freq: 90.4, file: 'The End of the World - Skeeter Davis - Fallout 4.mp3' },
    { station: 'dcr', title: 'Anything Goes', artist: 'Diamond City Radio', freq: 91.0, file: 'Anything Goes - Diamond City Radio - Fallout 4.mp3' },
    { station: 'dcr', title: 'A Wonderful Guy', artist: 'Diamond City Radio', freq: 91.6, file: 'A Wonderful Guy - Diamond City Radio - Fallout 4.mp3' },
    { station: 'dcr', title: 'Accentuate the Positive', artist: 'Bing Crosby', freq: 92.2, file: 'Accentuate the Positive - Bing Crosby - Fallout 4.mp3' },
    { station: 'dcr', title: 'Uranium Fever', artist: 'Elton Britt', freq: 92.8, file: 'Uranium Fever - Fallout 4.mp3' },
    { station: 'dcr', title: 'Butcher Pete', artist: 'Roy Brown', freq: 93.4, file: 'Butcher Pete - Roy Brown.mp3' },
    { station: 'dcr', title: 'Rocket 69', artist: 'Connie Allen', freq: 94.0, file: 'Rocket 69 - Connie Allen .mp3' },
    { station: 'dcr', title: 'Old Man Atom', artist: 'Jay Hilborn', freq: 94.6, file: 'OLD MAN ATOM (ATOMIC BLUES) - JAY HILBORN.mp3' },
    { station: 'dcr', title: 'Some Sunny Day', artist: 'Diamond City Radio', freq: 95.2, file: 'SomeSunnyDay.mp3' },
    { station: 'dcr', title: 'Southern Rose', artist: 'Diamond City Radio', freq: 95.8, file: 'SouthernRose.mp3' },
    { station: 'dcr', title: 'Sugar Plum', artist: 'Diamond City Radio', freq: 96.4, file: 'SugarPlum.mp3' },
    { station: 'classical', title: 'Silver Moon', artist: 'Classical Radio', freq: 97.2, file: 'SilverMoon.mp3' },
    { station: 'classical', title: 'Song of Songs', artist: 'Classical Radio', freq: 97.8, file: 'SongOfSongs.mp3' },
    { station: 'classical', title: 'Star Dust', artist: 'Classical Radio', freq: 98.4, file: 'StarDust.mp3' },
    { station: 'institute', title: 'If I Love Again', artist: 'Institute Radio', freq: 99.2, file: 'IfILoveAgain.mp3' },
    { station: 'institute', title: 'Just Once Again', artist: 'Institute Radio', freq: 99.8, file: 'JustOnceAgain.mp3' },
    { station: 'minutemen', title: 'Atomic Power', artist: 'Radio Freedom', freq: 100.6, file: "ATOMIC POWER - FRED KIRBY of W B T's BRIARHOPPERS.mp3" },
    { station: 'minutemen', title: 'March of the Musketeers', artist: 'Radio Freedom', freq: 101.2, file: 'MarchOfTheMusketeers.mp3' },
    { station: 'minutemen', title: 'Midnight Reflections', artist: 'Radio Freedom', freq: 101.8, file: 'MidnightReflections.mp3' },
    { station: 'magnolia', title: 'A Boy and a Girl Were Dancing', artist: 'Magnolia', freq: 102.4, file: 'ABoyAndAGirlWereDancing.mp3' },
    { station: 'magnolia', title: 'I Saw Stars', artist: 'Magnolia', freq: 103.0, file: 'ISawStars.mp3' },
    { station: 'magnolia', title: 'I Saw You Dancing', artist: 'Magnolia', freq: 103.6, file: 'ISawYouDancing.mp3' },
    { station: 'nv', title: 'Civilization', artist: 'Danny Kaye · FO3', freq: 104.2, file: 'Civilization - Fallout 3.mp3' },
    { station: 'nv', title: 'Crazy He Calls Me', artist: 'Billie Holiday · FO3', freq: 104.6, file: 'Crazy He Calls Me - Billie Holiday - Fallout 3.mp3' },
    { station: 'nv', title: 'A Kiss to Build a Dream On', artist: 'Louis Armstrong', freq: 105.0, file: 'A Kiss to Build a Dream On - Louis Armstrong.mp3' },
    { station: 'nv', title: "Ain't That A Kick In The Head", artist: 'Dean Martin · FNV', freq: 105.4, file: "Ain't That A Kick In The Head.mp3" },
    { station: 'nv', title: 'Big Iron', artist: 'Marty Robbins · FNV', freq: 105.8, file: 'Big Iron - Marty Robbins.mp3' },
    { station: 'nv', title: 'West End Blues', artist: 'Radio New Vegas', freq: 106.2, file: 'West End Blues.mp3' },
    { station: 'nv', title: 'St. Louis Blues', artist: 'Black Mountain Radio', freq: 106.6, file: 'St.LouisBlues.mp3' },
    { station: 'nv', title: 'Dardanella', artist: 'Black Mountain Radio', freq: 107.0, file: 'Dardanella.mp3' },
    { station: 'nv', title: 'American Tune', artist: 'Radio New Vegas', freq: 107.4, file: 'AmericanTune.mp3' },
    { station: 'nv', title: 'Take Me Home, Country Roads', artist: 'Fallout 76', freq: 107.8, file: 'Take Me Home, Country Roads - Fallout 76.mp3' }
];

const MAP_MARKERS = [
    { id: 'vault-111',    name: '111 号避难所', x: 21, y: 14, icon: 'marker_vault.svg',        weather: '冷雾阴云' },
    { id: 'red-rocket',   name: '红火箭维修站', x: 34, y: 24, icon: 'marker_redrocket.svg',    weather: '黄昏微风' },
    { id: 'diamond-city', name: '钻石城档案局', x: 42, y: 58, icon: 'marker_diamond.svg',      weather: '多云晴朗' },
    { id: 'goodneighbor', name: '芳邻镇',       x: 57, y: 45, icon: 'marker_goodneighbor.svg', weather: '霓虹细雨' },
    { id: 'prydwen',      name: '普利德温号',   x: 75, y: 52, icon: 'marker_prydwen.svg',      weather: '高空强风' },
    { id: 'glowing-sea',  name: '发光海',       x: 18, y: 84, icon: 'marker_glowingsea.svg',   weather: '核暴雷雨' }
];

export class RightDrawer {
    constructor(rootEl, app) {
        this.rootEl = rootEl;
        this.app = app;
        this.isOpen = false;
        this.activeTab = 'RADIO'; // RADIO | MAP | PERKS | TUNE

        this.activeStation = 'all';
        this.activeTrackIdx = -1;
        this.radioOn = false;
        this.radioPaused = false;
        this.radioShuffle = Boolean(app.config?.radioShuffle);
        this.radioVolume = Number.isFinite(Number(app.config?.radioVolume)) ? Number(app.config.radioVolume) : 55;
        this.nowPlayingTitle = '电台待机 · 34 首原版废土原声';

        this.fftRaf = null;
        this.fftData = new Uint8Array(32);
        this.animIdx = 0;
        this.animTimer = null;

        this.el = document.createElement('aside');
        this.el.id = 'pa-right-drawer';
        this.el.className = 'pa-drawer is-right';
        this.el.innerHTML = `
            <header class="pa-drawer-head">
                <button type="button" class="pa-drawer-close" id="pa-right-close">✕</button>
                <nav class="pa-drawer-tabs">
                    <button type="button" data-rtab="RADIO" class="is-active">电台</button>
                    <button type="button" data-rtab="MAP">地图</button>
                    <button type="button" data-rtab="PERKS">特长</button>
                    <button type="button" data-rtab="TUNE">调校</button>
                </nav>
            </header>
            <div class="pa-right-quickbar">
                <button type="button" id="pa-act-pure" title="隐藏文字，纯享废土动态实景">纯净背景</button>
                <button type="button" id="pa-act-fs" title="全屏并尝试锁定横屏">全屏</button>
            </div>
            <div class="pa-drawer-body" id="pa-right-body"></div>
        `;
        this.rootEl.appendChild(this.el);

        this.el.querySelector('#pa-right-close')?.addEventListener('click', () => this.app.closeDrawers());
        this.el.querySelectorAll('[data-rtab]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.audio.playTabSwitch();
                this.activeTab = b.dataset.rtab;
                this.el.querySelectorAll('[data-rtab]').forEach((x) => x.classList.toggle('is-active', x.dataset.rtab === this.activeTab));
                this.render();
            });
        });
        this.el.querySelector('#pa-act-pure')?.addEventListener('click', () => {
            this.app.closeDrawers();
            this.app.cockpit.setPureView(true);
        });
        this.el.querySelector('#pa-act-fs')?.addEventListener('click', () => this._toggleFullscreen());
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isOpen && this.activeTab === 'RADIO' && !this.fftRaf) {
                this._startFft();
            }
        });
    }

    async _toggleFullscreen() {
        this.app.audio.playPaLock();
        if (!document.fullscreenElement) await this.app.enterFullscreenLandscape();
        else await this.app.exitFullscreenAndUnlock();
    }

    open() {
        this.isOpen = true;
        this.el.classList.add('is-open');
        this.render();
        this._startAnim();
    }

    close() {
        this.isOpen = false;
        this.el.classList.remove('is-open');
        this._stopFft();
        this._stopAnim();
    }

    _startAnim() {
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

    _stopAnim() {
        if (this.animTimer) { clearInterval(this.animTimer); this.animTimer = null; }
    }

    _badgeHtml(key, title) {
        const first = SPECIAL_SETS[key]?.[0] || '';
        return `<div class="pa-special-row"><span class="pa-special-ic" data-pa-special="${key}" style="--ic:url('${this.app.loader.baseUrl}/assets/sprites/special/${first}')"></span><strong>${title}</strong></div>`;
    }

    render() {
        this._stopFft();
        const body = this.el.querySelector('#pa-right-body');
        if (!body) return;
        if (this.activeTab === 'RADIO') this._renderRadio(body);
        else if (this.activeTab === 'MAP') this._renderMap(body);
        else if (this.activeTab === 'PERKS') this._renderPerks(body);
        else this._renderTune(body);
    }

    // ==================== 联邦电台（34首 + FFT + 实时歌词） ====================
    _getVisibleTracks() {
        return RADIO_TRACKS.map((t, idx) => ({ ...t, idx }))
            .filter((t) => this.activeStation === 'all' || t.station === this.activeStation);
    }

    _renderRadio(body) {
        const tracks = this._getVisibleTracks();
        const lrcOn = Boolean(this.app.config.showLyrics);
        body.innerHTML = `
            <div class="pa-station-pills">
                ${RADIO_STATIONS.map((s) => `<button type="button" class="${this.activeStation === s.id ? 'is-on' : ''}" data-st="${s.id}">${s.label}</button>`).join('')}
            </div>
            <div class="pa-radio-deck">
                <canvas id="pa-radio-fft" width="240" height="32"></canvas>
                <div class="pa-radio-now">${this._esc(this.nowPlayingTitle)}</div>
                <div class="pa-radio-ctl">
                    <button type="button" id="pa-r-prev">⏮</button>
                    <button type="button" class="is-main" id="pa-r-play">${this.radioOn && !this.radioPaused ? '❚❚' : '▶'}</button>
                    <button type="button" id="pa-r-next">⏭</button>
                    <button type="button" class="${this.radioShuffle ? 'is-on' : ''}" id="pa-r-shuf" title="随机">⇄</button>
                    <button type="button" class="${lrcOn ? 'is-on' : ''}" id="pa-r-lrc" title="顶部同步歌词">词</button>
                </div>
                <label class="pa-vol-row"><span>音量</span><input type="range" id="pa-r-vol" min="0" max="100" value="${this.radioVolume}"/><b>${this.radioVolume}%</b></label>
                <div class="pa-vol-row"><span>歌词同步</span><button type="button" class="pa-mini-adj" id="pa-lrc-minus">-1s</button><b>${(this.app.config.lyricOffset ?? 2.5) >= 0 ? '+' : ''}${Number(this.app.config.lyricOffset ?? 2.5).toFixed(1)}s</b><button type="button" class="pa-mini-adj" id="pa-lrc-plus">+1s</button></div>
            </div>
            <div class="pa-track-list">
                ${tracks.map((t) => `
                    <button type="button" class="pa-track-row ${this.radioOn && this.activeTrackIdx === t.idx ? 'is-on' : ''}" data-tidx="${t.idx}">
                        <span>${this.radioOn && this.activeTrackIdx === t.idx ? '▶' : '♪'}</span>
                        <strong>${this._esc(t.title)}</strong>
                        <small>${t.freq}</small>
                    </button>
                `).join('')}
            </div>
        `;
        this._startFft();

        body.querySelectorAll('[data-st]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.audio.playDialTick(true);
                this.activeStation = b.dataset.st;
                this._renderRadio(body);
            });
        });
        body.querySelector('#pa-r-play')?.addEventListener('click', async () => {
            this.app.audio.playClick();
            if (this.radioOn && !this.radioPaused) {
                this.app.audio.pauseRadio();
                this.radioPaused = true;
                this._renderRadio(body);
            } else if (this.radioOn && this.radioPaused) {
                await this.app.audio.resumeRadio();
                this.radioPaused = false;
                this._renderRadio(body);
            } else {
                await this._playTrack(tracks[0]?.idx ?? 0);
            }
        });
        body.querySelector('#pa-r-prev')?.addEventListener('click', () => this._stepTrack(-1));
        body.querySelector('#pa-r-next')?.addEventListener('click', () => this._stepTrack(1));
        body.querySelector('#pa-r-shuf')?.addEventListener('click', () => {
            this.radioShuffle = !this.radioShuffle;
            this.app.config.radioShuffle = this.radioShuffle;
            this.app.saveConfig();
            this.app.audio.playSelectOn();
            this._renderRadio(body);
        });
        body.querySelector('#pa-r-lrc')?.addEventListener('click', () => {
            this.app.config.showLyrics = !this.app.config.showLyrics;
            this.app.saveConfig();
            this.app.audio.playSelectOn();
            this._renderRadio(body);
        });
        const vol = body.querySelector('#pa-r-vol');
        vol?.addEventListener('input', () => {
            this.radioVolume = Number(vol.value);
            this.app.config.radioVolume = this.radioVolume;
            this.app.audio.setRadioVolume(this.radioVolume / 100);
            const b = body.querySelector('.pa-vol-row b');
            if (b) b.textContent = `${this.radioVolume}%`;
        });
        vol?.addEventListener('change', () => this.app.saveConfig());
        body.querySelector('#pa-lrc-minus')?.addEventListener('click', () => {
            this.app.config.lyricOffset = Math.max(-10, Number(((this.app.config.lyricOffset ?? 2.5) - 1).toFixed(1)));
            this.app.saveConfig();
            this.app.cockpit?._paintLyric();
            this._renderRadio(body);
        });
        body.querySelector('#pa-lrc-plus')?.addEventListener('click', () => {
            this.app.config.lyricOffset = Math.min(15, Number(((this.app.config.lyricOffset ?? 2.5) + 1).toFixed(1)));
            this.app.saveConfig();
            this.app.cockpit?._paintLyric();
            this._renderRadio(body);
        });
        body.querySelectorAll('[data-tidx]').forEach((b) => {
            b.addEventListener('click', async () => {
                const idx = Number(b.dataset.tidx);
                if (this.radioOn && !this.radioPaused && this.activeTrackIdx === idx) {
                    this.app.audio.pauseRadio();
                    this.radioPaused = true;
                    this._renderRadio(body);
                } else {
                    await this._playTrack(idx);
                }
            });
        });
    }

    async _stepTrack(dir, allowTravis = false) {
        const pool = this._getVisibleTracks();
        if (!pool.length) return;
        let pick;
        if (this.radioShuffle) {
            const candidates = pool.length > 1 ? pool.filter((t) => t.idx !== this.activeTrackIdx) : pool;
            pick = candidates[Math.floor(Math.random() * candidates.length)];
        } else {
            const curIdx = pool.findIndex((t) => t.idx === this.activeTrackIdx);
            const nextIdx = curIdx < 0
                ? (dir >= 0 ? 0 : pool.length - 1)
                : (curIdx + dir + pool.length) % pool.length;
            pick = pool[nextIdx];
        }
        await this._playTrack(pick.idx, allowTravis);
    }

    async _playTrack(idx, allowTravis = false) {
        const t = RADIO_TRACKS[idx];
        if (!t) return;
        this.app.audio.stopTravis();
        this.radioOn = true;
        this.radioPaused = false;
        this.activeTrackIdx = idx;
        this.app.audio.setRadioVolume(this.radioVolume / 100);
        this.app.cockpit?.flashStatic(true);

        const start = async () => {
            if (!this.radioOn || this.activeTrackIdx !== idx) return;
            this.nowPlayingTitle = `${t.title} · ${t.artist}`;
            if (this.isOpen && this.activeTab === 'RADIO') this.render();
            const url = `${this.app.loader.baseUrl}/assets/radio/${encodeURIComponent(t.file)}`;
            const ok = await this.app.audio.playAudioUrl(url, () => this._stepTrack(1, true), t, {
                onPlay: () => { this.app.audio.resumeRadio(); this.radioPaused = false; if (this.isOpen && this.activeTab === 'RADIO') this.render(); },
                onPause: () => { this.app.audio.pauseRadio(); this.radioPaused = true; if (this.isOpen && this.activeTab === 'RADIO') this.render(); },
                onPrev: () => this._stepTrack(-1),
                onNext: () => this._stepTrack(1)
            });
            if (!ok) {
                this.radioPaused = true;
                this.nowPlayingTitle = `${t.title} · 轻触 ▶ 恢复播放`;
                if (this.isOpen && this.activeTab === 'RADIO') this.render();
            }
        };

        if (allowTravis && t.station === 'dcr' && Math.random() < 0.35) {
            this.nowPlayingTitle = 'DJ 崔维斯正在串场播报...';
            if (this.isOpen && this.activeTab === 'RADIO') this.render();
            this.app.audio.stopRadio();
            this.app.audio.playTravisIntro(() => start());
            return;
        }
        await start();
    }

    _startFft() {
        this._stopFft();
        const canvas = this.el.querySelector('#pa-radio-fft');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const draw = (t) => {
            if (!this.isOpen || this.activeTab !== 'RADIO' || document.hidden) { this.fftRaf = null; return; }
            this.fftRaf = requestAnimationFrame(draw);
            const w = canvas.width, h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            const [r, g, b] = this.app.config.phosphorRGB || [18, 255, 18];
            if (this.app.audio.getFrequencyData(this.fftData)) {
                const bars = 24;
                const bw = (w / bars) - 2;
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                for (let i = 0; i < bars; i++) {
                    const v = this.fftData[i % 24] / 255;
                    const bh = Math.max(2, v * (h - 2));
                    ctx.globalAlpha = 0.35 + v * 0.65;
                    ctx.fillRect(i * (bw + 2), h - bh, bw, bh);
                }
                ctx.globalAlpha = 1;
            } else {
                ctx.strokeStyle = `rgba(${r},${g},${b},0.48)`;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                for (let x = 0; x < w; x += 3) {
                    const y = h * 0.5 + Math.sin(x * 0.09 - t * 0.004) * 5 * Math.sin((x / w) * Math.PI);
                    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
        };
        this.fftRaf = requestAnimationFrame(draw);
    }

    _stopFft() {
        if (this.fftRaf) { cancelAnimationFrame(this.fftRaf); this.fftRaf = null; }
    }

    // ==================== 联邦波士顿雷达大地图 ====================
    _renderMap(body) {
        const base = this.app.loader.baseUrl;
        const cur = this.app.config.lobbyScene;
        body.innerHTML = `
            <div class="pa-sec-head">${this._badgeHtml('perception', '联邦 6 大动态地标')}</div>
            <div class="pa-radar-box" style="--map-bg:url('${base}/assets/map/worldmap.png')">
                <div class="pa-radar-sweep"></div>
                ${MAP_MARKERS.map((m) => `
                    <button type="button" class="pa-map-pin ${cur === m.id ? 'is-on' : ''}" data-sc="${m.id}" style="left:${m.x}%;top:${m.y}%">
                        <span class="pa-pin-ic" style="--ic:url('${base}/assets/icons/${m.icon}')"></span>
                    </button>
                `).join('')}
            </div>
            <div class="pa-map-list">
                ${MAP_MARKERS.map((m) => `
                    <button type="button" class="pa-map-row ${cur === m.id ? 'is-on' : ''}" data-sc="${m.id}">
                        <strong>${m.name}</strong>
                        <small>${m.weather}</small>
                    </button>
                `).join('')}
            </div>
        `;
        body.querySelectorAll('[data-sc]').forEach((b) => {
            b.addEventListener('click', async () => {
                await this.app.switchScene(b.dataset.sc);
                this._renderMap(body);
            });
        });
    }

    // ==================== 6 大特长（Perks）成就小曲 ====================
    _renderPerks(body) {
        const base = this.app.loader.baseUrl;
        const chars = this.app.bridge.getCharacters();
        const info = this.app.bridge.getCurrentSessionInfo();
        const worlds = this.app.bridge.getActiveWorldBooks();
        const rad = this.app.bridge.getContextRadiationInfo();

        const perks = [
            { icon: 'ActionBoy.webp',          sfx: 'perk_actionboy.ogg', name: '废土档案员',     ok: chars.length >= 3, desc: `已登记 ${chars.length} 张角色卡` },
            { icon: 'Better_Criticals.webp',   sfx: 'perk_crit.ogg',      name: '长篇史诗作者',   ok: info.messageCount >= 20, desc: `当前对话 ${info.messageCount} 条` },
            { icon: 'Adamantium_Skeleton.webp',sfx: 'perk_skeleton.ogg',  name: '抗辐射骨架',     ok: rad.used >= 4000, desc: `负载 ${rad.used} Tokens` },
            { icon: 'AnimalFriend.webp',       sfx: 'perk_animal.ogg',    name: '联邦世界构筑师', ok: worlds.length >= 1, desc: `已挂载 ${worlds.length} 本世界书` },
            { icon: 'Black_Widow.webp',        sfx: 'perk_widow.ogg',     name: '钻石城常客',     ok: this.radioOn || this.activeTrackIdx >= 0, desc: '收听任意联邦电台解锁' },
            { icon: 'Bloody_Mess.webp',        sfx: 'perk_mess.ogg',      name: '联邦废土老兵',   ok: true, desc: '完成横屏终端启动' }
        ];

        body.innerHTML = `
            <div class="pa-sec-head">${this._badgeHtml('endurance', '废土特长 · 点击试听原版小曲')}</div>
            <div class="pa-perks-list">
                ${perks.map((p) => `
                    <button type="button" class="pa-perk-row ${p.ok ? 'is-ok' : 'is-lock'}" data-psfx="${p.ok ? p.sfx : ''}">
                        <img src="${base}/assets/icons/perks/${p.icon}" alt=""/>
                        <div><strong>${p.ok ? '★ ' : '○ '}${p.name}</strong><small>${p.desc}</small></div>
                    </button>
                `).join('')}
            </div>
        `;
        body.querySelectorAll('[data-psfx]').forEach((b) => {
            b.addEventListener('click', () => {
                if (b.dataset.psfx) this.app.audio.playPerkJingle(b.dataset.psfx);
                else this.app.audio.playHackFail();
            });
        });
    }

    // ==================== 界面与移动端性能调校 ====================
    _renderTune(body) {
        const c = this.app.config;
        const rgbStr = (c.phosphorRGB || [18, 255, 18]).join(',');

        body.innerHTML = `
            <div class="pa-tune-group">
                <div class="pa-tune-label">HUD 磷光配色</div>
                <div class="pa-seg-row">
                    ${COLOR_PRESETS.map((p) => `
                        <button type="button" class="${rgbStr === p.rgb.join(',') ? 'is-on' : ''}" data-rgb="${p.rgb.join(',')}">${p.label}</button>
                    `).join('')}
                </div>
            </div>

            <div class="pa-tune-group">
                <div class="pa-tune-label">阅读区形态</div>
                <div class="pa-seg-row">
                    <button type="button" class="${(c.readingStyle || 'glass') === 'glass' ? 'is-on' : ''}" data-rstyle="glass">毛玻璃卡片</button>
                    <button type="button" class="${c.readingStyle === 'panel' ? 'is-on' : ''}" data-rstyle="panel">战术终端框</button>
                </div>
            </div>

            <div class="pa-tune-group">
                <div class="pa-tune-label">背景来源</div>
                <div class="pa-seg-row">
                    <button type="button" class="${c.bgSource === 'wasteland' ? 'is-on' : ''}" data-bg="wasteland">联邦6大地标</button>
                    <button type="button" class="${c.bgSource === 'native' ? 'is-on' : ''}" data-bg="native">跟随角色背景</button>
                </div>
            </div>

            <div class="pa-tune-group">
                <div class="pa-tune-label">字体风格</div>
                <div class="pa-seg-row">
                    <button type="button" class="${c.uiFont === 'pixel' ? 'is-on' : ''}" data-font="pixel">像素终端</button>
                    <button type="button" class="${c.uiFont === 'terminal' ? 'is-on' : ''}" data-font="terminal">英像素+黑体</button>
                    <button type="button" class="${c.uiFont === 'clean' ? 'is-on' : ''}" data-font="clean">清爽阅读</button>
                </div>
            </div>

            <div class="pa-tune-group">
                <div class="pa-tune-label">手机 GPU 功耗档位</div>
                <div class="pa-seg-row">
                    <button type="button" class="${c.quality === 'high' ? 'is-on' : ''}" data-q="high">流畅 30fps</button>
                    <button type="button" class="${c.quality === 'medium' ? 'is-on' : ''}" data-q="medium">均衡 20fps</button>
                    <button type="button" class="${c.quality === 'static' ? 'is-on' : ''}" data-q="static">省电静态</button>
                </div>
            </div>

            <div class="pa-tune-sliders">
                <label class="pa-sl-row"><span>阅读底板</span><input type="range" id="pa-sl-alpha" min="10" max="92" value="${Math.round((c.glassAlpha ?? 0.68) * 100)}"/><b>${Math.round((c.glassAlpha ?? 0.68) * 100)}%</b></label>
                <label class="pa-sl-row"><span>正文字号</span><input type="range" id="pa-sl-fs" min="12" max="20" value="${c.chatFontSize || 14}"/><b>${c.chatFontSize || 14}px</b></label>
                <label class="pa-sl-row"><span>CRT 扫线</span><input type="range" id="pa-sl-scan" min="0" max="60" value="${Math.round((c.scanlineIntensity ?? 0.2) * 100)}"/><b>${Math.round((c.scanlineIntensity ?? 0.2) * 100)}%</b></label>
            </div>

            <div class="pa-tune-toggles">
                <label class="pa-toggle-row"><span>进入后自动全屏</span><input type="checkbox" id="pa-tg-autofs" ${c.autoFullscreen !== false ? 'checked' : ''}/></label>
                <label class="pa-toggle-row"><span>陀螺仪体感罗盘</span><input type="checkbox" id="pa-tg-gyro" ${c.gyroCompass !== false ? 'checked' : ''}/></label>
                <label class="pa-toggle-row"><span>动力装甲机械音效</span><input type="checkbox" id="pa-tg-sfx" ${c.soundEnabled ? 'checked' : ''}/></label>
                <label class="pa-toggle-row"><span>棘轮滚条震动反馈</span><input type="checkbox" id="pa-tg-haptic" ${c.hapticEnabled ? 'checked' : ''}/></label>
                <label class="pa-toggle-row"><span>开屏启动动画</span><input type="checkbox" id="pa-tg-boot" ${c.bootAnimEnabled ? 'checked' : ''}/></label>
            </div>

            <button type="button" class="pa-btn is-full" id="pa-replay-boot">重播开屏动画</button>
        `;

        body.querySelectorAll('[data-rgb]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.config.phosphorRGB = b.dataset.rgb.split(',').map(Number);
                this.app.saveConfig();
                this.app.audio.playClick();
                this._renderTune(body);
            });
        });
        body.querySelectorAll('[data-rstyle]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.config.readingStyle = b.dataset.rstyle;
                this.app.saveConfig();
                this.app.audio.playPaLock();
                this._renderTune(body);
            });
        });
        body.querySelectorAll('[data-bg]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.config.bgSource = b.dataset.bg;
                this.app.saveConfig();
                this.app.audio.playClick();
                this._renderTune(body);
            });
        });
        body.querySelectorAll('[data-font]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.config.uiFont = b.dataset.font;
                this.app.saveConfig();
                this.app.audio.playClick();
                this._renderTune(body);
            });
        });
        body.querySelectorAll('[data-q]').forEach((b) => {
            b.addEventListener('click', () => {
                this.app.config.quality = b.dataset.q;
                this.app.saveConfig();
                this.app.audio.playClick();
                this._renderTune(body);
            });
        });

        const bindSlider = (id, onVal) => {
            const el = body.querySelector(id);
            el?.addEventListener('input', () => {
                const v = Number(el.value);
                onVal(v, el.parentElement.querySelector('b'));
                this.app.saveConfig();
            });
        };
        bindSlider('#pa-sl-alpha', (v, b) => { this.app.config.glassAlpha = v / 100; if (b) b.textContent = `${v}%`; });
        bindSlider('#pa-sl-fs', (v, b) => { this.app.config.chatFontSize = v; if (b) b.textContent = `${v}px`; });
        bindSlider('#pa-sl-scan', (v, b) => { this.app.config.scanlineIntensity = v / 100; if (b) b.textContent = `${v}%`; });

        body.querySelector('#pa-tg-autofs')?.addEventListener('change', (e) => {
            this.app.config.autoFullscreen = e.target.checked;
            this.app.saveConfig();
            if (e.target.checked) this.app.enterFullscreenLandscape();
        });
        body.querySelector('#pa-tg-gyro')?.addEventListener('change', async (e) => {
            this.app.config.gyroCompass = e.target.checked;
            this.app.saveConfig();
            if (e.target.checked) await this.app.cockpit?.requestGyroPermission();
        });
        body.querySelector('#pa-tg-sfx')?.addEventListener('change', (e) => {
            this.app.config.soundEnabled = e.target.checked;
            this.app.saveConfig();
            if (!e.target.checked) {
                this.app.audio.stopRadStorm();
                this.app.audio.stopStreamScroll();
            } else if (this.app.config.lobbyScene === 'glowing-sea' && !this.app.isNativeMode) {
                this.app.audio.startRadStorm();
            }
        });
        body.querySelector('#pa-tg-haptic')?.addEventListener('change', (e) => { this.app.config.hapticEnabled = e.target.checked; this.app.saveConfig(); });
        body.querySelector('#pa-tg-boot')?.addEventListener('change', (e) => { this.app.config.bootAnimEnabled = e.target.checked; this.app.saveConfig(); });

        body.querySelector('#pa-replay-boot')?.addEventListener('click', () => {
            this.app.closeDrawers(true);
            this.app.boot.playBoot();
        });
    }

    _esc(s) {
        return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
}
