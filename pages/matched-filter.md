## One pulse, out and back

A radar on the coast sends a pulse at 10 GHz. The transmitter is on for 20 µs, and by the time it stops, the front of the pulse is already 6 km away. The radar goes quiet and listens.

Two jets are flying 60 km out, one 10 m behind the other. The pulse washes over both, and a tiny part of it turns back. The first echo reaches the antenna 400 µs after the pulse left. The second follows 67 ns later.

Each echo lasts 20 µs, so the two lie almost exactly on top of each other. They are also weaker than the receiver's own noise. On the raw signal there is no sign of two jets, or of one.

A much shorter pulse would keep the echoes apart, but it would carry 3,000 times less energy and the jets would be out of reach. So the radar marks the long pulse instead. Its frequency climbs steadily from 10.000 to 10.150 GHz, a chirp, and every moment of the pulse carries its own frequency.

The receiver kept a copy of what it sent. It slides that copy along the received signal, multiplies the two at each position and adds up the products. Almost everywhere the products cancel. Where the copy lines up with an echo, all 20 µs add in step and the total spikes. It spikes once for the first jet and again, 67 ns later, for the second.

That is the matched filter. The radar listens until 1,000 µs have passed since the pulse left, then sends the next one.

## Notes

- **Pulse repetition interval (PRI):** the time from the start of one pulse to the start of the next, equal to pulse width plus listening time.
- **Pulse repetition frequency (PRF):** pulses per second, 1 / PRI.
- **Duty cycle:** the share of each interval spent transmitting, pulse width / PRI.
- **Range resolution:** the smallest gap in range at which two targets still give two spikes. With a chirp it depends on bandwidth and not on pulse length.
- **Blind range:** the receiver is blocked while the radar transmits, and compression does not change that. Many radars cover the zone with a separate short pulse.
- **Unambiguous range:** the longest range whose echo returns before the next pulse. Detection range is a separate limit: echo power falls with the fourth power of range, so at twice the distance 1/16 of it is left.
- **Side lobes:** a linear chirp leaves smaller peaks beside each spike, about 13 dB down when nothing is done to reduce them. A weak echo can hide under those of a strong one.
- **Noise:** when it is white, no linear filter gives a higher signal-to-noise ratio at the peak.

## Calculations

The same radar and jets, with c = 300,000 km/s:

1. **Echo delay:** 2 × 60 km / c = 400 µs.
2. **Gap between echoes:** 2 × 10 m / c = 67 ns, 0.3% of the pulse width.
3. **Cycle:** 20 µs + 980 µs = 1,000 µs, so the PRF is 1 kHz and the duty cycle 20 / 1,000 = 2%.
4. **Compressed width:** 1 / 150 MHz = 6.7 ns. The spikes are 67 ns apart, ten times their own width.
5. **Compression ratio:** 20 µs × 150 MHz = 3,000. This is also the gain in signal-to-noise ratio, 34.8 dB: an echo 10 dB below the noise ends up about 25 dB above it.
6. **Range resolution:** c / (2 × 150 MHz) = 1 m. A 5 MHz chirp gives 30 m, and a plain 20 µs pulse 3 km, so either would show these jets as one.

## Radar parameters

The example column is the radar above, with a typical solid-state peak power of 200 W.

| Parameter | Relation | Example |
|---|---|---|
| Centre frequency, f | (start + stop) / 2 | 10.075 GHz |
| Wavelength, λ | c / f | 2.98 cm |
| Pulse width, T | chosen | 20 µs |
| Listening time | PRI − T | 980 µs |
| PRI | T + listening time | 1,000 µs |
| PRF | 1 / PRI | 1 kHz |
| Duty cycle | T / PRI | 2% |
| Average power | peak power × duty cycle | 4 W |
| Bandwidth, B | stop − start | 150 MHz |
| Chirp rate | B / T | 7.5 MHz per µs |
| Compressed pulse width | 1 / B | 6.7 ns |
| Compression ratio | B × T | 3,000 (34.8 dB) |
| Range resolution | c / 2B | 1 m |
| Blind range | c × T / 2 | 3 km |
| Unambiguous range | c × PRI / 2 | 150 km |
| Unambiguous speed | ± λ × PRF / 4 | ± 7.4 m/s |

## Model

Complex samples, one every 1 / bandwidth, with every total calculated from them. The jets are still and equal, and side lobes are not weighted. The simulation covers one pulse, so the PRI, PRF and power figures are not part of it.
