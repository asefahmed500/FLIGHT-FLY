"use client"

import { useEffect, useRef } from "react"

const SHAPES = [
  [[-168,66],[-140,70],[-120,72],[-95,72],[-80,70],[-62,60],[-55,52],[-66,45],[-70,42],[-76,35],[-81,30],[-80,25],[-84,30],[-90,29],[-97,26],[-97,21],[-88,21],[-87,15],[-83,10],[-78,8],[-86,12],[-92,15],[-105,20],[-110,24],[-114,31],[-118,34],[-124,40],[-124,48],[-135,58],[-150,60],[-165,62]],
  [[-55,60],[-45,60],[-20,70],[-20,82],[-60,82],[-70,77],[-55,70]],
  [[-78,8],[-72,12],[-62,10],[-52,5],[-35,-6],[-39,-15],[-48,-26],[-58,-38],[-65,-42],[-68,-52],[-72,-50],[-74,-40],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-77,4]],
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[40,67],[40,56],[30,46],[28,41],[24,37],[18,40],[12,44],[8,44],[3,42],[-5,36]],
  [[-17,21],[-10,30],[-6,36],[10,37],[20,33],[32,31],[35,28],[43,12],[51,12],[40,-3],[40,-15],[33,-26],[20,-35],[14,-22],[12,-5],[9,4],[-8,4],[-17,14]],
  [[30,41],[40,56],[40,67],[60,70],[80,73],[110,77],[140,72],[170,69],[180,66],[165,60],[155,52],[142,48],[135,35],[128,35],[122,40],[121,30],[110,20],[106,10],[100,3],[98,10],[92,22],[80,15],[77,8],[72,20],[67,25],[57,26],[54,27],[50,30],[48,30],[50,26],[51,24.5],[56,24.5],[59,22],[52,16],[43,13],[35,28],[35,36],[30,36]],
]

const project = (lon: number, lat: number): [number, number] => [
  (lon + 180) * 2.7778,
  (90 - lat) * 2.7778,
]

const A = project(-73.78, 40.64)
const B = project(55.36, 25.25)
const C: [number, number] = [(A[0] + B[0]) / 2 - 6, Math.min(A[1], B[1]) - 92]
const ROUTE = `M${A[0]},${A[1]} Q${C[0]},${C[1]} ${B[0]},${B[1]}`

let gridPath = ""
for (let lon = -180; lon <= 180; lon += 30) {
  gridPath += `M${project(lon, 0)[0]},0V500`
}
for (let lat = -60; lat <= 90; lat += 30) {
  gridPath += `M0,${project(0, lat)[1]}H1000`
}

function point(t: number): [number, number] {
  const u = 1 - t
  return [
    u * u * A[0] + 2 * u * t * C[0] + t * t * B[0],
    u * u * A[1] + 2 * u * t * C[1] + t * t * B[1],
  ]
}

function tangent(t: number): [number, number] {
  return [
    2 * (1 - t) * (C[0] - A[0]) + 2 * t * (B[0] - C[0]),
    2 * (1 - t) * (C[1] - A[1]) + 2 * t * (B[1] - C[1]),
  ]
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export function HomeRoute() {
  const planeRef = useRef<SVGGElement>(null)
  const trailRef = useRef<SVGPathElement>(null)

  useEffect(() => {
    const plane = planeRef.current
    const trail = trailRef.current
    if (!plane || !trail) return

    const length = trail.getTotalLength()
    trail.style.strokeDasharray = String(length)

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      const [x, y] = point(1)
      plane.setAttribute("transform", `translate(${x},${y}) rotate(0)`)
      trail.style.strokeDashoffset = "0"
      return
    }

    const duration = 9000
    let start: number | null = null
    let frame = 0

    const tick = (ts: number) => {
      if (start === null) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const t = ease(progress)
      const [x, y] = point(t)
      const [vx, vy] = tangent(Math.max(t, 0.001))
      plane.setAttribute(
        "transform",
        `translate(${x},${y}) rotate(${(Math.atan2(vy, vx) * 180) / Math.PI})`
      )
      trail.style.strokeDashoffset = String(length * (1 - t))
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      } else {
        start = null
        frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section className="w-full bg-[#FFF9F3] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#EA580C]">
          Routes in motion
        </p>
        <h2 className="mt-2 text-2xl leading-tight text-[#3B2317] sm:text-3xl">
          From one city to the next.
        </h2>
      </div>

      <div className="mt-8 w-full px-3 sm:px-5">
        <svg
          viewBox="215 55 510 260"
          preserveAspectRatio="xMidYMid slice"
          className="h-72 w-full bg-[#EEF3F6] lg:h-80"
          role="img"
          aria-label="Animated flight route from New York to Dubai"
        >
          <defs>
            <pattern id="ff-dots" width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.1" fill="#CFC9BB" />
            </pattern>
          </defs>
          <path d={gridPath} stroke="#E4DFD3" strokeWidth="0.4" fill="none" />
          <g fill="url(#ff-dots)" stroke="#CFC9BB" strokeWidth="0.5" strokeLinejoin="round">
            {SHAPES.map((shape, i) => (
              <path
                key={i}
                d={`M${shape.map(([lon, lat]) => project(lon, lat).join(",")).join("L")}Z`}
              />
            ))}
          </g>
          <path d={ROUTE} fill="none" stroke="#7A766D" strokeWidth="1.2" strokeDasharray="3 4" opacity="0.6" />
          <path ref={trailRef} d={ROUTE} fill="none" stroke="#D9480F" strokeWidth="2.4" strokeLinecap="round" />
          <g transform={`translate(${A[0]},${A[1]})`}>
            <circle className="ff-route-ring" r="4" fill="none" stroke="#D9480F" />
            <circle r="4" fill="#D9480F" />
          </g>
          <g transform={`translate(${B[0]},${B[1]})`}>
            <circle className="ff-route-ring" r="4" fill="none" stroke="#D9480F" />
            <circle r="4" fill="#D9480F" />
          </g>
          <g ref={planeRef}>
            <path
              d="M-11,0 L-5,-2 L-3,-9 L0,-9 L1,-2.5 L9,-1.5 L12,0 L9,1.5 L1,2.5 L0,9 L-3,9 L-5,2Z"
              fill="#1A1A1A"
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          </g>
        </svg>
      </div>
    </section>
  )
}
