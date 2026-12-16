#!/usr/bin/env python3
"""Trim, level, loop and re-encode the game's recorded sound effects.

Usage: python3 tools/prep-sfx.py <folder with the original .opus / .mp3 files>

Writes assets/audio/sfx/<name>.opus (mono Opus, small) and
assets/audio/sfx/manifest.json (exact sample lengths, used for seamless loops).
The originals are matched by a fragment of their file name, so the upload
prefixes do not matter. Needs ffmpeg with libopus, and numpy.

Each clip is levelled to a target loudness of its active part so the in-game
gains in src/sounds.js mean the same thing for every clip.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 48000
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'audio' / 'sfx'

# name: (file name fragment, kind, start s, end s or None, target RMS dBFS, crossfade s, kbps[, fade in s, fade out s])
# kind 'shot' is trimmed to its sound with short fades; 'loop' gets an equal-power crossfade.
# kind 'steps' (0.6.2): start is a list of footfall times and end the slot length; each
# footfall is cut, levelled and faded into its own slot, and the slots are packed into
# one file, so the game plays slot i with start(at, i * slot, slot).
CLIPS = {
    'click': ('Button_click_on', 'shot', 0, None, -20, 0, 40),
    'press': ('Button_press_1', 'shot', 0, None, -20, 0, 40),
    'crack': ('Branch_wood_stress_cracking', 'shot', 0, None, -15, 0, 40),
    'door': ('Creaking_door_spooky', 'shot', 0, None, -19, 0, 40),
    'death': ('SoundBible_-_Death', 'shot', 0, None, -17, 0, 40),
    'driveby': ('Car_drive_by', 'shot', 1.0, 9.6, -19, 0, 40),
    # 0.6.1 melee: Pixabay clips (see CREDITS.md).
    'punch': ('punch-impact-hit', 'shot', 0, 0.7, -14, 0, 40),
    'flesh': ('flesh-impact', 'shot', 0, 0.45, -15, 0, 40),
    'stab': ('sword-stab-flesh', 'shot', 0.08, 0.6, -14, 0, 40),
    'slash': ('sword-stab-flesh', 'shot', 0.62, 1.05, -14, 0, 40),
    'thud': ('impact-thud', 'shot', 0.07, 0.7, -14, 0, 40),
    # deep-thud-punch holds eight separate thuds; three are cut as variants.
    'deep1': ('deep-thud-punch', 'shot', 1.82, 2.3, -14, 0, 40),
    'deep2': ('deep-thud-punch', 'shot', 3.32, 3.8, -14, 0, 40),
    'deep3': ('deep-thud-punch', 'shot', 6.67, 7.15, -14, 0, 40),
    'fall': ('heavy-body-fall', 'shot', 0.03, 1.6, -15, 0, 40, 0.004, 0.25),
    'gore': ('rips-apart', 'shot', 0.03, 1.9, -15, 0, 40, 0.005, 0.5),
    'bite': ('Vampire_bite', 'shot', 0, None, -15, 0, 40),
    'gun': ('Gun_shot', 'shot', 0, 2.7, -13, 0, 48),
    'groan': ('SoundBible_-_Groan', 'shot', 0, None, -18, 0, 40),
    'moan': ('Zombie_moan', 'shot', 0, None, -18, 0, 40),
    'keys': ('Keys_in_ignition', 'shot', 0, None, -18, 0, 40),
    'slurp': ('Slurping_2', 'shot', 0, None, -18, 0, 40),
    'scream': ('Screaming', 'shot', 0, None, -15, 0, 40),
    'alarm': ('Strange_alarm', 'shot', 0, 5.5, -18, 0, 40),
    # Glass from the bottle breaking, before the flames.
    'smash': ('Molotov_cocktail_bomb', 'shot', 0.6, 2.0, -15, 0, 40),
    # Two rolls of thunder inside the rain recording; long fades so the rain under them eases in and out.
    'thunder': ('Rain_02', 'shot', 8.2, 18.5, -14, 0, 40, 0.4, 1.5),
    'fire': ('Crackle', 'loop', 0, 3.9, -22, 0.6, 40),
    'crickets': ('SoundBible_-_Crickets', 'loop', 0, 7.0, -22, 0.8, 40),
    'drizzle': ('Light_rain_and_crickets', 'loop', 0, 14.4, -22, 1.5, 40),
    # The steady stretch after the thunder.
    'rain': ('Rain_02', 'loop', 25.5, 62.5, -22, 2.0, 32),
    'horde': ('Demon_zombie_ambiance', 'loop', 0.3, 8.95, -20, 1.2, 40),
    'dread': ('Creepy_background', 'loop', 0, 64.0, -22, 3.0, 32),
    'horror': ('horror-background-atmosphere', 'loop', 5.0, 58.0, -22, 3.0, 32),
    # 0.6.2 footsteps, footfall times found by onset peaks (Pixabay, see CREDITS.md).
    'stepwood': ('footsteps-in-a-hallway', 'steps', [0.70, 1.94, 3.12, 4.25, 5.40, 5.87, 7.69, 8.06], 0.42, -20, 0, 40),
    'stephard': ('concrete-footsteps-1', 'steps', [0.32, 1.07, 1.65, 2.69, 3.19, 4.14, 4.59, 6.09], 0.34, -20, 0, 40),
    'stepsoft': ('footsteps-on-the-nature-trail', 'steps', [0.10, 0.67, 1.18, 1.76, 2.31, 3.06, 4.18, 4.66, 5.71, 6.47], 0.4, -20, 0, 40),
    'steprun': ('footsteps-running-away', 'steps', [0.12, 0.40, 0.66, 0.92, 1.22, 1.50], 0.26, -19, 0, 40),
}


def steps(x, onsets, slot):
    """Each footfall from 15 ms before its onset, levelled and faded, in a slot of its own."""
    n = int(slot * RATE)
    out = []
    for t in onsets:
        a = max(0, int((t - 0.015) * RATE))
        y = x[a : a + n]
        y = np.pad(y, (0, n - len(y)))
        out.append(fades(level(y, -20), 0.003, slot * 0.35))
    return np.concatenate(out)


def decode(path):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def active(x, floor_db=-45):
    """Start and end samples of the part louder than floor_db below the peak (10 ms windows)."""
    w = RATE // 100
    n = len(x) // w
    rms = np.sqrt((x[: n * w].reshape(n, w) ** 2).mean(axis=1) + 1e-12)
    on = np.nonzero(20 * np.log10(rms / rms.max()) > floor_db)[0]
    return on[0] * w, min(len(x), (on[-1] + 1) * w)


def level(x, target_db):
    """Scale so the RMS of the active part hits target_db, then keep peaks under -1 dBFS."""
    a, b = active(x, -30)
    rms = np.sqrt((x[a:b] ** 2).mean() + 1e-12)
    x = x * 10 ** (target_db / 20) / rms
    peak = np.abs(x).max()
    return x * min(1, 10 ** (-1 / 20) / peak)


def fades(x, fin=0.004, fout=0.03):
    x = x.copy()
    i, o = int(fin * RATE), int(fout * RATE)
    x[:i] *= np.linspace(0, 1, i)
    x[-o:] *= np.linspace(1, 0, o)
    return x


def loop(x, xf):
    """Body of length len(x) - c whose start is the tail crossfaded into the head, equal power."""
    c = int(xf * RATE)
    t = np.linspace(0, np.pi / 2, c)
    body = x[: len(x) - c].copy()
    body[:c] = x[len(x) - c :] * np.cos(t) + x[:c] * np.sin(t)
    return body


def encode(x, path, kbps):
    pcm = np.clip(x, -1, 1).astype('<f4').tobytes()
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
         '-c:a', 'libopus', '-b:a', f'{kbps}k', '-application', 'audio', '-map_metadata', '-1', str(path)],
        input=pcm,
        check=True,
    )


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for name, (frag, kind, start, end, target, xf, kbps, *fade) in CLIPS.items():
        found = sorted(p for p in src.iterdir() if p.suffix in ('.opus', '.mp3') and frag in p.name)
        if not found:
            sys.exit(f'no file matching {frag!r} in {src}')
        x = decode(found[0])
        if kind == 'steps':
            x = steps(x, start, end) * 10 ** ((target + 20) / 20)
            encode(x, OUT / f'{name}.opus', kbps)
            manifest[name] = {'samples': len(x), 'rate': RATE, 'loop': False, 'slot': end, 'count': len(start),
                              'source': found[0].name.split('-', 1)[-1]}
            print(f'{name:9s} {len(start)} steps  {(OUT / f"{name}.opus").stat().st_size / 1024:6.1f} KB  <- {manifest[name]["source"]}')
            continue
        x = x[int(start * RATE) : int(end * RATE) if end else len(x)]
        if kind == 'shot':
            a, b = active(x)
            x = fades(level(x[max(0, a - RATE // 100) : b], target), *fade)
        else:
            x = loop(level(x, target), xf)
        encode(x, OUT / f'{name}.opus', kbps)
        manifest[name] = {'samples': len(x), 'rate': RATE, 'loop': kind == 'loop', 'source': found[0].name.split('-', 1)[-1]}
        print(f'{name:9s} {len(x) / RATE:6.2f}s  {(OUT / f"{name}.opus").stat().st_size / 1024:6.1f} KB  <- {manifest[name]["source"]}')
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()
