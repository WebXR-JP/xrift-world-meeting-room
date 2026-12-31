import {
  AddEquation,
  Color,
  CustomBlending,
  DepthTexture,
  DoubleSide,
  EqualDepth,
  FloatType,
  HalfFloatType,
  type Material,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  type Object3D,
  OneFactor,
  OrthographicCamera,
  PlaneGeometry,
  RedFormat,
  RGFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { SHADE_REACH } from '../arcs'
import { SUN_DIRECTION } from '../components/Skyline/constants'
import { toFloat } from './glsl'
import { LIGHT_MAP_FRAGMENT } from './lightMaps'
import { CEILING_LIGHT, FLOOR_LIGHT } from './targets'

interface Ray {
  /** 光の来る向き */
  direction: Vector3
  /** 部屋の明かりと、日の光。どちらの影として数えるか */
  weight: Vector2
}

const ROOM_RAYS = 56
const SUN_RAYS = 8
const GOLDEN_ANGLE = 2.39996
/** 部屋の明かりは天井いっぱいから来る。真横からの光は、影が長く伸びすぎるので使わない */
const WIDEST = 0.9

/**
 * 影を調べる光の向き。いろいろな向きから少しずつ照らすと、
 * 物の近くは濃く、離れるほどぼける、やわらかい影になる
 */
const createRays = (): Ray[] => [
  ...Array.from({ length: ROOM_RAYS }, (_, index): Ray => {
    const slant = Math.sqrt(((index + 0.5) / ROOM_RAYS) * WIDEST)
    const angle = index * GOLDEN_ANGLE
    return {
      direction: new Vector3(
        Math.cos(angle) * slant,
        Math.sqrt(1 - slant ** 2),
        Math.sin(angle) * slant,
      ),
      weight: new Vector2(1 / ROOM_RAYS, 0),
    }
  }),
  ...Array.from({ length: SUN_RAYS }, (_, index): Ray => {
    const spread = Math.sqrt((index + 0.5) / SUN_RAYS) * 0.022
    const angle = index * GOLDEN_ANGLE
    const direction = SUN_DIRECTION.clone()
    direction.x += Math.cos(angle) * spread
    direction.y += Math.sin(angle) * spread
    return { direction: direction.normalize(), weight: new Vector2(0, 1 / SUN_RAYS) }
  }),
]

/** 光の側から見た奥行きと比べて、光が届いていれば明るさを足す。真上から見た図の位置に描く */
const createReceiver = () =>
  new ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform mat4 toLight;
      varying vec3 vLight;
      void main() {
        vec4 spot = modelMatrix * vec4(position, 1.0);
        vLight = (toLight * vec4(spot.xyz + vec3(0.0, 0.012, 0.0), 1.0)).xyz * 0.5 + 0.5;
        // 高い段ほど手前に描く
        gl_Position = vec4(spot.xz / ${toFloat(SHADE_REACH)}, -spot.y * 0.1, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D depths;
      uniform vec2 weight;
      varying vec3 vLight;
      void main() {
        float open = step(vLight.z - 0.0004, texture2D(depths, vLight.xy).r);
        gl_FragColor = vec4(weight * open, 0.0, 1.0);
      }
    `,
    uniforms: {
      toLight: { value: new Matrix4() },
      depths: { value: null },
      weight: { value: new Vector2() },
    },
    side: DoubleSide,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  })

const DEPTH_SIZE = 1536

const isMesh = (object: Object3D): object is Mesh => 'isMesh' in object && object.isMesh === true

/** まとめた形（StaticBatch）のうち、影を落とす分だけを描くようにする */
const limitToShadow = (casters: readonly Mesh[], isLimited: boolean) => {
  for (const { geometry, userData } of casters) {
    if (!userData.shadowCount) continue
    geometry.setDrawRange(0, isLimited ? userData.shadowCount : Number.POSITIVE_INFINITY)
  }
}

/** もとのシーンから外さずに、一部の物だけを描く */
const createView = (objects: Object3D[], material: Material | null) => {
  const scene = new Scene()
  scene.matrixWorldAutoUpdate = false
  scene.overrideMaterial = material
  scene.children = objects
  return scene
}

/**
 * 床と天井の明るさの図を 1 回だけ描く。影は毎フレーム調べると重いので、ここで図に焼き込んでおく。
 * castShadow を付けた物が影を落とし、床の図（FLOOR_LIGHT）を張った面が影を受ける
 */
export const bakeLight = (gl: WebGLRenderer, world: Object3D) => {
  world.updateWorldMatrix(true, true)
  const casters: Mesh[] = []
  const floors: Mesh[] = []
  world.traverse((object) => {
    if (!isMesh(object)) return
    if (object.castShadow) casters.push(object)
    const { material } = object
    if ('aoMap' in material && material.aoMap === FLOOR_LIGHT.texture) floors.push(object)
  })

  const depths = new WebGLRenderTarget(DEPTH_SIZE, DEPTH_SIZE, {
    format: RedFormat,
    depthTexture: new DepthTexture(DEPTH_SIZE, DEPTH_SIZE, FloatType),
  })
  const shadow = new WebGLRenderTarget(FLOOR_LIGHT.width, FLOOR_LIGHT.height, {
    format: RGFormat,
    type: HalfFloatType,
  })
  const depthMaterial = new MeshDepthMaterial({ side: DoubleSide })
  const receiver = createReceiver()
  const painter = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: LIGHT_MAP_FRAGMENT,
    uniforms: {
      shadow: { value: shadow.texture },
      isCeiling: { value: false },
      texel: { value: new Vector2(1 / shadow.width, 1 / shadow.height) },
    },
    depthTest: false,
    depthWrite: false,
  })
  const canvas = new Mesh(new PlaneGeometry(2, 2), painter)
  canvas.frustumCulled = false
  const casterView = createView(casters, depthMaterial)
  const floorView = createView(floors, receiver)
  const canvasView = createView([canvas], null)

  const light = new OrthographicCamera(-SHADE_REACH, SHADE_REACH, SHADE_REACH, -SHADE_REACH, 10, 70)
  const previous = {
    target: gl.getRenderTarget(),
    autoClear: gl.autoClear,
    isXrEnabled: gl.xr.enabled,
    clearColor: gl.getClearColor(new Color()),
    clearAlpha: gl.getClearAlpha(),
  }
  gl.xr.enabled = false
  gl.autoClear = false
  gl.setClearColor(0x000000, 0)
  gl.setRenderTarget(shadow)
  gl.clear()

  // 真上から見た図の位置に描くので、カメラで選り分けられないようにする
  const culled = floors.map((floor) => floor.frustumCulled)
  for (const floor of floors) floor.frustumCulled = false
  // じゅうたんの下の床のように、重なって隠れた面の分は足さない。いちばん上の面の高さを先に書いておく
  gl.render(floorView, light)
  receiver.depthFunc = EqualDepth
  receiver.depthWrite = false
  receiver.uniforms.depths.value = depths.depthTexture
  for (const { direction, weight } of createRays()) {
    light.position.copy(direction).multiplyScalar(40)
    light.lookAt(0, 0, 0)
    light.updateMatrixWorld()
    gl.setRenderTarget(depths)
    gl.clear()
    limitToShadow(casters, true)
    gl.render(casterView, light)
    limitToShadow(casters, false)
    receiver.uniforms.toLight.value.multiplyMatrices(
      light.projectionMatrix,
      light.matrixWorldInverse,
    )
    receiver.uniforms.weight.value.copy(weight)
    gl.setRenderTarget(shadow)
    gl.render(floorView, light)
  }
  floors.forEach((floor, index) => {
    floor.frustumCulled = culled[index]
  })

  for (const target of [FLOOR_LIGHT, CEILING_LIGHT]) {
    painter.uniforms.isCeiling.value = target === CEILING_LIGHT
    gl.setRenderTarget(target)
    gl.render(canvasView, light)
  }

  gl.setRenderTarget(previous.target)
  gl.autoClear = previous.autoClear
  gl.xr.enabled = previous.isXrEnabled
  gl.setClearColor(previous.clearColor, previous.clearAlpha)
  depths.depthTexture?.dispose()
  for (const item of [depths, shadow, depthMaterial, receiver, painter, canvas.geometry]) {
    item.dispose()
  }
}
