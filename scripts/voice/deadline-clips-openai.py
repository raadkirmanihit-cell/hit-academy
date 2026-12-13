# Regenerates the Business Module 1 deadline clips with OpenAI's steerable voices (acted tone per behaviour).
# Needs: OPENAI_API_KEY (or a network secret on api.openai.com), ffmpeg, node, pip install soundfile numpy.
# Usage: python3 scripts/voice/deadline-clips-openai.py [style ...]
import os, sys, io, json, subprocess, urllib.request, numpy as np, soundfile as sf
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
  'assertive': 'Open and appreciative, a little firm about the date at first, then genuinely engaged and pleased.',
}
RILEY = {
  'aggressive': ('You are Riley, a team lead who is angry and fed up. Aggressive behaviour to the core: loud, hard, fast, '
                 'sharp consonants, punching key words, exasperated sighs, no warmth at all, interrupting energy, '
                 'every sentence sounds like a confrontation and an ultimatum. Sarcastic edge. American accent.'),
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

data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
  "import('file://" + ROOT + "/src/content/company/m1.js').then(m=>console.log(JSON.stringify(m.deadline)))"]))
for name in (sys.argv[1:] or data.keys()):
  d = data[name]; gr, ga = GAP[name]; out = []; SR = None
  for i, (who, text, *_) in enumerate(d['lines']):
    ins = RILEY[name] if who == 'Riley' else ALEX + ALEX_MOOD[name]
    a, SR = tts(text.replace('…', '...'), VOICE[who], ins)
    if i: out.append(np.zeros(int((gr if who == 'Riley' else ga)*SR), dtype='float32'))
    out.append(a)
  y = np.concatenate([np.zeros(int(.4*SR), dtype='float32')] + out + [np.zeros(int(.6*SR), dtype='float32')])
  tmp = f'/tmp/deadline-{name}.wav'; sf.write(tmp, y/np.abs(y).max()*0.89, SR)
  subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-18:TP=-1.5', '-ar', '48000', '-ac', '1',
    '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', ROOT + f'/public/audio/m1/deadline-{name}.mp4'], check=True)
  print(name, round(len(y)/SR, 1))
