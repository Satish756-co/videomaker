// Usage: node scripts/split.mjs <story-folder-under-stories>
// stories/<x>/source.json  ->  public/<x>-p<N>/story.json  +  stories/<x>/image-prompts.md
// Optional: stories/<x>/voices.json (speaker -> voice/pitch/rate/name/color) and
// stories/<x>/dialogue-pN.json (one [[who, text], ...] array per scene) turn a part into dialogue.
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';

const x = process.argv[2];
const src = JSON.parse(readFileSync(`stories/${x}/source.json`, 'utf8'));
const readOpt = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
const voices = readOpt(`stories/${x}/voices.json`);
const expand = (s) => {
  let out = s;
  for (let i = 0; i < 3; i++) out = out.replace(/\[([A-Z0-9]+)\]/g, (m, k) => src.characters[k] ?? m);
  return out;
};
const pad = (n) => String(n).padStart(2, '0');
let md = `# Image prompts — ${src.title}\nUpload the character-sheet image as a reference in your image tool, then paste each prompt.\nSave images as public/${x}-pN/images/pNNN.png (e.g. p101.png = part 1, scene 01) (9:16 vertical).\n\n`;

for (const part of src.parts) {
  const dir = `public/${x}-p${part.n}`;
  mkdirSync(`${dir}/images`, {recursive: true});
  const scenes = [];
  if (part.recap) scenes.push({text: part.recap.text, card: {heading: 'ఇప్పటివరకు', lines: part.recap.lines}});
  md += `## Part ${part.n}\n`;
  const dlg = readOpt(`stories/${x}/dialogue-p${part.n}.json`);
  part.scenes.forEach(([text, prompt], i) => {
    const file = `images/p${part.n}${pad(i + 1)}.png`;
    const lines = dlg?.[i];
    scenes.push(lines ? {text: lines.map((l) => l[1]).join(' '), lines, image: file} : {text, image: file});
    md += `**p${part.n}${pad(i + 1)}.png** — ${expand(prompt)}. Style: ${src.style}.\n\n`;
  });
  const story = {
    title: src.title,
    subtitle: `భాగం ${part.n}`,
    format: 'reel',
    voice: src.voice,
    rate: part.rate ?? src.rate,
    align: 'whisper',
    chunk: 40,
    endCard: part.endCard,
    ...(voices ? {voices} : {}),
    scenes,
  };
  writeFileSync(`${dir}/story.json`, JSON.stringify(story, null, 1));
}
writeFileSync(`stories/${x}/image-prompts.md`, md);
console.log(`${src.parts.length} parts written`);
