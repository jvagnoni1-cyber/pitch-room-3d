// Final colour and frame pass: colour grades, film grain and vignette.
// Runs after OutputPass, so it works on display-ready colour.

export const GRADE_MODES = { none: 0, tealOrange: 1, bleach: 2, mono: 3, vintage: 4 };

export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    mode: { value: 0 },
    grain: { value: 0 },
    vignette: { value: 0 },
    time: { value: 0 },
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float mode;
    uniform float grain;
    uniform float vignette;
    uniform float time;
    varying vec2 vUv;

    float rnd(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      int m = int(mode + 0.5);

      if (m == 1) {
        // teal shadows, orange highlights
        col = mix(col * vec3(0.85, 1.0, 1.1), col * vec3(1.12, 1.0, 0.86), smoothstep(0.2, 0.8, l));
      } else if (m == 2) {
        // bleach bypass: desaturated, high contrast
        col = mix(vec3(l), col, 0.4);
        col = (col - 0.5) * 1.25 + 0.5;
      } else if (m == 3) {
        // black and white
        col = (vec3(l) - 0.5) * 1.1 + 0.5;
      } else if (m == 4) {
        // sepia-ish vintage
        vec3 s = vec3(
          dot(col, vec3(0.393, 0.769, 0.189)),
          dot(col, vec3(0.349, 0.686, 0.168)),
          dot(col, vec3(0.272, 0.534, 0.131))
        );
        col = mix(s, vec3(l), 0.25);
      }

      col += (rnd(vUv * 1000.0 + fract(time)) - 0.5) * grain * 0.12;

      vec2 d = vUv - 0.5;
      col *= 1.0 - dot(d, d) * vignette * 1.6;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};
