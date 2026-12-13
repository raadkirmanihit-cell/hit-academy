# Regenerates the Business Module 1 deadline clips (pip install kokoro-onnx soundfile; needs ffmpeg + node).
# Usage: python3 scripts/voice/deadline-clips.py /path/to/kokoro-model-folder
import os, sys, numpy as np, soundfile as sf, subprocess

from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MD = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tts"  # folder with kokoro-v1.0.onnx + voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx releases)
TMP = "/tmp"
k = Kokoro(os.path.join(MD, 'kokoro-v1.0.onnx'), os.path.join(MD, 'voices-v1.0.bin'))
# parse deadline lines out of m1.js via node
import json
data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
  "import('file://" + ROOT + "/src/content/company/m1.js').then(m=>console.log(JSON.stringify(m.deadline)))"]))
VOICE = {'Alex': 'am_michael', 'Riley': 'af_heart'}
# per style: (Riley speed, Alex speed, gap before Riley, gap before Alex)
STYLE = {'aggressive': (1.12, 1.02, .35, .55), 'passive': (0.92, 1.0, .9, .5),
         'manipulative': (0.96, 0.98, .6, .6), 'assertive': (1.0, 1.0, .55, .55)}
SR = 24000
for name, d in data.items():
  rs, as_, gr, ga = STYLE[name]
  out = [np.zeros(int(.4*SR))]
  for i, (who, text, *_) in enumerate(d['lines']):
    t = text.replace('…', '...')
    a, sr = k.create(t, voice=VOICE[who], speed=rs if who == 'Riley' else as_, lang='en-us')
    idx = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, idx[0]-int(.03*sr)):idx[-1]+int(.08*sr)]
    if i: out.append(np.zeros(int((gr if who == 'Riley' else ga)*SR)))
    out.append(a)
  out.append(np.zeros(int(.6*SR)))
  y = np.concatenate(out); y = y/np.abs(y).max()*0.89
  sf.write(f'/tmp/{name}.wav', y, SR)
  subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/{name}.wav','-af','loudnorm=I=-18:TP=-1.5','-ar','48000','-ac','1','-c:a','aac','-b:a','96k','-movflags','+faststart',
    ROOT + f'/public/audio/m1/deadline-{name}.mp4'], check=True)
  print(name, round(len(y)/SR,1))

