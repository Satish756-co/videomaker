"""Turn public/<story>/story.json into public/<story>/timeline.json (voices + timings).
Usage: python scripts/prepare.py <story>
A scene is {"text": ...} (narrator only) or {"lines": [[who, text], ...]} (dialogue: one voice per
speaker from story["voices"]; "N" = narrator). Audio and word timings are cached per line."""
import asyncio, hashlib, json, re, subprocess, sys, wave
from pathlib import Path

import edge_tts
from mutagen.mp3 import MP3

GAP = 0.45       # pause after each scene
LINE_GAP = 0.3   # pause between speakers inside a scene
ROOT = Path(__file__).resolve().parent.parent
FFMPEG = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe"
root = ROOT / "public" / sys.argv[1]
story = json.loads((root / "story.json").read_text(encoding="utf-8"))
default_voice = {
    "voice": story.get("voice", "te-IN-ShrutiNeural"),  # te-IN-MohanNeural = male
    "rate": story.get("rate", "-5%"),
    "pitch": story.get("pitch", "+0Hz"),
}
voices = story.get("voices", {})
(root / "audio").mkdir(exist_ok=True)


def word_timings(text, dur):
    words = text.split()
    if not words:
        return []
    weights = [len(w) + (6 if re.search(r"[.,!?।]$", w) else 0) for w in words]
    total, t, out = sum(weights), 0.12, []
    span = max(0.1, dur - 0.2)
    for w, wt in zip(words, weights):
        d = span * wt / total
        out.append({"t": w, "s": round(t, 3), "e": round(t + d, 3)})
        t += d
    return out


def load_audio(mp3):
    """16 kHz mono float array via Remotion's bundled ffmpeg (faster-whisper's own decoder breaks on Python 3.14)."""
    import numpy as np
    wav = Path(mp3).with_suffix(".tmp.wav")
    subprocess.run([str(FFMPEG), "-v", "error", "-y", "-i", str(mp3), "-ac", "1", "-ar", "16000", str(wav)], check=True)
    with wave.open(str(wav)) as w:
        raw = w.readframes(w.getnframes())
    wav.unlink()
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


_whisper = None


def envelope(mp3, fps=30):
    """Loudness per video frame (0..1), used to move cartoon mouths."""
    import numpy as np
    a = load_audio(mp3)
    hop = 16000 // fps
    n = len(a) // hop
    rms = np.sqrt(np.mean(a[: n * hop].reshape(n, hop) ** 2, axis=1)) if n else np.zeros(0)
    peak = float(np.percentile(rms, 95)) if n else 1.0
    return [round(min(1.0, float(v) / (peak or 1)), 2) for v in rms]


def whisper_timings(text, mp3, dur):
    """Whisper hears the audio; its word times are mapped onto the script words by character position
    (Whisper's spelling may differ from the script, so only its clock is used)."""
    global _whisper
    if _whisper is None:
        from faster_whisper import WhisperModel
        _whisper = WhisperModel(story.get("whisper", "base"), device="cpu", compute_type="int8")
    segs, _ = _whisper.transcribe(load_audio(mp3), language=story.get("lang", "te"), word_timestamps=True)
    rec = [(len(w.word.strip()), w.start, w.end) for s in segs for w in s.words if w.word.strip()]
    words = text.split()
    if not rec or not words:
        return word_timings(text, dur)
    tot = sum(r[0] for r in rec)
    xs, ts, acc = [0.0], [rec[0][1]], 0
    for n, s, e in rec:
        acc += n
        xs.append(acc / tot)
        ts.append(e)

    def at(x):
        for i in range(1, len(xs)):
            if x <= xs[i]:
                f = (x - xs[i - 1]) / ((xs[i] - xs[i - 1]) or 1)
                return ts[i - 1] + f * (ts[i] - ts[i - 1])
        return ts[-1]

    sw = sum(len(w) for w in words)
    out, c = [], 0
    for w in words:
        out.append({"t": w, "s": round(at(c / sw), 3), "e": round(at((c + len(w)) / sw), 3)})
        c += len(w)
    return out


async def main():
    scenes, total = [], 0.0
    for i, sc in enumerate(story["scenes"]):
        lines = sc.get("lines") or [["N", sc["text"]]]
        t, words, audios = 0.0, [], []
        for j, (who, text) in enumerate(lines):
            v = {**default_voice, **(voices.get(who) or voices.get("N") or {})}
            mp3 = root / "audio" / f"{i:02d}-{j}.mp3"
            tag = mp3.with_suffix(".hash")
            wj = mp3.with_suffix(".words.json")
            h = hashlib.md5(f"{v['voice']}|{v['rate']}|{v['pitch']}|{text}".encode("utf-8")).hexdigest()
            if not (mp3.exists() and tag.exists() and tag.read_text() == h):
                await edge_tts.Communicate(text, v["voice"], rate=v["rate"], pitch=v["pitch"]).save(str(mp3))
                tag.write_text(h)
                wj.unlink(missing_ok=True)
            dur = MP3(str(mp3)).info.length
            if story.get("align") == "whisper":
                if wj.exists():
                    ws = json.loads(wj.read_text(encoding="utf-8"))
                else:
                    ws = whisper_timings(text, mp3, dur)
                    wj.write_text(json.dumps(ws, ensure_ascii=False), encoding="utf-8")
            else:
                ws = word_timings(text, dur)
            extra = {} if who == "N" else {"c": v.get("color", "#ffd24a"), "n": v.get("name", who)}
            for w in ws:
                words.append({**w, "s": round(w["s"] + t, 3), "e": round(w["e"] + t, 3), **extra})
            ej = mp3.with_suffix(".env.json")
            if ej.exists() and ej.stat().st_mtime >= mp3.stat().st_mtime:
                env = json.loads(ej.read_text())
            else:
                env = envelope(mp3)
                ej.write_text(json.dumps(env))
            audios.append({"src": f"audio/{mp3.name}", "at": round(t, 3), "who": who, "env": env})
            t += dur + LINE_GAP
        dur = t - LINE_GAP + GAP
        scenes.append({
            "text": " ".join(l[1] for l in lines),
            "image": sc.get("image"),
            "video": sc.get("video"),
            "card": sc.get("card"),
            "motion": sc.get("motion"),
            "audios": audios,
            "duration": round(dur, 3),
            "words": words,
        })
        total += dur
    out = {
        "chunk": story.get("chunk", 40),
        "name": sys.argv[1],
        "title": story["title"],
        "subtitle": story.get("subtitle"),
        "format": story.get("format", "reel"),
        "music": story.get("music"),
        "endCard": story.get("endCard"),
        "accent": story.get("accent"),
        "bg": story.get("bg"),
        "totalSeconds": round(total, 3),
        "scenes": scenes,
    }
    (root / "timeline.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(scenes)} scenes, {total:.1f}s")


asyncio.run(main())
