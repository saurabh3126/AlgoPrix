// Reusable, dependency-free AlgoPrix hero illustration.
export function mountRobotHero(target) {
 if (!target) return;
 target.setAttribute('viewBox','35 15 455 330');
 target.setAttribute('aria-label','AlgoPrix robot with glowing headphones learning at a laptop, surrounded by learning icons');
 target.innerHTML = `<defs>
<radialGradient id="hr-aura"><stop stop-color="#13eacb" stop-opacity=".32"/><stop offset="1" stop-color="#13eacb" stop-opacity="0"/></radialGradient>
<linearGradient id="hr-shell" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset=".24" stop-color="#e4f3ff"/><stop offset=".48" stop-color="#92b6d2"/><stop offset=".7" stop-color="#48647e"/><stop offset="1" stop-color="#142b42"/></linearGradient>
<linearGradient id="hr-edge"><stop stop-color="#183349"/><stop offset=".4" stop-color="#7fa9c7"/><stop offset=".55" stop-color="#dafaff"/><stop offset="1" stop-color="#24516b"/></linearGradient>
<radialGradient id="hr-glass" cx=".35" cy=".1" r=".95"><stop stop-color="#294858"/><stop offset=".45" stop-color="#081d2b"/><stop offset="1" stop-color="#01070f"/></radialGradient>
<linearGradient id="hr-laptop" x2=".8" y2="1"><stop stop-color="#42637a"/><stop offset=".08" stop-color="#1c3448"/><stop offset=".8" stop-color="#07141f"/><stop offset="1" stop-color="#294c5e"/></linearGradient>
<linearGradient id="hr-shine" x2=".4" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="hr-glow"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="hr-shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="6" dy="12" stdDeviation="9" flood-color="#000b16" flood-opacity=".7"/></filter>
</defs>
<g fill="#062d35" fill-opacity=".6" stroke="#28c7b5" stroke-opacity=".5">
<rect x="77" y="107" width="80" height="67" rx="9" transform="rotate(-9 117 140)"/>
<rect x="383" y="69" width="57" height="48" rx="8" transform="rotate(-8 412 93)"/>
<rect x="394" y="149" width="77" height="73" rx="9" transform="rotate(-6 432 185)"/>
<rect x="398" y="263" width="48" height="36" rx="8"/>
</g>
<g fill="none" stroke="#32e9cf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<path d="m103 127-10 12 10 9m28-25 11 10-10 12m-12-24-7 26"/>
<path d="m395 85 19-9 19 8-19 9Zm6 7v9l13 5 13-7v-9m8-5v14"/>
<path d="m407 183 12-11 13 4 22-23"/>
<path d="m409 277 13-6 14 6-14 7Zm4 7v7l9 3 9-4v-7"/>
</g><g fill="#21ddc3"><path d="M408 191h8v20h-8zm13-8h8v28h-8zm13-2h8v30h-8zm13-14h8v44h-8z"/></g>
<path d="M155 197C42 218 50 263 192 282M358 223C500 235 490 295 333 310" fill="none" stroke="#28ffda" stroke-width="7" opacity=".35" filter="url(#hr-glow)"/>
<path d="M155 197C42 218 50 263 192 282M358 223C500 235 490 295 333 310" fill="none" stroke="#8bffe9" stroke-width="1.8" opacity=".85"/>
<ellipse cx="285" cy="208" rx="208" ry="150" fill="url(#hr-aura)"/>
<ellipse cx="281" cy="326" rx="157" ry="19" fill="#020b12" opacity=".7"/>
<ellipse cx="275" cy="310" rx="178" ry="30" fill="none" stroke="#19bda9" opacity=".35"/>
<path d="M117 292C25 232 174 179 344 203S477 283 391 303" fill="none" stroke="#45ffe1" stroke-width="2" opacity=".45"/>
<g class="hero-robot-body" filter="url(#hr-shadow)">
<path d="M254 204C227 211 224 245 229 270Q230 299 265 305L329 300Q353 282 354 251C355 218 330 202 306 201Z" fill="url(#hr-shell)" stroke="#739eb8"/>
<ellipse cx="286" cy="211" rx="34" ry="13" fill="#0a2334"/><path d="M268 192v18q20 13 37-2v-20" fill="url(#hr-edge)"/>
<path d="M220 225Q190 220 186 252L202 282 222 275 216 253" fill="url(#hr-shell)" stroke="#5d879e" stroke-width="2"/>
<path d="M337 219C362 216 378 239 378 259C379 282 362 295 342 291L310 281 315 260 349 268Q358 268 355 257L342 242Z" fill="url(#hr-shell)" stroke="#7299b4" stroke-width="2"/>
<ellipse cx="365" cy="251" rx="12" ry="15" fill="url(#hr-edge)"/><ellipse cx="365" cy="251" rx="7" ry="9" fill="#153e50"/>
<path d="M235 252Q276 237 324 251L327 287 237 289Z" fill="#213e52"/><path d="M269 259l11-20 12 20m-18-6h13" fill="none" stroke="#35efca" stroke-width="3"/>
<g transform="rotate(-7 285 140)">
<ellipse cx="211" cy="145" rx="15" ry="30" fill="url(#hr-edge)"/><ellipse cx="209" cy="145" rx="7" ry="21" fill="#1ddbcf"/>
<path d="M215 111C218 81 247 67 285 68C329 66 355 83 359 116L357 155C354 186 331 202 285 204C241 205 217 190 213 165Q208 137 215 111Z" fill="url(#hr-shell)" stroke="#9acbdc" stroke-width="2"/>
<path d="M224 119C227 101 247 92 277 92C308 91 329 99 332 118L330 150C327 173 307 181 275 182C243 183 224 174 222 155Q219 136 224 119Z" fill="url(#hr-glass)" stroke="#35556b" stroke-width="4"/>
<path d="M239 112Q278 95 324 109L305 120Q265 114 238 137Z" fill="url(#hr-shine)" opacity=".6"/>
<g fill="none" stroke="#53ffef" stroke-width="9" stroke-linecap="round"><path d="M249 145q10-22 21 0m29 0q10-22 21 0" filter="url(#hr-glow)"/><path d="M249 145q10-22 21 0m29 0q10-22 21 0" stroke-width="6"/></g>
<path d="M277 160q10 8 19-1" fill="none" stroke="#35d6d5" stroke-width="2.5" stroke-linecap="round"/>
<ellipse cx="354" cy="138" rx="22" ry="37" fill="url(#hr-edge)"/><ellipse cx="358" cy="138" rx="14" ry="27" fill="#0b4055" stroke="#5afff0" stroke-width="3"/><ellipse cx="360" cy="138" rx="6" ry="15" fill="#36d5da"/>
<path d="M214 120Q211 52 281 49Q346 46 359 109" fill="none" stroke="#132a3c" stroke-width="13"/><path d="M215 105Q225 51 281 51Q333 47 351 87" fill="none" stroke="#b9edfa" stroke-width="3"/>
<rect x="261" y="40" width="43" height="17" rx="8" fill="url(#hr-edge)" transform="rotate(-5 281 49)"/>
<path d="M229 95Q247 72 283 74" fill="none" stroke="#fff" stroke-width="3" opacity=".65"/>
</g>
<path d="M321 264Q307 252 294 260L284 273Q283 279 289 280L302 271 291 286Q289 292 296 293L310 280Q305 295 314 294L329 283Z" fill="url(#hr-shell)" stroke="#9abed0" stroke-width="1.5"/>
</g>
<g filter="url(#hr-shadow)">
<path d="M157 309 288 300 341 313 178 325 125 319Z" fill="url(#hr-edge)" stroke="#6494a8"/>
<path d="M125 319 178 325 341 313 339 318 178 330 126 324Z" fill="#0a2231" stroke="#3e6174"/>
<path d="M181 316 287 308 310 313 204 321Z" fill="#102939"/><path d="m208 316 74-5" stroke="#6a92a2" opacity=".5"/>
<path d="M135 232Q132 224 141 223L269 214Q278 213 280 223L296 298Q298 305 289 306L164 315Q156 316 154 308Z" fill="url(#hr-laptop)" stroke="#86b9c9" stroke-width="1.8"/>
<path d="M142 228 270 219" stroke="#c9f9ff" opacity=".45"/>
<path d="M198 282l12-26 19 24m-25-7 19 4" fill="none" stroke="#32ebcb" stroke-width="3.5" stroke-linejoin="round"/>
</g>`;
}
