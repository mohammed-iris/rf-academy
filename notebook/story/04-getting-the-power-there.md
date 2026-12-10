---
id: story-4
title: Getting the power there
level: story
chapter: 4
status: draft
animation: dipole3d
camera: cable
lab: load
switchon: true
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

## Switching on

1. **Switch on.** The radio starts its wave. It runs along the cable at two-thirds of the speed of light. At 2.4 GHz
   this 10 cm cable takes about half a nanosecond to cross, 1.2 cycles of the wave.
2. **The first bounce.** At the feed the 50 Ω cable meets the antenna's arms. To a wave arriving for the first time
   the arms look like about 450 Ω, so the step is large: 64% of the first wave's power bounces straight back toward
   the radio.
3. **Into the arms.** The other 36% runs out along both arms at nearly the speed of light and reaches the tips a
   quarter of a cycle later.
4. **Reflection at the tips.** At the open tips the current has nowhere to go. It turns back toward the feed and adds
   to the next wave coming out. A standing wave starts to build on the antenna.
5. **The leak cancels the bounce.** Some of the antenna's wave leaks back out through the feed into the cable. It is
   opposite in sign to the bounce, so the two start to cancel. Each cycle the antenna's wave grows, the leak grows,
   and less goes back to the radio.
6. **Steady state.** About 4 cycles after the first wave arrives, under 2 ns at 2.4 GHz, the radiation takes out each cycle as much as the
   radio puts in. The cable carries a travelling wave and the antenna a standing wave. On 73 Ω cable the bounce and
   the leak cancel completely. On 50 Ω cable they cancel only in part: 19% of the wave, 3.5% of its power, still
   returns.
7. **Without the leak.** An antenna that could not radiate would have nothing to carry the energy away. Its standing
   wave grows until the leak and the bounce together send the whole wave back, and the cable fills with a standing
   wave of its own.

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
