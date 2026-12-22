import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { Data } from 'resedit';

export function generateIcons() {
  for (const suffix of ['', 'Beta']) {
    const base = 'app/resources/icons/appIcon' + suffix;
    const svg = fs.readFileSync(base + '.svg');
    const ico = new Data.IconFile();
    for (const size of [16, 24, 32, 48, 64, 128, 256]) {
      const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
      ico.icons.push({ planes: 1, data: new Data.RawIconItem(png, size, size, 32) });
      fs.writeFileSync(base + (size === 256 ? '' : '-' + size) + '.png', png);
    }
    fs.writeFileSync('app/icon' + suffix + '.ico', Buffer.from(ico.generate()));
  }
}
