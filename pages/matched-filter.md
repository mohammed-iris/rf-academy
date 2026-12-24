## Finding a known pulse in noise

A radar knows exactly what it sent. A matched filter slides a copy of that pulse along the received signal, multiplies the two at each position and adds up the products. Where the copy lines up with an echo, every product adds in step and the total spikes. Elsewhere the products mostly cancel.

No linear filter gives a higher signal-to-noise ratio at the peak when the noise is white.

## Overlapping echoes

With a chirp, the width of the spike depends on bandwidth and not on pulse length. Two echoes can overlap for most of their duration and still give two separate spikes.

| Bandwidth | Range resolution, c / 2B |
|---|---|
| Plain 20 µs pulse | 3 km |
| 5 MHz chirp | 30 m |
| 150 MHz chirp | 1 m |

The gain in signal-to-noise ratio is pulse length times bandwidth. For 20 µs and 5 MHz that is 100, or 20 dB.

A linear chirp also leaves side lobes beside each spike, about 13 dB down when nothing is done to reduce them. A weak echo can hide under the side lobes of a strong one.

## Model

Complex samples, one every 1 / bandwidth, with every total calculated from them. The jets are still and equal, and side lobes are not weighted.
