## Signal, feed line, antenna, path

Every radio link passes through the same four stages, and a loss in one cannot be told from a loss in another at the receiver.

- **Signal.** A carrier at one frequency, or a carrier with modulation. Modulation gives it bandwidth: a plain carrier is a single line in the spectrum, and a Wi-Fi channel is at least 20 MHz wide.
- **Feed line.** The cable has loss, and a mismatch at its end reflects part of the wave. The sum of the forward and reflected waves is a standing wave.
- **Antenna.** Its length in wavelengths sets the pattern, gain and feed resistance. An antenna cut for one band is usually a poor match in another.
- **Path.** Power spreads over a growing sphere, 6 dB less for each doubling of distance, and walls take their share.

EIRP joins the first three: transmit power minus line and mismatch loss, plus antenna gain. The last stage compares the received power with the receiver's sensitivity. What remains is the link margin.

## Model

Dipole and monopole antennas with a sinusoidal current. The rubber duck is treated as a quarter-wave whip. Antenna reactance is not included when the load is linked to the antenna, and the path is free space plus walls without fading. Orange is the electric field, cyan the magnetic field and violet the power.
