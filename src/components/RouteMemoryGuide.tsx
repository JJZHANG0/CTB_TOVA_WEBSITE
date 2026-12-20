import type { ComponentType } from 'react'
import {
  Armchair,
  Backpack,
  Bike,
  CarFront,
  Coffee,
  Laptop,
  Leaf,
  Luggage,
  PawPrint,
  Signpost,
  Smartphone,
  Sofa,
  Store,
} from 'lucide-react'
import type { Localized } from '../data/content'
import './route-map-guide.css'

type GlyphIcon = ComponentType<{ size?: number }>
type Tone = 'orange' | 'green' | 'blue' | 'purple' | 'red' | 'leaf' | 'outline'

function TableGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 7.5h17M5.5 7.5v11m13-11v11M7.5 12h9" />
    </svg>
  )
}

function BottleGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 3h4M10.5 3v3.2l-2.3 2A3 3 0 0 0 7 10.6V18a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3v-7.4a3 3 0 0 0-1.2-2.4l-2.3-2V3M7.5 13h9" />
    </svg>
  )
}

function BenchGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10h16v5H4zM6.5 10V6.5m11 3.5V6.5M7 15v4m10-4v4M9 12.5h6" />
    </svg>
  )
}

function HydrantGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 21h10M8.5 21v-8.5m7 8.5v-8.5M5 12.5h3m8 0h3M8.5 12.5V10a3.5 3.5 0 0 1 7 0v2.5M12 6.5V4M7.5 18.5h9" />
    </svg>
  )
}

function TrafficLightGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="3" width="10" height="18" rx="3.5" />
      <circle cx="12" cy="7.6" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16.4" r="1.15" fill="currentColor" stroke="none" />
      <path d="M9 21h6" />
    </svg>
  )
}

function WallGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 24 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 12.8 14.8 4.2l6.7 3.4L9.2 16.4Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PillarGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="4"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="3.4 2.8"
      />
    </svg>
  )
}

const KEY_BASICS: { id: string; label: Localized }[] = [
  { id: 'heading', label: { zh: '本人朝向', en: 'Your heading' } },
  { id: 'pedestrian', label: { zh: '行人', en: 'Pedestrian' } },
  { id: 'walked', label: { zh: '已走路线', en: 'Walked route' } },
  { id: 'direction', label: { zh: '仅知方向', en: 'Direction only' } },
]

const PLACE_SYMBOLS: { Icon: GlyphIcon; tone: Tone; label: Localized }[] = [
  { Icon: Store, tone: 'orange', label: { zh: '店铺 · 地标', en: 'Shop · landmark' } },
  { Icon: Signpost, tone: 'green', label: { zh: '路牌 · 告示', en: 'Signpost · notice' } },
  { Icon: WallGlyph, tone: 'outline', label: { zh: '墙面 · 立面', en: 'Wall · façade' } },
  { Icon: PillarGlyph, tone: 'outline', label: { zh: '疑似柱体', en: 'Suspected pillar' } },
]

const ROAD_SYMBOLS: { Icon: GlyphIcon; tone: Tone; label: Localized }[] = [
  { Icon: Bike, tone: 'blue', label: { zh: '非机动车', en: 'Non-motor vehicles' } },
  { Icon: CarFront, tone: 'blue', label: { zh: '机动车', en: 'Motor vehicles' } },
  { Icon: BenchGlyph, tone: 'purple', label: { zh: '长椅', en: 'Bench' } },
  { Icon: HydrantGlyph, tone: 'red', label: { zh: '消防栓', en: 'Fire hydrant' } },
  { Icon: TrafficLightGlyph, tone: 'red', label: { zh: '信号灯', en: 'Traffic light' } },
  { Icon: PawPrint, tone: 'red', label: { zh: '狗', en: 'Dog' } },
]

const OBJECT_SYMBOLS: { Icon: GlyphIcon; tone: Tone; label: Localized }[] = [
  { Icon: Smartphone, tone: 'purple', label: { zh: '手机', en: 'Phone' } },
  { Icon: Laptop, tone: 'purple', label: { zh: '电脑', en: 'Laptop' } },
  { Icon: Armchair, tone: 'purple', label: { zh: '椅子', en: 'Chair' } },
  { Icon: TableGlyph, tone: 'purple', label: { zh: '桌子', en: 'Table' } },
  { Icon: Sofa, tone: 'purple', label: { zh: '沙发', en: 'Sofa' } },
  { Icon: Leaf, tone: 'leaf', label: { zh: '盆栽', en: 'Potted plant' } },
  { Icon: Backpack, tone: 'purple', label: { zh: '背包', en: 'Backpack' } },
  { Icon: Luggage, tone: 'purple', label: { zh: '行李箱', en: 'Suitcase' } },
  { Icon: BottleGlyph, tone: 'purple', label: { zh: '瓶子', en: 'Bottle' } },
  { Icon: Coffee, tone: 'purple', label: { zh: '杯子', en: 'Cup' } },
]

const WALLS = [
  'M 74 64 H 252 V 112 H 185 V 148',
  'M 405 56 H 555 V 102 H 505 V 132',
  'M 86 154 H 168 V 204 H 112',
  'M 188 182 H 252 V 145',
  'M 508 170 H 580 V 240 H 528 V 210',
  'M 528 270 H 592 V 360 H 520 V 334 H 560',
  'M 215 350 H 365 V 300 H 322',
  'M 70 270 H 158 V 238 H 102',
  'M 400 300 H 460 V 350 H 420',
]

const ROUTE_PATH = 'M 165 384 H 205 L 250 315 L 220 282 L 220 254 L 315 254 L 342 224'

type MapView = 'near' | 'full'

const VIEW_BOXES: Record<MapView, { x: number; y: number; w: number; h: number }> = {
  near: { x: 160, y: 40, w: 360, h: 270 },
  full: { x: 40, y: 18, w: 560, h: 420 },
}

const MAP_PLACES: {
  id: string
  x: number
  y: number
  Icon: GlyphIcon
  tone: 'orange' | 'green'
  label: Localized
}[] = [
  { id: 'lawson', x: 278, y: 148, Icon: Store, tone: 'orange', label: { zh: '罗森', en: 'Lawson' } },
  { id: 'subway', x: 452, y: 108, Icon: Signpost, tone: 'green', label: { zh: '地铁入口', en: 'Subway entrance' } },
  { id: 'bus', x: 132, y: 296, Icon: Signpost, tone: 'green', label: { zh: '公交站', en: 'Bus stop' } },
  { id: 'book', x: 288, y: 326, Icon: Store, tone: 'orange', label: { zh: '书店', en: 'Bookstore' } },
]

const MAP_MINOR: {
  id: string
  x: number
  y: number
  kind: 'dot' | 'paw' | 'bench' | 'bike'
  Icon?: GlyphIcon
}[] = [
  { id: 'walking-1', x: 390, y: 166, kind: 'dot' },
  { id: 'walking-2', x: 426, y: 159, kind: 'dot' },
  { id: 'walking-3', x: 431, y: 205, kind: 'dot' },
  { id: 'dog', x: 316, y: 156, kind: 'paw', Icon: PawPrint },
  { id: 'bench', x: 210, y: 205, kind: 'bench', Icon: BenchGlyph },
  { id: 'bike', x: 472, y: 226, kind: 'bike', Icon: Bike },
]

function mapPosition(view: MapView, x: number, y: number) {
  const box = VIEW_BOXES[view]
  return {
    left: `${((x - box.x) / box.w) * 100}%`,
    top: `${((y - box.y) / box.h) * 100}%`,
  }
}

function isInView(view: MapView, x: number, y: number) {
  const box = VIEW_BOXES[view]
  return x >= box.x - 4 && x <= box.x + box.w + 4 && y >= box.y - 4 && y <= box.y + box.h + 4
}

function RelativeMap({ view, zh }: { view: MapView; zh: boolean }) {
  const box = VIEW_BOXES[view]
  const near = view === 'near'
  const aria =
    view === 'near'
      ? zh
        ? '附近的二维相对地图示意：蓝色箭头表示本人朝向，位于罗森与地铁入口之间；黄点为行人，另有狗、长椅、非机动车与疑似柱体。比例尺为 2 米，北向朝向 28 度。'
        : 'Illustrative nearby 2D relative map: a blue arrow marks your heading between Lawson and the subway entrance, with yellow dots for pedestrians, plus a dog, bench, non-motor vehicles and suspected pillars. Scale is 2 metres; heading is 28 degrees.'
      : zh
        ? '全程的二维相对地图示意：蓝线记录从起点走过的路线，虚线只表示仅知的方向；沿途有罗森、地铁入口、公交站、书店、行人、狗、长椅、非机动车与疑似柱体。比例尺为 5 米，北向朝向 28 度。'
        : 'Illustrative full-route 2D relative map: the blue line records the route walked from the start, while the dashed line shows direction only. It includes Lawson, the subway entrance, bus stop, bookstore, pedestrians, a dog, bench, non-motor vehicles and suspected pillars. Scale is 5 metres; heading is 28 degrees.'
  return (
    <div
      className="fc-map-canvas"
      data-view={view}
      role="img"
      aria-label={aria}
    >
      <div
        className="fc-map-art"
        aria-hidden="true"
      >
        <svg
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          preserveAspectRatio="xMidYMid slice"
          focusable="false"
        >
          <defs>
            <pattern
              id={`map-grid-${view}`}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="1"
                cy="1"
                r="0.8"
                fill="#dbe6ef"
              />
            </pattern>
          </defs>
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            fill="#f8fafc"
          />
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            fill={`url(#map-grid-${view})`}
            opacity="0.65"
          />
          <g
            fill="none"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            {WALLS.map((d) => (
              <path
                key={`wall-border-${d}`}
                d={d}
                stroke="#9cafc2"
                strokeWidth="18"
              />
            ))}
            {WALLS.map((d) => (
              <path
                key={`wall-fill-${d}`}
                d={d}
                stroke="#dce6ef"
                strokeWidth="14"
              />
            ))}
          </g>
          <g
            fill="#edf2f7"
            stroke="#8ea2b5"
            strokeWidth="1.4"
            strokeDasharray="3 2.4"
          >
            <rect
              x="266"
              y="228"
              width="17"
              height="20"
              rx="3"
            />
            <rect
              x="292"
              y="236"
              width="17"
              height="21"
              rx="3"
            />
          </g>
          <path
            d={ROUTE_PATH}
            fill="none"
            stroke="#ffffff"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={ROUTE_PATH}
            fill="none"
            stroke="#2468df"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="165"
            cy="384"
            r="5"
            fill="#fff"
            stroke="#2468df"
            strokeWidth="2.6"
          />
          <path
            d="M 357 192 L 402 141"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
          <circle
            cx="403"
            cy="140"
            r="3.2"
            fill="#94a3b8"
          />
          <circle
            cx="350"
            cy="198"
            r="28"
            fill="#2468df"
            opacity="0.12"
          />
          <circle
            cx="350"
            cy="198"
            r="19"
            fill="#2468df"
            stroke="#ffffff"
            strokeWidth="3"
          />
          <path
            d="M 350 184 L 361 207 L 350 201 L 339 207 Z"
            fill="#ffffff"
            transform="rotate(28 350 198)"
          />
        </svg>
      </div>

      <span
        className="fc-map-north"
        aria-hidden="true"
      >
        {zh ? '↑ 北 · 朝向 28°' : '↑ N · Heading 28°'}
      </span>

      <div
        className="fc-map-pins"
        aria-hidden="true"
      >
        {MAP_MINOR.filter((item) => isInView(view, item.x, item.y)).map((item) => (
          <span
            key={item.id}
            className={`fc-map-minor fc-map-minor--${item.kind}`}
            style={mapPosition(view, item.x, item.y)}
          >
            {item.Icon && (
              <item.Icon size={near ? 14 : 12} />
            )}
          </span>
        ))}
        {MAP_PLACES.filter((item) => isInView(view, item.x, item.y)).map((item) => (
          <span
            key={item.id}
            className={`fc-map-place fc-map-place--${item.tone}`}
            style={mapPosition(view, item.x, item.y)}
          >
            <span className="fc-map-place-icon">
              <item.Icon size={near ? 16 : 14} />
            </span>
            <span className="fc-map-place-label">
              {zh ? item.label.zh : item.label.en}
            </span>
          </span>
        ))}
      </div>

      <span
        className="fc-map-scale"
        aria-hidden="true"
      >
        <small>{near ? (zh ? '2 米' : '2 m') : zh ? '5 米' : '5 m'}</small>
        <i />
      </span>
    </div>
  )
}

export default function RouteMemoryGuide({ zh }: { zh: boolean }) {
  return (
    <div className="fc-page fc-map-guide">
      <section
        className="fc-map-panel fc-map-atlas"
        aria-labelledby="fc-map-atlas-title"
      >
        <div className="fc-map-panel-head">
          <div>
            <p className="fc-map-kicker">
              {zh ? '二维相对地图' : '2D relative map'}
            </p>
            <h3 id="fc-map-atlas-title">
              {zh ? '附近与全程' : 'Nearby and full route'}
            </h3>
          </div>
          <span className="fc-map-badge">
            {zh ? '模拟数据 · 非实测' : 'Simulated data · not measured'}
          </span>
        </div>

        <div className="fc-map-pair">
          <figure>
            <figcaption>{zh ? '附近' : 'Nearby'}</figcaption>
            <RelativeMap
              view="near"
              zh={zh}
            />
          </figure>
          <figure>
            <figcaption>{zh ? '全程' : 'Full route'}</figcaption>
            <RelativeMap
              view="full"
              zh={zh}
            />
          </figure>
        </div>

        <p className="fc-map-atlas-caption">
          {zh
            ? '蓝线记录走过的路线。虚线只表示方向，空白处不代表可通行。'
            : 'The blue line records the route walked. Dashed lines show direction only; empty space does not mean the way is clear.'}
        </p>
      </section>

      <section
        className="fc-map-panel fc-map-key"
        aria-labelledby="fc-map-key-title"
      >
        <div className="fc-map-panel-head">
          <div>
            <p className="fc-map-kicker">
              {zh ? '二维相对地图' : '2D relative map'}
            </p>
            <h3 id="fc-map-key-title">
              {zh ? '地图标识速查' : 'Map symbol key'}
            </h3>
          </div>
          <p className="fc-map-key-lead">
            {zh
              ? '附近看身边的几米，全程看整段路线；颜色、图标与线型分别表示不同线索。'
              : 'Nearby shows a few metres around you; the full route shows the whole walk. Colours, icons and line styles mark different cues.'}
          </p>
        </div>

        <div className="fc-map-key-strip">
          {KEY_BASICS.map((key) => (
            <div
              key={key.id}
              className="fc-map-key-item"
            >
              <span
                className={`fc-map-key-graphic fc-map-key-graphic--${key.id}`}
                aria-hidden="true"
              >
                {key.id === 'heading' && (
                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M12 3 18.5 20.5 12 17 5.5 20.5Z"
                      fill="#ffffff"
                    />
                  </svg>
                )}
                {key.id === 'pedestrian' && <i />}
                {(key.id === 'walked' || key.id === 'direction') && <i />}
              </span>
              <span>{zh ? key.label.zh : key.label.en}</span>
            </div>
          ))}
        </div>

        <div className="fc-map-category">
          <h4>{zh ? '地点和建筑' : 'Places and structures'}</h4>
          <ul className="fc-map-symbols fc-map-symbols--four">
            {PLACE_SYMBOLS.map(({ Icon, tone, label }) => (
              <li key={label.zh}>
                <span
                  className={`fc-map-symbol fc-map-symbol--${tone}`}
                  aria-hidden="true"
                >
                  <Icon size={20} />
                </span>
                <span>{zh ? label.zh : label.en}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fc-map-category">
          <h4>{zh ? '道路与常见障碍' : 'Roads and common obstacles'}</h4>
          <ul className="fc-map-symbols fc-map-symbols--three">
            {ROAD_SYMBOLS.map(({ Icon, tone, label }) => (
              <li key={label.zh}>
                <span
                  className={`fc-map-symbol fc-map-symbol--${tone}`}
                  aria-hidden="true"
                >
                  <Icon size={19} />
                </span>
                <span>{zh ? label.zh : label.en}</span>
              </li>
            ))}
          </ul>
          <p className="fc-map-category-note">
            {zh
              ? '本图将自行车、摩托车和电瓶车归为“非机动车”。汽车、卡车和公交车等统一归为“机动车”，不区分燃油和电动。'
              : 'This map groups bicycles, motorcycles and e-bikes as “non-motor vehicles”. Cars, trucks and buses are grouped as “motor vehicles”, without distinguishing fuel or electric.'}
          </p>
        </div>

        <div className="fc-map-category">
          <h4>{zh ? '日常物品' : 'Everyday objects'}</h4>
          <ul className="fc-map-symbols fc-map-symbols--five fc-map-symbols--objects">
            {OBJECT_SYMBOLS.map(({ Icon, tone, label }) => (
              <li key={label.zh}>
                <span
                  className={`fc-map-symbol fc-map-symbol--${tone}`}
                  aria-hidden="true"
                >
                  <Icon size={18} />
                </span>
                <span>{zh ? label.zh : label.en}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fc-map-notes">
          <p>
            {zh
              ? '虚线只表示观察方向。灰色立面和疑似柱体是估计，黄点会随当前画面消失。信号灯图标不表示灯色。'
              : 'Dashed lines show observed direction only. Grey walls and suspected pillars are estimates; yellow dots disappear with the current camera view. Traffic-light icons do not indicate the signal colour.'}
          </p>
          <p>
            {zh
              ? '台阶、坑洞和玻璃门等可能漏检。空白处不代表安全可通行。'
              : 'Steps, potholes and glass doors may be missed. Empty space does not mean it is safe to proceed.'}
          </p>
        </div>
      </section>
    </div>
  )
}
