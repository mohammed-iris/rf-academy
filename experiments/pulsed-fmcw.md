# Pulsed and FMCW radar

Every radar finds range from the time an echo takes. A pulsed radar times it directly. An FMCW radar, short for frequency modulated continuous wave, turns that time into a frequency and measures the frequency.

Two example radars run through this page. Their values are typical figures for teaching and do not describe a specific product.

- **Pulsed:** 10.000 to 10.150 GHz chirp in a 20 µs pulse, 1,000 pulses a second, 200 W.
- **FMCW:** 10.25 to 10.5 GHz sweep in 1 ms, repeated without a gap, 4 W.

## Two ways to wait for an echo

A boat lies 10.5 km out. The pulsed radar sends for 20 µs and goes quiet. The front of the echo arrives 70 µs after the front of the pulse left, and that delay is the range.

The FMCW radar never goes quiet. Its frequency climbs all the time, so an echo that left 70 µs ago comes back 17.5 MHz below what is being sent now. That gap, the beat, is the range.

<!-- fig:timing -->
<figure class="panels"><svg viewBox="0 0 360 200" role="img" aria-label="Pulsed: send, stop, listen"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">Pulsed: send, stop, listen</text><line x1="20" y1="44" x2="20" y2="158" stroke="var(--mut)" stroke-width="1.25"/><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><line x1="30" y1="148" x2="46" y2="74" stroke="var(--trace)" stroke-width="2.5"/><line x1="130" y1="148" x2="146" y2="74" stroke="var(--ink)" stroke-width="2.5"/><line x1="260" y1="148" x2="276" y2="74" stroke="var(--trace)" stroke-width="2.5"/><line x1="30" y1="60" x2="130" y2="60" stroke="var(--ink)" stroke-width="1"/><line x1="30" y1="56" x2="30" y2="64" stroke="var(--ink)" stroke-width="1"/><line x1="130" y1="56" x2="130" y2="64" stroke="var(--ink)" stroke-width="1"/><text x="80" y="52" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">delay = range</text><text x="200" y="120" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">listening</text><text x="34" y="176" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">sent</text><text x="138" y="176" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">echo</text><text x="340" y="176" text-anchor="end" fill="var(--mut)" font-size="12" font-weight="400">time</text></svg><svg viewBox="0 0 360 200" role="img" aria-label="FMCW: always sending"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">FMCW: always sending</text><line x1="20" y1="44" x2="20" y2="158" stroke="var(--mut)" stroke-width="1.25"/><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><line x1="20" y1="148" x2="220" y2="58" stroke="var(--trace)" stroke-width="2.5"/><line x1="220" y1="148" x2="340" y2="94" stroke="var(--trace)" stroke-width="2.5"/><line x1="60" y1="148" x2="260" y2="58" stroke="var(--ink)" stroke-width="2.5"/><line x1="260" y1="148" x2="340" y2="112" stroke="var(--ink)" stroke-width="2.5"/><line x1="150" y1="89.5" x2="150" y2="107.5" stroke="var(--ink)" stroke-width="4"/><text x="158" y="116" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">beat = range</text><text x="92" y="92" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">sent</text><text x="92" y="150" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">echo</text><text x="340" y="176" text-anchor="end" fill="var(--mut)" font-size="12" font-weight="400">time</text></svg><figcaption>Frequency against time. Sent signals are green. The delays and the pulse are drawn wider than real.</figcaption></figure>
<!-- /fig -->

## Energy: short and strong, or long and gentle

Detection depends on the energy that reaches the target, and energy is power × time.

```
E = P × T
```

A pulse is on for 2% of the time, so it needs high peak power. A sweep is on all the time and carries the same energy at a fiftieth of the power. That is why an FMCW transmitter can be small.

<!-- fig:energy -->
<figure class="panels"><svg viewBox="0 0 360 200" role="img" aria-label="Pulsed: 200 W for 20 µs"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">Pulsed: 200 W for 20 µs</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><rect x="20" y="74" width="6" height="84" fill="var(--trace)" opacity="1"/><rect x="321.9" y="74" width="6" height="84" fill="var(--trace)" opacity="1"/><text x="34" y="84" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">200 W peak</text><text x="34" y="102" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">200 W × 20 µs = 4 mJ</text><text x="20" y="176" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">0</text><text x="321.9" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">1,000 µs</text></svg><svg viewBox="0 0 360 200" role="img" aria-label="FMCW: 4 W all the time"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">FMCW: 4 W all the time</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><rect x="20" y="156.3" width="301.9" height="1.7" fill="var(--trace)" opacity="1"/><rect x="323.4" y="156.3" width="16.6" height="1.7" fill="var(--trace)" opacity="1"/><text x="34" y="124" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">4 W</text><text x="34" y="142" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">4 W × 1,000 µs = 4 mJ</text><text x="20" y="176" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">0</text><text x="321.9" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">1,000 µs</text></svg><figcaption>Transmitted power, both panels to the same scale. The shaded areas are equal: 4 mJ.</figcaption></figure>
<!-- /fig -->

## What the receiver does

The pulsed receiver slides a copy of the pulse along the echo, multiplies the two and adds up the products. The total peaks at the matching **time**.

The FMCW receiver multiplies the echo by the sweep being sent at that moment. Each target becomes one steady tone. An FFT then tests one frequency after another, multiplying and adding in the same way, and the total peaks at the matching **frequency**.

<!-- fig:chain -->
<figure class="panels"><svg viewBox="0 0 360 210" role="img" aria-label="Pulsed"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">Pulsed</text><rect x="20" y="40" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="66" y="61" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Transmitter</text><rect x="134" y="40" width="70" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="169" y="61" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Switch</text><rect x="248" y="40" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="294" y="61" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">One antenna</text><line x1="112" y1="57" x2="134" y2="57" stroke="var(--ink)" stroke-width="1.25"/><path d="M127.7 54L134 57L127.7 60" fill="none" stroke="var(--ink)" stroke-width="1.25"/><line x1="204" y1="52" x2="248" y2="52" stroke="var(--ink)" stroke-width="1.25"/><path d="M241.7 49L248 52L241.7 55" fill="none" stroke="var(--ink)" stroke-width="1.25"/><line x1="248" y1="62" x2="204" y2="62" stroke="var(--ink)" stroke-width="1.25"/><path d="M210.3 65L204 62L210.3 59" fill="none" stroke="var(--ink)" stroke-width="1.25"/><rect x="116" y="104" width="106" height="34" rx="6" fill="none" stroke="var(--trace)" stroke-width="2"/><text x="169" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Matched filter</text><line x1="169" y1="74" x2="169" y2="104" stroke="var(--ink)" stroke-width="1.25"/><path d="M172 97.7L169 104L166 97.7" fill="none" stroke="var(--ink)" stroke-width="1.25"/><rect x="20" y="164" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="66" y="185" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Copy of pulse</text><line x1="66" y1="164" x2="116" y2="130" stroke="var(--ink)" stroke-width="1.25"/><path d="M109.1 131L116 130L112.5 136.1" fill="none" stroke="var(--ink)" stroke-width="1.25"/><line x1="66" y1="74" x2="66" y2="164" stroke="var(--mut)" stroke-width="1" stroke-dasharray="4 4"/><rect x="248" y="104" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="294" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Peak in time</text><line x1="222" y1="121" x2="248" y2="121" stroke="var(--ink)" stroke-width="1.25"/><path d="M241.7 118L248 121L241.7 124" fill="none" stroke="var(--ink)" stroke-width="1.25"/><text x="294" y="156" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">R = c × t ÷ 2</text></svg><svg viewBox="0 0 360 210" role="img" aria-label="FMCW"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">FMCW</text><rect x="20" y="40" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="66" y="61" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Transmitter</text><rect x="248" y="40" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="294" y="61" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">TX antenna</text><line x1="112" y1="57" x2="248" y2="57" stroke="var(--ink)" stroke-width="1.25"/><path d="M241.7 54L248 57L241.7 60" fill="none" stroke="var(--ink)" stroke-width="1.25"/><rect x="20" y="104" width="92" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="66" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">RX antenna</text><rect x="134" y="104" width="70" height="34" rx="6" fill="none" stroke="var(--trace)" stroke-width="2"/><text x="169" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Mixer</text><line x1="112" y1="121" x2="134" y2="121" stroke="var(--ink)" stroke-width="1.25"/><path d="M127.7 118L134 121L127.7 124" fill="none" stroke="var(--ink)" stroke-width="1.25"/><line x1="169" y1="57" x2="169" y2="94" stroke="var(--ink)" stroke-width="1.25"/><line x1="169" y1="92" x2="169" y2="104" stroke="var(--ink)" stroke-width="1.25"/><path d="M172 97.7L169 104L166 97.7" fill="none" stroke="var(--ink)" stroke-width="1.25"/><text x="177" y="86" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">copy of sweep</text><rect x="226" y="104" width="48" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="250" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Filter</text><line x1="204" y1="121" x2="226" y2="121" stroke="var(--ink)" stroke-width="1.25"/><path d="M219.7 118L226 121L219.7 124" fill="none" stroke="var(--ink)" stroke-width="1.25"/><rect x="292" y="104" width="48" height="34" rx="6" fill="none" stroke="var(--trace)" stroke-width="2"/><text x="316" y="125" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">FFT</text><line x1="274" y1="121" x2="292" y2="121" stroke="var(--ink)" stroke-width="1.25"/><path d="M285.7 118L292 121L285.7 124" fill="none" stroke="var(--ink)" stroke-width="1.25"/><rect x="216" y="164" width="124" height="34" rx="6" fill="none" stroke="var(--mut)" stroke-width="1.25"/><text x="278" y="185" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">Peak in frequency</text><line x1="316" y1="138" x2="316" y2="164" stroke="var(--ink)" stroke-width="1.25"/><path d="M319 157.7L316 164L313 157.7" fill="none" stroke="var(--ink)" stroke-width="1.25"/><text x="200" y="185" text-anchor="end" fill="var(--ink)" font-size="12" font-weight="400">R = c × f × T ÷ 2B</text></svg><figcaption>From antenna to range. The green blocks turn the echo into a peak.</figcaption></figure>
<!-- /fig -->

Both are matched filters. Mixing first makes the hardware simpler: for targets out to 20 km, the FMCW radar digitises beats up to 33.4 MHz instead of its full 250 MHz.

## Range

The pulsed radar turns delay into range:

```
R = c × t ÷ 2
```

The FMCW radar first turns the beat into a delay. The sweep climbs B ÷ T hertz every second, so:

```
f = (B ÷ T) × t        t = f × T ÷ B
R = c × f × T ÷ (2B)
```

For the example sweep, every 1 MHz of beat is 600 m.

## Range resolution

Both radars follow the same rule:

```
ΔR = c ÷ (2B)
```

For the pulse, 1 ÷ B is the width of the compressed spike. For the sweep, two beats separate when one completes at least one more cycle per sweep than the other, a difference of 1 ÷ T hertz. Put that into the range formula and T cancels:

```
ΔR = c × (1 ÷ T) × T ÷ (2B) = c ÷ (2B)
```

The pulsed radar gets 1 m from 150 MHz, and the FMCW radar 0.6 m from 250 MHz. With equal bandwidth they would be equal.

<!-- fig:peaks -->
<figure class="panels"><svg viewBox="0 0 360 200" role="img" aria-label="Pulsed: matched filter output"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">Pulsed: matched filter output</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><path d="M20 157.7L20.7 156.9L21.5 156L22.2 155.2L22.9 154.4L23.6 153.6L24.4 152.8L25.1 152L25.8 151.3L26.5 150.6L27.3 150L28 149.3L28.7 148.8L29.5 148.2L30.2 147.8L30.9 147.4L31.6 147L32.4 146.7L33.1 146.5L33.8 146.3L34.5 146.3L35.3 146.2L36 146.3L36.7 146.4L37.5 146.6L38.2 146.9L38.9 147.3L39.6 147.7L40.4 148.2L41.1 148.7L41.8 149.3L42.5 150L43.3 150.8L44 151.6L44.7 152.4L45.5 153.3L46.2 154.2L46.9 155.2L47.6 156.2L48.4 157.2L49.1 157.7L49.8 156.7L50.5 155.6L51.3 154.6L52 153.5L52.7 152.5L53.5 151.5L54.2 150.5L54.9 149.5L55.6 148.6L56.4 147.7L57.1 146.8L57.8 146.1L58.5 145.3L59.3 144.7L60 144.1L60.7 143.6L61.5 143.2L62.2 142.9L62.9 142.6L63.6 142.4L64.4 142.4L65.1 142.4L65.8 142.5L66.5 142.8L67.3 143.1L68 143.5L68.7 144L69.5 144.6L70.2 145.3L70.9 146.1L71.6 147L72.4 148L73.1 149.1L73.8 150.2L74.5 151.4L75.3 152.6L76 154L76.7 155.3L77.5 156.7L78.2 157.8L78.9 156.3L79.6 154.8L80.4 153.3L81.1 151.8L81.8 150.3L82.5 148.8L83.3 147.3L84 145.8L84.7 144.4L85.5 143.1L86.2 141.8L86.9 140.6L87.6 139.4L88.4 138.4L89.1 137.4L89.8 136.5L90.5 135.8L91.3 135.1L92 134.6L92.7 134.2L93.5 134L94.2 133.9L94.9 133.9L95.6 134.1L96.4 134.5L97.1 134.9L97.8 135.6L98.5 136.4L99.3 137.4L100 138.5L100.7 139.8L101.5 141.3L102.2 142.9L102.9 144.7L103.6 146.6L104.4 148.6L105.1 150.8L105.8 153.1L106.5 155.6L107.3 157.9L108 155.2L108.7 152.4L109.5 149.5L110.2 146.6L110.9 143.5L111.6 140.4L112.4 137.3L113.1 134.1L113.8 130.9L114.5 127.7L115.3 124.4L116 121.2L116.7 118L117.5 114.8L118.2 111.6L118.9 108.5L119.6 105.5L120.4 102.5L121.1 99.7L121.8 96.9L122.5 94.2L123.3 91.7L124 89.3L124.7 87L125.5 84.8L126.2 82.9L126.9 81L127.6 79.4L128.4 77.9L129.1 76.6L129.8 75.5L130.5 74.6L131.3 73.8L132 73.3L132.7 73L133.5 72.8L134.2 72.8L134.9 73.1L135.6 73.5L136.4 74.1L137.1 74.9L137.8 75.8L138.5 77L139.3 78.3L140 79.8L140.7 81.4L141.5 83.2L142.2 85.1L142.9 87.1L143.6 89.3L144.4 91.6L145.1 94L145.8 96.4L146.5 99L147.3 101.6L148 104.2L148.7 106.9L149.5 109.7L150.2 112.4L150.9 115.2L151.6 118L152.4 120.7L153.1 123.5L153.8 126.2L154.5 128.8L155.3 131.4L156 134L156.7 136.5L157.5 138.8L158.2 141.1L158.9 143.3L159.6 145.4L160.4 147.4L161.1 149.3L161.8 151L162.5 152.7L163.3 154.2L164 155.6L164.7 156.8L165.5 157.9L166.2 157.1L166.9 156.2L167.6 155.5L168.4 154.9L169.1 154.4L169.8 154.1L170.5 153.8L171.3 153.7L172 153.7L172.7 153.7L173.5 153.9L174.2 154.1L174.9 154.4L175.6 154.8L176.4 155.3L177.1 155.8L177.8 156.3L178.5 156.8L179.3 157.4L180 158L180.7 157.4L181.5 156.8L182.2 156.3L182.9 155.8L183.6 155.3L184.4 154.8L185.1 154.4L185.8 154.1L186.5 153.9L187.3 153.7L188 153.7L188.7 153.7L189.5 153.8L190.2 154.1L190.9 154.4L191.6 154.9L192.4 155.5L193.1 156.2L193.8 157.1L194.5 157.9L195.3 156.8L196 155.6L196.7 154.2L197.5 152.7L198.2 151L198.9 149.3L199.6 147.4L200.4 145.4L201.1 143.3L201.8 141.1L202.5 138.8L203.3 136.5L204 134L204.7 131.4L205.5 128.8L206.2 126.2L206.9 123.5L207.6 120.7L208.4 118L209.1 115.2L209.8 112.4L210.5 109.7L211.3 106.9L212 104.2L212.7 101.6L213.5 99L214.2 96.4L214.9 94L215.6 91.6L216.4 89.3L217.1 87.1L217.8 85.1L218.5 83.2L219.3 81.4L220 79.8L220.7 78.3L221.5 77L222.2 75.8L222.9 74.9L223.6 74.1L224.4 73.5L225.1 73.1L225.8 72.8L226.5 72.8L227.3 73L228 73.3L228.7 73.8L229.5 74.6L230.2 75.5L230.9 76.6L231.6 77.9L232.4 79.4L233.1 81L233.8 82.9L234.5 84.8L235.3 87L236 89.3L236.7 91.7L237.5 94.2L238.2 96.9L238.9 99.7L239.6 102.5L240.4 105.5L241.1 108.5L241.8 111.6L242.5 114.8L243.3 118L244 121.2L244.7 124.4L245.5 127.7L246.2 130.9L246.9 134.1L247.6 137.3L248.4 140.4L249.1 143.5L249.8 146.6L250.5 149.5L251.3 152.4L252 155.2L252.7 157.9L253.5 155.6L254.2 153.1L254.9 150.8L255.6 148.6L256.4 146.6L257.1 144.7L257.8 142.9L258.5 141.3L259.3 139.8L260 138.5L260.7 137.4L261.5 136.4L262.2 135.6L262.9 134.9L263.6 134.5L264.4 134.1L265.1 133.9L265.8 133.9L266.5 134L267.3 134.2L268 134.6L268.7 135.1L269.5 135.8L270.2 136.5L270.9 137.4L271.6 138.4L272.4 139.4L273.1 140.6L273.8 141.8L274.5 143.1L275.3 144.4L276 145.8L276.7 147.3L277.5 148.8L278.2 150.3L278.9 151.8L279.6 153.3L280.4 154.8L281.1 156.3L281.8 157.8L282.5 156.7L283.3 155.3L284 154L284.7 152.6L285.5 151.4L286.2 150.2L286.9 149.1L287.6 148L288.4 147L289.1 146.1L289.8 145.3L290.5 144.6L291.3 144L292 143.5L292.7 143.1L293.5 142.8L294.2 142.5L294.9 142.4L295.6 142.4L296.4 142.4L297.1 142.6L297.8 142.9L298.5 143.2L299.3 143.6L300 144.1L300.7 144.7L301.5 145.3L302.2 146.1L302.9 146.8L303.6 147.7L304.4 148.6L305.1 149.5L305.8 150.5L306.5 151.5L307.3 152.5L308 153.5L308.7 154.6L309.5 155.6L310.2 156.7L310.9 157.7L311.6 157.2L312.4 156.2L313.1 155.2L313.8 154.2L314.5 153.3L315.3 152.4L316 151.6L316.7 150.8L317.5 150L318.2 149.3L318.9 148.7L319.6 148.2L320.4 147.7L321.1 147.3L321.8 146.9L322.5 146.6L323.3 146.4L324 146.3L324.7 146.2L325.5 146.3L326.2 146.3L326.9 146.5L327.6 146.7L328.4 147L329.1 147.4L329.8 147.8L330.5 148.2L331.3 148.8L332 149.3L332.7 150L333.5 150.6L334.2 151.3L334.9 152L335.6 152.8L336.4 153.6L337.1 154.4L337.8 155.2L338.5 156L339.3 156.9L340 157.7" fill="none" stroke="var(--trace)" stroke-width="1.75"/><text x="136.4" y="52" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">10,497 m</text><text x="223.6" y="52" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">10,500 m</text><text x="136.4" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">69.98 µs</text><text x="223.6" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">70.00 µs</text><text x="20" y="194" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">Axis: delay. 20 ns between the peaks</text></svg><svg viewBox="0 0 360 200" role="img" aria-label="FMCW: FFT output"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">FMCW: FFT output</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><path d="M20 155.9L20.7 156.2L21.5 156.4L22.2 156.4L22.9 156.3L23.6 156L24.4 155.6L25.1 155.2L25.8 154.8L26.5 154.3L27.3 154L28 153.6L28.7 153.3L29.5 153.1L30.2 152.9L30.9 152.8L31.6 152.8L32.4 152.8L33.1 152.9L33.8 153L34.5 153.3L35.3 153.5L36 153.9L36.7 154.3L37.5 154.7L38.2 155.1L38.9 155.6L39.6 156L40.4 156.2L41.1 156.3L41.8 156.1L42.5 155.7L43.3 155.2L44 154.7L44.7 154.2L45.5 153.7L46.2 153.2L46.9 152.8L47.6 152.5L48.4 152.2L49.1 151.9L49.8 151.8L50.5 151.7L51.3 151.7L52 151.8L52.7 152L53.5 152.3L54.2 152.6L54.9 153L55.6 153.5L56.4 154L57.1 154.5L57.8 155.1L58.5 155.6L59.3 155.9L60 156L60.7 155.8L61.5 155.3L62.2 154.7L62.9 154.1L63.6 153.4L64.4 152.8L65.1 152.2L65.8 151.6L66.5 151.2L67.3 150.8L68 150.5L68.7 150.2L69.5 150.1L70.2 150.1L70.9 150.2L71.6 150.4L72.4 150.7L73.1 151.1L73.8 151.6L74.5 152.2L75.3 152.9L76 153.6L76.7 154.3L77.5 155L78.2 155.5L78.9 155.7L79.6 155.4L80.4 154.8L81.1 154L81.8 153.1L82.5 152.2L83.3 151.3L84 150.5L84.7 149.7L85.5 149L86.2 148.4L86.9 147.9L87.6 147.5L88.4 147.3L89.1 147.2L89.8 147.3L90.5 147.5L91.3 147.9L92 148.4L92.7 149L93.5 149.8L94.2 150.7L94.9 151.7L95.6 152.8L96.4 153.8L97.1 154.8L97.8 155.3L98.5 155L99.3 154L100 152.7L100.7 151.3L101.5 149.8L102.2 148.4L102.9 147L103.6 145.6L104.4 144.4L105.1 143.3L105.8 142.3L106.5 141.5L107.3 141L108 140.6L108.7 140.4L109.5 140.5L110.2 140.9L110.9 141.5L111.6 142.3L112.4 143.5L113.1 144.9L113.8 146.5L114.5 148.4L115.3 150.5L116 152.6L116.7 154.3L117.5 154.4L118.2 152.3L118.9 149.3L119.6 146L120.4 142.4L121.1 138.6L121.8 134.8L122.5 130.9L123.3 126.9L124 122.9L124.7 119L125.5 115.1L126.2 111.3L126.9 107.6L127.6 104L128.4 100.7L129.1 97.5L129.8 94.6L130.5 91.9L131.3 89.5L132 87.5L132.7 85.7L133.5 84.2L134.2 83.1L134.9 82.4L135.6 82L136.4 81.9L137.1 82.2L137.8 82.9L138.5 83.9L139.3 85.3L140 87L140.7 88.9L141.5 91.2L142.2 93.8L142.9 96.6L143.6 99.6L144.4 102.8L145.1 106.2L145.8 109.8L146.5 113.4L147.3 117.2L148 121L148.7 124.8L149.5 128.6L150.2 132.3L150.9 135.9L151.6 139.5L152.4 142.8L153.1 145.9L153.8 148.6L154.5 150.8L155.3 152.1L156 152.2L156.7 151.2L157.5 149.9L158.2 148.4L158.9 147L159.6 145.7L160.4 144.7L161.1 143.9L161.8 143.2L162.5 142.8L163.3 142.6L164 142.6L164.7 142.8L165.5 143.1L166.2 143.6L166.9 144.2L167.6 144.9L168.4 145.6L169.1 146.4L169.8 147.1L170.5 147.9L171.3 148.5L172 149L172.7 149.4L173.5 149.6L174.2 149.6L174.9 149.6L175.6 149.4L176.4 149.2L177.1 149L177.8 148.8L178.5 148.6L179.3 148.5L180 148.5L180.7 148.5L181.5 148.6L182.2 148.8L182.9 149L183.6 149.2L184.4 149.4L185.1 149.6L185.8 149.6L186.5 149.6L187.3 149.4L188 149L188.7 148.5L189.5 147.9L190.2 147.1L190.9 146.4L191.6 145.6L192.4 144.9L193.1 144.2L193.8 143.6L194.5 143.1L195.3 142.8L196 142.6L196.7 142.6L197.5 142.8L198.2 143.2L198.9 143.9L199.6 144.7L200.4 145.7L201.1 147L201.8 148.4L202.5 149.9L203.3 151.2L204 152.2L204.7 152.1L205.5 150.8L206.2 148.6L206.9 145.9L207.6 142.8L208.4 139.5L209.1 135.9L209.8 132.3L210.5 128.6L211.3 124.8L212 121L212.7 117.2L213.5 113.4L214.2 109.8L214.9 106.2L215.6 102.8L216.4 99.6L217.1 96.6L217.8 93.8L218.5 91.2L219.3 88.9L220 87L220.7 85.3L221.5 83.9L222.2 82.9L222.9 82.2L223.6 81.9L224.4 82L225.1 82.4L225.8 83.1L226.5 84.2L227.3 85.7L228 87.5L228.7 89.5L229.5 91.9L230.2 94.6L230.9 97.5L231.6 100.7L232.4 104L233.1 107.6L233.8 111.3L234.5 115.1L235.3 119L236 122.9L236.7 126.9L237.5 130.9L238.2 134.8L238.9 138.6L239.6 142.4L240.4 146L241.1 149.3L241.8 152.3L242.5 154.4L243.3 154.3L244 152.6L244.7 150.5L245.5 148.4L246.2 146.5L246.9 144.9L247.6 143.5L248.4 142.3L249.1 141.5L249.8 140.9L250.5 140.5L251.3 140.4L252 140.6L252.7 141L253.5 141.5L254.2 142.3L254.9 143.3L255.6 144.4L256.4 145.6L257.1 147L257.8 148.4L258.5 149.8L259.3 151.3L260 152.7L260.7 154L261.5 155L262.2 155.3L262.9 154.8L263.6 153.8L264.4 152.8L265.1 151.7L265.8 150.7L266.5 149.8L267.3 149L268 148.4L268.7 147.9L269.5 147.5L270.2 147.3L270.9 147.2L271.6 147.3L272.4 147.5L273.1 147.9L273.8 148.4L274.5 149L275.3 149.7L276 150.5L276.7 151.3L277.5 152.2L278.2 153.1L278.9 154L279.6 154.8L280.4 155.4L281.1 155.7L281.8 155.5L282.5 155L283.3 154.3L284 153.6L284.7 152.9L285.5 152.2L286.2 151.6L286.9 151.1L287.6 150.7L288.4 150.4L289.1 150.2L289.8 150.1L290.5 150.1L291.3 150.2L292 150.5L292.7 150.8L293.5 151.2L294.2 151.6L294.9 152.2L295.6 152.8L296.4 153.4L297.1 154.1L297.8 154.7L298.5 155.3L299.3 155.8L300 156L300.7 155.9L301.5 155.6L302.2 155.1L302.9 154.5L303.6 154L304.4 153.5L305.1 153L305.8 152.6L306.5 152.3L307.3 152L308 151.8L308.7 151.7L309.5 151.7L310.2 151.8L310.9 151.9L311.6 152.2L312.4 152.5L313.1 152.8L313.8 153.2L314.5 153.7L315.3 154.2L316 154.7L316.7 155.2L317.5 155.7L318.2 156.1L318.9 156.3L319.6 156.2L320.4 156L321.1 155.6L321.8 155.1L322.5 154.7L323.3 154.3L324 153.9L324.7 153.5L325.5 153.3L326.2 153L326.9 152.9L327.6 152.8L328.4 152.8L329.1 152.8L329.8 152.9L330.5 153.1L331.3 153.3L332 153.6L332.7 154L333.5 154.3L334.2 154.8L334.9 155.2L335.6 155.6L336.4 156L337.1 156.3L337.8 156.4L338.5 156.4L339.3 156.2L340 155.9" fill="none" stroke="var(--trace)" stroke-width="1.75"/><text x="136.4" y="52" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">10,497 m</text><text x="223.6" y="52" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="400">10,500 m</text><text x="136.4" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">17.495 MHz</text><text x="223.6" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">17.500 MHz</text><text x="20" y="194" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">Axis: beat frequency. 5 kHz between the peaks</text></svg><figcaption>Two equal boats, 3 m apart. Calculated without noise.</figcaption></figure>
<!-- /fig -->

The FMCW peaks are narrower only because the sweep covers more bandwidth.

## Speed

Movement shifts the echo by the Doppler frequency:

```
f_d = 2 × v ÷ λ
```

Both radars measure it by comparing many pulses or many sweeps. With one look every 1 ms, the fastest speed read without ambiguity is:

```
v = ± λ ÷ (4 × T)
```

T is the time between pulses or between sweeps. That gives ± 7.4 m/s for the pulsed radar and ± 7.2 m/s for the FMCW radar.

In a single FMCW sweep, the Doppler shift adds to the beat, and range reads slightly wrong:

```
range error = f₀ × T × v ÷ B
```

A boat closing at 10 m/s shifts the beat by about 0.7 kHz, which is about 0.4 m. Once the speed is known, the error can be removed.

## Close targets

<!-- fig:close -->
<figure class="panels"><svg viewBox="0 0 360 200" role="img" aria-label="Pulsed: blind while sending"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">Pulsed: blind while sending</text><rect x="20" y="84" width="48" height="74" fill="var(--mut)" opacity="0.55"/><rect x="68" y="84" width="272" height="74" fill="var(--trace)" opacity="0.14"/><text x="20" y="74" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">blind to 3 km</text><text x="340" y="74" text-anchor="end" fill="var(--ink)" font-size="12" font-weight="400">can detect</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><text x="20" y="176" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">0</text><text x="180" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">10</text><text x="340" y="176" text-anchor="end" fill="var(--mut)" font-size="12" font-weight="400">20 km</text></svg><svg viewBox="0 0 360 200" role="img" aria-label="FMCW: leakage near zero"><text x="20" y="18" text-anchor="start" fill="var(--ink)" font-size="14" font-weight="600">FMCW: leakage near zero</text><rect x="20" y="84" width="320" height="74" fill="var(--trace)" opacity="0.14"/><rect x="20" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.6"/><rect x="24" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.5041666666666665"/><rect x="28" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.4166666666666667"/><rect x="32" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.33749999999999997"/><rect x="36" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.2666666666666667"/><rect x="40" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.2041666666666666"/><rect x="44" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.15"/><rect x="48" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.10416666666666664"/><rect x="52" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.06666666666666668"/><rect x="56" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.0375"/><rect x="60" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.01666666666666666"/><rect x="64" y="84" width="4.3" height="74" fill="var(--mut)" opacity="0.00416666666666667"/><text x="20" y="74" text-anchor="start" fill="var(--ink)" font-size="12" font-weight="400">leakage hides weak targets</text><text x="340" y="74" text-anchor="end" fill="var(--ink)" font-size="12" font-weight="400">can detect</text><line x1="20" y1="158" x2="340" y2="158" stroke="var(--mut)" stroke-width="1.25"/><text x="20" y="176" text-anchor="start" fill="var(--mut)" font-size="12" font-weight="400">0</text><text x="180" y="176" text-anchor="middle" fill="var(--mut)" font-size="12" font-weight="400">10</text><text x="340" y="176" text-anchor="end" fill="var(--mut)" font-size="12" font-weight="400">20 km</text></svg><figcaption>The first 20 km. The blind zone is to scale. How far leakage reaches depends on the radar, so its shading is only a sketch.</figcaption></figure>
<!-- /fig -->

The pulsed radar cannot listen while it sends, which hides the first stretch:

```
blind range = c × T ÷ 2
```

For 20 µs that is 3 km. Many radars cover it with a separate short pulse.

The FMCW radar has no such gap. Its problem is leakage: some of the transmitted signal enters the receiver directly and appears as a strong peak near zero range. Separate transmit and receive antennas reduce it.

## Worked example: a boat at 10.5 km

| Step | Pulsed | FMCW |
|---|---|---|
| Echo delay | 2 × 10.5 km ÷ c = 70 µs | 2 × 10.5 km ÷ c = 70 µs |
| Slope, B ÷ T | 150 MHz ÷ 20 µs = 7.5 MHz per µs | 250 MHz ÷ 1 ms = 0.25 MHz per µs |
| Measured | 70 µs | 70 × 0.25 = 17.5 MHz |
| Back to range | 70 µs × c ÷ 2 = 10.5 km | 17.5 MHz × 600 m per MHz = 10.5 km |
| Resolution | c ÷ (2 × 150 MHz) = 1 m | c ÷ (2 × 250 MHz) = 0.6 m |
| Energy | 200 W × 20 µs = 4 mJ | 4 W × 1 ms = 4 mJ |
| Compression, B × T | 3,000 = 34.8 dB | 250,000 = 54 dB |

The larger B × T does not make the FMCW radar see farther. It makes up for the lower power. With equal energy, antenna, target and receiver noise, both detect about equally far.

## All parameters

| Parameter | Relation | Pulsed | FMCW |
|---|---|---|---|
| Transmission | | pulse, then listening | continuous |
| On time, T | chosen | 20 µs | 1 ms |
| Repeats every | PRI or sweep time | 1 ms | 1 ms |
| Duty cycle | on time ÷ repeat time | 2% | about 100% |
| Bandwidth, B | stop − start | 150 MHz | 250 MHz |
| Range resolution | c ÷ 2B | 1 m | 0.6 m |
| Peak power | chosen | 200 W | 4 W |
| Average power | peak × duty cycle | 4 W | 4 W |
| Range comes from | | delay | beat frequency |
| Range processing | | matched filter | mixer and FFT |
| Signal to digitise | | 150 MHz wide | up to 33.4 MHz for 20 km |
| Blind range | c × T ÷ 2, pulsed only | 3 km | none from timing |
| Unambiguous range | c × repeat time ÷ 2 | 150 km | 150 km from timing; the highest beat usually limits it first |
| Unambiguous speed | ± λ ÷ (4 × repeat time) | ± 7.4 m/s | ± 7.2 m/s |
| Antennas | | usually one, shared | usually separate |
| Main weakness | | high peak power, blind range | leakage |
| Typical uses | | air traffic, weather, long-range surveillance | car radar, level gauges, ground and coastal surveillance |

## Summary

- Pulsed radar measures a delay. FMCW radar measures a frequency that stands for the same delay.
- Bandwidth sets how fine the detail is: c ÷ (2B) for both.
- Energy sets how far the radar sees. A pulse gets it from power, a sweep from time.
- A pulse hides close targets while it is being sent. A sweep has to fight its own leakage.
