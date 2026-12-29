const PAINT = { blue: '#2f6db3', white: '#eef1f2', gray: '#7c878c', black: '#2a2f33', silver: '#b9c2c6', red: '#b8322f', green: '#3f7355', orange: '#d9772b', brown: '#7a5a44', yellow: '#e0b52f' };
const SHAPES = {
  Economy: 'M34 112 L36 88 Q40 78 58 75 L82 48 Q88 42 100 42 L156 42 Q168 42 176 52 L194 74 Q216 78 220 92 L222 112 Z',
  Compact: 'M24 112 L26 88 Q30 78 50 75 L80 48 Q88 42 100 42 L168 42 Q180 42 188 52 L206 74 Q228 78 232 92 L234 112 Z',
  Luxury: 'M16 112 L18 92 Q24 80 60 76 L92 52 Q100 46 112 46 L158 46 Q170 46 180 54 L206 76 Q238 78 242 92 L244 112 Z',
  SUV: 'M20 112 L20 78 Q24 68 52 66 L78 36 Q84 30 96 30 L190 30 Q202 30 208 40 L220 66 Q236 70 238 82 L240 112 Z',
  Van: 'M16 112 L16 78 Q20 68 40 64 L64 28 Q70 20 84 20 L226 20 Q238 20 240 32 L244 112 Z',
};
const GLASS = {
  Economy: 'M70 74 L90 53 Q93 50 100 50 L122 50 L122 74 Z M130 50 L154 50 Q162 50 168 57 L180 74 L130 74 Z',
  Compact: 'M64 74 L88 53 Q92 50 100 50 L126 50 L126 74 Z M134 50 L164 50 Q174 50 180 57 L192 74 L134 74 Z',
  Luxury: 'M76 75 L98 57 Q102 54 112 54 L130 54 L130 75 Z M138 54 L156 54 Q166 54 173 60 L190 75 L138 75 Z',
  SUV: 'M64 66 L86 41 Q89 38 96 38 L124 38 L124 66 Z M132 38 L188 38 Q196 38 200 45 L208 66 L132 66 Z',
  Van: 'M54 64 L73 34 Q76 30 84 30 L106 30 L106 64 Z M116 30 L166 30 L166 64 L116 64 Z M176 30 L224 30 Q230 30 230 36 L232 64 L176 64 Z',
};

/** Real photo when one was uploaded; otherwise a drawing in the car's color and body type. */
export default function CarImage({ car, src, className = '' }) {
  const photo = src ?? car.photo;
  const name = `${car.brand ?? ''} ${car.model ?? car.car ?? ''}`.trim();
  if (photo) return <img src={photo} alt={name} loading="lazy" className={`object-cover w-full ${className}`} />;
  const shape = SHAPES[car.category] ? car.category : 'Compact';
  const wheels = shape === 'Economy' ? [76, 182] : [68, 196];
  return (
    <svg viewBox="0 0 260 150" className={`w-full bg-[#e9eeec] ${className}`} role="img" aria-label={`Drawing of ${name}`}>
      <rect y="124" width="260" height="26" fill="#d9e0dd" />
      <path d={SHAPES[shape]} fill={PAINT[car.color?.toLowerCase()] ?? '#5f7f8c'} stroke="#17211f" strokeOpacity=".25" strokeWidth="1.5" />
      <path d={GLASS[shape]} fill="#c9dbe2" stroke="#17211f" strokeOpacity=".3" />
      <path d="M36 98 H226" stroke="#17211f" strokeOpacity=".18" strokeWidth="2" />
      {wheels.map((x) => <g key={x}><circle cx={x} cy="112" r="17" fill="#22292b" /><circle cx={x} cy="112" r="9" fill="#c5cdd0" /></g>)}
    </svg>
  );
}
