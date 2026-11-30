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

**PS Vue app licence was revoked by Sony starting from 13.50. Vue-After-Free is available only for firmwares up to 13.04**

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

## Requirements
~~*A network connection of any kind is required, before trying to run Vue please connect to a local network even if it does not have internet.*~~

No longer needed!

### For Jailbroken PS4
  * Fake or legit activated PS4 user account.
  * Possibly internet access one-time.
  * Or USB flash drive or FTP access to the console.

  * Optionally, PKG files PlayStation Vue 1.01 base and 1.24 patch. [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)   


### Setup Instructions
<details>
<summary>Connecting to the internet (if you don't know).</summary>

  1. Navigate to Settings > System > Automatic Downloads, and uncheck "Featured Content", "System Software Update Files" and "Application Update Files".
  2. Navigate to **Settings > Network > Set Up Internet Connection**
  3. Choose your connection type:
     - **Use WiFi** > **Custom** Scroll to the bottom and select **Set Up Manually** > **Enter Manually** Enter your network name then set security to "WPA-PSK/WPA2-PSK and put in the password" Proceed to the next step.
     - **Use a LAN Cable** > **Custom**: Proceed to the next step.
  4. **IP Address Settings** Choose `Automatic`.
  5. **DHCP Host Name** Choose `Do not Specify`.
  6. **DNS Settings** Choose `Manual`.
  7. Set **Primary DNS** to `62.210.38.117` (leave Secondary DNS blank). This is the Nomadic DNS which blocks Sony servers and allows a normal internet connection.
  8. **MTU Settings** Choose "Automatic", **Proxy Server** Choose "Do Not Use".
  9. Press **Test Internet Connection** wait for the connection to establish. 
> [!NOTE]
> If you get an IP Address but do not get an internet connection then the 62.210... DNS is working. IF you get a successful internet connection it has failed to apply due to limitations in your local network.
* The internet connection failing does not indicate that it actually cannot connect to the internet, it just means the PS4 cannot communicate with Sony servers which is the point of the DNS.

</details>

### Installation (`vaf-install` payload, or without)


<details>
<summary>WebKitty</summary>

* **Setup**

  1. Jailbreak your console.
  2. Press down to get to the payloads.
  3. Go to `Homebrew` tab.
  4. Execute `PlayStation Vue v1.24` to install Vue app
    * It might take multiply tries to install it. If it says any errors or doesn't download 1.24 patch after base, execute it again.

  
  5. *If you haven't already activated your account* -- Execute `Apollo Save Tool` to install Apollo.
  6. Open Apollo, then fake activate your account by going to `User Tools` -> `Activate PS4 Accounts`, and follow the instruction and then, exit. *(**Dumbed down:** press R2 then X and then keep pressing `O` till you are asked if you want to exit to the XMB accept with `X` then restart the console and jailbreak again.)*
  7. Execute `Vue-After-Slop (vaf-install)` to setup VAF.
  8. You are done!

* **Post-install**

  9. To load GoldHEN payload in `/data/`, place it in the root of your USB storage, plug it in PS4. It will be loaded from `/data/` in the future so you do not need the USB after the first time. (But WebKitty might've done this already!)
  10. Go to home screen, go to Vue app, run the exploit by pressing on the jailbreak button or configure auto-start. Auto-close can be also enabled.

</details>

<details>
<summary>Manually loading files in.</summary>

* **Setup**

  1. Jailbreak your console.
  2. *If you haven't already activated your account* -- Download [Apollo Save Tool](https://github.com/bucanero/apollo-ps4/releases/latest) and open it, then fake activate your account by going to `User Tools` -> `Activate PS4 Accounts`, and follow the instruction and then, exit. *(**Dumbed down:** press R2 then X and then keep pressing `O` till you are asked if you want to exit to the XMB accept with `X` then restart the console and jailbreak again.)*
  3. Download PS Vue 1.01 pkg and 1.24 patch and place them on the USB or `/data/pkg/`. [Download](https://www.mediafire.com/file/45owcabezln2ykm/CUSA00960.zip/file)
  4. Go to [Vue-After-Slop releases](https://github.com/TheVorkMan/vue-after-slop/releases/latest/) and download .zip file from the latest release.
  5. Go to [vaf-install releases](https://github.com/TheVorkMan/vaf-install/releases/latest/) and download .bin file from the latest release.

* **Installation**

  7. Install PS Vue pkgs from package installer. Press `Yes` when it asks if you want to install it again (only for 1.01) then install the 1.24 patch.
    * Make sure `Enable Background Installation` in GoldHEN's `Debug Settings` is off!

* **Payload**

  8. Place `vaf-install.zip` in `/data/vaf-install/` or on your USB in `vaf-install/`
  9. Place `vaf-install.elf` payload in `/data/payloads/` or on your USB in `payloads/`
  9. Go to GoldHEN Settings -> `Utilities` -> `PayLoader` -> `PayLoader manager` -> Find `vaf-install` -> Execute it.

* **Usage**

  10. To load GoldHEN payload in `/data/`, place it in the root of your USB storage, plug it in PS4. It will be loaded from `/data/` in the future so you do not need the USB after the first time. (But WebKitty might've done this already!)
  11. Run the exploit by pressing on the jailbreak button or configure auto-start. Auto-close can be also enabled.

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
  9. Install PS Vue pkgs from package installer. Press `Yes` when it asks if you want to install it again (only for 1.01) then install the 1.24 patch.
  * Make sure `Enable Background Installation` in GoldHEN's `Debug Settings` is off!

* **Usage**

  10. To load GoldHEN payload in `/data/`, place it in the root of your USB storage, plug it in PS4. It will be loaded from `/data/` in the future so you do not need the USB after the first time.
  11. Reboot your console then open PS Vue you will be told "This service requires you to sign in to PlayStation Network" press OK to continue, run the exploit by pressing on the jailbreak button or configure auto-start. Auto-close can be also enabled.

* **Post-install**

  12. Lastly, there is `icon0.png` and `pic1.png`, which contains a custom icon. If you'd like to set it up - FTP `icon0.png` and `pic1.png` to `/user/appmeta/CUSA00960`, overwrite original with the custom one, delete `.dds` files from that folder and then reboot the console to see (but suspend also works).

</details>

Updating existing Vue-After-Free:
- Just execute `Vue-After-Slop (vaf-install)` payload from WebKitty Homebrew tab!

# FAQ & Troubleshooting

> [!NOTE]
> You're a very beautiful, know that!

**Q: Do I need an internet connection?**
No, with the latest update the problem was erased entirely! But you still need it if you need to download VAF files :3

**Q: I am getting "There is a network communication issue" error.**
Update your VAF.

**Q: I am getting "This service requires you to sign in to PlayStation Network" even after install VAF, how can I fix it?**
Your Vue app most likely updated. This usually happens when not using a DNS or blocking Sony servers. You will have to delete and reinstall it.

**Q: I ran Vue and the app crashed?**
If the app crashes the exploit hasn't been loaded, restart the console and try again.

**Q: I ran Vue and my console shutdown, what do I do?**
If a kernel panic occurred you may need to press the power button on your console twice (with some delay between), then retry running the exploit.

**Q: Can I run the jailbreak offline?**
Yes, now you can!

**Q: My Vue loads too slow (takes almost a minute). How do I fix it?**
Most probably something is up with app's cache. Uninstalling Vue app, reinstalling the app and reapplying installation of Vue-After-Free afterwards should fix it.


# Building

Now a proper script exist:

```sh
./tools/build.sh                 # dist/ and build/download0.dat (256 MB)
./tools/build.sh --skip-image    # dist/ only, for a quick babel round trip
./tools/build.sh --with-save     # ... plus localstorage.aes for the save patch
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
- [XxXJoker13XxX](https://github.com/Salru13) — Made VuE-patch and shared it's source with me. Used his Offline bootstrap method.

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
