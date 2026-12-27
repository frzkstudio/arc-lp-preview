# Arc LP · Pratinjau likuiditas

Bagaimana komposisi dua aset berubah ketika harga melewati batas rentang? Demo ini menghitung tiga skenario dengan jumlah awal yang sama. Kedua aset simulasi menggunakan enam desimal.

Jalankan `node demo.mjs` dengan Node.js 24. Tidak perlu memasang paket tambahan.

| Tick harga | Hasil | Aset yang digunakan |
|---:|---|---|
| −600 | BELOW_RANGE | Pertama |
| 0 | IN_RANGE | Keduanya |
| 600 | ABOVE_RANGE | Kedua |

[Modul perhitungan](math.ts) memakai BigInt dan representasi harga Q96. [Demo](demo.mjs) menguji angka di atas batas presisi Number, pecahan yang terlalu panjang, serta batas rentang yang sama.

Saya mengadaptasi bagian perhitungan dari backend Arc LP berbantuan AI. Perhitungan mengikuti konsep TickMath Uniswap V3. Seluruh input bersifat sintetis dan demo berjalan tanpa koneksi jaringan.

[Portofolio lainnya](https://github.com/frzkstudio/portofolio)
