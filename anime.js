(function (root) {
  'use strict';

  let sceneCount = 0;

  function courier() {
    const id = `banana-courier-${++sceneCount}`;
    return `
      <defs>
        <image id="${id}-art" href="assets/brand/courier.webp" width="800" height="800"/>
        <clipPath id="${id}-rider">
          <path d="M160 725V674H213V586H244V503H185V404L246 351V302H278V275H351V80H725V725Z"/>
        </clipPath>
        <clipPath id="${id}-trail-top">
          <path d="M215 246H342V278H215ZM190 279H277V303H190ZM112 315H236V350H112ZM157 351H199V365H157Z"/>
        </clipPath>
        <clipPath id="${id}-trail-bottom">
          <path d="M72 505H207V537H72ZM153 529H242V549H153ZM166 550H234V570H166ZM133 625H209V646H133ZM112 642H181V659H112Z"/>
        </clipPath>
      </defs>
      <rect width="800" height="800" fill="#f9edca"/>
      <g class="anime-courier__trail anime-courier__trail--top">
        <use href="#${id}-art" clip-path="url(#${id}-trail-top)"/>
      </g>
      <g class="anime-courier__trail anime-courier__trail--bottom">
        <use href="#${id}-art" clip-path="url(#${id}-trail-bottom)"/>
      </g>
      <g class="anime-courier__rider">
        <use href="#${id}-art" clip-path="url(#${id}-rider)"/>
        <g class="anime-scene__blink">
          <path fill="#e49764" d="M451 224C451 213 466 210 478 217Q484 222 484 232Q469 237 456 233Q451 231 451 224ZM504 226C506 217 514 215 522 216Q531 220 530 231Q523 239 511 237Q505 234 504 226Z"/>
          <path fill="none" stroke="#6a2911" stroke-width="2.2" stroke-linecap="round" d="M455 224Q467 232 480 225M507 227Q517 234 527 225"/>
        </g>
        <ellipse class="anime-courier__headlight" cx="560" cy="519" rx="29" ry="23" fill="#fff8c9"/>
      </g>`;
  }

  function customer() {
    return `
      <rect width="480" height="480" fill="#fbecc6"/>
      <g class="anime-customer__portrait">
        <image href="assets/brand/customer.webp" width="480" height="480"/>
        <g class="anime-scene__blink">
          <path fill="#f6a471" d="M196 148Q204 137 215 141Q221 143 224 149Q222 157 211 157Q200 157 196 148ZM242 146Q245 136 257 137Q265 137 272 140Q267 152 257 155Q247 156 242 146Z"/>
          <path fill="none" stroke="#703416" stroke-width="1.6" stroke-linecap="round" d="M200 147Q210 154 220 149M245 147Q255 151 268 142"/>
        </g>
        <g class="anime-customer__notification" fill="none" stroke="#f58b00" stroke-width="3.6" stroke-linecap="round">
          <path d="M257 261l5-8m1 16 9-4m-8 12h8"/>
        </g>
      </g>`;
  }

  function render(character, variant) {
    const side = { courier: 800, customer: 480 }[character];
    if (!Number.isInteger(side)) return '';
    const illustration = character === 'courier' ? courier() : customer();
    const compact = variant === 'compact' ? ' anime-scene--compact' : '';
    return `<svg class="anime-scene anime-scene--${character}${compact}" viewBox="0 0 ${side} ${side}" width="${side}" height="${side}" aria-hidden="true" focusable="false">${illustration}</svg>`;
  }

  root.BananaAnime = Object.freeze({ render });
})(globalThis);
