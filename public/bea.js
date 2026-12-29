"use strict";

// ELEMENT CHATBOT

const panel = $("#panel");
const log = $("#log");
const talk = $("#talk");

// MENAMPILKAN PESAN

function say(text, cls = "") {
    el(log, "p", text, cls);

    log.scrollTop = log.scrollHeight;
}

// MEMPROSES PERTANYAAN PENGGUNA

async function answer(q) {

    // SAPAAN

    if (
        /^(halo|hai|hi|pagi|siang|malam)\b[! .]*$/.test(q)
    ) {
        return "Halo! Aku bisa bantu cari layanan, cek jadwal, atau lihat antrean.";
    }

    // CARA MEMBATALKAN BOOKING

    if (/batal/.test(q)) {
        return "Di menu Booking, pilih Batalkan. Hanya pemilik reservasi berstatus Menunggu yang bisa membatalkan sebelum jam mulai.";
    }

    // CARA MEMBUAT BOOKING

    if (
        /cara|langkah/.test(q) &&
        !q.includes("daftar")
    ) {
        return "Masuk sebagai pelanggan, buka Layanan, pilih jadwal, lalu konfirmasi. Nomor antrean muncul di Booking.";
    }

    // CARA REGISTER

    if (
        /daftar akun|registrasi|cara daftar/.test(q)
    ) {
        return "Pilih Daftar di halaman masuk. Gunakan email aktif dan nomor HP sepanjang 10–15 digit.";
    }

    // MEMERIKSA LOGIN

    if (!me) {
        return "Masuk dulu untuk melihat harga, jadwal, atau reservasi. Kamu juga bisa bertanya cara pesan.";
    }

    // INFORMASI BOOKING DAN ANTREAN

    if (
        /booking|reservasi|antre|antri|status/.test(q)
    ) {
        const data = await api("booking");

        // Ringkasan booking untuk admin

        if (admin) {
            const statuses = [
                "Menunggu",
                "Diproses",
                "Selesai",
                "Dibatalkan"
            ];

            return statuses.map(status =>
                status +
                " · " +
                data.filter(
                    x => x.status_booking === status
                ).length
            ).join("\n");
        }

        // Informasi reservasi milik pelanggan

        return data.slice(0, 4).map(x =>
            x.nomor_antrean +
            " · " +
            x.status_booking +
            "\n" +
            x.nama_layanan +
            " · " +
            slot(x)
        ).join("\n\n") || "Belum ada reservasi.";
    }

    // INFORMASI JADWAL

    if (
        /jadwal|slot|kapan|besok|hari ini|kosong/.test(q)
    ) {
        let date = q.match(
            /\d{4}-\d{2}-\d{2}/
        )?.[0] || "";

        // Waktu Indonesia Barat

        if (
            !date &&
            /besok|hari ini/.test(q)
        ) {
            const offset = q.includes("besok")
                ? 31
                : 7;

            date = new Date(
                Date.now() + offset * 3600000
            ).toISOString().slice(0, 10);
        }

        const data = await api(
            "jadwal?tersedia_saja=true" +
            (date ? "&tanggal=" + date : "")
        );

        if (!data.length) {
            return "Belum ada slot tersedia untuk pilihan itu.";
        }

        return (
            "Slot tersedia (maks. 5)\n" +
            data.slice(0, 5)
                .map(slot)
                .join("\n")
        );
    }

    // PENCARIAN NAMA LAYANAN

    const words = q
        .split(/[^a-z0-9]+/)
        .filter(word => word.length > 2);

    const all = await api("layanan");

    const hits = all.filter(x =>
        words.some(word =>
            (
                x.nama_layanan +
                " " +
                (x.kategori?.nama_kategori || "")
            )
            .toLowerCase()
            .includes(word)
        )
    );

    // INFORMASI HARGA DAN DURASI

    if (
        hits.length ||
        /layanan|harga|perawatan|murah|biaya|durasi/.test(q)
    ) {
        const data = hits.length
            ? hits
            : all;

        if (!data.length) {
            return "Katalog layanan masih kosong.";
        }

        const result = data
            .sort((a, b) => a.harga - b.harga)
            .slice(0, 5)
            .map(x =>
                x.nama_layanan +
                " · " +
                rupiah(x.harga) +
                " · " +
                x.durasi_menit +
                " menit"
            )
            .join("\n");

        return (
            (hits.length
                ? "Yang cocok"
                : "Dari katalog") +
            " · maks. 5\n" +
            result
        );
    }

    // PERTANYAAN DI LUAR TOPIK

    return "Coba tanya harga layanan, jadwal besok, atau status booking.";
}

// MENGIRIM PERTANYAAN

async function ask(question) {
    const q = question.trim();

    if (!q) return;

    say(q, "mine");

    const reply = el(
        log,
        "p",
        "Sebentar…"
    );

    try {
        reply.textContent = await answer(
            q.toLowerCase()
        );
    } catch (error) {
        reply.textContent = error.message;
    }

    log.scrollTop = log.scrollHeight;
}

// MEMBUKA DAN MENUTUP CHATBOT

function toggle() {
    panel.hidden = !panel.hidden;

    if (!panel.hidden) {
        talk.querySelector("input").focus();
    }
}

// TOMBOL CHATBOT

$("#chat").onclick = toggle;

$("#close").onclick = toggle;

// FORM PENGIRIMAN PESAN

talk.onsubmit = e => {
    e.preventDefault();

    ask(
        talk.querySelector("input").value
    );

    talk.reset();
};

// PESAN PEMBUKA

say(
    "Halo, aku Bea! Mau cek harga perawatan atau cari slot yang tersedia?"
);

// QUICK REPLIES

for (const q of [
    "Cara pesan",
    "Harga",
    "Jadwal",
    "Booking"
]) {
    btn(
        $("#tips"),
        q,
        () => ask(q)
    );
}