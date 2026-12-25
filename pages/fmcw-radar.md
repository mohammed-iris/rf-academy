## A radar that never stops sending

A radar on the coast transmits all the time. Its frequency climbs steadily from 10.25 to 10.5 GHz in 1 ms, then starts again. This is FMCW, frequency modulated continuous wave.

A boat lies 10.5 km out. The wave takes 70 µs to reach it and come back, and in that time the transmitter has moved on: it is now 17.5 MHz higher than the echo that is just arriving.

The receiver multiplies the two. The product holds their sum, near 20 GHz, which a filter removes, and their difference, a steady 17.5 MHz tone called the beat. A second boat, 1 km closer, gives a beat of 15.8 MHz.

Both beats arrive as one wave. An FFT sorts that wave by frequency and finds two peaks. Each frequency belongs to one range, so the peaks are the two boats.

## Notes

- **Sweep time, T:** the length of one frequency sweep.
- **Sweep slope:** how fast the frequency climbs, B / T.
- **Mixing:** multiplying the received signal by the one being sent.
- **Beat frequency:** the frequency being sent minus the frequency of the echo arriving at the same moment. It grows with range.
- **Range resolution:** two targets separate when one gives at least one more beat cycle per sweep than the other. That happens at c / 2B, the same limit as for a chirped pulse.
- **Matched filter:** mixing followed by an FFT does the same work for a long sweep. Each step of the FFT multiplies the signal by one frequency and adds up the products.
- **Leakage:** the receiver listens while the transmitter is on, so some of the transmitted signal gets in directly. It appears as a strong peak near zero range and can hide weak targets there. Separate transmit and receive antennas reduce it.
- **Moving targets:** Doppler shift adds to the beat, so range reads slightly wrong. At 10 m/s the shift is 692 Hz, about 0.4 m here. A second FFT across many sweeps measures the speed.

## Calculations

The same radar and boats, with c = 300,000 km/s:

1. **Echo delay:** 2 × 10.5 km / c = 70 µs.
2. **Sweep slope:** 250 MHz / 1 ms = 0.25 MHz per µs.
3. **Beat:** 70 µs × 0.25 MHz per µs = 17.5 MHz.
4. **Back to range:** 17.5 MHz / 0.25 = 70 µs, and 70 µs × c / 2 = 10.5 km. Every 1 MHz of beat is 600 m.
5. **Range resolution:** c / (2 × 250 MHz) = 0.6 m. One extra cycle in 1 ms is 1 kHz, which is 4 ns of delay, or 1.2 m out and back.
6. **Energy:** 4 W for 1 ms is 4 mJ, as much as a 200 W pulse of 20 µs.

## Pulsed and FMCW radar

The pulsed radar is the one on the matched filter page. Both are example values, not a specific product.

| Parameter | Pulsed, with chirp | FMCW |
|---|---|---|
| Transmission | 20 µs pulse, then 980 µs of listening | continuous, 1 ms sweeps |
| Duty cycle | 2% | about 100% |
| Bandwidth, B | 150 MHz | 250 MHz |
| Range resolution, c / 2B | 1 m | 0.6 m |
| Slope, B / T | 7.5 MHz per µs | 0.25 MHz per µs |
| Peak power | 200 W | 4 W |
| Average power | 4 W | 4 W |
| Energy per pulse or sweep | 4 mJ | 4 mJ |
| B × T | 3,000 (34.8 dB) | 250,000 (54 dB) |
| Range comes from | echo delay | beat frequency |
| Range processing | matched filter | mixer and FFT |
| Signal to digitise | 150 MHz wide | up to 33.4 MHz for 20 km |
| Blind range | 3 km | none from timing, but leakage near zero |
| Unambiguous range, from timing | 150 km | 150 km |
| Unambiguous speed | ± 7.4 m/s | ± 7.2 m/s |

With equal energy, antenna, target and receiver noise, both detect about equally far. The higher B × T of the sweep makes up for its lower power.
