import type { CategoryId } from '@/core/categories';
import {
  type Bands,
  capacitanceOf,
  capacitorCode,
  ledColor,
  parseResistance,
  resistorBands,
  SMD,
  splitVoltage,
} from '@/core/values';

const LEAD = '#8f999e';
const INK = '#1c2321';
const PALE = '#f4f6f5';

const print = {
  fontFamily: 'var(--font-label), sans-serif',
  fontWeight: 700,
  textAnchor: 'middle',
} as const;

/** Text is squeezed to fit, as on a real body marking. */
function Marking({
  x,
  y,
  size,
  width,
  fill,
  children,
}: {
  x: number;
  y: number;
  size: number;
  width: number;
  fill: string;
  children: string;
}) {
  const tooWide = children.length * size * 0.46 > width;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={fill}
      {...print}
      {...(tooWide && { textLength: width, lengthAdjust: 'spacingAndGlyphs' })}
    >
      {children}
    </text>
  );
}

function SmdChip({ body = '#2a2e30' }: { body?: string }) {
  return (
    <>
      <rect x="22" y="14" width="52" height="28" rx="2" fill={body} />
      <path d="M22 14h10v28H22zM64 14h10v28H64z" fill="#cfd6d9" />
      <path d="M36 19h24" stroke="#fff" strokeWidth="2" opacity=".18" />
    </>
  );
}

function Resistor({ label, bands: count }: { label: string; bands: Bands }) {
  // A mixed kit writes "10k resistor".
  const ohms = parseResistance(label.replace(/\bresistors?\b/i, ''));
  const bands = ohms === null ? null : resistorBands(ohms, count);
  // The tolerance band stands apart from the others on both types.
  const at =
    count === 4
      ? [
          [25, 16, 5.5, 24],
          [39.5, 20, 5, 16],
          [49, 20, 5, 16],
          [65.5, 16, 5.5, 24],
        ]
      : [
          [25, 16, 5.5, 24],
          [39, 20, 4.5, 16],
          [45.75, 20, 4.5, 16],
          [52.5, 20, 4.5, 16],
          [65.5, 16, 5.5, 24],
        ];
  return (
    <>
      <path d="M2 28H94" stroke={LEAD} strokeWidth="2.5" />
      <path
        d="M26 16h5q5 0 7 4h20q2-4 7-4h5a12 12 0 0 1 0 24h-5q-5 0-7-4H38q-2 4-7 4h-5a12 12 0 0 1 0-24z"
        fill={count === 4 ? '#dcc49a' : '#9fcbdc'}
      />
      {bands?.map((b, i) => (
        <rect
          key={at[i][0]}
          x={at[i][0]}
          y={at[i][1]}
          width={at[i][2]}
          height={at[i][3]}
          fill={b.hex}
        />
      ))}
      <path
        d="M22 21.5H74"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".35"
      />
    </>
  );
}

function Capacitor({ label }: { label: string }) {
  const pf = capacitanceOf(label);
  // From 220 nF up, the kits hold electrolytic cans instead of discs.
  if (pf !== null && pf >= 200_000) {
    const [value, volts] = splitVoltage(label);
    return (
      <>
        <path d="M41 44V55M55 44V52" stroke={LEAD} strokeWidth="2.5" />
        <rect x="30" y="3" width="36" height="42" rx="4" fill="#27375c" />
        <path d="M58 3h4a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4h-4z" fill="#cdd5df" />
        <path d="M60 13h4M60 24h4M60 35h4" stroke="#27375c" strokeWidth="2" />
        <Marking x={44} y={21} size={11} width={24} fill={PALE}>
          {value.replace(/\s*µF$/, '')}
        </Marking>
        <Marking x={44} y={33} size={9} width={24} fill="#b9c6e4">
          {volts ? volts.replace(' ', '') : 'µF'}
        </Marking>
      </>
    );
  }
  return (
    <>
      <path d="M40 36L37 55M56 36L59 55" stroke={LEAD} strokeWidth="2.5" />
      <ellipse cx="48" cy="22" rx="24" ry="19.5" fill="#dd9141" />
      <ellipse cx="42" cy="13" rx="10" ry="4" fill="#fff" opacity=".28" />
      <Marking x={48} y={29} size={18} width={34} fill={INK}>
        {pf === null ? 'pF' : capacitorCode(pf)}
      </Marking>
    </>
  );
}

function Led({ label }: { label: string }) {
  const color = ledColor(label) ?? '#e5372f';
  return (
    <>
      <path d="M42 38V55M54 38V50" stroke={LEAD} strokeWidth="2.5" />
      <path
        d="M34 34V18a14 14 0 0 1 28 0v16z"
        fill={color}
        stroke="#0003"
        strokeWidth="1"
      />
      <rect
        x="30"
        y="33"
        width="36"
        height="7"
        rx="2"
        fill={color}
        stroke="#0003"
        strokeWidth="1"
      />
      <path
        d="M40 28V18a8 8 0 0 1 4-7"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity=".6"
      />
    </>
  );
}

function Diode({ label }: { label: string }) {
  // Small-signal types come in orange glass, rectifiers in black epoxy.
  const glass = /4148|914|zener|bzx/i.test(label);
  return (
    <>
      <path d="M2 28H94" stroke={LEAD} strokeWidth="2.5" />
      <rect
        x="24"
        y={glass ? 19 : 14}
        width="48"
        height={glass ? 18 : 28}
        rx={glass ? 8 : 3}
        fill={glass ? '#d9743a' : '#2b3130'}
      />
      <rect
        x="61"
        y={glass ? 19 : 14}
        width="6"
        height={glass ? 18 : 28}
        fill={glass ? INK : '#c9d0d3'}
      />
      <Marking
        x={42}
        y={glass ? 31.5 : 32}
        size={glass ? 9 : 11}
        width={31}
        fill={glass ? INK : PALE}
      >
        {label}
      </Marking>
    </>
  );
}

function Transistor({ label }: { label: string }) {
  return (
    <>
      <path
        d="M38 34L34 55M48 34V55M58 34L62 55"
        stroke={LEAD}
        strokeWidth="2.5"
      />
      <path d="M26 10a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6v26H26z" fill="#2b3130" />
      <Marking x={48} y={24} size={12} width={37} fill={PALE}>
        {label}
      </Marking>
    </>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <>
      <path
        d="M30 6v44M42 6v44M54 6v44M66 6v44"
        stroke={LEAD}
        strokeWidth="5"
      />
      <rect x="20" y="12" width="56" height="32" rx="2" fill="#2b3130" />
      <path d="M20 23a5 5 0 0 1 0 10z" fill="#5b6664" />
      <Marking x={50} y={32} size={11} width={42} fill={PALE}>
        {label}
      </Marking>
    </>
  );
}

function Board({ color, sensor }: { color: string; sensor?: boolean }) {
  return (
    <>
      <rect x="12" y="8" width="72" height="40" rx="3" fill={color} />
      <path
        d="M18 13h60M18 43h60"
        stroke="#e2b95a"
        strokeWidth="4"
        strokeDasharray="4 3.3"
      />
      {sensor ? (
        <>
          <circle cx="48" cy="28" r="9.5" fill="#cfd6d9" />
          <circle cx="48" cy="28" r="4" fill="#59646a" />
        </>
      ) : (
        <>
          <rect x="38" y="20" width="17" height="16" rx="1" fill="#1f2624" />
          <rect x="6" y="21" width="16" height="14" rx="2" fill="#c3cbcf" />
          <path
            d="M64 35V21h4v14h4V21h4v14"
            stroke="#e2b95a"
            strokeWidth="2"
            fill="none"
          />
        </>
      )}
    </>
  );
}

function Connector({ label }: { label: string }) {
  const pins = Math.min(8, Math.max(2, Number(/\d+/.exec(label)?.[0]) || 4));
  const pitch = Math.min(10, 44 / pins);
  const width = pins * pitch + 12;
  const xs = Array.from(
    { length: pins },
    (_, i) => 48 + (i - (pins - 1) / 2) * pitch,
  );
  const pinPath = (from: number, to: number) =>
    xs.map((x) => `M${x} ${from}V${to}`).join('');
  return (
    <>
      <path d={pinPath(36, 54)} stroke={LEAD} strokeWidth="3" />
      <rect
        x={48 - width / 2}
        y="8"
        width={width}
        height="30"
        fill="#efe9d8"
        stroke="#0002"
      />
      <rect
        x={51 - width / 2}
        y="14"
        width={width - 6}
        height="12"
        fill="#cfc6ab"
      />
      <path d={pinPath(16, 24)} stroke="#6e6750" strokeWidth="3" />
    </>
  );
}

const SCENES: Partial<Record<CategoryId, React.ReactNode>> = {
  power: (
    <>
      <rect x="8" y="12" width="80" height="32" rx="3" fill="#2a5aa8" />
      <circle cx="26" cy="28" r="11" fill="#c9d0d3" />
      <path d="M26 17a11 11 0 0 1 0 22z" fill="#27375c" />
      <rect x="44" y="18" width="21" height="20" rx="3" fill="#6d4a2b" />
      <path
        d="M49 18v20M54.5 18v20M60 18v20"
        stroke="#d98b45"
        strokeWidth="3"
      />
      <rect x="71" y="19" width="10" height="18" rx="1" fill="#1f2624" />
    </>
  ),
  computer: (
    <>
      <rect x="14" y="12" width="68" height="32" rx="4" fill="#2f3836" />
      <path
        d="M22 20h26M22 25h26M22 30h26"
        stroke="#55625e"
        strokeWidth="2.5"
      />
      <rect x="56" y="33" width="7" height="4" rx="1" fill="#aeb9b5" />
      <rect x="66" y="33" width="7" height="4" rx="1" fill="#aeb9b5" />
      <circle cx="72" cy="21" r="3.5" fill="#58c79c" />
    </>
  ),
  network: (
    <>
      <rect
        x="6"
        y="16"
        width="84"
        height="24"
        rx="3"
        fill="#eef2f1"
        stroke="#0002"
      />
      {[14, 25, 36, 47, 58, 69].map((x) => (
        <g key={x}>
          <rect x={x} y="24" width="8" height="9" rx="1" fill="#26302d" />
          <circle cx={x + 4} cy="20.5" r="1.5" fill="#2fae57" />
        </g>
      ))}
      <circle cx="83" cy="28" r="2" fill="#2f6fe4" />
    </>
  ),
  storage: (
    <>
      <rect x="8" y="16" width="78" height="24" rx="2" fill="#1f6b4d" />
      <path
        d="M88 19v18"
        stroke="#e2b95a"
        strokeWidth="5"
        strokeDasharray="2.5 1.5"
      />
      <rect x="16" y="20" width="22" height="16" rx="1" fill="#1f2624" />
      <rect x="42" y="20" width="22" height="16" rx="1" fill="#1f2624" />
      <rect x="69" y="22" width="11" height="12" rx="1" fill="#1f2624" />
    </>
  ),
  cable: (
    <>
      <path
        d="M14 42C22 4 44 4 44 28s22 24 34-14"
        fill="none"
        stroke="#2a5aa8"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M7 38h14v14H7z" fill="#cfd9dd" />
      <path d="M71 4h14v14H71z" fill="#cfd9dd" />
      <path
        d="M10 48v4M14 48v4M18 48v4M74 4v4M78 4v4M82 4v4"
        stroke="#e2b95a"
        strokeWidth="2"
      />
    </>
  ),
  tool: (
    <>
      <path
        d="M58 28h26l8 0"
        stroke="#aab4b8"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M50 22h12l6 4v4l-6 4H50z" fill="#c3cbcf" />
      <path
        d="M8 24q0-5 5-5h32q6 0 6 4v10q0 4-6 4H13q-5 0-5-5z"
        fill="#d9542b"
      />
      <path
        d="M17 24h22M17 32h22"
        stroke="#7f2a11"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  printing: (
    <>
      <circle cx="48" cy="28" r="25" fill="#e4e9e7" stroke="#0002" />
      <circle cx="48" cy="28" r="19" fill="#26302d" />
      <circle cx="48" cy="28" r="15.5" fill="none" stroke="#4a5753" />
      <circle cx="48" cy="28" r="12" fill="none" stroke="#4a5753" />
      <circle cx="48" cy="28" r="8" fill="#e4e9e7" />
      <circle cx="48" cy="28" r="4" fill="#8f999e" />
    </>
  ),
  kit: (
    <>
      <rect x="14" y="5" width="68" height="46" rx="4" fill="#4f7fa8" />
      <path
        d="M18 9h19v17H18zM40 9h38v17H40zM18 29h38v18H18zM59 29h19v18H59z"
        fill="#eef2f1"
      />
      <path d="M22 17.5h11" stroke="#9fcbdc" strokeWidth="6" />
      <rect x="46" y="13" width="26" height="9" rx="1" fill="#1c3f73" />
      <path d="M23 34h28M23 38h28M23 42h28" stroke="#d9542b" strokeWidth="2" />
      <circle cx="68.5" cy="38" r="5.5" fill="#e5372f" />
    </>
  ),
  other: (
    <>
      <path d="M22 18l26-9 26 9v24l-26 9-26-9z" fill="#c99c63" />
      <path d="M22 18l26 9 26-9-26-9z" fill="#dfb882" />
      <path d="M48 27v24l26-9V18z" fill="#b08349" />
    </>
  ),
};

// Cropped to the drawing, so tall and flat parts both fill a small cell.
const VIEW_BOX: Partial<Record<CategoryId, string>> = {
  resistor: '8 13 80 30',
  diode: '10 10 76 36',
  capacitor: '20 0 56 56',
  led: '20 0 56 56',
  transistor: '20 0 56 56',
  connector: '18 4 60 52',
  ic: '14 4 68 48',
};

/** Draws the part itself: colour bands and markings come from its value. */
export function PartArt({
  category,
  label = '',
  bands = 5,
  className,
}: {
  category: CategoryId;
  label?: string;
  bands?: Bands;
  className?: string;
}) {
  return (
    <svg
      viewBox={VIEW_BOX[category] ?? '0 0 96 56'}
      className={className}
      aria-hidden="true"
    >
      {category === 'resistor' ? (
        bands === SMD ? (
          <SmdChip />
        ) : (
          <Resistor label={label} bands={bands} />
        )
      ) : category === 'capacitor' ? (
        bands === SMD ? (
          <SmdChip body="#b98a5a" />
        ) : (
          <Capacitor label={label} />
        )
      ) : category === 'led' ? (
        <Led label={label} />
      ) : category === 'diode' ? (
        <Diode label={label} />
      ) : category === 'transistor' ? (
        <Transistor label={label} />
      ) : category === 'ic' ? (
        <Chip label={label} />
      ) : category === 'module' ? (
        <Board color="#1c3f73" />
      ) : category === 'sensor' ? (
        <Board color="#6a3d9a" sensor />
      ) : category === 'connector' ? (
        <Connector label={label} />
      ) : (
        SCENES[category]
      )}
    </svg>
  );
}
