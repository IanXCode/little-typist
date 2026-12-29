"""Record every phrase the game says into assets/voice and write js/audio.js.

English uses Kokoro (the same free local voice as claude-voice).
Indonesian uses a free Microsoft neural voice through the edge-tts tool, because Kokoro
has no Indonesian voice. Only the game's own words are sent; nothing about the players.

Run from the project folder (needs uv, ffmpeg and a claude-voice checkout for the Kokoro model):
    ~/Developer/claude-voice/.venv/bin/python tools/make_voice.py
Clips that already exist are kept, so after adding words it only records the new ones.
"""
import hashlib, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "voice")
KOKORO = os.environ.get("CLAUDE_VOICE_DIR", os.path.expanduser("~/Developer/claude-voice"))
EN_VOICE, EN_SPEED = "af_heart", 0.9
ID_VOICE, ID_RATE = "id-ID-GadisNeural", "-10%"

phrases = json.loads(subprocess.check_output(
    ["node", "-e", "console.log(JSON.stringify(require('./js/data.js').spokenList()))"], cwd=ROOT))
for p in phrases:
    p["file"] = p["lang"] + "-" + hashlib.md5((p["lang"] + "|" + p["text"]).encode()).hexdigest()[:10] + ".mp3"
os.makedirs(OUT, exist_ok=True)
todo = [p for p in phrases if not os.path.exists(os.path.join(OUT, p["file"]))]
print(len(phrases), "phrases,", len(todo), "to record")

def to_mp3(src, dst):
    # trim silence at both ends so letters are spoken right away, then encode small
    trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", trim, "-ac", "1", "-b:a", "48k", dst], check=True)

en = [p for p in todo if p["lang"] == "en"]
if en:
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(KOKORO, "models/kokoro-v1.0.int8.onnx"), os.path.join(KOKORO, "models/voices-v1.0.bin"))
    for p in en:
        # a full stop helps single letters and short words come out as a clear, finished sound
        text = p["text"] if p["text"][-1] in ".!?" else p["text"] + "."
        samples, rate = k.create(text, voice=EN_VOICE, speed=EN_SPEED, lang="en-us")
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            sf.write(f.name, samples, rate)
            to_mp3(f.name, os.path.join(OUT, p["file"]))

def record_id(p):
    with tempfile.NamedTemporaryFile(suffix=".mp3") as f:
        subprocess.run(["uvx", "-q", "edge-tts", "--voice", ID_VOICE, "--rate=" + ID_RATE, "--text", p["text"], "--write-media", f.name],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        to_mp3(f.name, os.path.join(OUT, p["file"]))

with ThreadPoolExecutor(4) as ex:
    list(ex.map(record_id, [p for p in todo if p["lang"] == "id"]))

keep = {p["file"] for p in phrases}
for f in os.listdir(OUT):
    if f.endswith(".mp3") and f not in keep:
        os.remove(os.path.join(OUT, f))
with open(os.path.join(ROOT, "js", "audio.js"), "w") as f:
    f.write("/* Made by tools/make_voice.py. Do not edit by hand. */\nconst AUDIO = "
            + json.dumps({p["lang"] + "|" + p["text"]: p["file"] for p in phrases}, ensure_ascii=False, indent=0) + ";\n")
print("done:", len(keep), "clips")
