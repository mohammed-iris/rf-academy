## Reflection on a feed line

A cable carries power as a wave with a fixed ratio of voltage to current, its characteristic impedance Z₀. If the antenna impedance Z<sub>L</sub> differs from Z₀, part of the wave turns back. The reflection coefficient gives the share:

Γ = (Z<sub>L</sub> − Z₀) / (Z<sub>L</sub> + Z₀)

The forward and reflected waves keep moving, but their sum has fixed high points and low points. The low points sit half a wavelength apart. In RG-58 at 2.4 GHz that is 4.1 cm.

## VSWR and return loss

VSWR is the highest voltage on the line divided by the lowest: (1 + |Γ|) / (1 − |Γ|). Return loss states the same reflection in decibels: −20 log₁₀ |Γ|.

| VSWR | Return loss | Power reflected |
|---|---|---|
| 1.2 | 20.8 dB | 0.8% |
| 1.5 | 14.0 dB | 4.0% |
| 2 | 9.5 dB | 11.1% |
| 3 | 6.0 dB | 25% |

A 73 Ω dipole on 50 Ω cable gives a VSWR of 1.46 and reflects 3.5% of the power. An open or shorted end reflects all of it.

## Model

Lossless line, transmitter matched to the cable. A real cable weakens the reflected wave on its way back, so a VSWR meter at the radio reads better than the antenna really is.
