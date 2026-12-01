"""Render the landing film offline with Chrome, Pillow, playwright and imageio-ffmpeg.
Run python tools/ras-film/render.py [--preview DIRECTORY] from any directory.
Use RAS_FILM_BROWSER to select another Chromium executable.
"""
import argparse
import base64
import functools
import io
import math
import os
import shutil
import subprocess
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import imageio_ffmpeg
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FPS = 24
PAGE = """<meta charset=utf-8><script type=importmap>
{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}
</script><script type=module>
import {frame,shots,width,height} from '/tools/ras-film/scene.mjs';
const canvas=document.createElement('canvas');
canvas.width=width; canvas.height=height;
const ctx=canvas.getContext('2d', {alpha:false});
ctx.scale(width/1280,height/720);
window.still=([index,p,t,caption])=>{
  ctx.drawImage(frame(index,p,t),0,0,1280,720);
  if(caption){
    const shade=ctx.createLinearGradient(0,0,0,225);
    shade.addColorStop(0,'rgba(6,22,25,.94)'); shade.addColorStop(.63,'rgba(6,22,25,.76)');
    shade.addColorStop(1,'rgba(6,22,25,0)'); ctx.fillStyle=shade; ctx.fillRect(0,0,1280,225);
    ctx.fillStyle='#83d9c4'; ctx.fillRect(48,24,34,4);
    ctx.fillStyle='white'; ctx.font='600 45px "Segoe UI", sans-serif';
    ctx.fillText(shots[index].title,48,82);
    ctx.fillStyle='#e2efec'; ctx.font='26px "Segoe UI", sans-serif';
    let line='', y=126;
    for (const word of shots[index].body.split(' ')){
      const next=line?line+' '+word:word;
      if(ctx.measureText(next).width>1100){ctx.fillText(line,48,y);y+=34;line=word;}else line=next;
    }
    ctx.fillText(line,48,y);
  }
  return canvas.toDataURL('image/jpeg',.94).split(',')[1];
};
window.chapters=shots.map(({length,title,body})=>({length,title,body}));
</script>"""


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def encode(target, preview=False):
    return subprocess.Popen([
        imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error",
        "-y", "-f", "image2pipe", "-framerate", str(FPS), "-vcodec", "mjpeg",
        "-i", "pipe:0", "-an", *(["-vf", "scale=960:540"] if preview else []),
        "-c:v", "libx264", "-preset", "medium",
        "-crf", "23" if preview else "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(target),
    ], stdin=subprocess.PIPE)


def finish(process):
    process.stdin.close()
    if process.wait():
        raise RuntimeError("Video encoding failed")


def write_captions(target, chapters):
    def timestamp(seconds):
        minutes, seconds = divmod(seconds, 60)
        return f"00:{minutes:02d}:{seconds:02d}.000"

    cues = ["WEBVTT", ""]
    start = 0
    for chapter in chapters:
        end = start + chapter["length"]
        cues.extend([f"{timestamp(start)} --> {timestamp(end)}", chapter["title"], chapter["body"], ""])
        start = end
    target.write_text("\n".join(cues), encoding="utf-8")


def render(preview):
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(LocalFiles, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as automation, tempfile.TemporaryDirectory() as work:
            browser = automation.chromium.launch(channel="chrome", executable_path=os.getenv("RAS_FILM_BROWSER"),
                                                 args=["--enable-webgl", "--disable-background-timer-throttling"])
            page = browser.new_page()
            page.on("pageerror", lambda error: print(error, flush=True))
            page.route("**/film-render", lambda route: route.fulfill(content_type="text/html", body=PAGE))
            page.goto(f"http://127.0.0.1:{server.server_port}/film-render")
            page.wait_for_function("window.chapters !== undefined")
            chapters = page.evaluate("window.chapters")
            lengths = [chapter["length"] for chapter in chapters]

            def capture(index, progress, time, caption):
                return base64.b64decode(page.evaluate("args => window.still(args)", [index, progress, time, caption]))

            if preview:
                preview.mkdir(parents=True, exist_ok=True)
                for index in range(len(lengths)):
                    jpg = capture(index, .5, sum(lengths[:index]) + 2, True)
                    (preview / f"shot-{index+1}.jpg").write_bytes(jpg)
                return

            output = ROOT / "public/videos"
            output.mkdir(exist_ok=True)
            temp = Path(work)
            film = encode(temp / "ras-intro.mp4")
            teaser = encode(temp / "ras-preview.mp4", preview=True)
            try:
                for index, seconds in enumerate(lengths):
                    print(f"Shot {index+1}/{len(lengths)}", flush=True)
                    for n in range(seconds * FPS):
                        progress = n / (seconds * FPS - 1)
                        time = sum(lengths[:index]) + n / FPS
                        if index == 0:
                            # A cosine orbit makes the hero loop join smoothly.
                            loop = .5 - .5 * math.cos(n / (seconds * FPS) * 2 * math.pi)
                            plain = capture(0, loop, time, False)
                            teaser.stdin.write(plain)
                            if n == 0:
                                Image.open(io.BytesIO(plain)).save(temp / "ras-intro.jpg", quality=91, optimize=True)
                        film.stdin.write(capture(index, progress, time, True))
                finish(film)
                finish(teaser)
            finally:
                for process in [film, teaser]:
                    if process.poll() is None:
                        process.kill()
                        process.wait()
            write_captions(output / "ras-intro.vi.vtt", chapters)
            for name in ["ras-intro.mp4", "ras-preview.mp4", "ras-intro.jpg"]:
                shutil.copyfile(temp / name, output / name)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", type=Path)
    render(parser.parse_args().preview)
