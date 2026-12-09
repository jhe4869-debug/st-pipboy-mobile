// 开屏穿甲启动动画（8帧避难所小子 + 动力装甲通电声 + 自检闪字 + CRT雪花）
// + 竖屏「PLEASE STAND BY」复古电视测试卡横握引导（纯横屏设计，附行走避难所小子动画）
const VB_SVG_FRAMES = [
    { file: '1.svg', tx: 48.0,  ty: 39.25, hx:  0.0,  hy:  0.0  },
    { file: '3.svg', tx: 43.15, ty: 44.50, hx: -1.6,  hy: -5.6  },
    { file: '4.svg', tx: 36.20, ty: 48.00, hx: -2.4,  hy: -9.0  },
    { file: '5.svg', tx: 22.35, ty: 45.50, hx: -2.9,  hy: -5.5  },
    { file: '6.svg', tx: 44.25, ty: 41.75, hx: -4.6,  hy: -0.3  },
    { file: '7.svg', tx: 22.25, ty: 44.35, hx: -3.4,  hy: -3.9  },
    { file: '8.svg', tx: 35.30, ty: 47.95, hx: -2.9,  hy: -9.3  },
    { file: '9.svg', tx: 42.95, ty: 45.50, hx: -2.1,  hy: -7.1  }
];

export class BootOverlay {
    constructor(rootEl, app) {
        this.rootEl = rootEl;
        this.app = app;
        this.bootFrames = [];
        this.vbFrames = { heads: {}, legs: [], loaded: false };
        this.vbCache = [];
        this.vbCacheKey = '';
        this.vbIdx = 0;
        this.vbTimer = null;
        this.isPortrait = false;
        this.bootRunning = false;
        this._bootTimers = [];

        this._buildBootEl();
        this._buildPortraitEl();
        this._preloadAssets();
        this._bindOrientation();
    }

    _buildBootEl() {
        this.bootEl = document.createElement('div');
        this.bootEl.id = 'pa-boot-overlay';
        this.bootEl.className = 'pa-boot-overlay pa-hidden';
        this.bootEl.innerHTML = `
            <div class="pa-boot-inner">
                <canvas id="pa-boot-canvas" width="180" height="180"></canvas>
                <div class="pa-boot-log">
                    <div class="pa-boot-title">ROBCO INDUSTRIES // T-60 VISOR OS v4.0</div>
                    <div class="pa-boot-line" id="pa-boot-l1">&gt; INITIALIZING POWER ARMOR HUD...</div>
                    <div class="pa-boot-line" id="pa-boot-l2">&gt; FUSION CORE LINK: ONLINE [100%]</div>
                    <div class="pa-boot-line" id="pa-boot-l3">&gt; COMMONWEALTH COMMS: SYNCHRONIZED</div>
                </div>
                <div class="pa-boot-skip">轻触屏幕跳过自检</div>
            </div>
        `;
        this.bootEl.addEventListener('click', () => this.finishBoot(true));
        this.rootEl.appendChild(this.bootEl);
    }

    _buildPortraitEl() {
        this.portraitEl = document.createElement('div');
        this.portraitEl.id = 'pa-portrait-guard';
        this.portraitEl.className = 'pa-portrait-guard pa-hidden';
        this.portraitEl.innerHTML = `
            <div class="pa-standby-card">
                <div class="pa-standby-ring">
                    <canvas id="pa-standby-vb" width="160" height="180"></canvas>
                </div>
                <div class="pa-standby-title">PLEASE STAND BY</div>
                <div class="pa-standby-sub">请横向握持设备以接入废土横屏终端</div>
                <div class="pa-standby-bars">
                    <span></span><span></span><span></span><span></span><span></span>
                </div>
                <button type="button" class="pa-standby-native-btn" id="pa-standby-exit">退回原生酒馆</button>
            </div>
        `;
        this.portraitEl.querySelector('#pa-standby-exit')?.addEventListener('click', () => {
            this.app.setNativeMode(true);
        });
        this.rootEl.appendChild(this.portraitEl);
    }

    _preloadAssets() {
        const base = this.app.loader.baseUrl;
        const loadImg = (src) => new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
        });

        Promise.all([
            ...Array.from({ length: 8 }, (_, i) => loadImg(`${base}/assets/sprites/boot/${i + 1}.png`)),
            loadImg(`${base}/assets/sprites/vb_svg/heads/normal.svg`),
            loadImg(`${base}/assets/sprites/vb_svg/heads/damaged.svg`),
            loadImg(`${base}/assets/sprites/vb_svg/heads/radiated.svg`),
            ...VB_SVG_FRAMES.map((f) => loadImg(`${base}/assets/sprites/vb_svg/legs/${f.file}`))
        ]).then((arr) => {
            this.bootFrames = arr.slice(0, 8).filter(Boolean);
            const heads = { normal: arr[8], damaged: arr[9] || arr[8], radiated: arr[10] || arr[8] };
            const legs = arr.slice(11, 19);
            if (heads.normal && legs.every(Boolean)) {
                this.vbFrames = { heads, legs, loaded: true };
                if (this.isPortrait) this._drawVaultBoy();
            }
        });
    }

    _bindOrientation() {
        const check = () => this.checkOrientation();
        window.addEventListener('resize', check, { passive: true });
        window.addEventListener('orientationchange', () => setTimeout(check, 120), { passive: true });
        check();
    }

    checkOrientation() {
        if (this.app.isNativeMode) {
            this.portraitEl.classList.add('pa-hidden');
            this._stopVaultBoy();
            return false;
        }
        if (!this.isPortrait && document.body.classList.contains('pa-kb-open')) {
            return false;
        }
        const w = window.innerWidth;
        const h = window.innerHeight;
        const isLargeSquare = w >= 680 && Math.min(w, h) >= 560;
        const portrait = h > w + 20 && !isLargeSquare;
        this.isPortrait = portrait;
        this.portraitEl.classList.toggle('pa-hidden', !portrait);
        document.body.classList.toggle('pa-is-portrait', portrait);
        this.app.glStage?.setPaused(portrait);
        if (portrait) {
            this._startVaultBoy();
        } else {
            this._stopVaultBoy();
        }
        return portrait;
    }

    invalidateColorCache() {
        this.vbCacheKey = '';
        this.vbCache = [];
    }

    _startVaultBoy() {
        if (this.vbTimer) return;
        this._drawVaultBoy();
        this.vbTimer = setInterval(() => {
            if (!this.isPortrait || document.hidden) return;
            this.vbIdx = (this.vbIdx + 1) % 8;
            this._drawVaultBoy();
        }, 125);
    }

    _stopVaultBoy() {
        if (this.vbTimer) {
            clearInterval(this.vbTimer);
            this.vbTimer = null;
        }
    }

    _drawVaultBoy() {
        const canvas = this.portraitEl.querySelector('#pa-standby-vb');
        if (!canvas || !this.vbFrames.loaded) return;
        const rgb = this.app.config.phosphorRGB || [18, 255, 18];
        const radRatio = this.app.bridge?.getContextRadiationInfo?.()?.ratio || 0;
        const headKey = radRatio >= 0.8 ? 'radiated' : (radRatio >= 0.55 ? 'damaged' : 'normal');
        const key = `${canvas.width}x${canvas.height}_${rgb.join(',')}_${headKey}`;
        if (this.vbCacheKey !== key || this.vbCache.length !== 8) {
            this.vbCacheKey = key;
            this.vbCache = [];
            const scale = 0.72;
            const ox = canvas.width * 0.5;
            const oy = canvas.height * 0.56;
            const [r, g, b] = rgb;
            const head = this.vbFrames.heads[headKey] || this.vbFrames.heads.normal;
            for (let i = 0; i < 8; i++) {
                const off = document.createElement('canvas');
                off.width = canvas.width;
                off.height = canvas.height;
                const ctx = off.getContext('2d');
                const leg = this.vbFrames.legs[i];
                const m = VB_SVG_FRAMES[i] || VB_SVG_FRAMES[0];
                ctx.drawImage(leg, ox - m.tx * scale, oy - m.ty * scale, leg.width * scale, leg.height * scale);
                ctx.drawImage(head, ox - head.width * scale * 0.44 + m.hx * scale, oy - 29 * scale - head.height * scale + m.hy * scale, head.width * scale, head.height * scale);
                ctx.globalCompositeOperation = 'source-in';
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(0, 0, off.width, off.height);
                ctx.globalCompositeOperation = 'source-over';
                this.vbCache.push(off);
            }
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (this.vbCache[this.vbIdx]) ctx.drawImage(this.vbCache[this.vbIdx], 0, 0);
    }

    playBoot(onDone = null) {
        this._clearBootTimers();
        this._onBootDone = onDone;
        this.bootRunning = true;
        this.bootEl.classList.remove('pa-hidden', 'is-fading');
        ['#pa-boot-l1', '#pa-boot-l2', '#pa-boot-l3'].forEach((s) => {
            this.bootEl.querySelector(s)?.classList.remove('is-show');
        });

        this.app.audio.playPaEnter();

        const canvas = this.bootEl.querySelector('#pa-boot-canvas');
        const ctx = canvas?.getContext('2d');
        const [r, g, b] = this.app.config.phosphorRGB || [18, 255, 18];

        let step = 0;
        const drawStep = () => {
            if (!this.bootRunning) return;
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                if (this.bootFrames.length) {
                    const img = this.bootFrames[Math.min(step, this.bootFrames.length - 1)];
                    const scale = Math.min((canvas.width - 16) / img.width, (canvas.height - 16) / img.height);
                    const dw = img.width * scale;
                    const dh = img.height * scale;
                    ctx.drawImage(img, (canvas.width - dw) * 0.5, (canvas.height - dh) * 0.5, dw, dh);
                    ctx.globalCompositeOperation = 'source-in';
                    ctx.fillStyle = `rgb(${r},${g},${b})`;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.globalCompositeOperation = 'source-over';
                } else {
                    ctx.strokeStyle = `rgb(${r},${g},${b})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(90, 90, 52, -Math.PI / 2, -Math.PI / 2 + ((step + 1) / 8) * Math.PI * 2);
                    ctx.stroke();
                    ctx.fillStyle = `rgb(${r},${g},${b})`;
                    ctx.font = 'bold 16px monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('T-60', 90, 95);
                }
            }
            if (step === 1) this.bootEl.querySelector('#pa-boot-l1')?.classList.add('is-show');
            if (step === 4) this.bootEl.querySelector('#pa-boot-l2')?.classList.add('is-show');
            if (step === 6) this.bootEl.querySelector('#pa-boot-l3')?.classList.add('is-show');

            step += 1;
            if (step < 8) {
                this._bootTimers.push(setTimeout(drawStep, 110));
            } else {
                this._bootTimers.push(setTimeout(() => this.finishBoot(false), 520));
            }
        };
        drawStep();
    }

    finishBoot(skipped = false) {
        if (!this.bootRunning) return;
        this.bootRunning = false;
        this._clearBootTimers();
        if (skipped) this.app.audio.playStaticBurst();
        this.bootEl.classList.add('is-fading');
        this.app.cockpit?.flashStatic(true);
        setTimeout(() => {
            this.bootEl.classList.add('pa-hidden');
            this.bootEl.classList.remove('is-fading');
            if (typeof this._onBootDone === 'function') {
                const cb = this._onBootDone;
                this._onBootDone = null;
                cb();
            }
        }, 280);
    }

    cancelBoot() {
        this.bootRunning = false;
        this._clearBootTimers();
        this._onBootDone = null;
        this.bootEl.classList.add('pa-hidden');
        this.bootEl.classList.remove('is-fading');
    }

    _clearBootTimers() {
        this._bootTimers.forEach((t) => clearTimeout(t));
        this._bootTimers = [];
    }
}
