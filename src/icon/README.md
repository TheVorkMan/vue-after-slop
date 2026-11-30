# How to make .dds using ImageMagick:
Due to caching which limits color range, gradient on app splash looks quite ugly.
We can pass DirectDraw Surface (.dds) to address it, in DXT1 and noise it up with ImageMagick.

Example command:

```
magick pic1.png \
  -alpha off -attenuate 0.05 +noise Gaussian \
  -define dds:compression=dxt1 -define dds:mipmaps=0 \
  pic1.dds
```
