---
id: story-9
title: Back to your phone
level: story
chapter: 9
status: draft
see: "#lab"

links: ["[[Library]]"]
---

## Question

So how does your phone reach that tower?

## Opening

Hold your phone again. Along its edge is an antenna a few centimetres long, sized for waves of around 17 cm. When you
speak, a chip turns your voice into bits, the bits into symbols, and the symbols into changes of a carrier spread
across hundreds of narrow sub-carriers. The amplifier drives the antenna with up to 200 mW.

Inside the antenna, electrons swing in step over distances smaller than an atomic nucleus. Their fields cannot update
across space instantly, so ripples of electric and magnetic field leave the phone at the speed of light.

## After

The ripple spreads over a growing sphere and thins by 6 dB for every doubling of distance. Your hand, the walls and
the windows take more. At 1.8 GHz over 2 km of open air, free-space loss alone is about 104 dB: less than one
ten-billionth of the power arrives at the tower. The trip takes 6.7 µs.

The tower's antenna, sized for the same wavelength and aimed to collect more of it, turns that weak field back into a
current. Its receiver amplifies it above the thermal noise of its own electronics, reads the symbols, corrects the
errors, and recovers your voice. Then it replies, and the same physics runs in reverse.

Every step in this story happens in that one call: charges changing motion, electrons moving in step, an antenna sized
to the wave, a cable handing over the power, a carrier written with symbols, a wave thinning with distance, and a
receiver reading it above the noise. Open the Radio Lab and build the link yourself.

## Turning point

**1973 · Martin Cooper**

On 3 April 1973, on a New York street, Motorola engineer Martin Cooper made the first public call from a handheld
mobile phone. It weighed about a kilogram. Every step of this story was inside it, as it is inside the phone in your
pocket.

## Takeaway

A phone call is the whole chain: electrons in step, an antenna sized to the wave, symbols written into a carrier, a
wave losing about 100 dB on its way, and a receiver recovering it above the noise.

## The number

**6.7 µs**

Travel time for a radio wave over 2 km, phone to tower. Free-space loss over that distance at 1.8 GHz: about 104 dB.

## References

- 3GPP TS 36.101: phone maximum output power, 23 dBm (200 mW, power class 3).
- Rappaport, *Wireless Communications*: the cellular link budget.
