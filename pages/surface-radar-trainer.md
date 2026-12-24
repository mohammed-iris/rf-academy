## What a surface radar has to separate

A surface search radar turns its antenna and paints echoes on a plan position indicator (PPI): own position in the centre, range outward, bearing around. Small targets compete with receiver noise, with echoes from waves (sea clutter) and with rain.

- **Band.** X-band, near 9.4 GHz, gives a narrow beam from a small antenna. S-band, near 3 GHz, suffers much less from rain.
- **Pulse length.** A long pulse carries more energy and sees farther. A short pulse separates close targets and collects less clutter.
- **PRF.** At 1,000 pulses a second the longest unambiguous range is 150 km. A higher rate gives more hits on each target and a shorter unambiguous range.
- **Height.** With the usual 4/3-Earth allowance, an antenna 20 m up sees a target 5 m high out to about 28 km, whatever the power.

## CFAR and tracking

A constant false alarm rate (CFAR) detector compares each cell with its neighbours, so the threshold rises in clutter and falls in clear water. Detections become plots. Here a track is confirmed after three hits and dropped after five misses.

## Model

Simplified and for training only: radar equation, fluctuating targets, sea clutter by sea state and grazing angle, and rain attenuation. The figures are generic and do not describe any specific radar.
