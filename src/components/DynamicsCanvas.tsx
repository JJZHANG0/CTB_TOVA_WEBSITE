import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export type MovementMode = 'user' | 'target' | 'both'
type Frame = { user: number; target: number }

// Size in metres. Local +Z is forward. Each limb turns about its own joint.
function pedestrian(color: number) {
  const group = new THREE.Group()
  const upper = new THREE.Group()
  group.add(upper)
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.82 })
  const dark = cloth.clone()
  dark.color.multiplyScalar(0.5)
  const bright = cloth.clone()
  bright.color.lerp(new THREE.Color(0xffffff), 0.12)
  function mesh(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z = 0,
  ) {
    const part = new THREE.Mesh(geometry, material)
    part.position.set(x, y, z)
    parent.add(part)
    return part
  }
  function sphere(
    parent: THREE.Object3D,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    mesh(parent, new THREE.SphereGeometry(1, 20, 15), material, x, y, z).scale.set(w, h, d)
  }
  function segment(
    parent: THREE.Object3D,
    material: THREE.Material,
    length: number,
    top: number,
    bottom: number,
  ) {
    mesh(parent, new THREE.CylinderGeometry(top, bottom, length, 16), material, 0, -length / 2)
    sphere(parent, material, 0, 0, 0, top, top, top)
  }
  const profile = [
    [0.016, 0.812],
    [0.146, 0.84],
    [0.187, 0.894],
    [0.198, 0.97],
    [0.17, 1.14],
    [0.191, 1.29],
    [0.218, 1.39],
    [0.185, 1.435],
    [0.076, 1.49],
    [0.005, 1.5],
  ]
  const torso = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    32,
  )
  mesh(upper, torso, cloth, 0, 0).scale.z = 0.64
  mesh(upper, new THREE.CylinderGeometry(0.063, 0.076, 0.16, 16), bright, 0, 1.49, 0.018)
  sphere(upper, bright, 0, 1.626, 0.036, 0.105, 0.132, 0.113)
  sphere(upper, bright, 0, 1.57, 0.08, 0.076, 0.078, 0.07)
  sphere(upper, bright, 0, 1.618, 0.138, 0.018, 0.021, 0.023)
  sphere(upper, dark, 0, 1.674, 0.017, 0.11, 0.105, 0.127)
  sphere(upper, dark, 0, 1.61, -0.047, 0.092, 0.09, 0.058)
  const legs = [-1, 1].map((sign) => {
    const thigh = new THREE.Group()
    const calf = new THREE.Group()
    upper.add(thigh)
    thigh.position.set(0.095 * sign, 0.89, 0)
    segment(thigh, dark, 0.409, 0.094, 0.066)
    calf.position.y = -0.409
    thigh.add(calf)
    segment(calf, dark, 0.41, 0.067, 0.048)
    sphere(calf, cloth, 0, -0.414, 0.058, 0.065, 0.055, 0.132)
    const arm = new THREE.Group()
    const elbow = new THREE.Group()
    upper.add(arm)
    arm.position.set(sign * 0.2, 1.38, 0)
    segment(arm, cloth, 0.293, 0.067, 0.048)
    arm.add(elbow)
    elbow.position.y = -0.293
    segment(elbow, cloth, 0.252, 0.05, 0.035)
    sphere(elbow, bright, 0, -0.303, 0.008, 0.036, 0.078, 0.048)
    return { thigh, calf, arm, elbow, sign }
  })
  const halo = mesh(
    group,
    new THREE.RingGeometry(0.387, 0.406, 64),
    new THREE.MeshBasicMaterial({ color }),
    0,
    0.01,
  )
  halo.rotation.x = -Math.PI / 2
  const pad = mesh(
    group,
    new THREE.CircleGeometry(0.395, 64),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false }),
    0,
    0.008,
  )
  pad.rotation.x = -Math.PI / 2
  const shadow = mesh(
    group,
    new THREE.CircleGeometry(0.35, 64),
    new THREE.MeshBasicMaterial({ color: 0x143854, transparent: true, opacity: 0.19, depthWrite: false }),
    0,
    0.012,
  )
  shadow.scale.set(0.48, 1.17, 1)
  shadow.rotation.x = -Math.PI / 2
  const walk = (distance: number) => {
    const phase = (distance * 2 * Math.PI) / 1.25
    const weight = Math.min(1, distance * 6, (2.5 - distance) * 6)
    upper.position.y = weight * Math.abs(Math.sin(phase)) * 0.035
    legs.forEach(({ thigh, calf, arm, elbow, sign }) => {
      const swing = weight * sign * Math.cos(phase)
      thigh.rotation.x = -0.035 - swing * 0.34
      calf.rotation.x = 0.055 + weight * 0.46 * Math.max(0, -sign * Math.sin(phase))
      arm.rotation.z = 0.1 * sign
      arm.rotation.x = 0.085 + swing * 0.27
      elbow.rotation.x = -0.31 - swing * 0.13
    })
  }
  return { group, walk }
}

function stage(host: HTMLDivElement) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  host.appendChild(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-4.5, 4.5, 2, -2, 0.1, 50)
  camera.position.set(6, 5.2, 11.6)
  camera.lookAt(0, 0.72, 0)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb7cada, 1.88))
  const key = new THREE.DirectionalLight(0xfff7ed, 2.4)
  key.position.set(8, 9, 2)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x9ce8ff, 1.3)
  fill.position.set(-10, 5, -6)
  scene.add(fill)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
      void main(){
        vec2 g=abs(fract(p*2.+.5)-.5)/fwidth(p*2.);
        float line=1.-min(min(g.x,g.y),1.);
        float knot=1.-smoothstep(0.,2.,length(g));
        float fade=1.-smoothstep(.41,1.,length(p/vec2(6.,4.5)));
        gl_FragColor=vec4(.34,.51,.62,(.22*line+.6*knot)*fade);
      }`,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const user = pedestrian(0x2458ab)
  const target = pedestrian(0x008674)
  user.group.rotation.y = Math.PI / 2
  target.group.rotation.y = -Math.PI / 2
  scene.add(user.group, target.group)
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({ color: 0x46778e, dashSize: 0.09, gapSize: 0.075 }),
  )
  scene.add(line)
  let current: Frame = { user: 0, target: 6 }
  function render(next: Frame) {
    current = next
    const { user: a, target: b } = next
    user.group.position.x = a - 3
    target.group.position.x = b - 3
    user.walk(a)
    target.walk(6 - b)
    const positions = line.geometry.getAttribute('position')
    positions.setXYZ(0, a - 2.59, 0.02, 0)
    positions.setXYZ(1, b - 3.41, 0.02, 0)
    positions.needsUpdate = true
    line.computeLineDistances()
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const half = Math.max(3.93, (1.7 * w) / h)
    camera.left = -half
    camera.right = half
    camera.top = (half * h) / w
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    render(current)
  })
  observer.observe(host)
  return {
    render,
    dispose() {
      observer.disconnect()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry.dispose()
          object.material.dispose()
        }
      })
      renderer.dispose()
      canvas.remove()
    },
  }
}

export default function DynamicsCanvas({ user, target }: Frame) {
  const host = useRef<HTMLDivElement>(null)
  const renderer = useRef<ReturnType<typeof stage>>(undefined)
  useEffect(() => {
    if (!host.current) return
    try {
      renderer.current = stage(host.current)
    } catch {
      return
    }
    return () => renderer.current?.dispose()
  }, [])
  useEffect(() => {
    renderer.current?.render({ user, target })
  }, [user, target])
  return (
    <div ref={host} className="fc-scene" aria-hidden="true">
      <svg viewBox="0 0 660 295">
        <path d="M40 213H620" stroke="#849ba7" strokeWidth="2" strokeDasharray="4 7" />
        {[user, target].map((x, i) => (
          <g key={i} fill={i ? '#008674' : '#2458ab'} transform={`translate(${78 + 84 * x},210)`}>
            <ellipse rx="37" ry="12" opacity=".24" />
            <circle cy="-131" r="13" />
            <path d="M-21-100Q0-130 21-100L25-54H17L12-87 12 0H3V-49H-3V0H-12V-87L-17-54H-25Z" />
          </g>
        ))}
      </svg>
    </div>
  )
}
