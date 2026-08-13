import { getProductImageUrl } from "@/features/products/catalog";

function MeatImage({ type = "belly", label = "PORK", className = "" }) {
  const safeType = String(type).replace(/[^a-z0-9-]/gi, "-") || "belly";
  const palette = {
    bg1: "#FFF9F6",
    bg2: "#F7EAE6",
    red: "#96342F",
    redDark: "#6F2723",
    meat: "#E79A91",
    meat2: "#C96D63",
    fat: "#FFF2EA",
    bone: "#F8E8DC",
    shadow: "#6B2B27",
  };
  const key = [
    "belly",
    "neck",
    "minced",
    "ribs",
    "loin",
    "leg",
    "bone",
    "fat",
    "skin",
    "cuts",
    "offal",
    "liver",
    "intestine",
    "stomach",
    "shabu",
    "grill",
    "processed",
    "sausage",
    "bacon",
    "meatball",
    "marinated",
    "tofu",
    "naruto",
    "tenderloin",
  ].includes(type)
    ? type
    : "belly";

  const plate = <ellipse cx="450" cy="392" rx="330" ry="92" fill="#FFFFFF" opacity="0.78" />;
  const garnish = (
    <g stroke="#8E9F63" strokeWidth="10" strokeLinecap="round" opacity="0.75">
      <path d="M704 276 C752 238 786 232 818 226" />
      <path d="M738 248 L716 214" />
      <path d="M766 238 L748 202" />
      <path d="M790 230 L776 196" />
    </g>
  );

  return (
    <svg viewBox="110 40 680 540" className={`h-full w-full ${className}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`product-bg-${safeType}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.bg1} />
          <stop offset="1" stopColor={palette.bg2} />
        </linearGradient>
        <linearGradient id={`product-meat-${safeType}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4BBB3" />
          <stop offset="0.58" stopColor={palette.meat2} />
          <stop offset="1" stopColor={palette.redDark} />
        </linearGradient>
        <filter id={`product-shadow-${safeType}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="16" stdDeviation="18" floodColor={palette.shadow} floodOpacity="0.16" />
        </filter>
      </defs>
      <rect width="900" height="600" fill={`url(#product-bg-${safeType})`} />
      <circle cx="750" cy="105" r="120" fill="#E8BCAF" opacity="0.38" />
      <circle cx="95" cy="495" r="118" fill="#FFFFFF" opacity="0.72" />
      <circle cx="330" cy="210" r="210" fill="#FFFFFF" opacity="0.2" />
      {plate}

      {key === "minced" && (
        <g filter={`url(#product-shadow-${safeType})`}>
          <ellipse cx="450" cy="325" rx="230" ry="116" fill="#FFF5EE" />
          {[320, 372, 424, 475, 526, 578, 350, 405, 462, 520, 607].map((cx, index) => (
            <circle
              key={cx}
              cx={cx}
              cy={[296, 260, 286, 248, 288, 262, 342, 350, 324, 352, 320][index]}
              r={[38, 32, 36, 34, 40, 34, 31, 35, 33, 37, 30][index]}
              fill={index % 3 === 0 ? palette.red : palette.meat2}
            />
          ))}
          {[374, 466, 548].map((cx, index) => (
            <circle key={cx} cx={cx} cy={[250, 314, 280][index]} r="11" fill={palette.fat} opacity="0.95" />
          ))}
        </g>
      )}

      {key === "ribs" && (
        <g transform="translate(170 132)" filter={`url(#product-shadow-${safeType})`}>
          <path d="M70 105 C176 24 372 26 508 102 C566 134 564 214 500 252 C360 336 170 322 68 242 C16 202 16 142 70 105Z" fill={`url(#product-meat-${safeType})`} />
          <g stroke={palette.fat} strokeWidth="30" strokeLinecap="round" opacity="0.92" fill="none">
            <path d="M143 110 C174 164 170 218 132 255" />
            <path d="M242 78 C281 144 270 237 218 282" />
            <path d="M351 80 C387 148 374 236 314 282" />
            <path d="M452 112 C482 166 472 224 426 258" />
          </g>
        </g>
      )}

      {key === "belly" && (
        <g transform="translate(128 130) rotate(-6 320 170)" filter={`url(#product-shadow-${safeType})`}>
          <rect x="16" y="70" width="632" height="292" rx="70" fill="#E7A299" />
          <path d="M50 130 C150 78 266 146 366 96 C482 38 568 96 630 142 L632 255 C520 322 428 232 322 296 C224 356 128 282 54 326Z" fill={`url(#product-meat-${safeType})`} />
          <path d="M48 202 C154 140 260 224 365 168 C478 106 548 154 640 204" fill="none" stroke={palette.fat} strokeWidth="36" strokeLinecap="round" opacity="0.9" />
          <path d="M80 284 C178 226 282 312 386 250 C492 190 558 234 622 282" fill="none" stroke={palette.fat} strokeWidth="27" strokeLinecap="round" opacity="0.86" />
        </g>
      )}

      {key === "bacon" && (
        <g transform="translate(155 145) rotate(-5 300 150)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 62, 124].map((y, index) => (
            <g key={y} transform={`translate(${index * 16} ${y})`}>
              <rect x="0" y="0" width="565" height="74" rx="34" fill={index % 2 ? palette.redDark : palette.red} />
              <path d="M24 38 C112 0 188 72 282 30 C378 -12 458 36 548 18" fill="none" stroke={palette.fat} strokeWidth="22" strokeLinecap="round" opacity="0.82" />
            </g>
          ))}
        </g>
      )}

      {key === "tenderloin" && (
        <g transform="translate(146 156) rotate(-7 300 150)" filter={`url(#product-shadow-${safeType})`}>
          <path d="M70 154 C150 82 340 64 540 112 C618 130 646 188 590 236 C500 312 272 318 112 260 C34 232 18 196 70 154Z" fill={`url(#product-meat-${safeType})`} />
          <path d="M116 172 C248 118 414 120 556 164" fill="none" stroke={palette.fat} strokeWidth="26" strokeLinecap="round" opacity="0.88" />
          <path d="M156 230 C296 260 420 256 548 218" fill="none" stroke="#F3B6AD" strokeWidth="16" strokeLinecap="round" opacity="0.55" />
        </g>
      )}

      {key === "loin" || key === "neck" || key === "grill" ? (
        <g transform="translate(132 150)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 92, 184].map((x, index) => (
            <g key={x} transform={`translate(${x} ${index % 2 ? 30 : 0}) rotate(${index === 1 ? -5 : 4} 120 110)`}>
              <ellipse cx="155" cy="130" rx="148" ry="92" fill={`url(#product-meat-${safeType})`} />
              <ellipse cx="155" cy="130" rx="104" ry="56" fill={palette.fat} opacity="0.83" />
              <ellipse cx="155" cy="132" rx="66" ry="30" fill={key === "neck" ? palette.red : palette.meat2} opacity="0.62" />
              <path d="M54 111 C108 75 200 74 254 112" fill="none" stroke="#FFF5ED" strokeWidth="18" strokeLinecap="round" opacity="0.88" />
            </g>
          ))}
        </g>
      ) : null}

      {key === "leg" && (
        <g transform="translate(198 124) rotate(-10 260 175)" filter={`url(#product-shadow-${safeType})`}>
          <path d="M72 174 C50 82 128 34 235 56 C326 75 358 138 416 154 C494 174 524 238 480 302 C416 390 276 382 174 332 C108 300 88 238 72 174Z" fill={`url(#product-meat-${safeType})`} />
          <path d="M362 152 C438 105 524 102 548 156 C574 215 516 260 448 254" fill="none" stroke={palette.bone} strokeWidth="48" strokeLinecap="round" />
          <circle cx="246" cy="198" r="75" fill={palette.fat} opacity="0.58" />
        </g>
      )}

      {key === "bone" && (
        <g transform="translate(120 158)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 88, 176].map((x, index) => (
            <g key={x} transform={`translate(${x} ${index % 2 ? 34 : 0}) rotate(${[-9, 4, -4][index]} 170 90)`}>
              <path d="M58 88 C86 38 168 22 248 52 C322 80 372 132 450 124 C494 120 520 166 488 204 C440 260 342 242 260 206 C182 172 104 180 62 154 C34 136 36 104 58 88Z" fill={`url(#product-meat-${safeType})`} />
              <path d="M138 98 C210 82 278 122 344 158" fill="none" stroke={palette.bone} strokeWidth="34" strokeLinecap="round" opacity="0.9" />
            </g>
          ))}
        </g>
      )}

      {key === "fat" && (
        <g transform="translate(210 142)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 130, 260].map((x, index) => (
            <path key={x} d="M58 86 C82 34 174 20 230 64 C296 116 258 222 160 244 C74 264 18 168 58 86Z" transform={`translate(${x} ${index % 2 ? 36 : 0}) rotate(${index * 8})`} fill="#FFF8F2" stroke="#F0C8BB" strokeWidth="12" />
          ))}
        </g>
      )}

      {key === "skin" && (
        <g transform="translate(185 150)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 72, 144].map((y, index) => (
            <path key={y} d="M50 70 C160 20 330 38 512 80 L488 152 C328 124 178 116 64 166Z" transform={`translate(${index * 20} ${y})`} fill={index % 2 ? "#FBD6CA" : "#FFE2D6"} stroke="#DFB0A4" strokeWidth="8" />
          ))}
        </g>
      )}

      {key === "cuts" && (
        <g transform="translate(175 142)" filter={`url(#product-shadow-${safeType})`}>
          {[80, 170, 264, 360, 470].map((cx, index) => (
            <path
              key={cx}
              d="M45 62 C78 18 154 20 190 74 C222 122 178 196 112 204 C40 212 5 112 45 62Z"
              transform={`translate(${cx - 110} ${[40, 0, 62, 16, 54][index]}) rotate(${[-12, 9, -5, 12, -8][index]} 110 110)`}
              fill={index % 2 ? palette.meat2 : `url(#product-meat-${safeType})`}
            />
          ))}
        </g>
      )}

      {key === "offal" || key === "liver" ? (
        <g transform="translate(172 136)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 128, 266].map((x, index) => (
            <path
              key={x}
              d="M76 84 C112 26 220 24 276 74 C338 130 300 228 210 250 C108 276 22 174 76 84Z"
              transform={`translate(${x} ${index % 2 ? 56 : 0}) rotate(${[-9, 7, -4][index]} 160 140)`}
              fill={key === "liver" ? "#7B272A" : index === 1 ? "#B65350" : palette.red}
            />
          ))}
          <path d="M222 144 C280 100 356 112 410 176" fill="none" stroke="#EAB5AA" strokeWidth="18" strokeLinecap="round" opacity="0.46" />
        </g>
      ) : null}

      {key === "intestine" && (
        <g transform="translate(170 130)" filter={`url(#product-shadow-${safeType})`}>
          <path d="M116 182 C118 78 252 66 262 162 C274 274 104 268 108 362 C112 456 266 448 278 348 C292 224 420 226 430 336 C438 430 558 414 560 320 C562 210 448 196 448 110" fill="none" stroke="#F0C7BE" strokeWidth="62" strokeLinecap="round" />
          <path d="M116 182 C118 78 252 66 262 162 C274 274 104 268 108 362 C112 456 266 448 278 348 C292 224 420 226 430 336 C438 430 558 414 560 320 C562 210 448 196 448 110" fill="none" stroke={palette.red} strokeWidth="28" strokeLinecap="round" opacity="0.46" />
        </g>
      )}

      {key === "stomach" && (
        <g transform="translate(170 130)" filter={`url(#product-shadow-${safeType})`}>
          <path d="M102 142 C158 34 350 42 456 112 C552 176 538 302 438 372 C322 452 154 398 100 286 C76 236 78 190 102 142Z" fill="#F6D8C8" />
          <g stroke="#C88478" strokeWidth="14" strokeLinecap="round" opacity="0.7">
            <path d="M164 126 C230 176 304 188 408 152" />
            <path d="M130 208 C230 244 324 246 476 214" />
            <path d="M150 286 C254 326 346 326 452 288" />
          </g>
        </g>
      )}

      {key === "shabu" && (
        <g transform="translate(130 118)" filter={`url(#product-shadow-${safeType})`}>
          <rect x="58" y="116" width="590" height="232" rx="54" fill="#FFFFFF" opacity="0.9" />
          {[0, 86, 172, 258, 344].map((x, index) => (
            <g key={x} transform={`translate(${x + 92} ${index % 2 ? 132 : 105}) rotate(${[-6, 5, -3, 4, -5][index]} 86 72)`}>
              <ellipse cx="90" cy="78" rx="92" ry="56" fill={`url(#product-meat-${safeType})`} />
              <path d="M26 75 C78 42 118 42 166 76" fill="none" stroke={palette.fat} strokeWidth="18" strokeLinecap="round" opacity="0.88" />
            </g>
          ))}
        </g>
      )}

      {key === "processed" || key === "meatball" ? (
        <g transform="translate(190 138)" filter={`url(#product-shadow-${safeType})`}>
          <ellipse cx="260" cy="246" rx="270" ry="92" fill="#FFF7F0" />
          {[120, 206, 292, 378, 464, 250, 336].map((cx, index) => (
            <circle key={cx} cx={cx} cy={[210, 176, 210, 174, 212, 268, 268][index]} r={key === "meatball" ? 48 : 44} fill={index % 2 ? "#E2A19A" : palette.meat2} />
          ))}
        </g>
      ) : null}

      {key === "sausage" && (
        <g transform="translate(150 162)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 76, 152].map((y, index) => (
            <path key={y} d="M82 78 C210 8 428 12 548 82 C590 108 590 166 548 192 C420 264 206 260 82 190 C34 162 34 106 82 78Z" transform={`translate(${index * 10} ${y}) rotate(${index % 2 ? 4 : -5} 310 130)`} fill={index % 2 ? palette.redDark : palette.red} />
          ))}
        </g>
      )}

      {key === "marinated" && (
        <g transform="translate(175 142)" filter={`url(#product-shadow-${safeType})`}>
          {[60, 170, 286, 404].map((cx, index) => (
            <path key={cx} d="M58 70 C96 16 210 30 242 96 C274 162 212 222 126 216 C48 210 14 126 58 70Z" transform={`translate(${cx - 80} ${[35, 0, 58, 28][index]}) rotate(${[-8, 7, -3, 9][index]})`} fill={`url(#product-meat-${safeType})`} />
          ))}
          <g fill="#C79545" opacity="0.58">
            <circle cx="164" cy="168" r="12" />
            <circle cx="374" cy="118" r="10" />
            <circle cx="488" cy="244" r="11" />
          </g>
        </g>
      )}

      {key === "tofu" && (
        <g transform="translate(190 132)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 136, 272].map((x, index) => (
            <g key={x} transform={`translate(${x} ${index % 2 ? 72 : 0})`}>
              <rect x="52" y="62" width="142" height="142" rx="28" fill="#FFF4BE" stroke="#E8BA5F" strokeWidth="10" />
              <circle cx="123" cy="132" r="38" fill="#F4C86A" opacity="0.72" />
            </g>
          ))}
        </g>
      )}

      {key === "naruto" && (
        <g transform="translate(176 136)" filter={`url(#product-shadow-${safeType})`}>
          {[0, 132, 264].map((x, index) => (
            <g key={x} transform={`translate(${x} ${index % 2 ? 50 : 0})`}>
              <ellipse cx="122" cy="134" rx="104" ry="80" fill="#FFFFFF" stroke="#F1C9C1" strokeWidth="10" />
              <path d="M82 132 C84 86 158 84 164 124 C170 166 96 170 94 132 C92 104 132 104 132 128" fill="none" stroke={palette.red} strokeWidth="18" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}

      {garnish}
    </svg>
  );
}

export default function ProductImage({
  type = "belly",
  label = "PORK",
  category = "",
  imageUrl = "",
  className = "",
}) {
  const resolvedImageUrl = imageUrl || getProductImageUrl(label, category);
  if (resolvedImageUrl) {
    return <img src={resolvedImageUrl} alt={label} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  return <MeatImage type={type} label={label} className={className} />;
}
