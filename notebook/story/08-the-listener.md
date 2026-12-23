---
id: story-8
title: The listener
level: story
chapter: 8
status: draft
see: "#lab/link-budget"
seeTitle: "Wi-Fi link budget"
next: story-9
links: ["[[Library]]"]
---

## Question

How can your phone make sense of a Wi-Fi signal of about 60 picowatts (−72 dBm)?

## Opening

Your router transmits about 100 mW. At 50 m through one wall, your phone receives about 4 nW: four billionths of a
watt. At the edge of coverage, it can still decode 60 pW. The receiver's job is to find that faint, structured signal
in a background of random noise.

## After

That noise comes from heat. Electrons in any conductor above absolute zero jitter randomly, and that jitter is a
voltage. At room temperature it delivers −174 dBm in every hertz of bandwidth. Over a 20 MHz Wi-Fi channel that adds
up to −101 dBm, and the phone's own electronics add about 6 dB more: a floor near −95 dBm.

A signal is readable only if it stands far enough above that floor. Simple symbols, such as two phases far apart, can
be read at a signal-to-noise ratio of a few decibels. 64-QAM packs 64 points close together and needs about 25 dB, a
signal some 300 times stronger than the noise. So the phone and router negotiate constantly: dense symbols and high
rates when close, sparse symbols and low rates when far. The link slows down rather than dropping.

## Turning point

**1928 · Johnson and Nyquist**

At Bell Labs, John B. Johnson measured a faint noise voltage across every resistor that rose with temperature. His
colleague Harry Nyquist derived it from thermodynamics: the random motion of electrons in warm matter. That limit,
kTB, sets the floor of every receiver, from your phone to a radio telescope.

## Takeaway

A receiver must lift the signal above thermal noise, −174 dBm per hertz at room temperature. The denser the symbols,
the more margin they need, so links trade speed for distance.

## The number

**−174 dBm/Hz**

Thermal noise at room temperature, per hertz of bandwidth. Over 20 MHz: −101 dBm, before the receiver adds its own.

## References

- Johnson, J. B., "Thermal Agitation of Electricity in Conductors", *Phys. Rev.*, 1928; Nyquist, H., same journal and year.
- IEEE 802.11-2020: receiver minimum input sensitivity per modulation and coding scheme.
