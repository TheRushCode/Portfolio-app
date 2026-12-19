import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const groups = ['android/app/src/main/res', 'ios/App/App/Assets.xcassets'];
const icon = new URL('./icon.svg', import.meta.url);
for (const base of groups) {
  const entries = await readdir(base, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (
      !entry.isFile() ||
      !/^(ic_launcher(?:_round|_foreground)?|AppIcon-.*|splash(?:-.*)?)\.png$/i.test(entry.name)
    )
      continue;
    const path = entry.parentPath + '/' + entry.name;
    const { width, height } = await sharp(path).metadata();
    const splash = entry.name.startsWith('splash');
    const size = splash ? Math.round(Math.min(width, height) * 0.55) : Math.min(width, height);
    const source = await sharp(fileURLToPath(icon)).resize(size, size).png().toBuffer();
    await sharp({
      create: { width, height, channels: 3, background: '#080b14' },
    })
      .composite([{ input: source, gravity: 'centre' }])
      .png()
      .toFile(path);
  }
}
