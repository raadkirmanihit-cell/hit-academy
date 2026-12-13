# Regenerates the Business Module 1 deadline clips with OpenAI's steerable voices (acted tone per behaviour).
# Needs: OPENAI_API_KEY (or a network secret on api.openai.com), ffmpeg, node, pip install soundfile numpy.
# Usage: python3 scripts/voice/deadline-clips-openai.py [style ...]
import os, re, sys, io, json, difflib, subprocess, urllib.request, numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL = os.environ.get('TTS_MODEL', 'gpt-4o-mini-tts')
VOICE = {'Alex': 'cedar', 'Riley': 'marin'}
ALEX = ('You are Alex, a busy but decent manager in their forties, talking to a colleague in a normal office meeting. '
        'Sound like a real person, not an announcer: relaxed, conversational, natural rhythm, small breaths, '
        'slight variation in pace. American accent. ')
ALEX_MOOD = {
  'aggressive': 'You start matter-of-fact, then get visibly irritated and cool as Riley pushes, a bit clipped and defensive by the end.',
  'passive': 'Friendly and upbeat, a little rushed, relieved that Riley says yes.',
  'manipulative': 'Warm at first, then puzzled and slightly uneasy, the last lines hesitant and thoughtful.',
  'assertive': 'Neutral and matter-of-fact at first, a little firm about the date, then genuinely engaged and pleased.',
}
RILEY = {
  'aggressive': ('You are Riley, a team lead who is fed up, sassy and openly hostile. Aggressive behaviour to the core: '
                 'sharp, loud and fast, biting sarcasm and attitude, scoffing and eye-roll energy, contemptuous little '
                 'laughs, hitting key words hard, clipped dismissive endings, talking down to Alex as if the request is '
                 'absurd. Every line lands as a jab or an ultimatum, zero warmth. Not shouting non-stop: cutting and '
                 'confrontational. American accent.'),
  'passive': ('You are Riley, a team lead who avoids conflict at all costs. Passive behaviour to the core: quiet, soft, '
              'small voice, hesitant, apologetic, trailing off at the ends of sentences, little nervous laughs, '
              'pauses and filler breaths before speaking, voice rising as if asking permission, eager to please, '
              'backing down instantly. American accent.'),
  'manipulative': ('You are Riley, a team lead being manipulative. Manipulative behaviour to the core: sugary, over-sweet, '
                   'theatrical and syrupy, with a passive-aggressive edge; long martyr-like sighs, fake modesty, '
                   'dripping with guilt-tripping, slow drawn-out words on the complaints, a knowing, insinuating tone on '
                   'the hints, a faint smile in the voice that never feels sincere. American accent.'),
  'assertive': ('You are Riley, a confident, assertive team lead. Assertive behaviour to the core: calm, warm, steady, '
                'clear and unhurried; friendly but firm, grounded mid-low pitch, falling intonation at the ends of '
                'statements (no uptalk), purposeful short pauses before key numbers, sounds like a capable professional '
                'solving a problem together. American accent.'),
}
GAP = {'aggressive': (.25, .45), 'passive': (1.0, .5), 'manipulative': (.7, .6), 'assertive': (.55, .55)}  # before Riley, before Alex
KEY = os.environ.get('OPENAI_API_KEY', '')

def tts(text, voice, instructions):
  req = urllib.request.Request('https://api.openai.com/v1/audio/speech', method='POST',
    data=json.dumps({'model': MODEL, 'voice': voice, 'input': text, 'instructions': instructions, 'response_format': 'wav'}).encode(),
    headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + KEY} if KEY else {})})
  with urllib.request.urlopen(req, timeout=120) as r:
    a, sr = sf.read(io.BytesIO(r.read()), dtype='float32')
  idx = np.where(np.abs(a) > 0.01)[0]
  return a[max(0, idx[0]-int(.03*sr)):idx[-1]+int(.12*sr)], sr

def f0(a, sr):
  # median pitch of the voiced frames, to catch a take where the voice drifts to the wrong speaker
  n = int(.04*sr); ps = []
  for i in range(0, len(a)-n, n//2):
    fr = a[i:i+n]
    if np.sqrt(np.mean(fr**2)) < 0.03: continue
    c = np.correlate(fr, fr, 'full')[n-1:]; lo, hi = sr//450, sr//65
    k = np.argmax(c[lo:hi]) + lo
    if c[k] > 0.45*c[0]: ps.append(sr/k)
  return (float(np.median(ps)), float(np.mean(np.array(ps) < 145)), float(np.mean(np.array(ps) > 210))) if ps else (0, 1, 1)

def heard(a, sr):
  # transcribe a take, to catch dropped or added words
  buf = io.BytesIO(); sf.write(buf, a, sr, format='WAV'); b = 'x' + os.urandom(8).hex()
  body = (f'--{b}\r\nContent-Disposition: form-data; name="model"\r\n\r\ngpt-4o-transcribe\r\n'
          f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="t.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + buf.getvalue() + f'\r\n--{b}--\r\n'.encode()
  req = urllib.request.Request('https://api.openai.com/v1/audio/transcriptions', data=body, method='POST',
    headers={'Content-Type': 'multipart/form-data; boundary=' + b, **({'Authorization': 'Bearer ' + KEY} if KEY else {})})
  with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)['text']

def words(t): return re.sub(r"[^a-z' ]", ' ', t.lower().replace('’', "'").replace('-', ' ')).split()

def take(text, who, ins):
  # Riley is a female voice, Alex a male one: re-take a line whose pitch says the voice slipped
  for _ in range(5):
    a, sr = tts(text, VOICE[who], ins); p, low, high = f0(a, sr); print('  ', who, round(p), round(low, 2), round(high, 2), text[:30])
    w = difflib.SequenceMatcher(None, words(text), words(heard(a, sr))).ratio()
    print('     words', round(w, 3))
    if w < .97: continue
    if (who == 'Riley' and p >= 160 and low < .25) or (who == 'Alex' and 0 < p < 165 and high < .25): return a, sr
    print('  re-take', who, round(p), text[:40])
  raise SystemExit('voice or words kept slipping: ' + text[:40])

data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
  "import('file://" + ROOT + "/src/content/company/m1.js').then(m=>console.log(JSON.stringify(m.deadline)))"]))
for name in (sys.argv[1:] or data.keys()):
  d = data[name]; gr, ga = GAP[name]; out = []; SR = None
  for i, (who, text, *_) in enumerate(d['lines']):
    ins = RILEY[name] if who == 'Riley' else ALEX + ALEX_MOOD[name]
    a, SR = take(text.replace('…', '...'), who, ins)
    if i: out.append(np.zeros(int((gr if who == 'Riley' else ga)*SR), dtype='float32'))
    out.append(a)
  y = np.concatenate([np.zeros(int(.4*SR), dtype='float32')] + out + [np.zeros(int(.6*SR), dtype='float32')])
  tmp = f'/tmp/deadline-{name}.wav'; sf.write(tmp, y/np.abs(y).max()*0.89, SR)
  subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-18:TP=-1.5', '-ar', '48000', '-ac', '1',
    '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', ROOT + f'/public/audio/m1/deadline-{name}.mp4'], check=True)
  print(name, round(len(y)/SR, 1))
