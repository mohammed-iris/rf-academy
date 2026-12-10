---
id: story-3
title: Size matters
level: story
chapter: 3
status: draft
animation: dipole3d
core: true
camera: antenna
lab: length
see: "#bench/antenna"
next: story-4
links: ["[[Library]]"]
---

## Question

Why is a Wi-Fi antenna about 6 cm long, and an AM radio mast taller than a building?

## Opening

The radio pushes the electrons from the middle of the antenna. That push runs out along each half at nearly the speed
of light. At the tips there is nowhere to go, so the current stops and the push turns back.

Now timing matters. If the push returns to the middle just as the radio pushes again in the same direction, the
pushes add, and the current grows large. That happens when one round trip, tip to tip and back, takes exactly one
cycle of the wave. A wave travels one wavelength per cycle, so the antenna must be half a wavelength long. This is
resonance.

## After

So the frequency sets the size. Wi-Fi at 2.4 GHz has a 12.5 cm wavelength, so its dipole is about 6 cm. In practice
about 5% shorter, 5.8 cm, because the field spills a little past the tips. FM at 100 MHz has a 3 m wavelength, so a
1.5 m dipole. AM at 1 MHz has a 300 m wavelength: a half-wave antenna would be 150 m. Engineers build a 75 m mast
instead and let the ground act as a mirror, supplying the reflected other half.

At resonance the antenna looks to the radio like a plain resistance of about 73 Ω: power goes in and leaves as
radiation. Off resonance, the current and voltage fall out of step, the antenna adds reactance, and part of the power
is turned back. Make it longer than a wavelength and sections of the wire carry current in opposite directions, and
the single doughnut splits into tilted lobes.

## Turning point

**1897 and 1901 · Lodge and Marconi**

In 1897 Oliver Lodge patented "syntonic" tuning: transmitter and receiver set to the same resonant frequency, so
stations could share the air. On 12 December 1901 in Newfoundland, Guglielmo Marconi reported hearing three faint
clicks, the letter S in Morse code, sent from Cornwall across the Atlantic by huge wire antennas sized for long
waves.

## Takeaway

An antenna resonates when a push from the middle returns in step with the next one: a half-wave long. Then it
takes power as a plain 73 Ω resistance. Frequency sets the size, from 6 cm for Wi-Fi to a 75 m mast for AM.

## The number

**73 Ω**

The resistance a thin half-wave dipole presents at its centre at resonance. It is why radio cable is made at 50 or
75 Ω.

## References

- Balanis, *Antenna Theory*, ch. 4: the half-wave dipole and its 73 Ω radiation resistance.
- *The ARRL Antenna Book*: practical lengths of dipoles and verticals.
