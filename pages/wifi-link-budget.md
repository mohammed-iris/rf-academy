## From transmit power to SNR

A link budget adds gains and subtracts losses in decibels:

Received power = transmit power − cable loss + antenna gains − path loss − wall loss

Free-space path loss at distance d in metres and frequency f in MHz is 20 log₁₀ d + 20 log₁₀ f − 27.55 dB. Every doubling of distance costs 6 dB.

## Worked example

| Step | Value |
|---|---|
| Access point power | 20 dBm (100 mW) |
| Antenna gain | +4 dBi, giving an EIRP of 24 dBm |
| Path loss, 15 m at 5.5 GHz | −70.8 dB |
| Walls | −10 dB |
| Received signal | −56.8 dBm |
| Noise floor, 80 MHz with a 6 dB noise figure | −89 dBm |
| SNR | 32 dB |

Thermal noise is −174 dBm in each hertz. Doubling the channel width doubles the noise, so an 80 MHz channel has 6 dB less SNR than a 20 MHz channel at the same power.

The reply matters as much as the download. A phone usually sends less power than an access point, so the uplink often fails first. More access point power does not help it.

## Model

Free-space loss plus a wall allowance, flat noise and flat interference. Fading, adjacent channels and antenna direction are left out. Power limits vary by country.
