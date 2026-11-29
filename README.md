<p align="center">
    <img width="25%" height="25%" alt="logo2" src="https://github.com/user-attachments/assets/b0fc00d0-48d1-47d4-86ef-f6ee15d459f2" />
</p>

<h1 align="center"> Vue-After-Slop </h1>
<p  align="center">
    Vue-After-Free, but purple.
</p>

# What this fork does ?
This fork refactors many parts of original implementations and ports a new kernel exploit, and it's supposed to be chained with another Userland exploit (such as Slopkit or the previous Vue-After-Free installation) to be installed. So only the Manual method left. **It was made largerly relying on AI code.**

Also check out [vaf-install](https://github.com/TheVorkMan/vaf-install) which was designed for this project!

# Vue After Free Userland  
CVE-2017-7117 is used for the userland, and has been chained with Lapse and Afterglow kernel exploits.

**PS Vue app licence was revoked by Sony starting from the system starting with 13.50. Vue-After-Free is available only for firmwares up to 13.04**

## Vulnerability Scope
KEX = Kernel Exploit
| vue-after-free (Userland) | Afterglow (KEX) | Lapse (KEX) |
| :------------------------ | :-------------- | :---------- |
| **5.05–13.04**                | 1.01-14.02     | 1.01–12.02  |

* Afterglow is default for firmwares starting from 12.50, has support down to 8.00. Can be less stable than lapse in some cases. Still wasn't properly tested, so it's still experimental.
* Lapse is default for firmwares starting from 7.00 up to 12.02.
* Userland was tested to work from 7.00 up to 13.04.

# Introduction 
The Playstation Vue exploit (Vue-After-Free), is a userland exploit, which utilizes Vue's WebKit vulnerability, that is an entry point for executing Kernel-level exploits.

And it's also fast (compared to BD-JB, loading Slopkit website from cache). How fast it is? *Vue app load and jailbreak time is 10 seconds on average.* 

It's, also, stable.
Below are requirments and instructions on how to install Vue-After-Free.

Usually the Vue exploit uses the save file to load jailbreak data from the HDD, if the data becomes corrupted making you stuck on "There is a network communication issue" error" the Vue save backup can be used to recover (or reloaded in app through Apollo).

## Requirements

### For Jailbroken PS4
  * Any kind of network connection to launch the app.
  * Fake or legit activated PS4 user account.
  * FTP access to the console.
  * USB flash drive.

  * PlayStation Vue 1.01 base and 1.24 patch. (Referred to as "PS Vue or Vue" later in the guide). [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)   

# Setup Instructions

### Connecting to the internet.
  1. Navigate to Settings > System > Automatic Downloads, and uncheck "Featured Content", "System Software Update Files" and "Application Update Files".
  2. Navigate to **Settings > Network > Set Up Internet Connection**
  3. Choose your connection type:
     - **Use WiFi** > **Custom** Scroll to the bottom and select **Set Up Manually** > **Enter Manually** Enter your network name then set security to "WPA-PSK/WPA2-PSK and put in the password" Proceed to the next step.
     - **Use a LAN Cable** > **Custom**: Proceed to the next step.
  4. **IP Address Settings** Choose `Automatic`.
  5. **DHCP Host Name** Choose `Do not Specify`.
  6. **DNS Settings** Choose `Manual`.
  7. Set **Primary DNS** to `127.0.0.2` or `62.210.38.117` (leave Secondary DNS blank). 127.0.0.2 will limit your to local network connections only, while the 62.210.. DNS is the Nomadic DNS which blocks Sony servers and allow a normal internet connection.
  8. **MTU Settings** Choose "Automatic", **Proxy Server** Choose "Do Not Use".
  9. Press **Test Internet Connection** wait for the connection to establish. 
> [!NOTE]
> If you get an IP Address but do not get an internet connection then the 62.210... DNS is working. IF you get a successful internet connection it has failed to apply due to limitations in your local network. Please use the 127.0.0.2 DNS.
* The internet connection failing does not indicate that it actually cannot connect to the internet, it just means the PS4 cannot communicate with Sony servers which is the point of the DNS.



### Installation (`vaf-install` payload, or without)
A network connection of any kind is required, before trying to run Vue please connect to a local network even if it does not have internet. [Connection Instructions](https://github.com/Vuemony/vue-after-free?tab=readme-ov-file#connecting-to-the-internet)

*WebKitty is Coming Soon™!*

<details>
<summary>Manually loading files in.</summary>

* **Setup**

  1. Jailbreak your console.
  2. Enable FTP.
  3. Download PS Vue 1.01 pkg and 1.24 patch and place them on the USB. [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)
  5. Go to [vaf-install releases](https://github.com/TheVorkMan/vaf-install/releases/latest) and download .elf file from the latest release.

* **Installation**

  6. Download PS Vue 1.01 pkg and 1.24 patch and place them on the USB or in `/data/pkg/`. [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)
  7. Install PS Vue pkgs from package installer. Press `Yes` when it asks if you want to install it again (only for 1.01) then install the 1.24 patch.
    * Make sure `Enable Background Installation` in GoldHEN's `Debug Settings` is off!

* **Payload**

  8. Place `vaf-install.elf` payload in `/data/payloads/`
  9. Go to GoldHEN Settings -> `Utilities` -> `PayLoader` -> `LaunchPad` -> Find `vaf-install.elf` -> Execute it.

* **Usage**

  10. To load GoldHEN payload in `/data/`, place it in the root of your USB storage, plug it in PS4. It will be loaded from `/data/` in the future so you do not need the USB after the first time. (But WebKitty might've done this already!)
  11. Reboot your console then open PS Vue you will be told "This service requires you to sign in to PlayStation Network" press OK to continue, run the exploit by pressing on the jailbreak button or configure auto-start. Auto-close can be also enabled.

* **Post-install**

  12. Backup the current save file to a USB via the console settings! (`Application Saved Data Management` -> `Saved Data in System Storage` -> `Copy to USB Storage Device` -> Choose your USB if asked -> Select `Playstation Vue` -> Select `Application Data` -> Press `Copy` -> Overwrite if asked )
  13. After jailbreaking, run the [np-fake-signin](https://github.com/Vuemony/vue-after-free/blob/main/README.md#np-fake-signin) payload to avoid the PSN pop-up (included in `/data/payloads`).

</details>

<details>
<summary>Fully manual (old)</summary>

* **Console Setup**

  1. Jailbreak your console.
  2. Enable FTP.
  3. Install Apollo Save Tool. [Download](https://github.com/TheVorkMan/vaf-install/releases/latest)
  4. Download PS Vue 1.01 pkg and 1.24 patch and place them on the USB. [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)
  5. Open Apollo Save Tool and fake activate your account by going to `User Tools` -> `Activate PS4 Accounts`, and follow the instruction and then, exit. *(Explained: press R2 then X and then keep pressing `O` till you are asked if you want to exit to the XMB accept with `X` then restart the console and jailbreak again.)*
  6. Connect to the console with FTP.
  
* **Vue-After-Free installation**

  7. Download the `vaf-install.zip` from releases. Unpack it.
  8. Go to the following path with FTP `/user/download/CUSA00960/` (create path if needed) and place `download0.dat` there.
  9. On your USB unpack the save.zip ( or FTP to `/data/fakeusb/` ). The files will show up in USB Saves as if it is a real USB. It can be toggled in *Apollo Save Tool* `Settings` > `USB Saves Sources` to be the only thing displayed even while a real USB is plugged in.
  10. In *Apollo Save Tool* go to `USB Saves`, select `Application Data   CUSA00960` and choose the option `Copy save game to HDD`.
  11. Install PS Vue pkgs from package installer. Press `Yes` when it asks if you want to install it again (only for 1.01) then install the 1.24 patch.
  * Make sure `Enable Background Installation` in GoldHEN's `Debug Settings` is off!

* **Usage**

  12. To load GoldHEN payload in `/data/`, place it in the root of your USB storage, plug it in PS4. It will be loaded from `/data/` in the future so you do not need the USB after the first time.
  13. Reboot your console then open PS Vue you will be told "This service requires you to sign in to PlayStation Network" press OK to continue, run the exploit by pressing on the jailbreak button or configure auto-start. Auto-close can be also enabled.

* **Post-install**

  14. Backup the current save file to a USB via the console settings! (`Application Saved Data Management` -> `Saved Data in System Storage` -> `Copy to USB Storage Device` -> Choose your USB if asked -> Select `Playstation Vue` -> Select `Application Data` -> Press `Copy` -> Overwrite if asked )
  15. After jailbreaking, run the [np-fake-signin](https://github.com/Vuemony/vue-after-free/blob/main/README.md#np-fake-signin) payload to avoid the PSN pop-up (include it in `/data/payloads`).
  16. Lastly, there is `icon0.png` and `pic1.png`, which contains a custom icon. If you'd like to set it up - FTP `icon0.png` and `pic1.png` to `/user/appmeta/CUSA00960`, overwrite original with the custom one, delete `.dds` files from that folder and then reboot the console to see (but suspend also works).

</details>

Updating existing Vue-After-Free:
- Download the `vaf-install.elf` from [vaf-install releases](https://github.com/TheVorkMan/vaf-install/releases/latest) and place it in `/data/payloads`, and then just go to GoldHEN Settings -> `Utilities` -> `PayLoader` -> `LaunchPad` -> Find `vaf-install.elf` -> And execute it.

# FAQ & Troubleshooting

> [!NOTE]
> The Vue save file may occasionally reset. To avoid issues please copy the encrypted save to a USB, from the PS4 settings menu for the user that is used to run the jailbreak, for easy future recovery.

> [!IMPORTANT]
> DO NOT change your np environment via Debug Settings, it will cause you to be unable to use a backup save file. And makes it incompatible with the current fake sign in payload. 

**Q: Do I need an internet connection?**
You need any form of a network connection, not specifically internet. You can use your mobile phone hotspot or anyting else available. Vue will not launch the exploit without a network connection and will display "There was a problem connecting to the internet". Please see [Connection Instructions](https://github.com/Vuemony/vue-after-free?tab=readme-ov-file#connecting-to-the-internet). **It's not possible to fix.**

**Q: I am getting "There is a network communication issue" error.**
This indicates that either Vue has updated or your save file has reset. Use your own profile backup's save, to a USB and import it with the PS4 saved data management. Or if all the internal data, just readd everything. It is recommended to keep a copy of it which is signed to your main user or a spare user. For more specific instructions see the [Gettting the jailbreak again](https://github.com/Vuemony/vue-after-free#getting-the-jailbreak-again) section.

**Q: I am getting "This service requires you to sign in to PlayStation Network" even after replacing the save file, how can I fix it?**
Your Vue app most likely updated. This usually happens when not using a DNS or blocking Sony servers. You will have to delete and reinstall it.

**Q: I ran Vue and the app crashed?**
If the app crashes the exploit hasn't been loaded, restart the console and try again.

**Q: I ran Vue and my console shutdown, what do I do?**
If a kernel panic occurred you may need to press the power button on your console twice (with some delay between), then retry running the exploit.

**Q: Can I run the jailbreak offline?**
No. PS Vue requires any form of network connection. **Internet** is not required, so you can use any network like home WiFi, a hotspot from your mobile phone, a network from a microcontroller like ESP32, or an Ethernet network from a repurposed PPPwn device.

**Q: My Vue loads too slow (takes almost a minute). How do I fix it?**
Most probably something is up with app's cache. Uninstalling Vue app, reinstalling the app and reapplying installation of Vue-After-Free afterwards should fix it.


# Building

Now a proper script exist:

```sh
./tools/build.sh                 # dist/ and build/download0.dat (256 MB)
./tools/build.sh --skip-image    # dist/ only, for a quick babel round trip
```

`dist/download0` is the tree the console mounts: the compiled `.js`, the boot script, the themes with
their art, the manifest and the empty folders the app writes into. `dist/savedata/localstorage.aes` is
the encrypted save, and `build/download0.dat` is the UFS2 image itself.

`build/vaf-install.zip` is the archive the `vaf-install` payload installs from: `download0.dat.zip`
(the image inside a zip of its own), `localstorage.aes` from `dist/savedata`, `icon0.png` from
`src/icon` and `fake-signin.bin` from `src/payloads`. The image has to be built, so
`--skip-image` does not write the archive.

It needs `npm`, `python3` with `cryptography` (`apt install python3-cryptography` on Ubuntu 24.04, or
`pip install -r requirements.txt`), and `curl` plus `unzip` to fetch UFS2Tool the first time. The image
is packed by UFS2Tool, so no root and no FreeBSD machine are needed. `npm run build` alone only runs
babel, without the staging `tools/build.sh` does.

# Credits (people that made implementations included in this project, and just helped me)

- [well0nez](https://github.com/well0nez) — Afterglow original implementation
- [ArabPixel](https://github.com/ArabPixel) — WebKitty, of course!
- [Null](https://github.com/footyhamad) — Massive help with testing 12.50
- [XxXJoker13XxX](https://github.com/Salru13) — Made VuE-patch and shared it's source with me

# Credits (original VAF team)

- [c0w-ar](https://github.com/c0w-ar/) — Lapse and NetCtrl porting, Reverse Engineering
- [earthonion](https://github.com/earthonion) — UI, initial JS injection, Payload host, Netctrl porting, binloader, Reverse engineering and remote installer
- [ufm42](https://github.com/ufm42) — Userland Exploit and reverse engineering
- [D-Link Turtle](https://github.com/iMrDJAi) — General support for userland exploition
- [Gezine](https://github.com/gezine) — Local JS method and PSN bypass research
- [Helloyunho](https://github.com/Helloyunho) — TypeScript port, Reverse Engineering
- [Dr.Yenyen](https://github.com/DrYenyen) — Extensive testing, quality control, end‑user support/ideas, system backup and extended storage method
- [AlAzif](https://github.com/Al-Azif) — Reference for exploit table, retail application advice, Lapse AIO Fix kpatches and 12.50-13.00 kpatches
- abc — Lapse
- [ArabPixel](https://github.com/ArabPixel) — Various contributions
- [Lua Loader project](https://github.com/shahrilnet/remote_lua_loader) — Remote Lua loader foundation
- [Cryptogenic](https://github.com/Cryptogenic/PS4-6.20-WebKit-Code-Execution-Exploit) — Refence for CVE-2018-4441
- [rebelle3](https://github.com/rebelle3/cve-2017-7117) — Reference for CVE-2017-7117
