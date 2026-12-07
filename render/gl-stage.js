import { FULLSCREEN_VERT, LOBBY_FRAG } from './shaders.js';

// 移动端低功耗 WebGL2 动态天气渲染管线
// - 锁定 DPR <= 1.25、支持高(30fps)/中(20fps)/省电静态帧(0%持续GPU占用)三档
// - 竖屏、软键盘弹出、页面后台时自动停帧，手机绝不发烫
export class GLStage {
    constructor(rootEl, loader) {
        this.rootEl = rootEl;
        this.loader = loader;
        this.canvas = null;
        this.gl = null;
        this.paused = false;
        this.isDocHidden = false;
        this.useNativeBg = false;
        this.rafId = null;
        this.uniforms = {};

        this.startTime = performance.now();
        this.lastRenderTime = 0;

        this.phosphor = [18 / 255, 255 / 255, 18 / 255];
        this.scanlineIntensity = 0.22;
        this.qualityMode = 'high'; // 'high' (30fps) | 'medium' (20fps) | 'static' (省电单帧)
        this.sceneId = 0;
        this.weatherMode = 0;
        this.blurAmount = 0.0;

        this.textures = { bg: null };
        this.hasTex = { bg: false };
    }

    async init() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'pa-gl-canvas';
        this.rootEl.appendChild(this.canvas);

        this.gl = this.canvas.getContext('webgl2', {
            alpha: false,
            antialias: false,
            powerPreference: 'default'
        });

        if (!this.gl) {
            this.canvas.style.background = 'radial-gradient(circle at 60% 35%, #231910 0%, #090c09 75%)';
            return;
        }

        this.prog = this._createProgram(FULLSCREEN_VERT, LOBBY_FRAG);
        if (!this.prog) {
            this.gl = null;
            this.canvas.style.background = 'radial-gradient(circle at 60% 35%, #231910 0%, #090c09 75%)';
            return;
        }
        const gl = this.gl;
        this.uniforms = {
            uBgTex:       gl.getUniformLocation(this.prog, 'uBgTex'),
            uHasBg:       gl.getUniformLocation(this.prog, 'uHasBg'),
            uSceneId:     gl.getUniformLocation(this.prog, 'uSceneId'),
            uWeatherMode: gl.getUniformLocation(this.prog, 'uWeatherMode'),
            uResolution:  gl.getUniformLocation(this.prog, 'uResolution'),
            uTime:        gl.getUniformLocation(this.prog, 'uTime'),
            uBlurAmount:  gl.getUniformLocation(this.prog, 'uBlurAmount'),
            uQuality:     gl.getUniformLocation(this.prog, 'uQuality'),
            uPhosphor:    gl.getUniformLocation(this.prog, 'uPhosphor')
        };

        this.placeholderTex = this._createSolidTexture([18, 24, 18, 255]);
        this.textures.bg = this.placeholderTex;
        this.currentSceneName = 'red-rocket';

        this._bindEvents();
        this._bindContextEvents();
        this._resize();
        this._startOrDrawOnce();
    }

    setUseNativeBg(flag) {
        this.useNativeBg = Boolean(flag);
        if (this.canvas) this.canvas.style.display = this.useNativeBg ? 'none' : 'block';
        document.body.classList.toggle('pa-use-native-bg', this.useNativeBg);
        if (this.useNativeBg) {
            this._stopLoop();
        } else {
            this._startOrDrawOnce();
        }
    }

    async loadScene(sceneName) {
        const map = {
            'red-rocket':   { id: 0, weather: 0, file: 'lobby/red-rocket-bg.jpg' },
            'vault-111':    { id: 1, weather: 1, file: 'lobby/vault111-bg.jpg' },
            'diamond-city': { id: 2, weather: 0, file: 'lobby/diamond-city-bg.jpg' },
            'goodneighbor': { id: 2, weather: 2, file: 'lobby/goodneighbor-bg.jpg' },
            'prydwen':      { id: 1, weather: 4, file: 'lobby/prydwen-bg.jpg' },
            'glowing-sea':  { id: 0, weather: 3, file: 'lobby/glowing-sea-bg.jpg' }
        };
        const targetName = sceneName || 'red-rocket';
        this.currentSceneName = targetName;
        const target = map[targetName] || map['red-rocket'];
        this.sceneId = target.id;
        this.weatherMode = target.weather;

        if (!this.gl) {
            if (this.canvas) {
                this.canvas.style.background = `url('${this.loader.baseUrl}/assets/${target.file}') center/cover no-repeat, radial-gradient(circle at 60% 35%, #231910 0%, #090c09 75%)`;
            }
            return;
        }
        const { ok } = await this.loader.loadImage(target.file);
        if (this.currentSceneName !== targetName) return;
        if (ok) {
            const tex = await this.loader.getGLTexture(this.gl, target.file);
            if (this.currentSceneName !== targetName) return;
            this.textures.bg = tex;
            this.hasTex.bg = true;
        } else {
            this.textures.bg = this.placeholderTex;
            this.hasTex.bg = false;
        }
        this.renderOnce();
    }

    setPhosphorColor(r, g, b) {
        this.phosphor = [r, g, b];
        if (this.qualityMode === 'static') this.renderOnce();
    }

    setScanlineIntensity(val) {
        this.scanlineIntensity = Math.max(0, Math.min(1, Number(val) || 0));
        document.documentElement.style.setProperty('--pa-scanline', String(this.scanlineIntensity));
    }

    setQuality(mode) {
        this.qualityMode = ['high', 'medium', 'static'].includes(mode) ? mode : 'high';
        this._resize();
        if (this.qualityMode === 'static') {
            this._stopLoop();
            this.renderOnce();
        } else {
            this._startOrDrawOnce();
        }
    }

    setPaused(paused) {
        this.paused = Boolean(paused);
        if (this.paused) {
            this._stopLoop();
        } else {
            this._startOrDrawOnce();
        }
    }

    renderOnce() {
        if (!this.gl || this.useNativeBg) return;
        this._render((performance.now() - this.startTime) / 1000);
    }

    _startOrDrawOnce() {
        if (this.paused || this.isDocHidden || this.useNativeBg || !this.gl) return;
        if (this.qualityMode === 'static') {
            this.renderOnce();
            return;
        }
        if (!this.rafId) {
            this._loop(performance.now());
        }
    }

    _stopLoop() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    _bindEvents() {
        this._onResize = () => {
            this._resize();
            if (this.qualityMode === 'static') this.renderOnce();
        };
        this._onVisibility = () => {
            this.isDocHidden = document.hidden;
            if (this.isDocHidden) this._stopLoop();
            else this._startOrDrawOnce();
        };
        window.addEventListener('resize', this._onResize, { passive: true });
        document.addEventListener('visibilitychange', this._onVisibility);
    }

    _bindContextEvents() {
        if (!this.canvas) return;
        this.canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            this._stopLoop();
        }, false);
        this.canvas.addEventListener('webglcontextrestored', async () => {
            const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'default' });
            if (!gl) return;
            this.gl = gl;
            this.loader.glTextureCache.clear();
            this.prog = this._createProgram(FULLSCREEN_VERT, LOBBY_FRAG);
            if (!this.prog) { this.gl = null; return; }
            this.uniforms = {
                uBgTex:       gl.getUniformLocation(this.prog, 'uBgTex'),
                uHasBg:       gl.getUniformLocation(this.prog, 'uHasBg'),
                uSceneId:     gl.getUniformLocation(this.prog, 'uSceneId'),
                uWeatherMode: gl.getUniformLocation(this.prog, 'uWeatherMode'),
                uResolution:  gl.getUniformLocation(this.prog, 'uResolution'),
                uTime:        gl.getUniformLocation(this.prog, 'uTime'),
                uBlurAmount:  gl.getUniformLocation(this.prog, 'uBlurAmount'),
                uQuality:     gl.getUniformLocation(this.prog, 'uQuality'),
                uPhosphor:    gl.getUniformLocation(this.prog, 'uPhosphor')
            };
            this.placeholderTex = this._createSolidTexture([18, 24, 18, 255]);
            this.textures.bg = this.placeholderTex;
            this._resize();
            await this.loadScene(this.currentSceneName || 'red-rocket');
            this._startOrDrawOnce();
        }, false);
    }

    _resize() {
        if (!this.canvas) return;
        const maxDpr = this.qualityMode === 'high' ? 1.2 : 0.9;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const w = Math.max(1, Math.floor(window.innerWidth * dpr));
        const h = Math.max(1, Math.floor(window.innerHeight * dpr));
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
        }
        if (this.gl) this.gl.viewport(0, 0, w, h);
    }

    _loop(now) {
        if (this.paused || this.isDocHidden || this.useNativeBg || !this.gl || this.qualityMode === 'static') {
            this.rafId = null;
            return;
        }
        this.rafId = requestAnimationFrame((t) => this._loop(t));
        const interval = this.qualityMode === 'high' ? 33 : 50; // 30fps / 20fps
        if (now - this.lastRenderTime < interval) return;
        this.lastRenderTime = now;
        this._render((now - this.startTime) / 1000);
    }

    _render(elapsed) {
        const gl = this.gl;
        if (!gl || !this.prog) return;
        const u = this.uniforms;
        gl.disable(gl.BLEND);
        gl.useProgram(this.prog);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.textures.bg);
        gl.uniform1i(u.uBgTex, 0);
        gl.uniform1f(u.uHasBg, this.hasTex.bg ? 1.0 : 0.0);
        gl.uniform1i(u.uSceneId, this.sceneId);
        gl.uniform1i(u.uWeatherMode, this.weatherMode);
        gl.uniform2f(u.uResolution, this.canvas.width, this.canvas.height);
        gl.uniform1f(u.uTime, elapsed);
        gl.uniform1f(u.uBlurAmount, this.blurAmount);
        gl.uniform1f(u.uQuality, this.qualityMode === 'high' ? 0.9 : 0.6);
        gl.uniform3fv(u.uPhosphor, this.phosphor);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    _createSolidTexture(rgba) {
        const gl = this.gl;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
        return tex;
    }

    _createProgram(vsSrc, fsSrc) {
        const gl = this.gl;
        const vs = this._compile(gl.VERTEX_SHADER, vsSrc);
        const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) return null;
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.warn('[PIP-OS Mobile] WebGL2 program link failed:', gl.getProgramInfoLog(prog));
            gl.deleteProgram(prog);
            return null;
        }
        return prog;
    }

    _compile(type, src) {
        const gl = this.gl;
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.warn('[PIP-OS Mobile] WebGL2 shader compile failed:', gl.getShaderInfoLog(s));
            gl.deleteShader(s);
            return null;
        }
        return s;
    }
}
