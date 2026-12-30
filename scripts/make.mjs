// Usage: npm run make -- <story>   -> out/<story>.mp4
// Short stories render in one go. Long ones (> "chunk" scenes, default 40) render in resumable
// chunks (out/<story>/part-N.mp4), are joined with FFmpeg, and music is mixed in at the end.
import {spawnSync} from 'node:child_process';
import {mkdirSync, existsSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const name = process.argv[2];
if (!name || !existsSync(`public/${name}/story.json`)) {
  console.error('Usage: npm run make -- <story>   (needs public/<story>/story.json)');
  process.exit(1);
}
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, {stdio: 'inherit', shell: true});
  if (r.status) process.exit(r.status);
};
const q = (s) => `"${s}"`;
mkdirSync('out', {recursive: true});
run('python', ['scripts/prepare.py', name]);

const tl = JSON.parse(readFileSync(`public/${name}/timeline.json`, 'utf8'));
const size = tl.chunk || 40;
const render = (props, out) =>
  run('npx', ['remotion', 'render', 'src/index.ts', 'Story', out, `--props=${props}`, '--concurrency=4']);

if (tl.scenes.length <= size) {
  render(`public/${name}/timeline.json`, `out/${name}.mp4`);
  process.exit(0);
}

const dir = `out/${name}`;
mkdirSync(dir, {recursive: true});
const parts = [];
for (let k = 0, i = 0; i < tl.scenes.length; k++, i += size) {
  const scenes = tl.scenes.slice(i, i + size);
  const last = i + size >= tl.scenes.length;
  const props = {
    ...tl,
    scenes,
    totalSeconds: scenes.reduce((a, s) => a + s.duration, 0),
    music: null,
    showTitle: k === 0,
    endCard: last ? tl.endCard : null,
  };
  const json = JSON.stringify(props);
  const hash = createHash('md5').update(json).digest('hex');
  const pj = `${dir}/part-${k}.json`;
  const mp4 = `${dir}/part-${k}.mp4`;
  if (existsSync(mp4) && existsSync(pj) && readFileSync(pj, 'utf8') === hash) {
    console.log(`part ${k}: unchanged, skipping`);
  } else {
    writeFileSync(`${dir}/part-${k}.props.json`, json);
    render(`${dir}/part-${k}.props.json`, mp4);
    writeFileSync(pj, hash);
  }
  parts.push(`part-${k}.mp4`);
}
writeFileSync(`${dir}/list.txt`, parts.map((p) => `file '${p}'`).join('\n'));
const joined = tl.music ? `${dir}/joined.mp4` : `out/${name}.mp4`;
run('npx', ['remotion', 'ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', q(`${dir}/list.txt`), '-c', 'copy', q(joined)]);
if (tl.music) {
  const T = tl.totalSeconds;
  run('npx', [
    'remotion', 'ffmpeg', '-y', '-i', q(joined), '-stream_loop', '-1', '-i', q(`public/${tl.music}`),
    '-filter_complex',
    q(`[1:a]volume=0.14,afade=t=in:d=2,afade=t=out:st=${Math.max(0, T - 4)}:d=4[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]`),
    '-map', '0:v', '-map', q('[a]'), '-c:v', 'copy', '-c:a', 'aac', '-shortest', q(`out/${name}.mp4`),
  ]);
}
console.log(`done: out/${name}.mp4`);
