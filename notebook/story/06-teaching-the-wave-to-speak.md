---
id: story-6
title: Teaching the wave to speak
level: story
chapter: 6
status: draft
see: "#bench/signal"
next: story-7
---

## Question

How does a smooth wave carry your voice, or a video?

## Opening

A pure wave, rising and falling forever at the same rhythm, says nothing. It is a single held note. To carry a
message, you have to change it, and every way of radio speaking is a way of changing that note.

The oldest way is to make it louder and softer, following your voice: amplitude modulation, AM. Change its pitch
instead, a little higher and lower, and you have frequency modulation, FM, cleaner because noise mostly changes
loudness, not pitch.

## After

Digital radio changes the wave in steps. For a few millionths of a second the wave takes one exact strength and one
exact starting point, then jumps to another. Each combination is a symbol. With 64 possible combinations, 64-QAM, each
symbol carries 6 bits.

Your Wi-Fi goes further. Instead of one wave, it sends 52 slim ones side by side, spaced 312.5 kHz apart inside a
20 MHz channel, each carrying its own symbols, all at once. This is OFDM. If a wall or a reflection spoils a few of
the slim waves, the rest still get through, and the lost bits are rebuilt from spare ones sent for exactly that
purpose. Every 4 millionths of a second, a new set of symbols leaves the antenna.

## Turning point

**1906 and 1933 · Fessenden and Armstrong**

On Christmas Eve 1906, Reginald Fessenden is reported to have broadcast speech and violin music from Massachusetts to ships at sea, one of the first voices on radio. In 1933, Edwin Armstrong patented wideband FM, far quieter than AM. In 1948, Claude Shannon showed how much information any channel can carry, the limit every modern scheme, Wi-Fi included, races towards.

## Takeaway

A wave carries a message by being changed: in loudness (AM), in pitch (FM), or in exact steps of strength and
timing (QAM). Wi-Fi sends dozens of these waves side by side at once (OFDM).

## The number

**4 µs**

How long one Wi-Fi OFDM symbol lasts (3.2 µs plus a 0.8 µs guard). About 250 000 sets of symbols leave your router
every second.

## References

- IEEE 802.11-2020: OFDM parameters (subcarrier spacing 312.5 kHz, 3.2 µs symbol, 0.8 µs guard interval).
- Haykin, *Communication Systems*: AM, FM and digital modulation.
