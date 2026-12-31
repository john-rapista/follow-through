"""Makes the alarm sound and the icon files the iPhone app needs. Runs on GitHub's Mac."""
import json, math, os, struct, subprocess
os.makedirs('made/Assets.xcassets/AppIcon.appiconset', exist_ok=True)
os.makedirs('made/Assets.xcassets/Navy.colorset', exist_ok=True)
R = 44100; x = [0.0] * int(3.6 * R); n = int(.1 * R)
for c in range(6):
    for b in range(2):
        a = round((c * .62 + b * .14) * R)
        for i in range(n):
            w = 2 * math.pi * 2000 * i / R
            x[a + i] = min(1, i / (.002 * R), (n - i) / (.004 * R)) * (math.sin(w) + math.sin(3 * w) / 3 + math.sin(5 * w) / 5)
d = b''.join(struct.pack('<h', round(max(-1, min(1, v)) * 32000)) for v in x)
open('made/alarm.wav', 'wb').write(b'RIFF' + struct.pack('<I', 36 + len(d)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, R, R * 2, 2, 16) + b'data' + struct.pack('<I', len(d)) + d)
info = {'info': {'author': 'xcode', 'version': 1}}
json.dump(info, open('made/Assets.xcassets/Contents.json', 'w'))
subprocess.run(['sips', '-z', '1024', '1024', '../icon-512.png', '--out', 'made/Assets.xcassets/AppIcon.appiconset/icon.png'], check=True)
json.dump({'images': [{'filename': 'icon.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}], **info}, open('made/Assets.xcassets/AppIcon.appiconset/Contents.json', 'w'))
json.dump({'colors': [{'idiom': 'universal', 'color': {'color-space': 'srgb', 'components': {'red': '0.043', 'green': '0.122', 'blue': '0.267', 'alpha': '1.000'}}}], **info}, open('made/Assets.xcassets/Navy.colorset/Contents.json', 'w'))

# the app's own typeface, for the widgets
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
for n, w in (('Medium', 560), ('Bold', 750)):
    f = TTFont('../text.woff2'); f.flavor = None
    f = instantiateVariableFont(f, {'wght': w})
    for r in list(f['name'].names): f['name'].removeNames(nameID=r.nameID)
    for i, v in ((1, 'Janus ' + n), (2, 'Regular'), (4, 'Janus ' + n), (6, 'Janus-' + n)): f['name'].setName(v, i, 3, 1, 0x409); f['name'].setName(v, i, 1, 0, 0)
    f['OS/2'].usWeightClass = 400; f['OS/2'].fsSelection = 0x40; f['head'].macStyle = 0
    f.save('made/Janus-' + n + '.ttf')
