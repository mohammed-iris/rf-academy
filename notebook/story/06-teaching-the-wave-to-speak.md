---
id: story-6
title: Teaching the wave to speak
level: story
chapter: 6
status: draft
see: "#lab/signal"
seeTitle: "Transmit chain: signal"
next: story-7
links: ["[[Library]]"]
---

## Question

How does a smooth wave carry your voice, or a video?

## Opening

A pure carrier, flipping at exactly 2.4 billion times a second forever, carries no information. Information means
change. Every radio system is a way of changing the carrier in a pattern the receiver can read.

AM changes its strength, following the sound. FM changes its frequency slightly, which survives noise better because
most interference changes strength, not frequency. Digital systems change the wave in discrete steps: for a few
microseconds it takes one exact strength and one exact phase, then switches to another. Each allowed combination is a
symbol. With 64 combinations, 64-QAM, each symbol carries 6 bits.

## After

Wi-Fi does not send one carrier. In a 20 MHz channel it sends 52 narrow carriers side by side, spaced 312.5 kHz apart,
each with its own symbols. This is OFDM. A new symbol starts on every carrier every 4 µs: 3.2 µs of data plus a 0.8 µs
guard that absorbs echoes from the walls. With 64-QAM and 5 of every 6 bits used for data, that is 52 × 6 × 5/6 bits
every 4 µs: 65 million bits per second, from one antenna.

There is a ceiling. In 1948 Claude Shannon proved that a channel's capacity depends only on its bandwidth and its
signal-to-noise ratio: C = B log₂(1 + S/N). No clever scheme can exceed it. Modern Wi-Fi comes close.

## Turning point

**1906, 1933 and 1948 · Fessenden, Armstrong and Shannon**

On Christmas Eve 1906, Reginald Fessenden is reported to have broadcast speech and music to ships at sea, among the
first voices on radio. In 1933 Edwin Armstrong patented wideband FM, far quieter than AM. In 1948 Claude Shannon, at
Bell Labs, published the limit every modern system is measured against.

## Takeaway

A carrier carries information only by changing: in strength (AM), frequency (FM), or exact steps of strength and
phase (QAM). Wi-Fi sends 52 of these carriers at once, close to Shannon's limit.

## The number

**65 Mbit/s**

One Wi-Fi 4 stream in a 20 MHz channel with 64-QAM, coding rate 5/6: 52 carriers × 6 bits × 5/6 every 4 µs.

## References

- IEEE 802.11-2020: OFDM numerology (312.5 kHz spacing, 3.2 µs symbol, 0.8 µs guard) and data rates.
- Shannon, C. E., "A Mathematical Theory of Communication", *Bell System Technical Journal*, 1948.
