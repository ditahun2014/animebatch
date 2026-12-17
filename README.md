# AnimeBatch (situs statis)

Website katalog anime subtitle Indonesia bergaya tema katalog AnimeBatch:
header biru, hero slider, panel Hot Series Update / Latest Release, sidebar
widget (Filter Search, Popular, Genres, Ongoing, New Series, Movies,
Seasons), mode gelap default dengan toggle mode terang, live search, dan
bookmark. Seluruh kode (HTML/CSS/JS) ditulis orisinal; yang ditiru hanya
tata letak dan perilaku umumnya.

Episode diputar melalui **embed resmi YouTube** dari kanal **Muse Indonesia**
dan **Ani-One Indonesia** — situs ini tidak menyimpan atau mengunggah ulang
berkas video apa pun. Poster, judul default, dan rating mengikuti
**MyAnimeList**.

## Menjalankan

Butuh Node.js >= 18, tanpa dependensi tambahan.

```bash
npm run build     # generate situs ke dist/
npm run dev       # build + serve di http://localhost:3003
npm run preview   # serve hasil build yang sudah ada
```

## Deploy ke Cloudflare Pages

1. Push folder proyek ini ke repo GitHub.
2. Di Cloudflare Pages, buat proyek baru dari repo tersebut.
3. Isi pengaturan build:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Deploy. Tidak perlu environment variable apa pun.

## Struktur

```
data/anime.json   # katalog + metadata situs (sumber data utama)
build.mjs         # generator seluruh halaman statis
src/styles.css    # stylesheet (gelap default + mode terang)
src/app.js        # slider, live search, tab, bookmark, filter, surprise me
src/favicon.svg
dist/             # hasil build (jangan diedit manual)
```

Halaman yang dihasilkan: beranda + pagination `/page/2/` dst, detail
`/anime/<slug>/`, episode `/anime/<slug>/episode-<n>/`, `/anime-lists/`,
`/genre-lists/`, arsip genre `/tag/<genre>/`, `/popular/`, `/bookmark/`,
`/advanced-search/`, `/search/`, `/schedule/`, `/disclaimer/`, blog
`/blog/` + artikel, `404.html`, `sitemap.xml`, `robots.txt`, dan
`search-index.json` untuk live search/filter di sisi klien.

## Mengubah katalog

Edit `data/anime.json`, lalu `npm run build`. Field penting per anime:
`title` (judul default MyAnimeList), `titleId`/`titleEnglish`/`altTitle`/
`titleJapanese` (alias untuk pencarian), `slug`, `posterUrl` (poster MAL),
`rating`, `type` (`TV`/`Movie`/`OVA`), `status` (`Ongoing`/`Completed`),
`year`, `season`, `studio`, `duration`, `genres[]`, `synopsis`, `channel`
(`Muse Indonesia`/`Ani-One Indonesia`), `scheduleDay`/`scheduleTime`, dan
`episodes[]` berisi `number`, `title`, `youtubeId` (ID video dari kanal
resmi), `date`, serta `embeddable: false` bila pemilik video mematikan
embed (halaman episode akan menampilkan tombol "Tonton di YouTube").

## Placeholder yang harus diganti sebelum publikasi

Di `data/anime.json` bagian `site`:

- `baseUrl` — masih `https://example.com`, ganti dengan domain asli
  (dipakai untuk canonical, Open Graph, dan sitemap).
- `email` — masih `halo@example.com`.
- `name` / `tagline` — nama "AnimeBatch" masih placeholder; ganti dengan
  nama/logo final pilihanmu bila perlu.

## Catatan sumber data

- Poster, judul, dan rating: MyAnimeList.
- Episode: embed resmi YouTube Muse Indonesia / Ani-One Indonesia.
- Situs ini tidak berafiliasi dengan Themesia, MyAnimeList, Muse, Ani-One,
  atau YouTube.
