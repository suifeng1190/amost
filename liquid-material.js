// The same pole-to-pole timing drives the water film and the delayed elastic core.
const waveField = /* glsl */ `
uniform float uWaveTime;
uniform float uSplashStart;
uniform float uLoopPeriod;
const float TAU = 6.28318530718;

float poleDistance(vec3 unitPosition) {
  vec3 source = normalize(vec3(-0.55, 0.80, 0.24));
  return acos(clamp(dot(unitPosition, source), -1.0, 1.0)) / 3.14159265;
}

float waveHeight(vec3 unitPosition) {
  float distance = poleDistance(unitPosition);
  float envelope = smoothstep(0.0, 0.12, distance)
    * (1.0 - smoothstep(0.76, 1.0, distance));

  // Optional export mode: one complete source-to-sink packet, with an exact seam.
  // Zero remains the original interactive homepage motion.
  if (uLoopPeriod > 0.0) {
    float progress = fract(uWaveTime / uLoopPeriod);
    float lifetime = smoothstep(0.0, 0.055, progress) * (1.0 - smoothstep(0.945, 1.0, progress));
    float center = 1.30 * progress - 0.15;
    #if ELASTIC_CORE
      float lag = distance - center + 0.018;
      return lifetime * envelope * (-0.030 * exp(-135.0 * lag * lag) + 0.008 * sin(24.0 * lag) * exp(-60.0 * lag * lag));
    #else
      float delta = distance - center;
      float crest = exp(-160.0 * delta * delta);
      float wake = sin(30.0 * delta) * exp(-70.0 * delta * delta);
      return lifetime * envelope * (0.178 * crest + 0.026 * wake);
    #endif
  }

  // Small changes in crest shape follow the flow. The launch and sink stay fixed.
  float bend = sin(3.0 * unitPosition.x + 2.0 * unitPosition.z + 0.42 * uWaveTime)
    * sin(3.14159265 * distance);
  float phase = TAU * (2.28 * distance - uWaveTime / 1.72) + 0.56 * bend;

  #if ELASTIC_CORE
    // The core is compressed slightly behind each crest and springs back.
    float response = cos(phase + 0.95);
    return envelope * (-0.029 * response + 0.009 * sin(2.0 * (phase + 0.95)));
  #else
    float crest = pow(max(0.0, cos(phase)), 3.0);
    float wake = sin(phase - 0.65);
    float splashDistance = distance - (uWaveTime - uSplashStart) / 3.94;
    float splash = exp(-170.0 * splashDistance * splashDistance);
    float shape = 0.156 * crest + 0.033 * wake + 0.015 * sin(2.0 * phase + bend);
    return envelope * (shape + 0.064 * splash);
  #endif
}

vec3 warpSurface(vec3 positionOnSphere) {
  vec3 direction = normalize(positionOnSphere);
  return positionOnSphere + direction * waveHeight(direction);
}

vec3 surfaceNormal(vec3 point, vec3 radial) {
  vec3 tangent = normalize(cross(radial, abs(radial.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
  vec3 bitangent = cross(radial, tangent);
  float radius = length(point);
  vec3 center = warpSurface(point);
  vec3 alongTangent = warpSurface(radius * normalize(point + 0.01 * tangent)) - center;
  vec3 alongBitangent = warpSurface(radius * normalize(point + 0.01 * bitangent)) - center;
  return normalize(cross(alongTangent, alongBitangent));
}
`;

const coreTint = /* glsl */ `
vec3 p = normalize(vCoreDirection);
float veil = 0.5 + 0.5 * sin(4.8 * p.x + 3.1 * p.y + 1.6 * sin(4.6 * p.z - 2.3 * p.y));
float milk = smoothstep(0.12, 0.95, veil);
diffuseColor.rgb *= mix(vec3(0.70, 0.86, 1.03), vec3(1.22, 1.06, 1.12), milk);
`;

// The transparent transmission pass uses a white placeholder beyond the core.
// Color those rays with the film's grazing reflection and let the page show through.
const filmFinish = /* glsl */ `
float facing = max(0.0, dot(normal, normalize(vViewPosition)));
float grazing = pow(1.0 - facing, 2.0);
float overCore = smoothstep(0.57, 0.97, material.transmissionAlpha);
float crest = smoothstep(0.018, 0.144, vWaveHeight);
float trough = 1.0 - smoothstep(-0.030, 0.009, vWaveHeight);
vec3 accent = mix(vec3(0.23, 0.63, 0.71), vec3(0.58, 0.35, 0.73), 0.5 + 0.5 * normal.x);
vec3 rimColor = accent * (0.64 + 0.51 * grazing) + vec3(0.12) * crest;
outgoingLight = mix(rimColor, outgoingLight, overCore);
outgoingLight *= 1.0 - 0.27 * trough;
float caustic = 0.43 * pow(crest, 1.5) * (0.70 + 0.30 * normal.y);
outgoingLight = mix(outgoingLight, mix(accent, vec3(1.24, 1.33, 1.48), 0.75), caustic);
// The viewing angle changes the colors along the sloping face of each wave.
float crestFace = (vWaveHeight - 0.112 - 0.021 * normal.y) * 55.0;
float glint = exp(-crestFace * crestFace) * (0.24 + 0.76 * grazing);
float hue = clamp(0.52 + 0.40 * normal.x - 0.31 * normal.y, 0.0, 1.0);
vec3 spectrum = mix(vec3(0.21, 0.72, 1.15), vec3(0.29, 1.04, 0.77), smoothstep(0.18, 0.55, hue));
spectrum = mix(spectrum, vec3(1.18, 0.43, 0.87), smoothstep(0.50, 0.85, hue));
outgoingLight += glint * (vec3(0.25) + 0.98 * spectrum);
material.transmissionAlpha = mix(0.24 + 0.46 * grazing + 0.19 * crest, 1.0, overCore);
`;

export function makeLiquidMaterial(material, {time, splashStart, loopPeriod = {value:0}}, {core = false} = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveTime = time;
    shader.uniforms.uSplashStart = splashStart;
    shader.uniforms.uLoopPeriod = loopPeriod;
    shader.vertexShader = `#define ELASTIC_CORE ${core ? 1 : 0}\n` + waveField + shader.vertexShader;
    shader.vertexShader = shader.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = surfaceNormal(position, objectNormal);")
      .replace("#include <begin_vertex>", "vec3 transformed = warpSurface(position);");

    if (core) {
      shader.vertexShader = "varying vec3 vCoreDirection;\n" + shader.vertexShader
        .replace("vec3 transformed = warpSurface(position);", "vec3 transformed = warpSurface(position);\nvCoreDirection = position;");
      shader.fragmentShader = "varying vec3 vCoreDirection;\n" + shader.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + coreTint);
    } else {
      shader.vertexShader = "varying float vWaveHeight;\n" + shader.vertexShader
        .replace("vec3 transformed = warpSurface(position);", "vec3 transformed = warpSurface(position);\nvWaveHeight = length(transformed) - length(position);");
      shader.fragmentShader = "varying float vWaveHeight;\n" + shader.fragmentShader
        .replace("#include <opaque_fragment>", filmFinish + "\n#include <opaque_fragment>");
    }
  };
  material.customProgramCacheKey = () => core ? "orbit-elastic-core-v1" : "orbit-liquid-film-v1";
}
