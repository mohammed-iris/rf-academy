---
id: rubber-duck-antenna
title: Rubber duck antenna
path: [3, 4]
level: hardware
range: [136e6, 520e6]
animation: rubber-duck
equation: short-monopole
links: ["[[VHF]]", "[[UHF]]", "[[2 m amateur band]]", "[[Quarter-wave whip]]", "[[Thermal noise]]"]
---

## Explanation

The short, flexible stub on a handheld radio is a full antenna wound into a coil. A good antenna for 146 MHz would
be a quarter wavelength, about half a metre, which does not fit in a pocket, so the wire is coiled inside a rubber
sleeve.

**How it radiates.** The radio pushes the free electrons in the wire back and forth at the carrier frequency. Each
electron sways in place by far less than the width of an atom; what travels along the wire is the push. Every
accelerating electron sends out a tiny wave, and because neighbours sway in step their waves add into one strong
wave. Base electrons swing farthest and fastest; at the tip they barely move and charge piles up instead.

**Where it goes.** Waves leave in every direction, all at the same frequency. Amplitude is largest sideways and
zero along the antenna (∝ sin θ), which gives the doughnut pattern. The rings in the animation are wave crests one
wavelength apart, not lost energy; they fade only because the power spreads over a bigger sphere.

**Why length matters.** Any wire radiates, but length sets how much current the radio can drive into it. On a
quarter-wave antenna the push reflects off the tip and returns in step with the next push (resonance), and the
antenna looks like about 36 Ω. The duck is much shorter, so its radiation resistance is about 1 Ω and much of the
power turns into heat in the coil. That is the trade: a stub that survives a pocket, for several dB of range.

## Real-world values

| Value | Typical | Low | High |
|---|---|---|---|
| Length, 2 m handheld | 10–20 cm | Under 10 cm: very inefficient | Telescopic 50 cm: near a quarter wave |
| Gain vs ideal dipole | −3 to −6 dBd (typical) | about −10 dBd in a hand or pocket | about −2 dBd, good design |

To check against sources before publishing: Wikipedia "Rubber ducky antenna"; amateurradio.com "2m HT antenna
shootout".

## My notes

See [[How an antenna radiates]] in my vault.
