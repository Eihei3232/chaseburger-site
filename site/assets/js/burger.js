/* Burger sprite: one hidden <svg> of shared drawings that every page uses via <use href="#...">.
   Layers: d-bunTop, d-lettuce, d-cheese, d-patty, d-bunBottom; whole burger: c-body;
   faces: f-chase (the chaser), f-run (the one running away); mask: footBite. */
(function () {
  'use strict';
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const f = (n) => n.toFixed(1);

  let seeds = '';
  for (let count = 0, tries = 0; count < 17 && tries < 800; tries++) {
    const x = (rnd() * 2 - 1) * 150, y = 14 + rnd() * 70;
    if (y < 14 + 50 * Math.pow(x / 165, 2)) continue;
    seeds += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="6.5" ry="3.2" transform="rotate(${Math.round(rnd() * 80 - 40)} ${f(x)} ${f(y)})"/>`;
    count++;
  }

  let lettuce = 'M-198 4Q0 -8 198 4L208 12';
  for (let i = 0; i < 10; i++) {
    const x0 = 208 - 41.6 * i, x1 = 208 - 41.6 * (i + 1);
    lettuce += `Q${f((x0 + x1) / 2)} ${i % 2 ? 30 : 40} ${f(x1)} ${i === 9 ? 12 : 20}`;
  }
  lettuce += 'Z';

  let dots = '';
  for (let i = 0; i < 46; i++) {
    const x = (rnd() * 2 - 1) * 170, y = 16 + rnd() * 34;
    dots += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2 + rnd() * 4)}" ry="${f(1.5 + rnd() * 2)}" fill="${rnd() < 0.6 ? '#4f250e' : '#93512a'}"/>`;
  }

  const eyes = '<ellipse cx="44" cy="190" rx="25" ry="29" fill="#fff" stroke="#2b1609" stroke-width="5"/>' +
    '<ellipse cx="116" cy="190" rx="25" ry="29" fill="#fff" stroke="#2b1609" stroke-width="5"/>';

  const sprite = `
<defs>
  <linearGradient id="gBun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b866"/><stop offset=".55" stop-color="#e8913f"/><stop offset="1" stop-color="#c86a2b"/></linearGradient>
  <linearGradient id="gBun2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a24e"/><stop offset="1" stop-color="#c46526"/></linearGradient>
  <linearGradient id="gCheese" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb321"/><stop offset="1" stop-color="#f28a00"/></linearGradient>
  <clipPath id="cP"><rect x="-196" y="0" width="392" height="62" rx="30"/></clipPath>
  <g id="d-bunTop">
    <rect x="-174" y="108" width="348" height="16" rx="7" fill="#f6dcae"/>
    <path d="M-190 106C-196 38-112 0 0 0S196 38 190 106Q189 118 176 118H-176Q-189 118-190 106Z" fill="url(#gBun)"/>
    <path d="M-188 98C-120 112 120 112 188 98L189 108Q188 118 176 118H-176Q-188 118-189 108Z" fill="#b65a22" opacity=".5"/>
    <ellipse cx="-78" cy="34" rx="58" ry="13" transform="rotate(-14 -78 34)" fill="#fff" opacity=".28"/>
    <g fill="#fff3d6">${seeds}</g>
  </g>
  <g id="d-lettuce">
    <path d="${lettuce}" fill="#6dbb3f"/>
    <path d="M-190 13Q-95 21 0 13T190 13" fill="none" stroke="#4e9a2c" stroke-width="3" opacity=".6"/>
    <path d="M-196 4Q0 -7 196 4" fill="none" stroke="#a6dc74" stroke-width="3"/>
  </g>
  <g id="d-cheese">
    <path d="M-204 0H204L214 8 198 46 176 18H70Q66 44 57 44T46 18H-110Q-114 52-124 52T-136 18H-178L-200 44-214 8Z" fill="url(#gCheese)" stroke="#c96f00" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-200 4H200" stroke="#ffd36b" stroke-width="3"/>
  </g>
  <g id="d-patty">
    <rect x="-196" y="0" width="392" height="62" rx="30" fill="#6e3516"/>
    <rect x="-200" y="42" width="400" height="24" fill="#4a210b" clip-path="url(#cP)"/>
    <rect x="-170" y="5" width="340" height="9" rx="4.5" fill="#8f4a22"/>
    ${dots}
  </g>
  <g id="d-bunBottom">
    <path d="M-186 4Q-188 0-182 0H182Q188 0 186 4L180 36Q175 54 156 54H-156Q-175 54-180 36Z" fill="url(#gBun2)"/>
    <path d="M-178 40Q0 50 178 40L176 44Q170 54 156 54H-156Q-170 54-176 44Z" fill="#a9521c" opacity=".55"/>
    <rect x="-182" y="0" width="364" height="9" rx="4" fill="#f6dcae"/>
  </g>
  <g id="c-body"><use href="#d-bunBottom" y="320"/><use href="#d-patty" y="262"/><use href="#d-cheese" y="252"/><use href="#d-lettuce" y="232"/><use href="#d-bunTop" y="120"/></g>
  <g id="f-chase">${eyes}
    <circle cx="56" cy="194" r="12" fill="#2b1609"/><circle cx="128" cy="194" r="12" fill="#2b1609"/>
    <path d="M16 148 62 164M88 164 136 148" stroke="#2b1609" stroke-width="10" stroke-linecap="round"/>
  </g>
  <g id="f-run">${eyes}
    <circle cx="33" cy="192" r="12" fill="#2b1609"/><circle cx="105" cy="192" r="12" fill="#2b1609"/>
    <path d="M18 162 62 148M88 148 134 162" stroke="#2b1609" stroke-width="10" stroke-linecap="round"/>
    <path d="M166 124q16 22 0 30q-16-8 0-30z" fill="#8fd3ff" stroke="#2b1609" stroke-width="3"/>
  </g>
  <mask id="footBite" maskUnits="userSpaceOnUse" x="-500" y="0" width="1000" height="500">
    <rect x="-500" y="0" width="1000" height="500" fill="#fff"/>
    <g fill="#000"><circle cx="-300" cy="244" r="120"/><circle cx="-196" cy="184" r="14"/><circle cx="-184" cy="214" r="14"/><circle cx="-180" cy="244" r="14"/><circle cx="-184" cy="274" r="14"/><circle cx="-196" cy="304" r="14"/></g>
  </mask>
</defs>`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'sprite');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = sprite;
  document.body.insertBefore(svg, document.body.firstChild);
})();
