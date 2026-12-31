import type { Material, WebGLProgramParametersWithUniforms } from 'three'
import { SKY_UNIFORMS } from '../components/Skyline/skyColor'
import { REFLECTION } from './reflection'

/** 図の明るさは、1 でふつうの 2 倍を表す（lightMaps.ts） */
const BAKED_LIGHT = /* glsl */ `
#ifdef USE_AOMAP
  vec2 bakedPair = texture2D(aoMap, vAoMapUv).rg * 2.0;
  float baked = mix(bakedPair.r, bakedPair.g, night);
  // 日の当たっている所は、少しだけ黄色い
  vec3 bakedLight = baked * mix(vec3(1.0), vec3(1.05, 1.0, 0.9), smoothstep(1.0, 1.5, baked));
  reflectedLight.directDiffuse *= bakedLight;
  reflectedLight.indirectDiffuse *= bakedLight;
  reflectedLight.directSpecular *= baked;
#endif
`

const insert = (source: string, marker: string, code: string) => source.replace(marker, code)

/** aoMap に渡した明るさの図（昼と夜）を、光の全部に掛ける。ふだんの aoMap は、一部の光にしか効かない */
const applyBakedLight = (shader: WebGLProgramParametersWithUniforms) => {
  shader.uniforms.night = SKY_UNIFORMS.night
  shader.fragmentShader = `uniform float night;\n${insert(
    shader.fragmentShader,
    '#include <aomap_fragment>',
    BAKED_LIGHT,
  )}`
}

/** 床を斜めから見るほど、強く映る */
const applyReflection = (shader: WebGLProgramParametersWithUniforms, strength: number) => {
  Object.assign(shader.uniforms, {
    horizon: SKY_UNIFORMS.horizon,
    middle: SKY_UNIFORMS.middle,
    sunside: SKY_UNIFORMS.sunside,
  })
  shader.vertexShader = `varying vec3 vSpot;\n${insert(
    shader.vertexShader,
    '#include <project_vertex>',
    '#include <project_vertex>\n  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;',
  )}`
  shader.fragmentShader = insert(
    shader.fragmentShader,
    'void main() {',
    `varying vec3 vSpot;\n${REFLECTION}\nvoid main() {`,
  )
  shader.fragmentShader = insert(
    shader.fragmentShader,
    '#include <opaque_fragment>',
    /* glsl */ `
  {
    vec3 sight = normalize(vSpot - cameraPosition);
    float facing = clamp(-sight.y, 0.0, 1.0);
    float mirror = (0.04 + 0.62 * pow(1.0 - facing, 4.0)) * ${strength.toFixed(2)};
    // 目地の所は、映り込みも弱くなる
    mirror *= smoothstep(0.3, 0.52, sampledDiffuseColor.g) * min(1.0, 0.35 + baked);
    outgoingLight = mix(outgoingLight, getReflection(vSpot, vec3(sight.x, max(-sight.y, 1e-3), sight.z)), mirror);
  }
  #include <opaque_fragment>`,
  )
}

/**
 * 夜の照明は黄色いので、そのままだと紺や緑の床が灰色に濁る。
 * 床が持つ色みを強めて、部屋ごとの色を夜にも残す
 */
const NIGHT_HUE = /* glsl */ `
  {
    vec3 hue = vColor.rgb / max(dot(vColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-3);
    diffuseColor.rgb *= mix(vec3(1.0), pow(hue, vec3(0.45)) * vec3(0.93, 1.0, 1.16), night);
  }
`
const applyNightHue = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = insert(
    shader.fragmentShader,
    '#include <color_fragment>',
    `#include <color_fragment>\n${NIGHT_HUE}`,
  )
}

interface Options {
  /** 床の映り込みの強さ */
  reflection?: number
  /** 夜も床の色みを保つ */
  keepsHue?: boolean
}

/** 素材に、焼き込んだ明るさの図を張る */
export const withBakedLight = <T extends Material>(
  material: T,
  { reflection = 0, keepsHue = false }: Options = {},
): T => {
  material.onBeforeCompile = (shader) => {
    applyBakedLight(shader)
    if (keepsHue) applyNightHue(shader)
    if (reflection > 0) applyReflection(shader, reflection)
  }
  material.customProgramCacheKey = () => `baked-light-${reflection}-${keepsHue}`
  return material
}
