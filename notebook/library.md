---
id: library
title: Library
level: reference
links: ["[[Standing waves and VSWR]]", "[[Rubber duck antenna]]"]
---

Other places that explain radio well: simulations to play with, books to look things up in, courses, videos and
the tools engineers use. Each one says what it is good for and which chapter it goes with. All free unless marked.

## Simulations

- **[PhET: Radio Waves & Electromagnetic Fields](https://phet.colorado.edu/en/simulations/radio-waves)** (University
  of Colorado). Shake an electron in one antenna and watch another electron far away answer. The simplest version of
  chapters 1 and 8. Older Java simulation; it may need Java to run.
- **[Falstad: Antenna simulation](https://falstad.com/antenna/directions.html)** and
  **[Falstad: 2D electromagnetic waves](https://falstad.com/emwave1/directions.html)** (Paul Falstad). Computed fields
  around antennas of different lengths, and waves meeting walls and slits. Goes with chapters 3 and 7.
- **[MIT TEAL: a visual tour of classical electromagnetism](https://web.mit.edu/8.02T/www/802TEAL3D/visualizations/guidedtour/Tour.htm)**
  (MIT 8.02). 3D field-line animations of charges, currents and light, made for MIT's first-year physics course. Goes
  with chapters 1 and 2.

## Books

- **[Feynman Lectures on Physics, Vol. II, ch. 21: Solutions of Maxwell's equations with currents and charges](https://www.feynmanlectures.caltech.edu/II_21.html)**
  (free online). Derives the field of a moving charge, the same Liénard–Wiechert fields that chapter 1 computes.
- **Purcell and Morin, *Electricity and Magnetism*, 3rd ed.** (Cambridge, 2013; paid). Its radiation chapter draws the
  field lines of a charge that starts and stops, the picture behind chapter 1's "One jolt" step.
- **Balanis, *Antenna Theory: Analysis and Design*, 4th ed.** (Wiley, 2016; paid). The standard antenna textbook:
  dipoles, monopoles, patterns, gain and feed resistance. Chapters 2, 3 and the bench's antenna stage.
- **Pozar, *Microwave Engineering*, 4th ed.** (Wiley, 2012; paid). Transmission lines, reflection, VSWR and matching.
  Chapter 4 and [[Standing waves and VSWR]].
- **[ARRL: antenna modeling](https://www.arrl.org/antenna-modeling)** and *The ARRL Antenna Book* (paid). Practical
  antennas as radio amateurs build them: whips, ground planes, feed lines.

## Courses

- **[MIT OpenCourseWare 6.013: Electromagnetics and Applications](https://ocw.mit.edu/courses/6-013-electromagnetics-and-applications-spring-2009/)**
  (MIT, spring 2009). Full lecture notes on waves, transmission lines and antennas. The engineering depth behind
  chapters 2 to 4.

## Videos

- **[Veritasium: The Big Misconception About Electricity](https://www.veritasium.com/videos/2021/11/19/the-big-misconception-about-electricity)**
  (2021). Energy travels in the fields around a wire, not inside it: the Poynting vector S that our violet arrows show.
  It caused a long argument among engineers; [EEVblog's analysis](https://www.eevblog.com/2021/11/29/eevblog-1439-analysing-veritasiums-electricity-misconceptions-video/)
  is worth watching after it. Goes with chapter 4.

## Engineering tools

- **[openEMS](https://docs.openems.de/intro.html)**. Free, open-source FDTD solver for antennas and circuits: the
  professional version of what chapter 4's switch-on simulation does along one line.
- **[4nec2](https://www.qsl.net/4nec2/Home.htm)**. Free antenna modeller built on NEC (Windows). Draw a wire antenna,
  get its pattern, gain and feed impedance; a good check on the bench's numbers.
