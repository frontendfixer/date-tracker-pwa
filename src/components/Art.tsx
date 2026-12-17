// A small set of botanical motifs shared by the welcome and tracking screens.
export function Branch({ transform }: { transform: string }) {
  return (
    <g transform={transform} fill="currentColor">
      <path d="M0 0Q-60-43-41-129" stroke="currentColor" fill="none" strokeWidth="1.7" />
      <path d="M-42-120Q-62-145-37-169Q-27-140-42-120M-44-90Q-36-122-11-130Q-14-103-44-90M-35-49Q-29-83-3-88Q-12-57-35-49" />
      <path
        opacity=".75"
        d="M-45-98Q-73-105-79-144Q-50-131-45-98M-40-68Q-72-71-87-106Q-49-98-40-68M-22-28Q-59-26-76-58Q-36-56-22-28M-13-15Q-13-45 10-54Q7-28-13-15"
      />
    </g>
  )
}

export function Star({ x, y, r = 1 }: { x: number; y: number; r?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r})`}
      fill="currentColor"
      d="M0-10C1-3 3-1 8 0C3 1 1 3 0 10C-1 3-3 1-8 0C-3-1-1-3 0-10"
    />
  )
}

export function WelcomeArt() {
  return (
    <svg className="art" viewBox="0 0 390 258" aria-hidden="true">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#f5c79e" />
          <stop offset="1" stopColor="#fce5c9" />
        </linearGradient>
        <linearGradient id="dress" x2=".9" y2=".45">
          <stop stopColor="#934250" />
          <stop offset="1" stopColor="#d57a77" />
        </linearGradient>
        <clipPath id="horizon">
          <ellipse cx="195" cy="130" rx="165" ry="122" />
        </clipPath>
        <filter id="paper">
          <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" stitchTiles="stitch" />
        </filter>
      </defs>
      <circle cx="195" cy="134" r="112" fill="url(#sun)" />
      <circle
        cx="195"
        cy="134"
        r="121"
        fill="none"
        stroke="#d6a063"
        strokeOpacity=".6"
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      <g color="#c69550">
        <Star x={72} y={68} />
        <Star x={302} y={41} r={1.2} />
        <Star x={322} y={60} r={0.55} />
        <Star x={111} y={24} r={0.55} />
      </g>
      <g clipPath="url(#horizon)">
        <path d="M38 210Q96 134 178 175T349 158V254H38" fill="#d8b197" />
        <path d="M18 213Q110 235 217 176T365 178V254H18" fill="#b0b89c" />
        <Branch transform="translate(139 246) rotate(-14) scale(.88)" />
        <Branch transform="translate(248 251) rotate(13) scale(-.96 .96)" />
        <path fill="#452e35" d="M180 54C129 61 151 117 117 136C84 156 126 203 176 175L202 68Z" />
        <circle cx="174" cy="51" r="24" fill="#452e35" />
        <path
          fill="#cb7a55"
          d="M178 78L172 108L153 123L210 139L196 106L199 97Q221 109 221 87L228 86L222 72L219 57L197 49Z"
        />
        <path fill="#452e35" d="M224 67C217 16 149 42 167 94Q192 89 201 62Q215 72 224 67" />
        <path
          stroke="#452e35"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          d="M210 76Q213 81 217 79"
        />
        <circle cx="189" cy="83" r="3" fill="#ffd89e" />
        <path fill="#994732" opacity=".5" d="M199 97L191 91L197 104Z" />
        <path
          fill="url(#dress)"
          d="M171 108Q198 131 199 111Q231 130 224 155C271 171 263 214 251 224L267 265H113Q125 209 146 182Q121 126 171 108"
        />
        <path
          stroke="#f5af94"
          strokeWidth="1.4"
          fill="none"
          opacity=".65"
          d="M145 183Q179 154 224 155M136 214Q159 183 188 179M142 249Q153 225 174 206"
        />
        <path fill="#af6047" d="M198 137Q222 148 242 146L253 154Q249 159 240 154L208 158Z" />
        <path
          fill="#d98a63"
          d="M151 149C137 201 153 225 201 228L224 223Q238 215 230 213L216 216Q219 208 213 211L202 217Q157 206 171 154Z"
        />
        <path fill="#b3555f" d="M143 155Q140 107 166 120Q187 128 174 162Z" />
        <g fill="#ffe3b7">
          <circle cx="162" cy="54" r="4" />
          <circle cx="169" cy="57" r="4" />
          <circle cx="161" cy="62" r="4" />
          <circle cx="155" cy="58" r="4" />
        </g>
        <g color="#526f63">
          <Branch transform="translate(143 265) rotate(-39) scale(.78)" />
          <Branch transform="translate(234 264) rotate(39) scale(-.8 .8)" />
        </g>
        <circle
          cx="195"
          cy="134"
          r="112"
          filter="url(#paper)"
          opacity=".14"
          style={{ mixBlendMode: 'multiply' }}
        />
      </g>
      <g color="#fff9df">
        <Star x={129} y={95} r={0.65} />
        <Star x={266} y={87} />
        <Star x={251} y={118} r={0.6} />
      </g>
    </svg>
  )
}
