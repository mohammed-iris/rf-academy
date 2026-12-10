---
id: story-4
title: Getting the power there
level: story
chapter: 4
status: draft
animation: dipole3d
camera: cable
lab: load
see: "#standing-waves"
next: story-5
---

## Question

Where does the power go between the radio and the antenna?

## Opening

Look inside a coaxial cable: a copper core, a layer of plastic, a braided shield. It is tempting to think the power
flows through the copper. It does not. The copper guides it. The power travels in the electric and magnetic fields in
the plastic between the core and the shield, as a wave moving toward the antenna.

In that gap the electric field points straight across, from core to shield, and the magnetic field circles the core.
In RG-58 cable the wave moves at about two-thirds of the speed of light, so at 2.4 GHz its crests are 8.3 cm apart
inside the cable instead of 12.5 cm in air.

## After

Every cable has a fixed ratio of voltage to current for this wave, set by its geometry and its plastic: its
characteristic impedance. For most radio cable it is 50 Ω. While the wave meets more of the same cable, nothing
reflects.

At the antenna the ratio suddenly changes, to 73 Ω for a half-wave dipole. The mismatch sends part of the wave back.
The share is Γ = (73 − 50) / (73 + 50) = 0.19 in amplitude, about 3.5% of the power. The outgoing and returning waves
overlap, and their sum forms a pattern that stays in place on the cable: a standing wave, with quiet spots every half
wavelength. The ratio of its loudest to quietest points is the VSWR, here 1.46.

Most radios accept up to a VSWR of 2, where 11% of the power returns. Beyond that, many radios turn their power down to
protect their amplifier.

## Turning point

**1880s · Oliver Heaviside**

Heaviside, a self-taught telegraph engineer, showed that signals travel along cables as waves in the fields between
the conductors, with a characteristic impedance and reflections wherever it changes. He patented the coaxial cable in
1880. His telegrapher's equations still describe every feed line.

## Takeaway

Power moves along a cable in the fields between core and shield, as a guided wave. Where the impedance changes,
part of it reflects; the overlap forms a standing wave, measured as VSWR.

## The number

**3.5%**

Share of the power a 73 Ω dipole reflects back down a 50 Ω cable (VSWR 1.46). The other 96.5% is radiated.

## References

- Pozar, *Microwave Engineering*, ch. 2: transmission lines, reflection coefficient and VSWR.
- Feynman, *Lectures on Physics* vol. II, ch. 27: where electromagnetic energy flows (the Poynting vector).
