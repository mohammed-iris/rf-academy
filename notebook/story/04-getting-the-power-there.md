---
id: story-4
title: Getting the power there
level: story
chapter: 4
status: draft
animation: dipole3d
camera: cable
see: "#standing-waves"
next: story-5
---

## Question

Where does the power go between the radio and the antenna?

## Opening

Between your router's chip and its antenna runs a short cable. It looks like a pipe for electricity, but that is not
quite what it is. The power does not flow through the copper like water. It travels as a wave in the space between
the centre wire and the shield around it, guided along the cable the way a canyon guides a river.

Every cable has a natural ratio of voltage to current for that wave, its impedance. For most radio cable it is 50 Ω.
As long as the wave meets more of the same, it travels on without a care.

## After

At the far end it meets the antenna. If the antenna's impedance matches the cable, the wave steps straight across and
leaves as radio. If it does not, part of the wave is turned back at the door, like light reflecting off a window.

Now two waves share one cable: one going out, one coming back. Where their crests meet they add; where a crest meets a
trough they cancel. The result is a pattern that seems to stand still on the cable, a standing wave, with calm spots
every half wavelength. Engineers measure it as the voltage standing wave ratio, VSWR.

A half-wave dipole of 73 Ω on a 50 Ω cable has a VSWR of about 1.5. About 4% of the power comes back; 96% goes out.
Most radios are content up to 2 : 1, where about 11% returns. Beyond that, many radios turn their power down to
protect themselves, and less reaches your phone.

## Turning point

**1880s · Oliver Heaviside**

Heaviside, a self-taught telegraph engineer, explained how signals really travel along a cable: as a wave guided between the conductors, with a natural impedance, reflecting where the cable changes. He patented the coaxial cable in 1880. His equations, the telegrapher's equations, still describe every feed line on the bench.

## Takeaway

Power travels down a cable as a guided wave. When the antenna matches the cable, it leaves as radio; when it does
not, part bounces back and forms a standing wave, measured as VSWR.

## The number

**96%**

Share of the power that leaves a 73 Ω dipole fed with 50 Ω cable (VSWR about 1.5 : 1). At 2 : 1 it would be 89%.

## References

- Pozar, *Microwave Engineering*, ch. 2: transmission lines, reflection and standing waves.
- Feynman, *Lectures on Physics* vol. II, ch. 24: waveguides and the wave between conductors.
