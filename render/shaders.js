// WebGL2 GLSL 300 es 着色器源码：
// - 背景地图严格静止不动（绝不随鼠标晃动），两侧通透清晰
// - 实时 GPU 动态天气引擎：细雨斜线 / 核暴辐射尘+远景闪电 / 高空风痕 / 暖阳丁达尔微尘
// - 抬起哔哔小子时自动平滑浅景深虚化

export const FULLSCREEN_VERT = `#version 300 es
precision highp float;

out vec2 vUv;

void main() {
    vec2 pos = vec2(
        (gl_VertexID == 1) ? 3.0 : -1.0,
        (gl_VertexID == 2) ? 3.0 : -1.0
    );
    vUv = pos * 0.5 + 0.5;
    gl_Position = vec4(pos, 0.0, 1.0);
}
`;

export const LOBBY_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBgTex;
uniform float uHasBg;
uniform int uSceneId;           // 0 = warm, 1 = cold, 2 = green/neon
uniform int uWeatherMode;       // 0 = dusk dust, 1 = vault fog, 2 = neon rain, 3 = rad storm + lightning, 4 = high wind
uniform vec2 uResolution;
uniform float uTime;
uniform float uBlurAmount;      // 0.0 (清晰) ~ 1.0 (抬手时浅景深虚化)
uniform float uQuality;         // 0.5 (low) | 1.0 (high)
uniform vec3 uPhosphor;

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 proceduralLobby(vec2 uv) {
    vec2 p = uv - 0.5;
    p.x *= uResolution.x / max(uResolution.y, 1.0);

    if (uSceneId == 0) {
        vec3 skyTop = vec3(0.09, 0.11, 0.13);
        vec3 skyMid = vec3(0.24, 0.16, 0.10);
        vec3 horizon = vec3(0.42, 0.25, 0.13);
        vec3 col = mix(horizon, skyMid, smoothstep(0.0, 0.45, uv.y));
        col = mix(col, skyTop, smoothstep(0.4, 0.95, uv.y));
        float sunGlow = exp(-length(p - vec2(0.32, 0.12)) * 2.4);
        col += vec3(0.55, 0.30, 0.12) * sunGlow * 0.55;
        return col;
    } else if (uSceneId == 1) {
        vec3 col = mix(vec3(0.09, 0.14, 0.17), vec3(0.04, 0.07, 0.10), uv.y);
        col += vec3(0.55, 0.38, 0.12) * exp(-length(p - vec2(0.0, 0.42)) * 3.2) * 0.5;
        return col;
    } else {
        vec3 col = mix(vec3(0.05, 0.10, 0.08), vec3(0.02, 0.04, 0.06), uv.y);
        col += vec3(0.16, 0.62, 0.34) * exp(-length(p - vec2(-0.26, -0.05)) * 3.0) * 0.35;
        col += vec3(0.85, 0.52, 0.18) * exp(-length(p - vec2(0.24, 0.04)) * 2.8) * 0.32;
        return col;
    }
}

vec3 sampleScene(vec2 uv) {
    if (uHasBg > 0.5) {
        vec2 texSize = vec2(textureSize(uBgTex, 0));
        float screenAspect = uResolution.x / max(uResolution.y, 1.0);
        float texAspect = texSize.x / max(texSize.y, 1.0);
        vec2 cuv = uv;
        if (screenAspect > texAspect) {
            float scale = texAspect / screenAspect;
            cuv.y = (uv.y - 0.5) * scale + 0.5;
        } else {
            float scale = screenAspect / texAspect;
            cuv.x = (uv.x - 0.5) * scale + 0.5;
        }
        return texture(uBgTex, clamp(cuv, 0.002, 0.998)).rgb;
    }
    return proceduralLobby(uv);
}

// 芳邻镇 GPU 霓虹斜雨丝
float rainLayer(vec2 uv, float scale, float speed) {
    vec2 st = uv * vec2(scale * 1.4, scale * 0.32);
    st.x += st.y * 0.24; // 轻微风斜角
    st.y += uTime * speed;
    vec2 id = floor(st);
    vec2 gv = fract(st);
    float rnd = hash21(id);
    if (rnd < 0.72) return 0.0;
    float xDist = abs(gv.x - fract(rnd * 17.3));
    float streak = smoothstep(0.06, 0.0, xDist) * smoothstep(0.0, 0.25, gv.y) * smoothstep(1.0, 0.35, gv.y);
    return streak * (0.4 + 0.6 * fract(rnd * 31.7));
}

void main() {
    vec2 uv = vUv;
    vec3 color = vec3(0.0);

    // 1. 抬起哔哔小子时做浅景深虚化，大厅与阅读器模式下背景 100% 清晰锐利
    if (uBlurAmount > 0.01) {
        float radius = uBlurAmount * mix(0.005, 0.013, uQuality);
        vec2 aspect = vec2(uResolution.y / max(uResolution.x, 1.0), 1.0);
        vec3 acc = sampleScene(uv) * 0.20;
        for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.78539816 + 0.35;
            vec2 dir = vec2(cos(a), sin(a)) * aspect;
            acc += sampleScene(uv + dir * radius) * 0.065;
            acc += sampleScene(uv + dir * radius * 0.5) * 0.035;
        }
        color = acc;
    } else {
        color = sampleScene(uv);
    }

    vec2 aspectUv = vec2(uv.x * (uResolution.x / max(uResolution.y, 1.0)), uv.y);

    // 2. 基础废土微尘粒子（所有地图共用）
    float dust = 0.0;
    int layers = (uQuality > 0.75) ? 3 : 2;
    float windMul = (uWeatherMode == 4) ? 4.2 : (uWeatherMode == 3 ? 2.4 : 1.0);
    for (int l = 0; l < 3; l++) {
        if (l >= layers) break;
        float fl = float(l) + 1.0;
        vec2 drift = vec2(uTime * (0.007 + 0.003 * fl) * windMul, -uTime * (0.009 + 0.004 * fl));
        vec2 gridUv = aspectUv * (9.5 * fl) + drift;
        vec2 id = floor(gridUv);
        vec2 gv = fract(gridUv) - 0.5;
        float rnd = hash21(id + fl * 19.7);
        if (rnd > 0.78) {
            vec2 sway = vec2(sin(uTime * 0.48 + rnd * 22.0), cos(uTime * 0.38 + rnd * 17.0)) * 0.22;
            float dist = length(gv - sway);
            float mote = smoothstep(0.088, 0.008, dist) * (0.35 + 0.65 * sin(uTime * 1.4 + rnd * 36.0));
            dust += mote * (0.22 / fl);
        }
    }

    vec3 dustTint = (uWeatherMode == 3)
        ? vec3(0.45, 1.0, 0.38)
        : (uSceneId == 0 ? vec3(0.98, 0.82, 0.58) : (uSceneId == 1 ? vec3(0.74, 0.88, 0.98) : vec3(0.70, 0.95, 0.80)));
    color += dustTint * dust * (1.0 - uBlurAmount * 0.35);

    // 3. 专属动态天气 Shader 叠加
    if (uWeatherMode == 2) {
        // 芳邻镇：双层霓虹斜雨
        float r1 = rainLayer(aspectUv, 24.0, 2.3);
        float r2 = (uQuality > 0.75) ? rainLayer(aspectUv + vec2(0.37, 0.19), 38.0, 3.4) * 0.65 : 0.0;
        color += vec3(0.55, 0.88, 0.92) * (r1 + r2) * 0.24 * (1.0 - uBlurAmount * 0.4);
    } else if (uWeatherMode == 3) {
        // 发光海：绿色辐射风暴雾气 + 间歇远景闪电
        float fogBand = noise(vec2(aspectUv.x * 2.2 + uTime * 0.08, uv.y * 2.8 - uTime * 0.03));
        color += vec3(0.14, 0.36, 0.10) * fogBand * 0.18 * (1.0 - uv.y * 0.45);
        float cycle = fract(uTime * 0.14);
        float flash = smoothstep(0.95, 0.975, cycle) * smoothstep(1.0, 0.975, cycle);
        float flash2 = smoothstep(0.92, 0.935, cycle) * smoothstep(0.95, 0.935, cycle) * 0.5;
        color += vec3(0.38, 0.95, 0.32) * (flash + flash2) * 0.28 * smoothstep(0.2, 0.95, uv.y);
    } else if (uWeatherMode == 1) {
        // 111 避难所：缓慢流动的冷白低空薄雾
        float mist = noise(vec2(aspectUv.x * 1.8 - uTime * 0.035, uv.y * 3.0));
        color += vec3(0.55, 0.70, 0.82) * mist * smoothstep(0.55, 0.0, uv.y) * 0.12;
    } else if (uWeatherMode == 0) {
        // 红火箭：柔和夕阳体积光晕
        float beam = smoothstep(0.85, 0.1, length((uv - vec2(0.82, 0.78)) * vec2(1.0, 1.4)));
        color += vec3(0.95, 0.56, 0.24) * beam * 0.09 * (0.85 + 0.15 * sin(uTime * 0.5));
    }

    // 4. 柔和电影暗角（保留两侧高可视度，让阅读器两翼地图清晰可见）
    float vig = smoothstep(1.36, 0.36, length((uv - 0.5) * vec2(1.02, 1.0)));
    color *= mix(0.66, 1.0, vig);
    color *= mix(1.0, 0.52, uBlurAmount);

    // 抬手时屏幕泛起柔和环境磷光
    float screenGlow = exp(-length(uv - 0.5) * 2.8) * uBlurAmount * 0.10;
    color += uPhosphor * screenGlow;

    fragColor = vec4(color, 1.0);
}
`;
