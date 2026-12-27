import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

async function generate() {
  const svgPath = path.resolve('public/favicon.svg');
  const svgBuffer = fs.readFileSync(svgPath);

  // 192x192 PWA & Favicon PNG
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.resolve('public/pwa-192x192.png'));
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.resolve('public/favicon-192.png'));
  console.log('Created public/pwa-192x192.png & public/favicon-192.png');

  // 512x512 PWA
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.resolve('public/pwa-512x512.png'));
  console.log('Created public/pwa-512x512.png');

  // 180x180 apple-touch-icon
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.resolve('public/apple-touch-icon.png'));
  console.log('Created public/apple-touch-icon.png');

  // 32x32 favicon.ico (multi-size PNG-in-ICO header)
  const png32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer();
  const icoHeader = Buffer.alloc(22);
  icoHeader.writeUInt16LE(0, 0); // reserved
  icoHeader.writeUInt16LE(1, 2); // ICO type
  icoHeader.writeUInt16LE(1, 4); // 1 image
  icoHeader.writeUInt8(32, 6);   // width
  icoHeader.writeUInt8(32, 7);   // height
  icoHeader.writeUInt8(0, 8);    // color palette
  icoHeader.writeUInt8(0, 9);    // reserved
  icoHeader.writeUInt16LE(1, 10); // color planes
  icoHeader.writeUInt16LE(32, 12); // bits per pixel
  icoHeader.writeUInt32LE(png32.length, 14); // image size
  icoHeader.writeUInt32LE(22, 18); // offset
  fs.writeFileSync(path.resolve('public/favicon.ico'), Buffer.concat([icoHeader, png32]));
  console.log('Created public/favicon.ico');

  // Maskable 512x512 with safe zone padding on Midnight Navy (#101827)
  const innerSize = Math.round(512 * 0.72);
  const innerIcon = await sharp(svgBuffer)
    .resize(innerSize, innerSize)
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 16, g: 24, b: 39, alpha: 1 } // #101827
    }
  })
    .composite([{ input: innerIcon, gravity: 'center' }])
    .png()
    .toFile(path.resolve('public/pwa-maskable-512x512.png'));
  console.log('Created public/pwa-maskable-512x512.png');

  // Open Graph / Twitter share card (1200x630 JPEG)
  const ogSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#101827"/>
      <stop offset="55%" stop-color="#182334"/>
      <stop offset="100%" stop-color="#0B1220"/>
    </linearGradient>
    <radialGradient id="glow" cx="78%" cy="32%" r="55%">
      <stop offset="0%" stop-color="#243B63" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#101827" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="goldGlow" cx="22%" cy="76%" r="40%">
      <stop offset="0%" stop-color="#E6B83F" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#101827" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect width="1200" height="630" fill="url(#goldGlow)"/>
  <rect x="44" y="44" width="1112" height="542" rx="28" fill="none" stroke="#243B63" stroke-width="2" stroke-opacity="0.8"/>

  <!-- Subtle architectural film frames on right -->
  <g opacity="0.22">
    <rect x="830" y="110" width="140" height="210" rx="12" fill="#222F42" stroke="#9AA6B5" stroke-width="1"/>
    <rect x="990" y="145" width="130" height="195" rx="12" fill="#222F42" stroke="#E6B83F" stroke-width="1.2"/>
    <rect x="855" y="340" width="135" height="200" rx="12" fill="#182334" stroke="#9AA6B5" stroke-width="1"/>
    <rect x="1010" y="360" width="115" height="170" rx="12" fill="#243B63" stroke="#9AA6B5" stroke-width="1"/>
  </g>

  <!-- Wordmark -->
  <g transform="translate(96, 210)">
    <text x="0" y="96" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="112" font-weight="900" letter-spacing="-4" fill="#FFFFFF">SP<tspan font-weight="500" fill="#D6DEE8" letter-spacing="-2">flix</tspan><tspan font-weight="800" fill="#E6B83F">+</tspan></text>
    <text x="4" y="158" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="34" font-weight="600" letter-spacing="0.4" fill="#FFFFFF">Every story has a place.</text>
    <text x="4" y="210" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="22" font-weight="400" fill="#9AA6B5">Discover movies, explore TV series, find trailers</text>
    <text x="4" y="242" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="22" font-weight="400" fill="#9AA6B5">and organise your favourite entertainment.</text>
    <rect x="4" y="278" width="64" height="4" rx="2" fill="#E6B83F"/>
    <text x="84" y="287" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="20" font-weight="600" letter-spacing="1.5" fill="#E6B83F">SPFLIX.XYZ</text>
  </g>
</svg>`;

  await sharp(Buffer.from(ogSvg))
    .jpeg({ quality: 92 })
    .toFile(path.resolve('public/og-image.jpg'));
  console.log('Created public/og-image.jpg');
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
