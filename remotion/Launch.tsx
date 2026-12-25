import { useLoader } from '@react-three/fiber'
import { useMemo, type ReactNode } from 'react'
import { AbsoluteFill, Easing, Html5Audio, Interactive, interpolate, Sequence, useVideoConfig } from 'remotion'
import { BufferAttribute, BufferGeometry, Color, SRGBColorSpace, TextureLoader } from 'three'
import { evaluate, FEE_PRESETS, PAIRS, takerFee } from '../src/engine'
import appShot from './app.png'
import { C, Decal, flight, inOut, lerp, MONO, num, Overlay, project, pulse, ramp, rise, SANS, Slab, Stage, Tag, useSeconds, type Vec3, type View } from './stage'
import voiceover from './voiceover.mp3'

const pair = PAIRS[0]
const rateOf = (feeId: string) => {
  const preset = FEE_PRESETS.find((p) => p.id === feeId)
  if (!preset) throw new Error(`Unknown fee preset: ${feeId}`)
  return preset.rate
}
const yesRate = rateOf(pair.yes.feeId)
const noRate = rateOf(pair.no.feeId)
const r = evaluate({
  yesAsk: pair.yes.ask, noAsk: pair.no.ask, yesRate, noRate,
  contracts: pair.contracts, days: pair.days, slippageBps: pair.slippageBps,
})
const usd = (n: number, digits = 2) => `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(digits)}`
const cents = (price: number) => `${Math.round(price * 100)}¢`

/** Scene starts in seconds. Every time in this file follows the word timings of voiceover.mp3. */
const CUT = { surface: 27.7, rules: 32, outro: 36.4 }
export const DURATION_SECONDS = 44

// ---------------------------------------------------------------- 1. The tower, to scale: 10 units tall = $100.00
const S = 10 / r.payout
const TOP = r.payout * S
const FOOT = 3.2
const yesTop = r.yesCost * S
const costTop = r.gross * S
const fee1Top = costTop + r.yesFee * S
const fee2Top = fee1Top + r.noFee * S

const towerFlight: [number, View][] = [
  [0, { az: 34, el: 9, dist: 25, target: [0, 5, 0], shift: 400 }],
  [5, { az: 25, el: 8, dist: 23.5, target: [0, 5, 0], shift: 400 }],
  [13.15, { az: 40, el: 11, dist: 22, target: [0, 5.4, 0], shift: 400 }],
  [15.6, { az: 36, el: 6, dist: 1.5, target: [1.5, 9.965, 1.6], shift: 190 }],
  [21.2, { az: 41, el: 6, dist: 1.4, target: [1.5, 9.965, 1.6], shift: 190 }],
  [23.7, { az: 40, el: 5, dist: 0.98, target: [1.54, 9.99, 1.6], shift: 190 }],
  [25.2, { az: 38, el: 5, dist: 0.96, target: [1.54, 9.99, 1.6], shift: 190 }],
  [CUT.surface, { az: 35, el: 6, dist: 1.1, target: [1.53, 9.98, 1.6], shift: 190 }],
]

const face = (name: string, price: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = `700 ${h * 0.13}px ${SANS}`
  ctx.fillText(name, w / 2, h * 0.36)
  ctx.font = `700 ${h * 0.27}px ${MONO}`
  ctx.fillText(price, w / 2, h * 0.66)
}
const band = (label: string, amount: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = '#14100a'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${h * 0.62}px ${SANS}`
  ctx.fillText(label, 0, h / 2)
  ctx.textAlign = 'right'
  ctx.font = `700 ${h * 0.66}px ${MONO}`
  ctx.fillText(amount, w, h / 2)
}

/** The $100 payout as a glass case around the tower. Its lines get finer as the camera moves in. */
function PayoutCase({ line, sides, over }: { line: number; sides: number; over: number }) {
  const half = FOOT / 2 + line / 2
  const color = new Color(C.text).lerp(new Color(C.loss), over)
  const bar = (key: string, size: Vec3, at: Vec3, opacity = 1) => (
    <mesh key={key} position={at}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
    </mesh>
  )
  return (
    <>
      {[-1, 1].map((k) => bar(`x${k}`, [FOOT + 2 * line, line, line], [0, TOP, k * half]))}
      {[-1, 1].map((k) => bar(`z${k}`, [line, line, FOOT + 2 * line], [k * half, TOP, 0]))}
      {sides > 0 ? [-1, 1].flatMap((x) => [-1, 1].map((z) => bar(`${x}${z}`, [line, TOP, line], [x * half, TOP / 2, z * half], sides))) : null}
    </>
  )
}

function Tower() {
  const t = useSeconds()
  const view = flight(t, towerFlight)
  const dive = ramp(t, 13.15, 15.6, inOut)
  const yesDrop = 13 * (1 - ramp(t, 0, 1.1))
  const noDrop = 13 * (1 - ramp(t, 0.5, 1.7))
  const fee1 = ramp(t, 16.35, 17.55)
  const fee2 = ramp(t, 18.9, 20)
  const slip = ramp(t, 24.6, 25.5)
  const over = ramp(t, 25.1, 25.8)
  const left = r.payout - r.gross - r.yesFee * fee1 - r.noFee * fee2 - r.slippage * slip
  const gap = ramp(t, 13.6, 14.4) * (1 - fee1)

  const intro = 1 - ramp(t, 4.6, 5, Easing.linear)
  const ledger = 1 - ramp(t, 13.25, 13.65, Easing.linear)
  const rows = [
    { at: 6.6, color: C.yes, label: `YES on ${pair.yes.venue}`, value: usd(r.yesCost) },
    { at: 8.3, color: C.no, label: `NO on ${pair.no.venue}`, value: usd(r.noCost) },
  ]

  return (
    <AbsoluteFill>
      <Stage view={view} floor={t < 15.2}>
        <Slab
          size={[FOOT, yesTop, FOOT]} at={[0, yesTop / 2 + yesDrop, 0]} color={C.yes}
          glow={0.5 * pulse(t, 6.6)}
        >
          <Decal size={[FOOT, yesTop]} at={[0, 0, FOOT / 2 + 0.004]} draw={face('YES', cents(pair.yes.ask))} />
        </Slab>
        <Slab
          size={[FOOT, costTop - yesTop, FOOT]} at={[0, (yesTop + costTop) / 2 + noDrop, 0]} color={C.no}
          glow={0.5 * pulse(t, 8.3)}
        >
          <Decal size={[FOOT, costTop - yesTop]} at={[0, 0, FOOT / 2 + 0.004]} opacity={Math.max(0, 1 - 3 * dive)} draw={face('NO', cents(pair.no.ask))} />
        </Slab>
        <PayoutCase line={lerp(0.045, 0.0022, dive)} sides={1 - dive} over={over} />
        {gap > 0 ? (
          <mesh position={[0, (costTop + TOP) / 2, 0]}>
            <boxGeometry args={[FOOT - 0.02, TOP - costTop, FOOT - 0.02]} />
            <meshBasicMaterial color={C.profit} transparent opacity={0.42 * gap} depthWrite={false} toneMapped={false} />
          </mesh>
        ) : null}
        {fee1 > 0 ? (
          <Slab
            size={[FOOT, r.yesFee * S, FOOT]} at={[6 * (1 - fee1), (costTop + fee1Top) / 2, 0]} color={C.fee}
            metal={0.5} rough={0.34} glow={0.28} bevel={0.012}
          >
            <Decal size={[1.0, 0.115]} at={[1.05, 0, FOOT / 2 + 0.001]} scale={1600} draw={band('YES fee', `+${usd(r.yesFee, 4)}`)} />
          </Slab>
        ) : null}
        {fee2 > 0 ? (
          <Slab
            size={[FOOT, r.noFee * S, FOOT]} at={[6 * (1 - fee2), (fee1Top + fee2Top) / 2, 0]} color="#e0b354"
            metal={0.5} rough={0.34} glow={0.28} bevel={0.01}
          >
            <Decal size={[1.0, 0.092]} at={[1.05, 0, FOOT / 2 + 0.001]} scale={1600} draw={band('NO fee', `+${usd(r.noFee, 4)}`)} />
          </Slab>
        ) : null}
        {slip > 0 ? (
          <Slab
            size={[FOOT, r.slippage * S, FOOT]} at={[6 * (1 - slip), fee2Top + (r.slippage * S) / 2, 0]} color={C.loss}
            metal={0.2} glow={0.9} bevel={0.002} shadow={false}
          />
        ) : null}
      </Stage>

      <Overlay>
        <Interactive.Div name="Hook" style={{ position: 'absolute', left: 120, top: 250, opacity: intro }}>
          <div style={{ ...num, fontSize: 330, fontWeight: 700, lineHeight: 1 }}>{cents(r.gross / r.payout)}</div>
          <div style={{ ...rise(ramp(t, 1.35, 2)), fontSize: 84, fontWeight: 600, marginTop: 10 }}>for a $1.00 payout</div>
          <div style={{ ...rise(ramp(t, 3.6, 4.2)), fontSize: 84, fontWeight: 600, color: C.profit, marginTop: 34 }}>Free money?</div>
        </Interactive.Div>

        <Interactive.Div name="Trade" style={{ position: 'absolute', left: 120, top: 270, width: 740, opacity: ledger }}>
          <div style={{ ...rise(ramp(t, 5.1, 5.7)), fontSize: 64, fontWeight: 700, marginBottom: 34 }}>{r.payout} of each</div>
          {rows.map(({ at, color, label, value }) => (
            <div key={label} style={{ ...rise(ramp(t, at, at + 0.6)), display: 'flex', alignItems: 'center', height: 84, fontSize: 40 }}>
              <span style={{ width: 22, height: 22, borderRadius: 4, background: color, marginRight: 22 }} />
              <span style={{ flex: 1 }}>{label}</span>
              <span style={num}>{value}</span>
            </div>
          ))}
          <div style={{ ...rise(ramp(t, 10.7, 11.3)), display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderTop: `2px solid ${C.muted}`, marginTop: 14, paddingTop: 18, fontSize: 40 }}>
            <span>You pay</span>
            <span style={{ ...num, fontSize: 84, fontWeight: 700 }}>{usd(r.gross)}</span>
          </div>
        </Interactive.Div>

        <Tag point={[FOOT / 2, TOP, FOOT / 2]} view={view} dx={26} dy={-74} opacity={ramp(t, 12.85, 13.35) * (1 - ramp(t, 14.5, 14.9))}>
          <span style={{ fontSize: 42, fontWeight: 600 }}><span style={num}>{usd(r.payout)}</span> payout</span>
        </Tag>

        <Interactive.Div name="Money left" style={{ position: 'absolute', left: 120, top: 84, opacity: ramp(t, 15.1, 15.6) }}>
          <div style={{ fontSize: 38, color: C.muted }}>{left < 0 ? 'Result on 100 contracts' : 'Left from the $100.00 payout'}</div>
          <div style={{ ...num, fontSize: 168, fontWeight: 700, lineHeight: 1.1, color: left < 0 ? C.loss : C.text }}>
            {usd(left, 4)}
            <span style={{ fontFamily: SANS, fontSize: 76, marginLeft: 34, opacity: ramp(t, 26.4, 26.8) }}>LOSS</span>
          </div>
        </Interactive.Div>
        <Interactive.Div name="Slippage label" style={{ ...rise(ramp(t, 24.6, 25.1)), position: 'absolute', right: 120, top: 210, fontSize: 38, textAlign: 'right' }}>
          Slippage <span style={{ ...num, color: C.loss }}>+{usd(r.slippage, 4)}</span>
        </Interactive.Div>
      </Overlay>
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 2. Fee surface: price across, rate deep, fee high
const MAX_RATE = Math.max(...FEE_PRESETS.map((p) => p.rate))
const HIGH = 4 / takerFee(MAX_RATE, 100, 0.5)
const at = (price: number, rate: number, grow = 1): Vec3 => [(price - 0.5) * 11, takerFee(rate, 100, price) * HIGH * grow, (rate / MAX_RATE - 0.5) * -6]
const COLS = 60
const ROWS = 11

function FeeSurface({ grow }: { grow: number }) {
  const [surface, grid] = useMemo(() => {
    const points: number[] = []
    const colors: number[] = []
    const index: number[] = []
    const lines: number[] = []
    const id = (i: number, j: number) => j * (COLS + 1) + i
    for (let j = 0; j <= ROWS; j++) {
      for (let i = 0; i <= COLS; i++) {
        const p = at(i / COLS, (j / ROWS) * MAX_RATE)
        points.push(...p)
        const c = new Color(C.yes).multiplyScalar(0.45).lerp(new Color(C.fee), (p[1] / 4) ** 0.8)
        colors.push(c.r, c.g, c.b)
        if (i < COLS && j < ROWS) index.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1))
        if (i < COLS) lines.push(id(i, j), id(i + 1, j))
        if (j < ROWS && i % 6 === 0) lines.push(id(i, j), id(i, j + 1))
      }
    }
    const make = (order: number[]) => {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
      g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
      g.setIndex(order)
      g.computeVertexNormals()
      return g
    }
    return [make(index), make(lines)]
  }, [])
  return (
    <group scale={[1, Math.max(grow, 0.001), 1]}>
      <mesh geometry={surface} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors metalness={0.45} roughness={0.38} clearcoat={0.5} side={2} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color={C.text} transparent opacity={0.28} />
      </lineSegments>
    </group>
  )
}

const surfaceFlight: [number, View][] = [
  [0, { az: -34, el: 20, dist: 21, target: [0, 1.5, 0], shift: -50 }],
  [4.5, { az: -16, el: 17, dist: 18, target: [0, 1.6, 0], shift: -50 }],
]

function Surface() {
  const t = useSeconds()
  const view = flight(t, surfaceFlight)
  const grow = ramp(t, 0.05, 1.1)
  const ridge = ramp(t, 1.2, 2, inOut)
  const trade = ramp(t, 2.6, 3.1)
  const marks = [
    { leg: pair.yes, rate: yesRate, fee: r.yesFee, color: C.yes, dy: -160 },
    { leg: pair.no, rate: noRate, fee: r.noFee, color: C.text, dy: -70 },
  ]
  return (
    <AbsoluteFill>
      <Stage view={view}>
        <group position={[0, 0.05, 0]}>
          <FeeSurface grow={grow} />
          {Array.from({ length: 40 }, (_, i) => i / 39).filter((k) => k <= ridge && ridge > 0).map((k) => (
            <mesh key={k} position={at(0.5, k * MAX_RATE)}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          ))}
          {marks.map(({ leg, rate, color }) => (
            <mesh key={leg.venue} position={at(leg.ask, rate)} scale={trade || 0.001} castShadow>
              <sphereGeometry args={[0.2, 32, 32]} />
              <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.5} roughness={0.25} clearcoat={1} />
            </mesh>
          ))}
        </group>
      </Stage>
      <Overlay>
        <Interactive.Div name="Fee formula" style={{ ...num, position: 'absolute', left: 120, top: 84, fontSize: 76, fontWeight: 700, opacity: ramp(t, 0, 0.4) }}>
          fee = rate × P × (1 − P)
        </Interactive.Div>
        <Interactive.Div name="Peak" style={{ ...rise(ramp(t, 0.95, 1.55)), position: 'absolute', left: 120, top: 200, fontSize: 48, color: C.fee, fontWeight: 600 }}>
          Highest at 50¢
        </Interactive.Div>
        {[0, 0.5, 1].map((p) => (
          <Tag key={p} point={at(p, 0)} view={view} dx={-26} dy={26} opacity={ramp(t, 0.4, 0.9)}>
            <span style={{ ...num, color: C.muted }}>{p === 0.5 ? '50¢' : `$${p}`}</span>
          </Tag>
        ))}
        {marks.map(({ leg, fee, color, dy }) => (
          <Tag key={leg.venue} point={at(leg.ask, rateOf(leg.feeId))} view={view} dx={500} dy={dy} opacity={trade}>
            <span style={{ color, fontWeight: 600, fontSize: 36 }}>{leg.venue} at {cents(leg.ask)}</span>
            <div style={{ ...num, fontSize: 48, fontWeight: 700 }}>{usd(fee, 4)}</div>
          </Tag>
        ))}
        <svg width="1920" height="1080" style={{ position: 'absolute', opacity: trade }}>
          {marks.map((m) => <Leader key={m.leg.venue} point={at(m.leg.ask, m.rate)} view={view} dx={485} dy={m.dy + 30} color={m.color} />)}
        </svg>
      </Overlay>
    </AbsoluteFill>
  )
}

function Leader({ point, view, dx, dy, color }: { point: Vec3; view: View; dx: number; dy: number; color: string }) {
  const { width, height } = useVideoConfig()
  const { x, y } = project(point, view, width, height)
  return <polyline points={`${x},${y} ${x + dx - 60},${y + dy} ${x + dx},${y + dy}`} fill="none" stroke={color} strokeWidth={2.5} />
}

// ---------------------------------------------------------------- 3. Two rulebooks
const PLATE: Vec3 = [5, 5.6, 0.5]
const cutoffText = (iso: string) =>
  `${new Date(iso).toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} UTC`

const rulebook = (side: string, leg: typeof pair.yes) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  const x = w * 0.1
  const write = (text: string, y: number, font: string, color = '#ffffff') => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  write(side, h * 0.17, `700 ${h * 0.115}px ${SANS}`)
  write(leg.venue, h * 0.255, `400 ${h * 0.06}px ${SANS}`, '#dfe5ee')
  write('Settled by', h * 0.4, `400 ${h * 0.046}px ${SANS}`, '#c3ccd9')
  ctx.font = `600 ${h * 0.057}px ${SANS}`
  let line = ''
  let y = h * 0.475
  for (const word of leg.rules.oracle.split(' ')) {
    if (line && ctx.measureText(`${line} ${word}`).width > w * 0.8) {
      write(line, y, ctx.font)
      line = word
      y += h * 0.075
    } else line = line ? `${line} ${word}` : word
  }
  write(line, y, ctx.font)
  write('Cutoff', h * 0.78, `400 ${h * 0.046}px ${SANS}`, '#c3ccd9')
  write(cutoffText(leg.rules.cutoff), h * 0.86, `600 ${h * 0.057}px ${MONO}`)
}

const rulesFlight: [number, View][] = [
  [0, { az: -13, el: 7, dist: 21, target: [0, 3.2, 0], shift: 0 }],
  [4.6, { az: 11, el: 5, dist: 18.5, target: [0, 3.1, 0], shift: 0 }],
]

function Rules() {
  const t = useSeconds()
  const view = flight(t, rulesFlight)
  const lose = ramp(t, 2.95, 3.45)
  const crack = ramp(t, 1.75, 2.35)
  const tint = (color: string) => `#${new Color(color).lerp(new Color('#8f2b26'), lose).getHexString()}`
  return (
    <AbsoluteFill>
      <Stage view={view}>
        {([['YES', pair.yes, C.yes, -1], ['NO', pair.no, C.no, 1]] as const).map(([side, leg, color, dir]) => (
          <Slab
            key={side} size={PLATE} turn={-dir * 0.2} color={tint(color)} glow={0.18 * lose} glowColor={C.loss} bevel={0.1}
            at={[dir * (3 + 9 * (1 - ramp(t, dir < 0 ? 0 : 0.15, dir < 0 ? 0.9 : 1.05)) + 0.35 * crack), PLATE[1] / 2 + 0.02, 0]}
          >
            <Decal size={[PLATE[0], PLATE[1]]} at={[0, 0, PLATE[2] / 2 + 0.006]} scale={260} draw={rulebook(side, leg)} />
          </Slab>
        ))}
        {crack > 0 ? (
          <mesh position={[0, (PLATE[1] * crack) / 2, -0.1]}>
            <boxGeometry args={[0.07, PLATE[1] * crack, 0.07]} />
            <meshBasicMaterial color={C.loss} toneMapped={false} />
          </mesh>
        ) : null}
      </Stage>
      <Overlay>
        <Interactive.Div name="Different rules" style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center', fontSize: 72, fontWeight: 700, opacity: crack * (1 - ramp(lose, 0, 0.4, Easing.linear)) }}>
          Different rules
        </Interactive.Div>
        <Interactive.Div name="Both lose" style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center', fontSize: 72, fontWeight: 700, color: C.loss, opacity: ramp(lose, 0.45, 0.9, Easing.linear) }}>
          Both sides can lose
        </Interactive.Div>
      </Overlay>
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 4. The app and the repo
const outroFlight: [number, View][] = [
  [0, { az: -26, el: 9, dist: 17, target: [0, 3.1, 0], shift: 0 }],
  [0.9, { az: -20, el: 8, dist: 17.2, target: [0, 3.1, 0], shift: 0 }],
  [2, { az: -27, el: 7, dist: 21, target: [0, 3.1, 0], shift: 440 }],
  [8.2, { az: -20, el: 6, dist: 20.5, target: [0, 3.1, 0], shift: 440 }],
]

function Screen() {
  const map = useLoader(TextureLoader, appShot)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return (
    <mesh position={[0, 0, 0.13]}>
      <planeGeometry args={[9.6, 9.6 * (776 / 1440)]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  )
}

function Outro() {
  const t = useSeconds()
  const view = flight(t, outroFlight)
  const enter = ramp(t, 0, 1)
  return (
    <AbsoluteFill>
      <Stage view={view}>
        <group position={[0, 3.1 - 1.2 * (1 - enter), 0]} rotation={[0.12 * (1 - enter), 0, 0]}>
          <Slab size={[9.95, 9.6 * (776 / 1440) + 0.35, 0.24]} at={[0, 0, 0]} color="#2a313d" metal={0.9} rough={0.28} bevel={0.11} />
          <Screen />
        </group>
      </Stage>
      <Overlay>
        <Interactive.Div name="Repo name" style={{ ...num, ...rise(ramp(t, 1.9, 2.6)), position: 'absolute', left: 120, top: 370, fontSize: 98, fontWeight: 700 }}>
          pred-arb-lab
        </Interactive.Div>
        <Interactive.Div name="Repo address" style={{ ...num, ...rise(ramp(t, 3.1, 3.7)), position: 'absolute', left: 120, top: 530, fontSize: 34, color: C.yes }}>
          github.com/adamfaiqfakhri/pred-arb-lab
        </Interactive.Div>
        <Interactive.Div name="Disclaimer" style={{ ...rise(ramp(t, 4.1, 4.7)), position: 'absolute', left: 120, top: 640, fontSize: 36, color: C.muted }}>
          Educational sim · Not financial advice
        </Interactive.Div>
      </Overlay>
    </AbsoluteFill>
  )
}

/** Each scene dips in from the background colour, so no two scenes ever overlap. */
function Dip({ children }: { children: ReactNode }) {
  const t = useSeconds()
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ background: C.bg, opacity: interpolate(t, [0, 0.3], [0.85, 0], { extrapolateRight: 'clamp' }) }} />
    </AbsoluteFill>
  )
}

/** Sits bottom left under the tower, then moves top right once blocks fill the lower half. */
function SmallPrint() {
  const t = useSeconds()
  const place = t < 14.3 ? { left: 120, bottom: 48 } : { right: 120, top: 40 }
  return (
    <div style={{ position: 'absolute', ...place, opacity: Math.abs(ramp(t, 13.8, 14.8, Easing.linear) * 2 - 1), fontFamily: SANS, fontSize: 26, color: C.muted }}>
      Illustrative demo data · Not financial advice
    </div>
  )
}

export function Launch() {
  const { fps, durationInFrames } = useVideoConfig()
  const f = (seconds: number) => Math.round(seconds * fps)
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Html5Audio src={voiceover} />
      <Sequence name="Tower" durationInFrames={f(CUT.surface)}><Tower /></Sequence>
      <Sequence name="Fee surface" from={f(CUT.surface)} durationInFrames={f(CUT.rules) - f(CUT.surface)}><Dip><Surface /></Dip></Sequence>
      <Sequence name="Rules" from={f(CUT.rules)} durationInFrames={f(CUT.outro) - f(CUT.rules)}><Dip><Rules /></Dip></Sequence>
      <Sequence name="Outro" from={f(CUT.outro)} durationInFrames={durationInFrames - f(CUT.outro)}><Dip><Outro /></Dip></Sequence>
      <Sequence name="Small print" durationInFrames={f(CUT.outro)}>
        <SmallPrint />
      </Sequence>
    </AbsoluteFill>
  )
}
