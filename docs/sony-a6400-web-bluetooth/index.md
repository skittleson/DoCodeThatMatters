## Introduction

**Sony A6000/A6400 series:** Part 1 (modernization) · [Part 2: More Hacks](/hacking-sony-a6000-more/) · [Part 3: Tethered Raspberry Pi](/sony-camera-part3/) · [Research & Community Resources](/sony-a6000-a6400-research/)

Sony's Imaging Edge Mobile app can control my a6400 over Bluetooth. It pairs, it fires the shutter, it works. The problem is that it is an app. A big one with a login and a cloud account and a history of Sony killing the features it wants gone. I did not want to install an app to take a picture with my own camera.

So I did the other thing. I pulled the app apart, found the BLE protocol it speaks, and rebuilt the interesting parts as a static web page. The page lives on GitHub Pages with no build step, no dependencies, and no backend. Open it in Chrome, press connect, fire the shutter. The camera takes the photo.

Here is the whole trail: the protocol hunt, the pairing dead end, the menu setting that broke everything, and the PWA itself.

## The protocol hunt

Sony does not document its BLE protocol. But Imaging Edge Mobile is an APK, and APKs decompile. I pulled the app apart and read the Bluetooth stack in `com.sony.playmemories.mobile.btconnection`.

The first useful thing I found was the characteristic map. The camera exposes three services. The 16-bit short UUIDs expand to the Bluetooth base UUID (`0000xxxx-0000-1000-8000-00805f9b34fb`):

| Service | Characteristics | Purpose |
|---|---|---|
| `8000FF00` | FF01 (write), FF02 (notify) | Remote control: shutter, focus, record, zoom |
| `8000DD00` | DD11 (write), DD01 (notify), DD21 (read) | Location tagging |
| `8000EE00` | EE01 (write) | Device info (writes are a no-op) |

With the map in hand I cross-checked against `freemote` (an open-source Sony controller) and a writeup by Greg Leeds, then verified everything against the live camera. The byte values below came from a working shutter fire, not from documentation.

The shutter sequence is four writes on FF01:

```text
01 07   focus start
01 09   shutter start
01 08   shutter end
01 06   focus end
```

And the camera answers on FF02. `02 A0 20` means the shutter fired. That notification was the moment the whole project clicked: the camera was talking, I just had not been listening correctly.

## The menu setting that broke everything

I burned a full afternoon on this. The camera would not answer the shutter sequence, and I assumed the protocol was wrong. It was not. The camera menu has a setting, Network → Send to Smartphone → Smartphone Connection, and it must be ON. With it off, the camera never responds.

The other trap: the camera only advertises BLE while it is sitting on the connection screen (Network → Send to Smartphone). A camera that is merely powered on will not appear in scans at all. My phone's Chrome chooser was greying out "Pair" and I thought the browser was broken. It was the camera.

## Pairing without the browser

Chrome will not pair this camera. The pairing has to happen at the BlueZ layer, and then the browser reuses the bond. On Linux that is a three-line recipe:

```bash
bluetoothctl
agent NoInputNoOutput
pair E8:E8:B7:34:98:A6
```

Just Works, no PIN prompt. The browser cannot do this part, but it does not need to. Once the camera is bonded, the page calls `navigator.bluetooth.getDevices()` and reconnects with no gesture at all. The one-time cost is a single real click on the first connect; every connect after that is silent.

## The PWA

The page is a single HTML file plus two small ES modules, served from GitHub Pages. No build step, no dependencies, no server. The controls:

- **Shutter** with the FF01 sequence above, and a live status board that decodes the FF02 notifications (`3F` focus, `A0` shutter, `D5` recording).
- **Record** start/stop, **AF-ON**, focus hold, zoom tele/wide, focus in/out, and two custom keys.
- **Location tagging.** The browser's own geolocation fills the lat/lon fields, and the page pushes the 91-byte DD11 payload automatically when the camera connects. Coordinates go in as int32 little-endian (degrees × 1e7) at byte offsets 11 and 15, with UTC date and time after.

A few things that cost me real time, in case you hit them:

- **Flatpak Chromium has no Web Bluetooth at all.** Check `navigator.bluetooth` before debugging anything else. The absence looks nothing like a camera problem.
- **Never probe over USB.** Several gphoto2 paths crash the a6400 firmware. Confirmed multiple times on this hardware. BLE or Wi-Fi Direct only.
- **BLE MTU 23 fragments the location payload.** The 91-byte DD11 write needs MTU ≥ 127 or chunked writes, and bleak defaults to 23.
- **CDP cannot pre-grant Bluetooth.** `Browser.grantPermissions` rejects it, so automated testing of the connect flow is off the table. Real clicks only.

## What is left

The shutter and the controls are done. The rest of the camera surface is Wi-Fi Direct: MEXI/ScalarWebAPI JSON-RPC for liveview and image transfer. BLE carries control and location only, and this camera does not expose the `8000CC00` service that would let BLE carry more.

The page is live at `skittleson.github.io/sony-ble-remote`. The full byte-level command table is documented in the `sony-alpha-ble` skill I built from this work. If you have an a6xxx or a7 III and want to try it, the protocol section above is the whole story. Tell me what happens.