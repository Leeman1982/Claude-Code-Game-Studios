// The recorded clips, inlined into the single-file build. esbuild's binary
// loader (tools/build.mjs) turns each .opus import into a Uint8Array.
// Regenerate the files with tools/prep-sfx.py; credits in assets/audio/sfx/CREDITS.md.
import click from '../assets/audio/sfx/click.opus';
import press from '../assets/audio/sfx/press.opus';
import crack from '../assets/audio/sfx/crack.opus';
import smash from '../assets/audio/sfx/smash.opus';
import door from '../assets/audio/sfx/door.opus';
import death from '../assets/audio/sfx/death.opus';
import hit from '../assets/audio/sfx/hit.opus';
import bite from '../assets/audio/sfx/bite.opus';
import gun from '../assets/audio/sfx/gun.opus';
import keys from '../assets/audio/sfx/keys.opus';
import slurp from '../assets/audio/sfx/slurp.opus';
import scream from '../assets/audio/sfx/scream.opus';
import groan from '../assets/audio/sfx/groan.opus';
import moan from '../assets/audio/sfx/moan.opus';
import alarm from '../assets/audio/sfx/alarm.opus';
import thunder from '../assets/audio/sfx/thunder.opus';
import driveby from '../assets/audio/sfx/driveby.opus';
import fire from '../assets/audio/sfx/fire.opus';
import crickets from '../assets/audio/sfx/crickets.opus';
import drizzle from '../assets/audio/sfx/drizzle.opus';
import rain from '../assets/audio/sfx/rain.opus';
import horde from '../assets/audio/sfx/horde.opus';
import dread from '../assets/audio/sfx/dread.opus';
import manifest from '../assets/audio/sfx/manifest.json';

/** Encoded bytes of each clip. */
export const CLIP_BYTES = { click, press, crack, smash, door, death, hit, bite, gun, keys, slurp, scream, groan, moan, alarm, thunder, driveby, fire, crickets, drizzle, rain, horde, dread };
/** Exact length and loop flag of each clip, from tools/prep-sfx.py. */
export const CLIP_INFO = manifest;
