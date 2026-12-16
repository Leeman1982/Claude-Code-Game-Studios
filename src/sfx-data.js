// The recorded clips, inlined into the single-file build. esbuild's binary
// loader (tools/build.mjs) turns each .opus import into a Uint8Array.
// Regenerate the files with tools/prep-sfx.py; credits in assets/audio/sfx/CREDITS.md.
import click from '../assets/audio/sfx/click.opus';
import press from '../assets/audio/sfx/press.opus';
import crack from '../assets/audio/sfx/crack.opus';
import smash from '../assets/audio/sfx/smash.opus';
import door from '../assets/audio/sfx/door.opus';
import death from '../assets/audio/sfx/death.opus';
import punch from '../assets/audio/sfx/punch.opus';
import flesh from '../assets/audio/sfx/flesh.opus';
import stab from '../assets/audio/sfx/stab.opus';
import slash from '../assets/audio/sfx/slash.opus';
import thud from '../assets/audio/sfx/thud.opus';
import deep1 from '../assets/audio/sfx/deep1.opus';
import deep2 from '../assets/audio/sfx/deep2.opus';
import deep3 from '../assets/audio/sfx/deep3.opus';
import fall from '../assets/audio/sfx/fall.opus';
import stepwood from '../assets/audio/sfx/stepwood.opus';
import stephard from '../assets/audio/sfx/stephard.opus';
import stepsoft from '../assets/audio/sfx/stepsoft.opus';
import steprun from '../assets/audio/sfx/steprun.opus';
import gore from '../assets/audio/sfx/gore.opus';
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
import horror from '../assets/audio/sfx/horror.opus';
import manifest from '../assets/audio/sfx/manifest.json';

/** Encoded bytes of each clip. */
export const CLIP_BYTES = { click, press, crack, smash, door, death, punch, flesh, stab, slash, thud, deep1, deep2, deep3, fall, gore, stepwood, stephard, stepsoft, steprun, bite, gun, keys, slurp, scream, groan, moan, alarm, thunder, driveby, fire, crickets, drizzle, rain, horde, dread, horror };
/** Exact length and loop flag of each clip, from tools/prep-sfx.py. */
export const CLIP_INFO = manifest;
