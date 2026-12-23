---
id: story-7
title: The journey
level: story
chapter: 7
status: draft
see: "#lab/path"
seeTitle: "Transmit chain: path"
next: story-8
links: ["[[Library]]"]
---

## Question

Why does Wi-Fi fade in the next room while AM radio crosses a country at night?

## Opening

A wave leaving an antenna spreads its power over a growing sphere. The surface area of a sphere is 4πr², so doubling
the distance spreads the same power over four times the area. Each square metre receives a quarter as much: 6 dB less
for every doubling.

For 2.4 GHz Wi-Fi, 10 m of open air already costs 60 dB: one millionth of the power remains. This is free-space path
loss, and it applies even in a perfect vacuum.

## After

Indoors, walls take more. Plasterboard costs about 3 dB at 2.4 GHz, brick about 8, concrete 10 to 15. Each figure
means the signal leaves the wall at a half, a sixth or a thirtieth of its strength. A phone two rooms away can be
receiving a few billionths of what it would get in the open at the same distance.

Medium-wave AM at 1 MHz behaves differently because its waves are 300 m long. By day they travel along the ground,
following the curve of the Earth for a few hundred kilometres. At night the lowest layer of the ionosphere, which
absorbs them by day, disappears, and the waves reflect off charged air around 100 km up. They come down hundreds of
kilometres away, sometimes more than a thousand.

## Turning point

**1902 and 1924 · Kennelly, Heaviside and Appleton**

Marconi's signal had crossed the curved Atlantic, which a straight-line wave should not do. In 1902 Arthur Kennelly
and Oliver Heaviside independently proposed a conducting layer high in the atmosphere. In 1924 Edward Appleton proved it
existed by timing radio echoes from it. He received the Nobel Prize in Physics in 1947.

## Takeaway

Every wave loses 6 dB each time the distance doubles, simply by spreading. Walls and bodies take more. Long waves can
cheat at night by bouncing off the ionosphere.

## The number

**60 dB**

Free-space loss at 2.4 GHz over 10 m: one millionth of the power remains. At 20 m, 66 dB; at 40 m, 72 dB.

## References

- Friis, H. T., "A Note on a Simple Transmission Formula", *Proc. IRE*, 1946.
- ITU-R P.1147: sky-wave field strength from 150 to 1 700 kHz.
- Rappaport, *Wireless Communications*, ch. 4: path loss and penetration losses.
