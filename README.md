# videomaker — animated story reels / full videos

New video = a folder `public/<name>/` with `story.json` + `images/` (+ optional music mp3), then:

    npm run make -- <name>      # -> out/<name>.mp4  (voice + timings + render)
    npm run studio              # live preview in browser (needs timeline.json from a make run)

## story.json
    {
      "title": "...", "subtitle": "Part 1",
      "format": "reel" | "wide",            // 1080x1920 or 1920x1080
      "voice": "te-IN-ShrutiNeural",        // te-IN-MohanNeural, en-IN-NeerjaNeural, hi-IN-SwaraNeural ...
      "rate": "-5%", "pitch": "+0Hz",
      "music": "<name>/music.mp3",          // optional, plays at low volume with fade in/out
      "endCard": "Part 2 ➜",                // optional last 2.5 s
      "accent": "#ffd24a", "bg": ["#1b1340","#5b2a86"],
      "scenes": [ {"text": "narration", "image": "images/01.png", "motion": "in|out|left|right|up"} ]
    }
Scene length = voice length + 0.45 s. Scenes without an image show the gradient (good for testing).
Audio is cached per scene; only changed text is re-voiced.

## Consistent characters
Keep `public/<name>/characters.md` (look of each character, fixed wording) and paste it at the start of every image prompt.

## Upgrades (2026-12-29)
- Scene fields: `"video": "clips/03.mp4"` (short AI clip, muted, loops under narration; Ken Burns is skipped) and
  `"card": {"heading": "Recap", "lines": ["..", ".."]}` (animated text card for chapter titles / recaps; no captions).
- `"align": "whisper"` (+ optional `"whisper": "small"`, `"lang": "te"`): caption timing from faster-whisper on CPU.
  Whisper only supplies the clock; the script's own spelling is shown. Cached per scene in audio/NN.words.json.
- Long episodes: more than `"chunk"` scenes (default 40) renders in resumable parts (out/<name>/part-N.mp4, unchanged parts are skipped),
  joined with Remotion's bundled FFmpeg; `music` is mixed in at the end (loop, fade in/out). Title card only on part 0, end card only on the last.
- Python 3.14 note: faster-whisper's own decoder is broken here, so prepare.py decodes audio through the bundled ffmpeg.
