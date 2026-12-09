# Prewitt Studio

Aplikasi web sederhana untuk mempelajari deteksi tepi citra menggunakan operator Prewitt. Tidak perlu instalasi atau server: buka `index.html` di browser modern.

## Cara menggunakan

1. Buka `index.html`.
2. Pilih gambar atau seret gambar ke area unggah (JPG, PNG, WEBP, GIF, atau BMP; maksimal 20 MB).
3. Atur **Ambang batas** untuk menyaring tepi yang lemah.
4. Aktifkan **Tepi biner** untuk menampilkan hasil hitam-putih.
5. Pilih **Unduh PNG** untuk menyimpan hasil.

Pemrosesan gambar dilakukan di browser; gambar tidak diunggah ke server.

## Metode

Gambar diubah ke grayscale, lalu dikonvolusi dengan kernel Prewitt horizontal dan vertikal:

```text
Gx = [-1  0  1]    Gy = [-1 -1 -1]
     [-1  0  1]         [ 0  0  0]
     [-1  0  1]         [ 1  1  1]
```

Magnitudo gradien dihitung dengan `sqrt(Gx² + Gy²)`. Ambang batas digunakan untuk menghilangkan respons yang lemah.
