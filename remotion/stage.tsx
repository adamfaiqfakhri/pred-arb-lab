import { useThree } from '@react-three/fiber'
import { ThreeCanvas } from '@remotion/three'
import type { CSSProperties, ReactNode } from 'react'
import { useMemo } from 'react'
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import {
  CanvasTexture, Color, DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene,
  SRGBColorSpace, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const C = {
  bg: '#0a0c10', panel: '#10141b', hairline: '#1f2630', text: '#e6e9ee', muted: '#8e98a8',
  yes: '#5b8def', no: '#6f7f99', fee: '#d29a3a', slip: '#c8683f', loss: '#e5534b', profit: '#3fb27f',
}
export const SANS = '"Segoe UI", system-ui, sans-serif'
export const MONO = '"Cascadia Mono", Consolas, ui-monospace, monospace'

export type Vec3 = [number, number, number]

export const useSeconds = () => useCurrentFrame() / useVideoConfig().fps

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1)
export const inOut = Easing.bezier(0.65, 0, 0.35, 1)
/** 0 to 1 between two times in seconds. */
export const ramp = (t: number, from: number, to: number, easing = outExpo) =>
  interpolate(t, [from, to], [0, 1], { ...clamp, easing })
/** Rises to 1 just after `at`, then settles back to 0. */
export const pulse = (t: number, at: number, length = 1.2) =>
  interpolate(t, [at, at + 0.15, at + length], [0, 1, 0], clamp)
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** Orbit camera. Angles in degrees; `shift` slides the picture sideways in pixels without changing perspective. */
export interface View { az: number; el: number; dist: number; target: Vec3; shift: number }

/** Camera at time t. Distance moves logarithmically and the target follows it, so a dive stays locked on its subject. */
export function flight(t: number, keys: [number, View][]): View {
  const next = keys.findIndex(([at]) => at > t)
  if (next <= 0) return keys[next === 0 ? 0 : keys.length - 1][1]
  const [t0, a] = keys[next - 1]
  const [t1, b] = keys[next]
  const k = interpolate(t, [t0, t1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) })
  const dist = a.dist * (b.dist / a.dist) ** k
  const m = Math.abs(a.dist - b.dist) > 0.01 ? (a.dist - dist) / (a.dist - b.dist) : k
  return {
    az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k), dist, shift: lerp(a.shift, b.shift, k),
    target: [lerp(a.target[0], b.target[0], m), lerp(a.target[1], b.target[1], m), lerp(a.target[2], b.target[2], m)],
  }
}

function aim(camera: PerspectiveCamera, v: View, width: number, height: number) {
  const az = (v.az * Math.PI) / 180
  const el = (v.el * Math.PI) / 180
  const [x, y, z] = v.target
  camera.fov = 30
  camera.aspect = width / height
  camera.near = v.dist * 0.05
  camera.far = v.dist + 90
  camera.position.set(x + v.dist * Math.sin(az) * Math.cos(el), y + v.dist * Math.sin(el), z + v.dist * Math.cos(az) * Math.cos(el))
  camera.lookAt(x, y, z)
  camera.setViewOffset(width, height, -v.shift, 0, width, height)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

/** Where a 3D point lands on screen, so HTML labels can stick to 3D objects. */
export function project(point: Vec3, v: View, width: number, height: number) {
  const camera = new PerspectiveCamera()
  aim(camera, v, width, height)
  const p = new Vector3(...point).project(camera)
  return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height }
}

function Rig({ view }: { view: View }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const { width, height } = useVideoConfig()
  aim(camera, view, width, height)
  return null
}

/** Softbox reflections built in code, so no HDR image is needed. */
function StudioLight() {
  const gl = useThree((s) => s.gl)
  const texture = useMemo(() => {
    const room = new Scene()
    room.background = new Color('#07090d')
    const softbox = (w: number, h: number, at: Vec3, color: string, power: number) => {
      const box = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }))
      box.position.set(...at)
      box.lookAt(0, 0, 0)
      room.add(box)
    }
    softbox(8, 3, [0, 9, 2], '#ffffff', 5)
    softbox(2, 9, [-9, 2, 4], '#a9c4ff', 5)
    softbox(1.4, 9, [9, 2, 5], '#ffe2bd', 6)
    softbox(5, 1.2, [3, 5, -9], '#ffffff', 3)
    return new PMREMGenerator(gl).fromScene(room, 0.03).texture
  }, [gl])
  return <primitive object={texture} attach="environment" />
}

const lightPool = (ctx: CanvasRenderingContext2D, w: number) => {
  const pool = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
  pool.addColorStop(0, 'rgba(120,150,210,0.30)')
  pool.addColorStop(0.35, 'rgba(90,115,170,0.12)')
  pool.addColorStop(1, 'rgba(60,80,130,0)')
  ctx.fillStyle = pool
  ctx.fillRect(0, 0, w, w)
}

export function Stage({ view, floor = true, children }: { view: View; floor?: boolean; children: ReactNode }) {
  const { width, height } = useVideoConfig()
  return (
    <ThreeCanvas width={width} height={height} shadows="percentage" gl={{ antialias: true }} style={{ position: 'absolute' }}>
      <color attach="background" args={[C.bg]} />
      <fog attach="fog" args={[C.bg, view.dist + 8, view.dist + 34]} />
      <Rig view={view} />
      <StudioLight />
      {/* Without a floor the camera is at the tower's top corner, so the shadow map covers only that corner. */}
      <directionalLight
        key={String(floor)} position={[7, 16, 9]} intensity={3.2} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006}
        shadow-camera-left={floor ? -9 : -1.8} shadow-camera-right={floor ? 9 : 2.2} shadow-camera-top={floor ? 12 : 6}
        shadow-camera-bottom={floor ? -9 : 2} shadow-camera-far={45}
      />
      <directionalLight position={[-8, 5, 10]} intensity={1.1} color="#bcd0ff" />
      {children}
      {floor ? (
        <>
          {/* A mirrored copy under a nearly opaque floor reads as a polished surface. */}
          <group scale={[1, -1, 1]}>{children}</group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[160, 160]} />
            <meshStandardMaterial color="#0b0e14" roughness={0.55} metalness={0.3} transparent opacity={0.86} />
          </mesh>
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <Decal size={[34, 34]} at={[0, 0, 0.01]} scale={16} draw={lightPool} />
          </group>
        </>
      ) : null}
    </ThreeCanvas>
  )
}

interface SlabProps {
  size: Vec3; at: Vec3; color: string; metal?: number; rough?: number; glow?: number; glowColor?: string; bevel?: number
  turn?: number; shadow?: boolean; children?: ReactNode
}

export function Slab({ size, at, color, metal = 0.4, rough = 0.36, glow = 0, glowColor = color, bevel = 0.05, turn = 0, shadow = true, children }: SlabProps) {
  const [w, h, d] = size
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, 4, Math.min(bevel, h * 0.24)), [w, h, d, bevel])
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh geometry={geometry} castShadow={shadow} receiveShadow>
        <meshPhysicalMaterial
          color={color} metalness={metal} roughness={rough} clearcoat={0.6} clearcoatRoughness={0.25}
          emissive={glowColor} emissiveIntensity={glow}
        />
      </mesh>
      {children}
    </group>
  )
}

/** Text and shapes drawn onto a surface, so they move and turn with the block they sit on. */
export function Decal({ size, at, turn = 0, scale = 300, opacity = 1, draw }: {
  size: [number, number]; at: Vec3; turn?: number; scale?: number; opacity?: number
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
}) {
  // The drawing never changes during a scene, so it is made once.
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = size[0] * scale
    canvas.height = size[1] * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas is not available')
    draw(ctx, canvas.width, canvas.height)
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [])
  return (
    <mesh position={at} rotation={[0, turn, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  )
}

export const num: CSSProperties = { fontFamily: MONO, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }
export const rise = (p: number): CSSProperties => ({ opacity: p, translate: `0px ${(1 - p) * 26}px` })

/** HTML label pinned to a 3D point. */
export function Tag({ point, view, opacity, dx = 0, dy = 0, children }: {
  point: Vec3; view: View; opacity: number; dx?: number; dy?: number; children: ReactNode
}) {
  const { width, height } = useVideoConfig()
  const { x, y } = project(point, view, width, height)
  return <div style={{ position: 'absolute', left: x + dx, top: y + dy, opacity, fontSize: 32, whiteSpace: 'nowrap' }}>{children}</div>
}

export const Overlay = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill style={{ fontFamily: SANS, color: C.text }}>{children}</AbsoluteFill>
)
