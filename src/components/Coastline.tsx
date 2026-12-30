import { SVGOverlay } from 'react-leaflet';

// Schematic, hand-drawn overview. The local grid is in thousandths of a
// degree east of 55° E and south of 25.4° N. Street detail is an opt-in layer.
const coast = 'M-300 600L16 408L37 398L47 383L37 374L42 368L56 377L62 369L54 362L57 357L68 360L92 344L104 344L125 326L136 307L156 299L158 295L180 277L183 269L195 259L195 252L205 249L214 235L221 222L235 208L240 191L249 186L252 174L246 166L252 160L260 163L273 148L266 141L267 132L282 137L293 126L305 118L311 101L319 99L322 91L347 69L382 24L430 -200H800V700H-300Z';
const arterial = 'M-20 457L98 354L141 326L159 307L209 276L228 248L238 231L261 209L270 189L291 166Q305 153 318 152L331 142L350 117L385 81L478 -40 M18 459L117 376L182 338L227 308Q255 290 269 266L305 214L347 193L414 102L490 37 M139 306L165 319L191 361L218 392L284 470 M177 279L190 299L222 317L253 342L331 388 M230 217L251 234L287 250L365 275L500 303L726 372 M259 154L279 175L307 205L361 243L457 280L530 329 M290 147L336 162L372 166L437 190L547 209 M315 120L342 142L375 128L471 53 M106 421L244 359L305 307L376 284L415 248L454 207L527 81';
const side = 'M100 311L155 369L174 407M120 301L183 375L195 422M136 290L226 380M163 276L254 364M185 249L214 288L236 299L308 334M193 239L260 296L317 318M209 223L246 262L275 276L325 289M219 217L254 251L282 263L348 274M238 180L258 187L324 253M247 163L295 201L338 228L410 262M266 144L327 182L370 198L457 251M282 125L322 137L379 174L505 215M107 357L196 276L220 230L261 166L309 107M77 350L180 268L249 160M83 382L155 347L225 296L275 224L322 180L363 103L406 82M89 407L217 333L283 280L330 197L364 153M69 445L247 330L284 301L331 239L430 112M123 446L229 384L324 323L356 280L393 205L458 123M222 418L295 373L390 316L478 188';
const creek = 'M285 128C282 145 307 139 321 152S335 162 335 177Q335 188 328 193L316 210L306 212C304 227 287 231 275 223L253 217L254 210L225 192';
function Palm({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} fill="none" stroke="var(--sand)" strokeLinecap="round">
      <path strokeWidth="3" d="M0 31V-19 M-11 19A22 22 0 1 1 11 19" />
      {[-1, 1].map(sign => <g key={sign} transform={`scale(${sign},1)`} strokeWidth="1.8">
        <path d="M0 11Q9 9 10 15M0 8Q11 5 14 11M0 5Q12 0 17 7M0 2Q12 -4 18 2M0 -1Q10 -9 18 -3M0 -4Q9 -14 16 -8M0 -8Q9 -17 13 -13M0 -11Q5 -19 8 -16"/>
      </g>)}
    </g>
  );
}

export default function Coastline() {
  return (
    <SVGOverlay bounds={[[24.7, 54.7], [25.6, 55.8]]} attributes={{
      viewBox: '-300 -200 1100 900', preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'coast',
    }}>
      <defs>
        <pattern id="blocks" width="11" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(39)">
          <path d="M0 0H11V18H0Z M0 6H11 M0 12H11 M5 0V6M5 12V18" stroke="var(--street)" strokeWidth=".64" fill="none" />
        </pattern>
        <clipPath id="mainland"><path d={coast} /></clipPath>
      </defs>
      <rect x="-300" y="-200" width="1100" height="900" fill="var(--sea)" />
      <path d={coast} fill="var(--sand)" stroke="var(--shore)" strokeWidth="6" strokeLinejoin="round" />
      <g clipPath="url(#mainland)">
        <path fill="url(#blocks)" d="M-80 357L134 478L143 409L243 381L323 311L361 326L412 297L393 271L458 244L501 97L460 -45L231 86Z" />
        <path fill="var(--park)" d="M163 329Q165 334 171 335L187 344L194 336L179 325L168 309L159 313ZM222 300L232 282L253 290L271 307L252 323ZM274 154L287 160L294 172L285 182L272 173ZM329 162L325 180L306 171L307 158ZM359 330l15 2 9 11-18 13-10-12zM260 253L274 230L249 213L238 224ZM178 363L198 339L216 353L199 367Z"/>
        <path d="M304 214Q317 215 327 205T336 184L326 180L313 194Z" fill="var(--park)" />
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={side} stroke="var(--street)" strokeWidth="1.7" />
          <path d={arterial} stroke="var(--casing)" strokeWidth="3.4" />
          <path d={arterial} stroke="var(--highway)" strokeWidth="2.1" />
          <path d={creek} stroke="var(--sea)" strokeWidth="3.2" />
          <path d="M280 130Q295 140 308 141T333 162L333 180L317 201" stroke="var(--sea)" strokeWidth="4" />
          <path d="M135 310Q153 307 124 335L111 337M146 329L152 323M150 332L157 325" stroke="var(--sea)" strokeWidth="2.1" />
          <path d="M337 131L388 160M344 122L396 150" stroke="var(--casing)" strokeWidth="4" />
        </g>
      </g>
      <Palm x={130} y={286} angle={-40}/>
      <path d="M295 119L286 114L291 105L312 93L308 109Z M315 95L303 92L311 81L324 86Z M235 186L223 186L218 193L222 196L231 194Z M239 181L245 167L232 167L225 180Z M90 336L87 332L94 326L103 330L102 336Z" fill="var(--sand)" />
      <g fill="var(--sand)" opacity=".83">
        {Array.from({ length: 57 }, (_, n) => {
          const r = Math.sqrt(n);
          return <ellipse key={n} cx={166 + 5 * r * Math.cos(n * 2.4)} cy={185 + 4 * r * Math.sin(n * 2.4)}
            rx={1.6 + n % 3 * .55} ry={1.4 + n % 5 * .3} />;
        })}
      </g>
      <g fill="var(--geo-label)" fontFamily="Georgia,serif" fontStyle="italic">
        <text x="102" y="156" fontSize="9" transform="rotate(-35 102 156)" letterSpacing="1.2">Arabian Gulf</text>
      </g>
      <g fontSize="6" fill="var(--geo-label)" fontFamily="system-ui" fontWeight="600" letterSpacing=".55">
        <text x="356" y="137" transform="rotate(26 356 137)">DXB</text>
        <text x="309" y="262" transform="rotate(15 309 262)">E66</text>
        <text x="72" y="390" transform="rotate(-42 72 390)">E11</text>
      </g>
    </SVGOverlay>
  );
}
