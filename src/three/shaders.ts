// Custom GLSL ShaderMaterials for the telemetry floor shockwave grid, propagated load-path beams, and stress shells.
import * as THREE from 'three';

/**
 * Precision telemetry ground plane with distance fade, crisp metric gridlines,
 * and expanding shockwave rings emanating from the active engineering change origin.
 */
export function createTelemetryGridMaterial(isDark: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWaveOrigin: { value: new THREE.Vector2(0, 0) },
      uBaseColor: { value: new THREE.Color(isDark ? 0x12151a : 0xe9eef4) },
      uGridColor: { value: new THREE.Color(isDark ? 0x2b323d : 0x94a3b8) },
      uPulseColor: { value: new THREE.Color(isDark ? 0xef4444 : 0xdc2626) },
      uAccentColor: { value: new THREE.Color(isDark ? 0x60a5fa : 0x1d4ed8) },
      uPulseStrength: { value: 1.0 },
      uDarkMode: { value: isDark ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uWaveOrigin;
      uniform vec3 uBaseColor;
      uniform vec3 uGridColor;
      uniform vec3 uPulseColor;
      uniform vec3 uAccentColor;
      uniform float uPulseStrength;
      uniform float uDarkMode;

      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 coord = vWorldPos.xz;
        float distFromCenter = length(coord);
        float radialFade = 1.0 - smoothstep(4.2, 9.5, distFromCenter);
        if (radialFade <= 0.005) discard;

        // Crisp anti-aliased grid lines at 0.5m and 2.0m intervals
        vec2 gridSmall = abs(fract(coord * 2.0 - 0.5) - 0.5) / fwidth(coord * 2.0);
        float lineSmall = 1.0 - min(min(gridSmall.x, gridSmall.y), 1.0);

        vec2 gridMajor = abs(fract(coord * 0.5 - 0.5) - 0.5) / fwidth(coord * 0.5);
        float lineMajor = 1.0 - min(min(gridMajor.x, gridMajor.y), 1.0);

        // Expanding stress wave rings from the active changed part
        float waveDist = length(coord - uWaveOrigin);
        float waveCycle = fract(uTime * 0.36 - waveDist * 0.19);
        float waveRing = smoothstep(0.92, 0.99, waveCycle) * (1.0 - smoothstep(1.0, 6.5, waveDist));

        // Subtle polar range rings
        float ring1 = 1.0 - smoothstep(0.0, 0.035, abs(distFromCenter - 2.4));
        float ring2 = 1.0 - smoothstep(0.0, 0.035, abs(distFromCenter - 4.4));

        vec3 col = mix(uBaseColor, uGridColor, lineSmall * 0.25 + lineMajor * 0.55);
        col = mix(col, uAccentColor, (ring1 + ring2) * 0.35);
        col = mix(col, uPulseColor, waveRing * 0.85 * uPulseStrength);

        float alpha = radialFade * (
          mix(0.14, 0.22, uDarkMode) +
          lineSmall * 0.14 +
          lineMajor * 0.28 +
          (ring1 + ring2) * 0.22 +
          waveRing * 0.55 * uPulseStrength
        );

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Fresnel + contour scanline rim shader placed on a slightly inflated shell or
 * overlay for changed and high-risk CAD components.
 */
export function createStressAuraMaterial(colorHex: number, intensity = 1.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normalize(vWorldNormal)), 0.0), 2.4);

        float scan = 0.55 + 0.45 * sin(vLocalPos.y * 28.0 - uTime * 4.5);
        float pulse = 0.72 + 0.28 * sin(uTime * 3.2);
        float alpha = (fresnel * 0.75 + 0.14 * scan) * pulse * uIntensity;

        gl_FragColor = vec4(uColor * (1.25 * uIntensity), clamp(alpha, 0.0, 0.85));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Travelling directional load-path signal along 3D TubeGeometry arcs connecting
 * the changed part to every downstream affected subsystem.
 */
export function createLoadPathMaterial(colorHex: number, speed = 1.15): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSpeed: { value: speed },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uSpeed;
      uniform float uOpacity;

      varying vec2 vUv;

      void main() {
        float flow = fract(vUv.x * 2.5 - uTime * uSpeed);
        float packet = smoothstep(0.0, 0.18, flow) * (1.0 - smoothstep(0.18, 0.52, flow));
        float baseTrack = 0.24;
        float alpha = (baseTrack + packet * 0.95) * uOpacity;
        vec3 finalCol = uColor * (0.9 + packet * 1.45);

        gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
