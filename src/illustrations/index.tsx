/**
 * Stretch illustrations: one hand-posed figure per exercise, all in one place
 * so each drawing can be fixed on its own.
 *
 * A pose is written as angles (degrees, SVG convention: 0 = right, 90 = down,
 * -90 = up, 180 = left) and the renderer turns it into a rounded outline figure
 * with fixed body proportions. "near" = the side facing the viewer, drawn in
 * front; "far" = the other side, drawn behind and dimmer.
 *
 * To fix a drawing: change the angles of that pose and check it in
 * Mobility → tap the thumbnail. Floor is y = 140 in a 240 × 160 box.
 */
import { useId } from "react";

type P = [number, number];
type Side = "near" | "far";
interface Leg { thigh: number; shin: number; foot: number }
interface Arm { upper: number; fore: number }

export interface Pose {
  /** Only the angles matter: the figure is moved so it stands on the floor (or `ground`) and is centred. */
  hip?: P;
  /** Hip → neck direction. */
  torso: number;
  /** Spine curve: + rounds the back (bulges to the left of the hip→neck direction). */
  bend?: number;
  /** Neck → head direction (default: same as torso). */
  head?: number;
  legs: Record<Side, Leg>;
  arms: Record<Side, Arm>;
  /** Stretched muscle, lightly filled. seg = limb part, from/to = 0..1 along it; at = round patch on a joint. */
  hi?: ({ seg: Seg; from?: number; to?: number } | { at: Joint; r?: number })[];
  /** Movement arrows: from/to are offsets from a joint; bow curves the line. */
  arrows?: { at: Joint; from: P; to: P; bow?: number }[];
  props?: Prop[];
  /** Height the lowest body point rests on (default: the floor). */
  ground?: number;
}

type Seg = `${Side}.${"thigh" | "shin" | "foot" | "upper" | "fore"}` | "torso";
type Joint = "hip" | "neck" | "head" | "shoulder" | `${Side}${"Knee" | "Ankle" | "Toe" | "Heel" | "Elbow" | "Wrist" | "Hand"}`;
type Prop =
  | { wall: Joint; dx: number; top?: number }
  /** Box standing on the floor; x from the joint. */
  | { step: Joint; left: number; w: number; h: number }
  /** Yoga block under a joint, drawn in front of the legs. */
  | { block: Joint; w: number }
  | { strap: [Joint, Joint, Joint] };

// Body proportions (whole figure ≈ 130 units tall standing).
const LEN = { torso: 43, neck: 13, thigh: 34, shin: 32, foot: 12, upper: 23, fore: 21, hand: 6 };
const R = { pelvis: 12, waist: 10.5, chest: 13, neck: 5, head: 9.5, hip: 8.5, knee: 5.8, ankle: 3.8, toe: 3, shoulder: 5.6, elbow: 4.2, wrist: 3.3, hand: 3.8 };
const LINE = 2.2;
const FLOOR = 140;
const SCALE = 0.86;

const dir = (deg: number, len: number): P => [Math.cos((deg * Math.PI) / 180) * len, Math.sin((deg * Math.PI) / 180) * len];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f = (n: number) => n.toFixed(1);
const quad = (a: P, c: P, b: P, t: number): P => lerp(lerp(a, c, t), lerp(c, b, t), t);

/** A body part: a chain of [point, radius] drawn as tapered capsules. */
type Part = [P, number][];

function solve(p: Pose) {
  const hip: P = [0, 0];
  const neck = add(hip, dir(p.torso, LEN.torso));
  const ctrl = add(lerp(hip, neck, 0.5), dir(p.torso - 90, p.bend ?? 0));
  const shoulder = quad(hip, ctrl, neck, 0.84);
  const head = add(neck, dir(p.head ?? p.torso, LEN.neck));
  const j: Record<string, P> = { hip, neck, head, shoulder };
  for (const s of ["near", "far"] as Side[]) {
    const L = p.legs[s], A = p.arms[s];
    j[`${s}Knee`] = add(hip, dir(L.thigh, LEN.thigh));
    j[`${s}Ankle`] = add(j[`${s}Knee`], dir(L.shin, LEN.shin));
    j[`${s}Toe`] = add(j[`${s}Ankle`], dir(L.foot, LEN.foot));
    j[`${s}Elbow`] = add(shoulder, dir(A.upper, LEN.upper));
    j[`${s}Wrist`] = add(j[`${s}Elbow`], dir(A.fore, LEN.fore));
    j[`${s}Hand`] = add(j[`${s}Wrist`], dir(A.fore, LEN.hand * 0.6));
    j[`${s}Heel`] = add(j[`${s}Ankle`], dir(L.foot + 180, 2.5));
  }
  const torso: Part = [[hip, R.pelvis], [quad(hip, ctrl, neck, 0.45), R.waist], [quad(hip, ctrl, neck, 0.78), R.chest], [neck, R.neck + 2]];
  const legPart = (s: Side): Part => [[hip, R.hip], [j[`${s}Knee`], R.knee], [lerp(j[`${s}Knee`], j[`${s}Ankle`], 0.3), R.knee - 0.2], [j[`${s}Ankle`], R.ankle]];
  const footPart = (s: Side): Part => [[j[`${s}Heel`], R.ankle], [j[`${s}Toe`], R.toe]];
  const armPart = (s: Side): Part => [[shoulder, R.shoulder], [j[`${s}Elbow`], R.elbow], [j[`${s}Wrist`], R.wrist], [j[`${s}Hand`], R.hand]];
  const parts = {
    torso, neck: [[neck, R.neck], [head, R.neck]] as Part,
    nearLeg: legPart("near"), farLeg: legPart("far"), nearFoot: footPart("near"), farFoot: footPart("far"),
    nearArm: armPart("near"), farArm: armPart("far"),
  };

  // Rest the lowest point on the ground and centre the figure horizontally.
  const all = Object.values(parts).flat().concat([[head, R.head]]);
  const bottom = Math.max(...all.map(([q, r]) => q[1] + r));
  const minX = Math.min(...all.map(([q, r]) => q[0] - r)), maxX = Math.max(...all.map(([q, r]) => q[0] + r));
  const ground = p.ground ?? FLOOR;
  const shift: P = [120 - (minX + maxX) / 2, ground - bottom];
  const top = Math.min(...all.map(([q, r]) => q[1] - r)) + shift[1];
  // One size for every drawing; shrink further only if a pose would leave the box.
  const scale = Math.min(SCALE, (FLOOR - 6) / Math.max(1, FLOOR - top), 228 / Math.max(1, maxX - minX));
  const mv = (q: P): P => add(q, shift);
  for (const k of Object.keys(j)) j[k] = mv(j[k]);
  for (const part of Object.values(parts)) part.forEach((pt) => (pt[0] = mv(pt[0])));
  // Figure bounds after centring and scaling (about 120, FLOOR), for cropped thumbnails.
  const sx = (x: number) => 120 + (x + shift[0] - 120) * scale, sy = (y: number) => FLOOR + (y - FLOOR) * scale;
  const box = { x0: sx(minX), x1: sx(maxX), y0: sy(top), y1: Math.max(FLOOR + 2, sy(ground)) };
  return { j, parts, scale, box };
}

/** Filled tapered capsule between two circles (union of both circles and their tangent band). */
function capsule([a, ra]: [P, number], [b, rb]: [P, number], grow: number) {
  ra += grow; rb += grow;
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const circles = `M${f(a[0] - ra)},${f(a[1])}a${f(ra)},${f(ra)} 0 1 0 ${f(ra * 2)},0a${f(ra)},${f(ra)} 0 1 0 ${f(-ra * 2)},0` +
    `M${f(b[0] - rb)},${f(b[1])}a${f(rb)},${f(rb)} 0 1 0 ${f(rb * 2)},0a${f(rb)},${f(rb)} 0 1 0 ${f(-rb * 2)},0`;
  if (d <= Math.abs(ra - rb)) return circles;
  const th = Math.atan2(dy, dx), ph = Math.acos((ra - rb) / d);
  const pt = (c: P, r: number, ang: number): P => [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r];
  const [p1, p2, p3, p4] = [pt(a, ra, th + ph), pt(b, rb, th + ph), pt(b, rb, th - ph), pt(a, ra, th - ph)];
  return circles + `M${f(p1[0])},${f(p1[1])}L${f(p2[0])},${f(p2[1])}L${f(p3[0])},${f(p3[1])}L${f(p4[0])},${f(p4[1])}Z`;
}
const partPath = (part: Part, grow: number) => part.slice(1).map((pt, i) => capsule(part[i], pt, grow)).join("");

/** One body part as rounded line-art: teal shape, then the same shape in the background colour, slightly smaller. */
function Body({ parts, dim }: { parts: Part[]; dim?: boolean }) {
  return (
    <>
      <path d={parts.map((p) => partPath(p, LINE)).join("")} fill="var(--accent)" fillOpacity={dim ? 0.5 : 1} />
      <path d={parts.map((p) => partPath(p, 0)).join("")} fill="var(--illus-bg)" />
    </>
  );
}

const line = (pts: P[]) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])},${f(p[1])}`).join("");

const SEG_PART: Record<string, [string, number, number]> = {
  // part, from index, to index
  thigh: ["Leg", 0, 1], shin: ["Leg", 1, 3], foot: ["Foot", 0, 1], upper: ["Arm", 0, 1], fore: ["Arm", 1, 2],
};

/** `crop` zooms the view to the figure (small thumbnails); otherwise every drawing uses the same 240×160 frame. */
export function Figure({ pose, title, crop }: { pose: Pose; title?: string; crop?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const { j, parts, scale, box } = solve(pose);
  let vb = "0 0 240 160";
  if (crop) {
    const pad = 7, bw = box.x1 - box.x0 + pad * 2, bh = box.y1 - box.y0 + pad * 2;
    const w = Math.max(bw, bh * 1.5), h = w / 1.5;
    vb = [(box.x0 + box.x1) / 2 - w / 2, (box.y0 + box.y1) / 2 - h / 2, w, h].map(f).join(" ");
  }

  const highlight = (side: Side | "torso") =>
    (pose.hi ?? []).map((h, k) => {
      if ("at" in h) {
        const s = h.at.startsWith("near") ? "near" : h.at.startsWith("far") ? "far" : "torso";
        if (s !== side) return null;
        return <circle key={k} cx={j[h.at][0]} cy={j[h.at][1]} r={h.r ?? 7} fill="var(--accent)" opacity={0.35} />;
      }
      let a: [P, number], b: [P, number];
      if (h.seg === "torso") {
        if (side !== "torso") return null;
        [a, b] = [parts.torso[0], parts.torso[2]];
      } else {
        const [s, seg] = h.seg.split(".") as [Side, string];
        if (s !== side) return null;
        const [part, i0, i1] = SEG_PART[seg];
        const chain = parts[`${s}${part}` as keyof typeof parts];
        [a, b] = [chain[i0], chain[i1]];
      }
      const t0 = h.from ?? 0.15, t1 = h.to ?? 0.85;
      const pa: [P, number] = [lerp(a[0], b[0], t0), Math.max(1.8, a[1] + (b[1] - a[1]) * t0 - 1.8)];
      const pb: [P, number] = [lerp(a[0], b[0], t1), Math.max(1.8, a[1] + (b[1] - a[1]) * t1 - 1.8)];
      return <path key={k} d={capsule(pa, pb, 0)} fill="var(--accent)" opacity={0.35} />;
    });

  const props = pose.props ?? [];
  const renderProp = (p: Prop, k: number) => {
    if ("wall" in p) { const x = j[p.wall][0] + p.dx; return <line key={k} x1={x} x2={x} y1={p.top ?? 14} y2={FLOOR} stroke="var(--text-3)" strokeWidth={2.5} strokeLinecap="round" />; }
    if ("step" in p) return <rect key={k} x={j[p.step][0] + p.left} y={FLOOR - p.h} width={p.w} height={p.h} rx={3} fill="none" stroke="var(--text-3)" strokeWidth={2} />;
    if ("block" in p) {
      const q = j[p.block], top = q[1] + R.hand + 1;
      return <rect key={k} x={q[0] - p.w / 2} y={top} width={p.w} height={FLOOR - top} rx={3} fill="var(--illus-bg)" stroke="var(--text-2)" strokeWidth={2} />;
    }
    const [a, b, c] = p.strap;
    return <path key={k} d={line([j[a], j[b], j[c]]) + "Z"} fill="none" stroke="var(--text-2)" strokeWidth={2} strokeLinejoin="round" />;
  };
  const back = props.filter((p) => "wall" in p || "step" in p);
  const blocks = props.filter((p) => "block" in p);
  const straps = props.filter((p) => "strap" in p);

  const arrows = (pose.arrows ?? []).map((a, k) => {
    const s = add(j[a.at], a.from), e = add(j[a.at], a.to);
    const m = lerp(s, e, 0.5);
    const len = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1;
    const c: P = [m[0] - ((e[1] - s[1]) / len) * (a.bow ?? 0), m[1] + ((e[0] - s[0]) / len) * (a.bow ?? 0)];
    const ang = Math.atan2(e[1] - c[1], e[0] - c[0]);
    const h = (d: number): P => [e[0] - Math.cos(ang + d) * 7, e[1] - Math.sin(ang + d) * 7];
    return (
      <g key={k} stroke="var(--text)" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
        <path d={`M${f(s[0])},${f(s[1])}Q${f(c[0])},${f(c[1])} ${f(e[0])},${f(e[1])}`} />
        <path d={line([h(0.5), e, h(-0.5)])} />
      </g>
    );
  });

  return (
    <svg viewBox={vb} role="img" aria-label={title} className="figure">
      {title && <title>{title}</title>}
      <defs><clipPath id={`c${uid}`}><rect x="-50" y="-50" width="340" height={FLOOR + 50} /></clipPath></defs>
      <line x1={-40} x2={280} y1={FLOOR + 1.2} y2={FLOOR + 1.2} stroke="var(--text-3)" strokeWidth={2.5} />
      <g transform={`translate(120 ${FLOOR}) scale(${scale.toFixed(3)}) translate(-120 ${-FLOOR})`}>
      {back.map(renderProp)}
      <g clipPath={`url(#c${uid})`}>
        <Body parts={[parts.farArm]} dim />
        <Body parts={[parts.farLeg, parts.farFoot]} dim />
        {highlight("far")}
        <Body parts={[parts.torso, parts.neck]} />
        <circle cx={j.head[0]} cy={j.head[1]} r={R.head + LINE} fill="var(--accent)" />
        <circle cx={j.head[0]} cy={j.head[1]} r={R.head} fill="var(--illus-bg)" />
        {highlight("torso")}
        <Body parts={[parts.nearLeg, parts.nearFoot]} />
        {highlight("near")}
        {blocks.map(renderProp)}
        <Body parts={[parts.nearArm]} />
        {straps.map(renderProp)}
      </g>
      {arrows}
      </g>
    </svg>
  );
}

// ── Poses ─────────────────────────────────────────────────────
const leg = (thigh: number, shin: number, foot: number): Leg => ({ thigh, shin, foot });
const arm = (upper: number, fore: number): Arm => ({ upper, fore });

export const POSES = {
  /** Straight-leg calf stretch at a wall: back leg straight, heel down, lean in. */
  calfWall: {
    torso: -66, head: -62,
    legs: { near: leg(116, 116, 4), far: leg(62, 98, 0) },
    arms: { near: arm(12, -12), far: arm(8, -8) },
    props: [{ wall: "nearWrist", dx: 7 }],
    hi: [{ seg: "near.shin", from: 0.1, to: 0.75 }],
    arrows: [{ at: "hip", from: [-4, -26], to: [16, -26] }],
  },
  /** Bent-knee soleus: back knee bends forward over the toes, heel stays down. */
  soleusWall: {
    torso: -80, head: -78,
    legs: { near: leg(78, 112, 0), far: leg(62, 92, 0) },
    arms: { near: arm(50, 0), far: arm(45, 5) },
    props: [{ wall: "nearWrist", dx: 7 }],
    hi: [{ seg: "near.shin", from: 0.35, to: 0.95 }],
    arrows: [{ at: "nearKnee", from: [8, -12], to: [24, -12] }],
  },
  /** Kneeling, tops of the feet flat, sit back onto the heels. */
  kneelingShin: {
    torso: -82,
    legs: { near: leg(30, 180, 184), far: leg(32, 180, 184) },
    arms: { near: arm(72, 30), far: arm(76, 28) },
    hi: [{ seg: "near.shin", from: 0, to: 1 }, { seg: "near.foot", from: 0, to: 0.8 }],
    arrows: [{ at: "hip", from: [-22, -20], to: [-22, -4] }],
  },
  /** Couch stretch: back knee on the floor by the wall, back shin and foot up the wall, front foot planted. */
  couch: {
    torso: -93,
    legs: { near: leg(124, -90, -90), far: leg(2, 90, 0) },
    arms: { near: arm(65, 25), far: arm(62, 22) },
    props: [{ wall: "nearAnkle", dx: -7, top: 40 }],
    hi: [{ seg: "near.thigh", from: 0.05, to: 0.9 }],
    arrows: [{ at: "hip", from: [16, -6], to: [32, -6] }],
  },
  /** Low lunge: back knee down, back shin flat behind, front knee over the ankle, hips forward. */
  lowLunge: {
    torso: -92,
    legs: { near: leg(124, 180, 182), far: leg(4, 90, 0) },
    arms: { near: arm(62, 22), far: arm(60, 20) },
    hi: [{ seg: "near.thigh", from: 0, to: 0.55 }, { at: "hip", r: 7 }],
    arrows: [{ at: "hip", from: [16, 6], to: [30, 12], bow: -3 }],
  },
  /** Figure-4 on the back: ankle over the opposite knee, hands pull that thigh in. */
  figure4: {
    torso: 180, head: 182,
    // near = crossed leg (the stretched side), ankle resting just below the far knee;
    // far = supporting leg, thigh pulled in by the hands.
    legs: { near: leg(-30, -158, -100), far: leg(-95, 0, -88) },
    arms: { near: arm(-42, -18), far: arm(-46, -20) },
    hi: [{ at: "hip", r: 10 }, { seg: "near.thigh", from: 0, to: 0.5 }],
    arrows: [{ at: "farKnee", from: [24, -10], to: [8, -18], bow: 3 }],
  },
  /** Legs up the wall: lying on the back, hips close to the wall, legs resting up it. */
  legsUp: {
    torso: 180, head: 182,
    legs: { near: leg(-90, -90, -100), far: leg(-91, -91, -100) },
    arms: { near: arm(-10, 30), far: arm(175, 180) },
    props: [{ wall: "nearKnee", dx: 8, top: 8 }],
  },
  /** Pigeon: front shin folded under the body, back leg long behind, hips square, torso tall. */
  pigeon: {
    torso: -74, head: -70,
    legs: { near: leg(176, 180, 182), far: leg(10, 168, 174) },
    arms: { near: arm(84, 88), far: arm(82, 86) },
    hi: [{ at: "hip", r: 10 }],
    arrows: [{ at: "hip", from: [-22, -32], to: [-22, -16] }],
  },
  /** Downward dog: hips high, one heel pressing down, the other knee bent (pedalling). */
  downDog: {
    torso: 40, head: 58, bend: -2,
    legs: { near: leg(117, 117, 10), far: leg(108, 130, 32) },
    arms: { near: arm(50, 50), far: arm(52, 52) },
    hi: [{ seg: "near.shin", from: 0.1, to: 0.8 }, { seg: "near.thigh", from: 0.3, to: 0.95 }],
    arrows: [{ at: "nearAnkle", from: [-14, -22], to: [-14, -6] }],
  },
  /** Thread the needle: on all fours, one arm slides under, shoulder and temple rest down. */
  threadNeedle: {
    torso: 22, head: 40,
    legs: { near: leg(90, 180, 182), far: leg(88, 180, 182) },
    // far arm threads under the chest; near hand stays planted.
    arms: { near: arm(45, 0), far: arm(162, 178) },
    hi: [{ seg: "torso", from: 0.6, to: 1 }],
    arrows: [{ at: "farWrist", from: [16, 14], to: [-4, 14] }],
  },
  /** Sphinx: on the forearms, elbows under the shoulders, long spine, hips down. */
  sphinx: {
    torso: -28, head: -42, bend: -3,
    legs: { near: leg(180, 180, 182), far: leg(181, 180, 182) },
    arms: { near: arm(92, 0), far: arm(90, 2) },
    hi: [{ seg: "torso", from: 0.05, to: 0.7 }],
    arrows: [{ at: "head", from: [-6, -14], to: [6, -24], bow: -3 }],
  },
  /** Standing forward fold: knees soft, head and arms hanging, holding the elbows. */
  forwardFold: {
    torso: 78, head: 96, bend: 8,
    legs: { near: leg(96, 84, 0), far: leg(95, 85, 0) },
    arms: { near: arm(96, 4), far: arm(94, 176) },
    hi: [{ seg: "near.thigh", from: 0.1, to: 0.95 }],
    arrows: [{ at: "neck", from: [20, -6], to: [20, 12] }],
  },
  /** Tibialis raises: back against the wall, heels a foot forward, toes lifted. */
  tibRaise: {
    torso: -93,
    legs: { near: leg(77, 77, -30), far: leg(77.5, 77.5, -30) },
    arms: { near: arm(100, 95), far: arm(98, 95) },
    props: [{ wall: "hip", dx: -14 }],
    hi: [{ seg: "near.shin", from: 0.05, to: 0.75 }],
    arrows: [{ at: "nearToe", from: [10, 2], to: [10, -14] }],
  },
  /** Bent-knee calf raises: knees bent, up onto the balls of the feet. */
  calfRaiseBent: {
    torso: -84,
    legs: { near: leg(62, 108, 48), far: leg(64, 106, 48) },
    arms: { near: arm(96, 60), far: arm(92, 62) },
    hi: [{ seg: "near.shin", from: 0.2, to: 0.75 }],
    arrows: [{ at: "nearAnkle", from: [-14, 10], to: [-14, -8] }],
  },
  /** Single-leg calf raise on a step, other foot lifted behind, fingertips on the wall. */
  calfRaiseSingle: {
    torso: -90, ground: 124,
    legs: { near: leg(90, 90, 42), far: leg(100, 160, 160) },
    arms: { near: arm(20, -8), far: arm(25, -8) },
    props: [{ step: "nearToe", left: -34, w: 46, h: 16 }, { wall: "nearWrist", dx: 7 }],
    hi: [{ seg: "near.shin", from: 0.2, to: 0.7 }],
    arrows: [{ at: "nearAnkle", from: [-14, 8], to: [-14, -10] }],
  },
  /** Single-leg balance: soft standing knee, other knee lifted, tall posture. */
  balance: {
    torso: -90,
    legs: { near: leg(92, 88, 0), far: leg(15, 100, 15) },
    arms: { near: arm(100, 92), far: arm(80, 88) },
    hi: [{ at: "nearAnkle", r: 7 }],
  },
  /** Seated pike: legs long, toes pulled back, hinge forward from the hips with a long back. */
  pike: {
    torso: -38, head: -30,
    legs: { near: leg(1, 1, -82), far: leg(0, 0, -82) },
    arms: { near: arm(18, 10), far: arm(16, 10) },
    hi: [{ seg: "near.thigh", from: 0.05, to: 0.95 }, { seg: "near.shin", from: 0, to: 0.6 }],
    arrows: [{ at: "head", from: [-8, -16], to: [12, -10], bow: -4 }],
  },
  /** Contract-relax hamstring: on the back, strap round the foot, leg straight up. */
  contractRelax: {
    torso: 180, head: 182,
    legs: { near: leg(-98, -98, 172), far: leg(0, 0, -82) },
    arms: { near: arm(-58, -82), far: arm(-62, -82) },
    props: [{ strap: ["nearHand", "nearToe", "nearAnkle"] }],
    hi: [{ seg: "near.thigh", from: 0.05, to: 0.95 }, { seg: "near.shin", from: 0, to: 0.5 }],
    arrows: [{ at: "nearAnkle", from: [22, 16], to: [14, -6], bow: 4 }],
  },
  /** Half splits: back knee down, front leg straight on the heel, hips square, hinge forward. */
  halfSplit: {
    torso: -24, head: -14,
    legs: { near: leg(30, 30, -62), far: leg(96, 180, 182) },
    arms: { near: arm(76, 88), far: arm(74, 90) },
    hi: [{ seg: "near.thigh", from: 0.05, to: 0.95 }, { seg: "near.shin", from: 0, to: 0.45 }],
    arrows: [{ at: "head", from: [-10, -16], to: [8, -12], bow: -3 }],
  },
  /** Lizard: low lunge, front foot outside the hands, hips sinking low. */
  lizard: {
    torso: -24, head: -16,
    legs: { near: leg(150, 180, 182), far: leg(-14, 80, 0) },
    arms: { near: arm(55, 72), far: arm(52, 74) },
    hi: [{ seg: "near.thigh", from: 0, to: 0.5 }, { at: "hip", r: 8 }],
    arrows: [{ at: "hip", from: [-12, -28], to: [-12, -14] }],
  },
  /** Front split slides: front leg long forward, back leg long behind, hips square, hands on blocks. */
  splitSlide: {
    torso: -88,
    legs: { near: leg(22, 22, -70), far: leg(158, 158, 182) },
    arms: { near: arm(100, 80), far: arm(80, 100) },
    props: [{ block: "nearHand", w: 24 }],
    hi: [{ seg: "near.thigh", from: 0.2, to: 0.95 }, { seg: "far.thigh", from: 0.15, to: 0.9 }],
    arrows: [{ at: "nearAnkle", from: [4, -18], to: [22, -18] }, { at: "farAnkle", from: [-4, -18], to: [-22, -18] }],
  },
} satisfies Record<string, Pose>;

export type ArtKey = keyof typeof POSES;

/** Which drawing each routine item uses (same movement = same drawing, and the same own photo). */
export const ART: Record<string, ArtKey> = {
  "pr-calf": "calfWall", "pr-soleus": "soleusWall", "pr-shin": "kneelingShin", "pr-couch": "couch", "pr-fig4": "figure4", "pr-legsup": "legsUp",
  "d-couch": "couch", "d-pigeon": "pigeon", "d-dog": "downDog", "d-soleus": "soleusWall", "d-shin": "kneelingShin",
  "d-thread": "threadNeedle", "d-sphinx": "sphinx", "d-fold": "forwardFold",
  "p-tib": "tibRaise", "p-calf-bent": "calfRaiseBent", "p-calf-single": "calfRaiseSingle", "p-balance": "balance",
  "s-fold": "forwardFold", "s-pike": "pike", "s-cr": "contractRelax", "s-half": "halfSplit", "s-lunge": "lowLunge",
  "s-lizard": "lizard", "s-slide": "splitSlide",
};

export const poseFor = (key: ArtKey): Pose => POSES[key] as Pose;
