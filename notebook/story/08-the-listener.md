---
id: story-8
title: The listener
level: story
chapter: 8
status: draft
see: "#bench/path"
next: story-9
---

## Question

How can your phone make sense of a Wi-Fi signal of about 60 picowatts (−72 dBm)?

## Opening

Your router sends about 100 milliwatts, a fraction of a small torch. Fifty metres away, through one wall, your phone
receives about 4 billionths of a watt. Farther still, at the edge of the house, it can still read a signal of 60
picowatts: sixty millionths of a millionth of a watt.

## After

The difficulty is not the weakness alone. It is the noise. Every warm object, including the receiver itself, hisses
with random radio energy from its jostling atoms. Over a 20 MHz Wi-Fi channel, that hiss is about −95 dBm inside a
typical phone. A signal must stand clearly above it to be understood.

How far above depends on how much the signal is trying to say. Simple symbols, a few strengths far apart, can be
read when the signal is barely louder than the hiss. Dense ones, like 64 distinct steps in 64-QAM, need the signal
hundreds of times stronger than the noise. So your phone adapts: close to the router it uses dense symbols and fast
rates; far away it falls back to simple ones and slows down, but stays connected.

## Turning point

**1928 · Johnson and Nyquist**

At Bell Labs, John B. Johnson measured a faint hiss from every resistor, growing with temperature, and Harry Nyquist explained it: the random jostling of electrons in warm matter. That hiss sets the floor that every receiver, from your phone to a radio telescope, must hear above.

## Takeaway

A receiver's real enemy is noise, the hiss of warm matter. The signal must stand above it, and the more the signal
carries, the higher it must stand. Phones trade speed for distance automatically.

## The number

**−174 dBm/Hz**

The thermal noise of anything at room temperature, in each hertz of bandwidth. Over a 20 MHz Wi-Fi channel it adds up
to about −101 dBm, before the receiver adds its own.

## References

- Johnson, J. B., and Nyquist, H., 1928: thermal noise in conductors.
- IEEE 802.11-2020: receiver minimum sensitivity per modulation and coding scheme.
