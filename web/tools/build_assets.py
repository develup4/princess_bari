"""original/debug 의 원본 BMP, WAV로 web/assets 를 다시 만든다.

    python3 web/tools/build_assets.py

필요: Pillow, ffmpeg (BGM을 mp3로 바꿀 때만)
원작은 RGB(250, 16, 16)을 투명색으로 썼으므로(TransparentBlt) 캐릭터 그림은 그 색을 투명하게 바꿔 PNG로 저장한다.
"""
import os
import shutil
import subprocess
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'original', 'debug')
OUT = os.path.join(ROOT, 'web', 'assets')
KEY = (250, 16, 16)
OPAQUE = {'Map', 'HpGage', 'BariHpGage', 'MobHpGage'}

os.makedirs(OUT, exist_ok=True)
for name in sorted(os.listdir(SRC)):
    stem, ext = os.path.splitext(name)
    if ext.lower() != '.bmp':
        continue
    im = Image.open(os.path.join(SRC, name)).convert('RGB')
    if stem in OPAQUE:
        out = im
    else:
        out = im.convert('RGBA')
        px = out.load()
        for y in range(out.height):
            for x in range(out.width):
                if px[x, y][:3] == KEY:
                    px[x, y] = (0, 0, 0, 0)
    out.save(os.path.join(OUT, stem + '.png'), optimize=True)
    print(stem + '.png', out.size)

wav = os.path.join(SRC, 'BGM.wav')
if shutil.which('ffmpeg'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-b:a', '128k', os.path.join(OUT, 'bgm.mp3')], check=True)
    print('bgm.mp3')
else:
    print('ffmpeg가 없어 bgm.mp3 를 건너뜀')
