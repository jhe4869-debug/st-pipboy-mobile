// 移动端动力装甲 Web Audio 引擎 + 震动反馈 + 34首电台 FFT 频谱 + 锁屏 MediaSession
export class AudioSynth {
    constructor(isEnabledFn = () => true, isHapticFn = () => true, baseUrl = '') {
        this.isEnabledFn = isEnabledFn;
        this.isHapticFn = isHapticFn;
        this.baseUrl = baseUrl.replace(/\/$/, '');
        this.ctx = null;

        this.bufferCache = new Map();
        this.bufferLoading = new Map();

        this.radioAudio = null;
        this.radioSourceNode = null;
        this.analyser = null;
        this.geigerAudio = null;
        this.scrollLoopAudio = null;
        this.travisAudio = null;
        this.radThunderTimer = null;

        this.radioVolume = 0.55;
        this.radioMuted = false;
        this.activeRadioMode = 'off';
        this.currentTrackUrl = null;
        this.currentTrackMeta = null;

        this._bindMobileUnlock();
    }

    _bindMobileUnlock() {
        const unlock = () => {
            if (this.ctx && this.ctx.state === 'running') return;
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
                return;
            }
            if (!this.isEnabledFn()) return;
            const ctx = this._ensureContext();
            if (ctx && ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
        };
        window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
        window.addEventListener('touchstart', unlock, { passive: true, capture: true });
    }

    vibrate(pattern = 8) {
        if (!this.isHapticFn()) return;
        try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(pattern);
            }
        } catch {
            // iOS Safari 等不支持 Vibration API 时静默忽略
        }
    }

    _ensureContext(force = false) {
        if (!force && !this.isEnabledFn()) return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    _ensureAnalyser() {
        if (!this.radioAudio) return null;
        if (this.analyser) return this.analyser;
        const ctx = this._ensureContext(true);
        if (!ctx) return null;
        try {
            if (!this.radioSourceNode) {
                this.radioSourceNode = ctx.createMediaElementSource(this.radioAudio);
                this.analyser = ctx.createAnalyser();
                this.analyser.fftSize = 64;
                this.analyser.smoothingTimeConstant = 0.78;
                this.radioSourceNode.connect(this.analyser);
                this.analyser.connect(ctx.destination);
            }
            return this.analyser;
        } catch {
            return null;
        }
    }

    getFrequencyData(targetArr) {
        if (!this.analyser || !this.radioAudio || this.radioAudio.paused) return false;
        this.analyser.getByteFrequencyData(targetArr);
        return true;
    }

    getRadioCurrentTime() {
        return this.radioAudio ? (Number(this.radioAudio.currentTime) || 0) : 0;
    }

    getRadioDuration() {
        const d = this.radioAudio ? Number(this.radioAudio.duration) : 0;
        return Number.isFinite(d) && d > 0 ? d : 0;
    }

    setRadioTimeUpdateHandler(fn) {
        this._onRadioTimeUpdate = typeof fn === 'function' ? fn : null;
        if (this.radioAudio) {
            this.radioAudio.ontimeupdate = () => { if (this._onRadioTimeUpdate) this._onRadioTimeUpdate(); };
        }
    }

    _playBuffer(ctx, buf, volume) {
        try {
            const src = ctx.createBufferSource();
            const gain = ctx.createGain();
            src.buffer = buf;
            gain.gain.value = volume;
            src.connect(gain);
            gain.connect(ctx.destination);
            src.start(0);
        } catch {
            // ignore
        }
    }

    _playSfx(file, volume = 0.45, fallbackFn = null) {
        if (!this.isEnabledFn()) return;
        const ctx = this._ensureContext();
        if (ctx && this.baseUrl) {
            const cached = this.bufferCache.get(file);
            if (cached) {
                this._playBuffer(ctx, cached, volume);
                return;
            }
            if (!this.bufferLoading.has(file)) {
                const mp3Rel = file.endsWith('.ogg') ? `sfx_mp3/${file.replace(/\.ogg$/, '.mp3')}` : `sfx/${file}`;
                const url = `${this.baseUrl}/assets/${mp3Rel}`;
                const p = fetch(url)
                    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
                    .then((ab) => ctx.decodeAudioData(ab))
                    .then((decoded) => {
                        this.bufferCache.set(file, decoded);
                        this.bufferLoading.delete(file);
                        return decoded;
                    })
                    .catch(() => {
                        this.bufferLoading.delete(file);
                        return null;
                    });
                this.bufferLoading.set(file, p);
            }
            this.bufferLoading.get(file).then((buf) => {
                if (buf && this.isEnabledFn()) {
                    this._playBuffer(ctx, buf, volume);
                } else if (fallbackFn) {
                    fallbackFn();
                }
            });
            return;
        }
        if (fallbackFn) fallbackFn();
    }

    // ==================== 动力装甲专属音效 ====================
    playPaEnter() {
        this.vibrate([18, 40, 26]);
        this._playSfx('pa/pa_enter.ogg', 0.55, () => this._playSfx('boot.ogg', 0.48));
    }

    playPaExit() {
        this.vibrate([15, 30, 15]);
        this._playSfx('pa/pa_exit.ogg', 0.52, () => this.playSelectOff());
    }

    playPanelOpen() {
        this.vibrate(10);
        this._playSfx('pa/pa_panel_open.ogg', 0.42, () => this._playSfx('pipboy_up.ogg', 0.42));
    }

    playPanelClose() {
        this.vibrate(8);
        this._playSfx('pa/pa_panel_close.ogg', 0.40, () => this._playSfx('pipboy_down.ogg', 0.40));
    }

    playPaLock() {
        this.vibrate(12);
        this._playSfx('pa/pa_lock.ogg', 0.42, () => this.playHackPass());
    }

    playPaTrigger() {
        this.vibrate(14);
        this._playSfx('pa/pa_trigger.ogg', 0.44, () => this.playEnterKey());
    }

    // ==================== 经典 Pip-Boy / 终端音效 ====================
    playClick() {
        this.vibrate(6);
        this._playSfx('submodule_change.ogg', 0.38, () => {
            const ctx = this._ensureContext();
            if (!ctx) return;
            this._toneBurst(ctx, 1450, 280, ctx.currentTime, 0.03, 'square', 0.06);
        });
    }

    playDialTick(withVibrate = true) {
        if (withVibrate) this.vibrate(7);
        this._playSfx('dial_move.ogg', 0.44, () => {
            const ctx = this._ensureContext();
            if (!ctx) return;
            this._toneBurst(ctx, 2100, 750, ctx.currentTime, 0.018, 'square', 0.05);
        });
    }

    playTabSwitch() {
        this.vibrate(9);
        this._playSfx('module_change.ogg', 0.44, () => this.playDialTick());
    }

    playStaticBurst() {
        this._playSfx('burst_static.ogg', 0.30);
    }

    playHolotapeInsert() {
        this.vibrate([10, 25, 12]);
        this._playSfx('holotape_insert.ogg', 0.48, () => this.playTapeLoad());
    }

    playPerkJingle(file) {
        this.vibrate([12, 30, 12]);
        this._playSfx(file || 'perk_actionboy.ogg', 0.48, () => this.playQuestActive());
    }

    playSelectOn() {
        this.vibrate(8);
        this._playSfx('select_on.ogg', 0.40, () => this.playClick());
    }

    playSelectOff() {
        this.vibrate(6);
        this._playSfx('select_off.ogg', 0.40, () => this.playClick());
    }

    playHackPass() {
        this.vibrate([10, 20, 14]);
        this._playSfx('hack_pass.ogg', 0.42, () => this._playSfx('terminal_ok.wav', 0.34));
    }

    playHackFail() {
        this.vibrate([20, 20, 20]);
        this._playSfx('hack_fail.ogg', 0.42, () => this._playSfx('terminal_err.wav', 0.34));
    }

    playVatsOpen() {
        this.vibrate(14);
        this._playSfx('vats_open.ogg', 0.46, () => this.playSelectOn());
    }

    playVatsClose() {
        this.vibrate(8);
        this._playSfx('vats_close.ogg', 0.42, () => this.playSelectOff());
    }

    playQuestActive() {
        this.vibrate([12, 25, 18]);
        this._playSfx('quest_active.ogg', 0.46, () => this.playHackPass());
    }

    playMapZoom() {
        this.vibrate(10);
        this._playSfx('map_zoom.ogg', 0.46, () => this.playStaticBurst());
    }

    playOk() {
        this.vibrate(10);
        this._playSfx('pipboy_ok.ogg', 0.42, () => this.playClick());
    }

    playEnterKey() {
        this.vibrate(12);
        this._playSfx('terminal_enter.wav', 0.36);
    }

    playTapeLoad() {
        this._playSfx('burst_drive.ogg', 0.42);
    }

    // ==================== 钻石城 DJ 崔维斯 & 发光海核暴 ====================
    playTravisIntro(onDone) {
        if (!this.isEnabledFn() || !this.baseUrl) {
            if (onDone) onDone();
            return;
        }
        this.stopTravis();
        const idx = 1 + Math.floor(Math.random() * 6);
        try {
            const dj = new Audio(`${this.baseUrl}/assets/sfx_mp3/dj/dj_${idx}.mp3`);
            dj.volume = Math.min(1, this.radioVolume * 1.05);
            this.travisAudio = dj;
            const finish = () => {
                if (this.travisAudio === dj) this.travisAudio = null;
                if (onDone) onDone();
            };
            dj.onended = finish;
            dj.onerror = finish;
            dj.play().catch(finish);
        } catch {
            if (onDone) onDone();
        }
    }

    stopTravis() {
        if (this.travisAudio) {
            this.travisAudio.onended = null;
            this.travisAudio.onerror = null;
            this.travisAudio.pause();
            this.travisAudio = null;
        }
    }

    startRadStorm() {
        if (!this.isEnabledFn()) return;
        this.playGeiger(false);
        this.stopRadStormThunder();
        this.radThunderTimer = setInterval(() => {
            if (!document.hidden && this.isEnabledFn()) {
                this._playSfx('rad_thunder.ogg', 0.22);
            }
        }, 12000);
    }

    stopRadStormThunder() {
        if (this.radThunderTimer) {
            clearInterval(this.radThunderTimer);
            this.radThunderTimer = null;
        }
    }

    stopRadStorm() {
        this.stopRadStormThunder();
        this.stopGeiger();
    }

    startStreamScroll() {
        if (!this.isEnabledFn() || !this.baseUrl || this.scrollLoopAudio) return;
        try {
            const audio = new Audio(`${this.baseUrl}/assets/sfx_mp3/terminal_scroll_lp.mp3`);
            audio.loop = true;
            audio.volume = 0.12;
            audio.play().catch(() => {});
            this.scrollLoopAudio = audio;
        } catch {
            // ignore
        }
    }

    stopStreamScroll() {
        if (this.scrollLoopAudio) {
            this.scrollLoopAudio.pause();
            this.scrollLoopAudio.currentTime = 0;
            this.scrollLoopAudio = null;
        }
    }

    playGeiger(high = false) {
        if (!this.isEnabledFn() || !this.baseUrl) return;
        this.stopGeiger();
        try {
            this.geigerAudio = new Audio(`${this.baseUrl}/assets/sfx/geiger_low.flac`);
            this.geigerAudio.loop = true;
            this.geigerAudio.playbackRate = high ? 1.45 : 1.0;
            this.geigerAudio.volume = high ? 0.22 : 0.14;
            this.geigerAudio.play().catch(() => {});
        } catch {
            // ignore
        }
    }

    stopGeiger() {
        if (this.geigerAudio) {
            this.geigerAudio.pause();
            this.geigerAudio.currentTime = 0;
            this.geigerAudio = null;
        }
    }

    // ==================== 废土电台 + 手机锁屏控制 ====================
    setRadioVolume(vol) {
        this.radioVolume = Math.max(0, Math.min(1, Number(vol) || 0));
        if (this.radioAudio) {
            this.radioAudio.volume = this.radioMuted ? 0 : this.radioVolume;
        }
    }

    setRadioMuted(muted) {
        this.radioMuted = Boolean(muted);
        if (this.radioAudio) {
            this.radioAudio.volume = this.radioMuted ? 0 : this.radioVolume;
        }
    }

    pauseRadio() {
        if (this.radioAudio && !this.radioAudio.paused) {
            this.radioAudio.pause();
            return true;
        }
        return false;
    }

    async resumeRadio() {
        if (this.radioAudio && this.radioAudio.src) {
            try {
                if (this.ctx?.state === 'suspended') await this.ctx.resume().catch(() => {});
                await this.radioAudio.play();
                return true;
            } catch {
                return false;
            }
        }
        return false;
    }

    stopRadio() {
        this.activeRadioMode = 'off';
        if (this.radioAudio) {
            this.radioAudio.pause();
            this.radioAudio.currentTime = 0;
        }
    }

    async playAudioUrl(url, onEnded, meta = null, handlers = null) {
        this.stopRadio();
        this.activeRadioMode = 'file';
        this.currentTrackUrl = url;
        this.currentTrackMeta = meta;

        if (!this.radioAudio) {
            this.radioAudio = new Audio();
            this.radioAudio.crossOrigin = 'anonymous';
        }
        this.radioAudio.ontimeupdate = () => { if (this._onRadioTimeUpdate) this._onRadioTimeUpdate(); };
        this._ensureAnalyser();
        this.radioAudio.src = url;
        this.radioAudio.volume = this.radioMuted ? 0 : this.radioVolume;
        this.radioAudio.onended = () => {
            if (typeof onEnded === 'function') onEnded();
        };

        this._updateMediaSession(meta, handlers);

        try {
            if (this.ctx?.state === 'suspended') await this.ctx.resume().catch(() => {});
            await this.radioAudio.play();
            return true;
        } catch (err) {
            console.warn('[PIP-OS Mobile] 电台播放受限:', err?.message || err);
            return false;
        }
    }

    _updateMediaSession(meta, handlers) {
        try {
            const ms = navigator.mediaSession;
            if (!ms || !meta) return;
            ms.metadata = new MediaMetadata({
                title: meta.title || '联邦废土电台',
                artist: meta.artist || 'PIP-OS Radio',
                album: 'Commonwealth Radio'
            });
            if (handlers?.onPlay) ms.setActionHandler('play', handlers.onPlay);
            if (handlers?.onPause) ms.setActionHandler('pause', handlers.onPause);
            if (handlers?.onPrev) ms.setActionHandler('previoustrack', handlers.onPrev);
            if (handlers?.onNext) ms.setActionHandler('nexttrack', handlers.onNext);
        } catch {
            // ignore
        }
    }

    _toneBurst(ctx, startFreq, endFreq, startTime, duration, type, peakGain) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(startFreq, startTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
        gain.gain.setValueAtTime(peakGain, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.01);
    }
}
