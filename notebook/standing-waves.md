---
id: standing-waves
title: Standing waves and VSWR
path: [3, 1]
level: concept
animation: standing-waves
equation: reflection-coefficient
links: ["[[Transmission line]]", "[[Impedance]]", "[[Impedance matching]]", "[[Smith chart]]", "[[Return loss]]", "[[Rubber duck antenna]]", "[[Quarter-wave whip]]"]
---

## Explanation

A feed line carries radio power as a wave. If the antenna at the far end accepts all of it, the wave runs one way and
ends there. If the antenna cannot accept all of it, the part it refuses turns round at the end and travels back
along the same cable. The way out and the way back share one cable, so the two waves overlap and add.

**Impedance is the test.** The wave on the line has a fixed ratio of voltage to current, called the line's
characteristic impedance Z₀ (50 Ω for most radio coax, 75 Ω for TV coax). The antenna has its own ratio, Z<sub>L</sub>.
When Z<sub>L</sub> equals Z₀ the wave cannot tell where the cable ends and the antenna begins, so nothing reflects.
The further Z<sub>L</sub> is from Z₀, the larger the share that bounces back. An antenna that is cut a little too
long or too short adds a reactance (the j part of R + jX), and that alone causes a reflection even when the
resistance is right.

**The waves never stop.** Both waves keep travelling at the same speed, one toward the antenna and one away. Only
their sum looks frozen. Where a crest of one meets a crest of the other the voltage is doubled (an antinode); where
a crest meets a trough they cancel (a node). Nodes sit every half wavelength and do not move. With a total
reflection (open end or short circuit) the two waves are equal, the nodes drop to zero, the pattern only pulses in
place, and no net power reaches the antenna. With a partial reflection the sum is part travelling and part standing:
the nodes are shallow and never reach zero.

**VSWR** is the ratio of the highest to the lowest voltage along the line. It is 1:1 with no reflection and grows
without limit as the reflection approaches total. It is also what a simple SWR meter reads. Return loss and
mismatch loss say the same thing in dB.

## Equations

With reflection coefficient Γ = (Z<sub>L</sub> − Z₀) / (Z<sub>L</sub> + Z₀), a complex number written |Γ| ∠ φ:

- VSWR = (1 + |Γ|) / (1 − |Γ|) = V<sub>max</sub> / V<sub>min</sub>
- Return loss = −20 log₁₀ |Γ| dB
- Reflected power = |Γ|², delivered power = 1 − |Γ|²
- Mismatch loss = −10 log₁₀ (1 − |Γ|²) dB
- Voltage envelope at distance d from the antenna, relative to the forward wave:
  |V(d)| = √(1 + |Γ|² + 2|Γ| cos(φ − 2βd)), with β = 2π/λ
- First node from the antenna: d = (φ + π) λ / (4π), repeating every λ/2
- Wavelength in the cable: λ = c · VF / f, where VF is the cable's velocity factor

Animation sliders: R, X, cable, frequency. Assumes a lossless line and a source matched to Z₀, so the reflected wave
is absorbed at the transmitter and does not bounce again. Real cable loss shrinks the reflected wave on its way back.

## Real-world values

Typical antenna feed impedances (resistive part, on a 50 Ω line unless stated):

| Antenna | Z<sub>L</sub> | VSWR on 50 Ω | What it means |
|---|---|---|---|
| Matched antenna | 50 Ω | 1.00 | No reflection |
| Resonant half-wave dipole, free space | about 73 Ω (textbook) | 1.46 | Mild mismatch, usually fine |
| Quarter-wave vertical, flat radials | about 36 Ω (textbook) | 1.39 | Sloping the radials down raises it toward 50 Ω |
| 3-element Yagi | about 20–25 Ω (typical, design-dependent) | about 2.0–2.5 | Needs a matching section |
| Folded dipole | about 292 Ω (4 × 73) | 5.84 | Suits 300 Ω twin-lead, or 50 Ω through a 4:1 balun |
| 50 + j50 Ω (cut too long) | inductive | 2.62 | Reactance alone gives a reflection |
| 50 − j50 Ω (cut too short) | capacitive | 2.62 | Same size, opposite phase, nodes shift |
| Open end (cable disconnected) | ∞ | ∞ | Total reflection, voltage maximum at the end |
| Short circuit | 0 Ω | ∞ | Total reflection, voltage node at the end |

What a VSWR means (computed from the equations above):

| VSWR | Return loss | Power reflected | Mismatch loss | Reading |
|---|---|---|---|---|
| 1.2 : 1 | 20.8 dB | 0.8 % | 0.04 dB | Excellent |
| 1.5 : 1 | 14.0 dB | 4.0 % | 0.18 dB | Good |
| 2 : 1 | 9.5 dB | 11.1 % | 0.51 dB | Acceptable; many transmitters start to cut power around here (typical, varies by radio) |
| 3 : 1 | 6.0 dB | 25 % | 1.25 dB | Poor |
| ∞ | 0 dB | 100 % | ∞ | Nothing is delivered |

Cables used in the animation (typical, check the maker's datasheet):

| Cable | Z₀ | Velocity factor | λ at 145 MHz | λ at 433 MHz | λ at 2.4 GHz |
|---|---|---|---|---|---|
| RG-58 | 50 Ω | 0.66 | 1.36 m | 0.46 m | 0.08 m |
| LMR-400 | 50 Ω | 0.85 | 1.76 m | 0.59 m | 0.11 m |
| RG-6 | 75 Ω | about 0.83 (foam types vary) | 1.72 m | 0.57 m | 0.10 m |

A VSWR number alone does not give the power that reaches the antenna in a real system: cable loss between the meter
and the antenna hides part of a mismatch, because the reflected wave is attenuated on its way back to the meter.

To check against sources before publishing: antenna feed impedances (Balanis, *Antenna Theory*; ARRL Antenna Book);
cable velocity factors and impedances (manufacturer datasheets); transmitter fold-back thresholds (the radio's
manual).

## My notes

<!-- Yours. The app never edits this section. -->
