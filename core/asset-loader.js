// 按需懒加载原版解包 WebP 贴图；贴图尚未放入时自动返回程序化兜底纹理，绝不白屏报错
export class AssetLoader {
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(/\/$/, '');
        this.imageCache = new Map();
        this.glTextureCache = new Map();
    }

    /**
     * 按需加载单张图片（带内存去重缓存，自动兼容 .webp / .jpg / .png）
     */
    loadImage(relPath) {
        if (this.imageCache.has(relPath)) {
            return this.imageCache.get(relPath);
        }
        const candidates = relPath.endsWith('.webp')
            ? [
                relPath,
                relPath.replace(/\.webp$/, '.jpg'),
                relPath.replace(/\.webp$/, '.jpeg'),
                relPath.replace(/\.webp$/, '.png')
            ]
            : [relPath];

        const promise = new Promise((resolve) => {
            const tryNext = (idx) => {
                if (idx >= candidates.length) {
                    console.info(`[PIP-OS] 贴图未就绪，启用内置程序化材质: ${relPath}`);
                    resolve({ ok: false, img: null });
                    return;
                }
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => resolve({ ok: true, img });
                img.onerror = () => tryNext(idx + 1);
                img.src = `${this.baseUrl}/assets/${candidates[idx]}`;
            };
            tryNext(0);
        });
        this.imageCache.set(relPath, promise);
        return promise;
    }

    /**
     * 预加载指定场景分组（例如仅在切到 111 避难所时才请求对应贴图）
     */
    async preloadGroup(paths = []) {
        return Promise.all(paths.map((p) => this.loadImage(p)));
    }

    /**
     * 上传为 WebGL2 纹理（自动生成 Mipmap，贴图缺失时生成 1x1 占位像素）
     */
    async getGLTexture(gl, relPath, fallbackRGBA = [32, 38, 30, 255]) {
        if (this.glTextureCache.has(relPath)) {
            return this.glTextureCache.get(relPath);
        }
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
            gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0,
            gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(fallbackRGBA)
        );
        this.glTextureCache.set(relPath, tex);

        const { ok, img } = await this.loadImage(relPath);
        if (ok && img) {
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        return tex;
    }
}