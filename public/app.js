"use strict";

// ELEMENT WEBSITE

const $ = s => document.querySelector(s);

const view = $("#view");
const modal = $("dialog");
const nav = $("nav");

let me;
let admin;
let refreshing;
let version = 0;

let session = JSON.parse(
    sessionStorage.getItem("beautime") || "null"
);

// FORMAT RUPIAH

const rupiah = n => Number(n).toLocaleString(
    "id-ID",
    {
        style: "currency",
        currency: "IDR"
    }
);

// FORMAT JADWAL

const slot = x =>
    x.tanggal + " · " +
    x.jam_mulai.slice(0, 5) + "–" +
    x.jam_selesai.slice(0, 5) + " WIB";

const cap = s =>
    s[0].toUpperCase() + s.slice(1);

// MENYIMPAN TOKEN

function save(data) {
    session = {
        access_token: data.access_token,
        refresh_token: data.refresh_token
    };

    sessionStorage.setItem(
        "beautime",
        JSON.stringify(session)
    );
}

// MENGHAPUS SESI

function exit() {
    sessionStorage.removeItem("beautime");
    location.reload();
}

// KONEKSI REST API

async function api(
    path,
    method = "GET",
    body,
    retry = true
) {
    const old = session;

    const headers = {
        "Content-Type": "application/json"
    };

    if (old) {
        headers.Authorization =
            "Bearer " + old.access_token;
    }

    const res = await fetch("/api/" + path, {
        method,
        headers,
        body: JSON.stringify(body)
    });

    const data = await res.json();

    // Refresh token otomatis

    if (
        res.status === 401 &&
        old &&
        retry &&
        path !== "auth/password"
    ) {
        if (session === old) {
            refreshing ??= api(
                "auth/refresh",
                "POST",
                {
                    refresh_token: old.refresh_token
                },
                false
            )
            .then(save)
            .catch(error => {
                exit();
                throw error;
            })
            .finally(() => refreshing = null);

            await refreshing;
        }

        return api(path, method, body, false);
    }

    if (!res.ok || !data.success) {
        throw Error(
            data.message || "Permintaan gagal"
        );
    }

    return data.data;
}

// MEMBUAT ELEMENT HTML

function el(parent, tag, text = "", cls = "") {
    const node = document.createElement(tag);

    node.className = cls;
    node.textContent = text;

    parent.append(node);

    return node;
}

const row = p => el(p, "div", "", "row");

// MEMBUAT BUTTON

function btn(p, text, run, cls = "") {
    const b = el(p, "button", text, cls);

    b.type = "button";

    b.onclick = async () => {
        b.disabled = true;

        try {
            await run();
        } catch (error) {
            alert(error.message);
        } finally {
            b.disabled = false;
        }
    };

    return b;
}

// MEMBUAT INPUT FORM

function field(
    f,
    key,
    label,
    type = "text",
    value = ""
) {
    const wrap = el(f, "label", label);

    const select = Array.isArray(type);

    const n = el(
        wrap,
        select
            ? "select"
            : type === "textarea"
                ? "textarea"
                : "input"
    );

    n.name = key;
    n.required = true;

    if (select) {
        n.add(new Option("Pilih…", ""));

        type.forEach(([id, title]) => {
            n.add(new Option(title, id));
        });
    } else if (n.tagName === "INPUT") {
        n.type = type;
    }

    n.value = value ?? "";

    return n;
}

// SUBMIT FORM

function submit(f, label, run) {
    const b = el(f, "button", label);

    const err = el(f, "div", "", "error");

    err.role = "alert";

    f.onsubmit = async e => {
        e.preventDefault();

        if (b.disabled) return;

        b.disabled = true;
        err.textContent = "";

        try {
            const data = Object.fromEntries(
                new FormData(f)
            );

            await run(data);
        } catch (error) {
            err.textContent = error.message;
        } finally {
            b.disabled = false;
        }
    };
}

// MODAL

function popup(title) {
    modal.replaceChildren();

    const bar = row(modal);

    el(bar, "h3", title).id = "title";

    btn(
        bar,
        "Tutup",
        () => modal.close(),
        "light"
    );

    const f = el(modal, "form");

    modal.showModal();

    return f;
}

// FORM PROFIL

function profile(f, x = {}) {
    field(
        f,
        "nama",
        "Nama lengkap",
        "text",
        x.nama
    );

    field(
        f,
        "email",
        "Email",
        "email",
        x.email
    );

    field(
        f,
        "no_hp",
        "Nomor HP",
        "tel",
        x.no_hp
    ).pattern = "[+]?[0-9]{10,15}";
}

// LOGIN DAN REGISTER

function auth(register = false, message = "") {
    view.replaceChildren();

    const box = el(view, "article");

    el(
        box,
        "small",
        register
            ? "AKUN PELANGGAN"
            : "BEAUTIME MEMBERS"
    );

    el(
        box,
        "h2",
        register
            ? "Buat akun"
            : "Selamat datang"
    );

    if (message) {
        el(box, "p", message);
    }

    const f = el(box, "form");

    if (register) {
        profile(f);
    } else {
        field(f, "email", "Email", "email");
    }

    field(
        f,
        "password",
        "Kata sandi",
        "password"
    ).minLength = register ? 6 : 1;

    submit(
        f,
        register ? "Daftar sekarang" : "Masuk →",
        async data => {
            if (register) {
                await api(
                    "auth/register",
                    "POST",
                    data
                );

                return auth(
                    false,
                    "Akun berhasil dibuat. Silakan masuk."
                );
            }

            const result = await api(
                "auth/login",
                "POST",
                data
            );

            save(result);

            location.reload();
        }
    );

    btn(
        box,
        register
            ? "Sudah punya akun? Masuk"
            : "Belum punya akun? Daftar",
        () => auth(!register),
        "light"
    );
}

// EDIT PROFIL DAN GANTI PASSWORD

function settings() {
    const box = el(view, "article");

    const f = el(box, "form");

    profile(f, me);

    submit(
        f,
        "Simpan profil",
        async data => {
            await api(
                "auth/me",
                "PUT",
                data
            );

            location.reload();
        }
    );

    btn(box, "Ganti kata sandi", () => {
        const form = popup("Ganti kata sandi");

        field(
            form,
            "password_lama",
            "Kata sandi lama",
            "password"
        );

        field(
            form,
            "password_baru",
            "Kata sandi baru",
            "password"
        ).minLength = 6;

        field(
            form,
            "konfirmasi_password",
            "Ulangi kata sandi baru",
            "password"
        );

        submit(
            form,
            "Simpan dan masuk ulang",
            async data => {
                await api(
                    "auth/password",
                    "PUT",
                    data
                );

                exit();
            }
        );
    }, "light");
}

// FORM TAMBAH DAN EDIT DATA ADMIN

async function editor(page, x = {}) {
    const id = x[
        "id_" +
        (page === "pelanggan" ? "user" : page)
    ];

    const categories =
        page === "layanan"
            ? await api("kategori")
            : [];

    if (
        page === "layanan" &&
        !categories.length
    ) {
        return alert("Buat kategori dahulu.");
    }

    const f = popup(
        (id ? "Edit " : "Tambah ") + page
    );

    // PELANGGAN

    if (page === "pelanggan") {
        profile(f, x);

        if (!id) {
            field(
                f,
                "password",
                "Kata sandi awal",
                "password"
            ).minLength = 6;
        }
    }

    // KATEGORI DAN LAYANAN

    if (
        page === "layanan" ||
        page === "kategori"
    ) {
        const k = "nama_" + page;

        field(
            f,
            k,
            "Nama " + page,
            "text",
            x[k]
        );

        field(
            f,
            "deskripsi",
            "Deskripsi",
            "textarea",
            x.deskripsi
        ).required = page === "layanan";

        if (page === "layanan") {
            field(
                f,
                "id_kategori",
                "Kategori",
                categories.map(c => [
                    c.id_kategori,
                    c.nama_kategori
                ]),
                x.id_kategori
            );

            const price = field(
                f,
                "harga",
                "Harga (Rp)",
                "number",
                x.harga
            );

            price.min = price.step = "0.01";

            field(
                f,
                "durasi_menit",
                "Durasi (menit)",
                "number",
                x.durasi_menit
            ).min = 1;
        }
    }

    // JADWAL

    if (page === "jadwal") {
        field(
            f,
            "tanggal",
            "Tanggal",
            "date",
            x.tanggal
        );

        for (const key of ["mulai", "selesai"]) {
            const k = "jam_" + key;

            field(
                f,
                k,
                "Jam " + key + " (WIB)",
                "time",
                x[k]
            ).step = 1;
        }

        field(
            f,
            "status_tersedia",
            "Ketersediaan",
            [
                [true, "Buka"],
                [false, "Tutup"]
            ],
            x.status_tersedia ?? true
        );
    }

    // SIMPAN DATA

    submit(f, "Simpan", async d => {
        for (
            const k of ["jam_mulai", "jam_selesai"]
        ) {
            if (d[k]?.length === 5) {
                d[k] += ":00";
            }
        }

        if (page === "jadwal") {
            d.status_tersedia =
                d.status_tersedia === "true";
        }

        if (page === "layanan") {
            d.id_kategori = Number(d.id_kategori);
            d.durasi_menit = Number(d.durasi_menit);
        }

        if (
            page === "kategori" &&
            !d.deskripsi
        ) {
            d.deskripsi = null;
        }

        await api(
            page + (id ? "/" + id : ""),
            id ? "PUT" : "POST",
            d
        );

        modal.close();

        await show(page);
    });
}

// MENGHITUNG DURASI

function seconds(t) {
    const [h, m, s] = t.split(":").map(Number);

    return h * 3600 + m * 60 + s;
}

// BOOKING PELANGGAN

async function book(x) {
    const schedules = await api(
        "jadwal?tersedia_saja=true"
    );

    const slots = schedules.filter(j =>
        j.bisa_dipesan &&
        seconds(j.jam_selesai) -
        seconds(j.jam_mulai) >=
        x.durasi_menit * 60
    );

    const f = popup(x.nama_layanan);

    el(
        f,
        "p",
        rupiah(x.harga) +
        " · " +
        x.durasi_menit +
        " menit"
    );

    if (!slots.length) {
        return el(
            f,
            "p",
            "Belum ada jadwal yang cukup panjang."
        );
    }

    field(
        f,
        "id_jadwal",
        "Pilih waktu",
        slots.map(j => [
            j.id_jadwal,
            slot(j)
        ])
    );

    submit(
        f,
        "Konfirmasi reservasi",
        async d => {
            const result = await api(
                "booking",
                "POST",
                {
                    id_layanan: x.id_layanan,
                    id_jadwal: Number(d.id_jadwal)
                }
            );

            modal.close();

            await show("booking");

            alert(
                "Nomor antrean " +
                result.nomor_antrean
            );
        }
    );
}

// CARD DATA

function card(grid, page, x) {
    const c = el(grid, "article");

    const id = x[
        "id_" +
        (page === "pelanggan" ? "user" : page)
    ];

    const url = page + "/" + id;

    // CARD BOOKING

    if (page === "booking") {
        el(
            c,
            "small",
            x.nomor_antrean +
            " · " +
            x.status_booking
        );

        el(c, "h3", x.nama_layanan);

        el(
            c,
            "p",
            (admin ? x.nama_pelanggan + "\n" : "") +
            slot(x) +
            "\n" +
            rupiah(x.harga)
        );

        const next = {
            Menunggu: "Diproses",
            Diproses: "Selesai"
        }[x.status_booking];

        // Mengubah status oleh admin

        if (admin && next) {
            btn(c, "Ubah ke " + next, async () => {
                if (
                    !confirm(
                        "Ubah " +
                        x.nomor_antrean +
                        " ke " +
                        next +
                        "?"
                    )
                ) return;

                await api(
                    url,
                    "PUT",
                    {
                        status_booking: next
                    }
                );

                await show(page);
            });
        }

        // Membatalkan booking oleh pelanggan

        if (
            !admin &&
            x.status_booking === "Menunggu" &&
            Date.parse(
                x.tanggal +
                "T" +
                x.jam_mulai +
                "+07:00"
            ) > Date.now()
        ) {
            btn(c, "Batalkan", async () => {
                if (
                    !confirm("Batalkan reservasi ini?")
                ) return;

                await api(url, "DELETE");

                await show(page);
            }, "light");
        }

        return;
    }

    // CARD JADWAL

    if (page === "jadwal") {
        el(
            c,
            "small",
            x.bisa_dipesan
                ? "Tersedia"
                : "Tidak tersedia"
        );

        el(c, "h3", slot(x));
    } else {

        // CARD LAYANAN, KATEGORI, PELANGGAN

        if (page === "layanan") {
            el(
                c,
                "small",
                x.kategori?.nama_kategori
            );
        }

        el(
            c,
            "h3",
            x["nama_" + page] || x.nama
        );

        el(
            c,
            "p",
            page === "pelanggan"
                ? x.email + "\n" + x.no_hp
                : x.deskripsi || ""
        );

        if (page === "layanan") {
            el(
                c,
                "b",
                rupiah(x.harga) +
                " · " +
                x.durasi_menit +
                " menit"
            );

            if (!admin) {
                btn(
                    c,
                    "Pilih jadwal →",
                    () => book(x)
                );
            }
        }
    }

    // BUTTON EDIT DAN DELETE ADMIN

    if (admin) {
        const bar = row(c);

        btn(
            bar,
            "Edit",
            () => editor(page, x),
            "light"
        );

        btn(bar, "Hapus", async () => {
            if (!confirm("Hapus data ini?")) {
                return;
            }

            await api(url, "DELETE");

            await show(page);
        }, "light");
    }
}

// MENU ADMIN

const menus = [
    "beranda",
    "pelanggan",
    "kategori",
    "layanan",
    "jadwal",
    "booking",
    "profil"
];

// MENAMPILKAN HALAMAN

async function show(page, query = "") {
    const v = ++version;

    $("#intro").hidden =
        admin || page !== "layanan";

    nav.replaceChildren();
    view.replaceChildren();

    const menuList = admin
        ? menus
        : ["layanan", "booking", "profil"];

    for (const key of menuList) {
        btn(
            nav,
            cap(key),
            () => show(key),
            key === page ? "active" : ""
        );
    }

    const bar = row(view);

    el(
        bar,
        "h2",
        page === "beranda"
            ? "Halo, " + me.nama
            : cap(page)
    );

    if (page === "profil") {
        return settings();
    }

    const home = page === "beranda";

    // FORM SEARCH

    if (!home) {
        if (admin && page !== "booking") {
            btn(
                bar,
                "+ Tambah",
                () => editor(page)
            );
        }

        const f = el(view, "div", "", "tools");

        const search = el(f, "form", "", "row");

        const input = el(search, "input");

        input.type =
            page === "jadwal"
                ? "date"
                : "search";

        input.placeholder = "Cari " + page;

        input.setAttribute(
            "aria-label",
            "Cari " + page
        );

        input.value = query;

        el(search, "button", "Cari");

        search.onsubmit = e => {
            e.preventDefault();

            show(page, input.value.trim());
        };

        btn(
            f,
            "Muat ulang",
            () => show(page),
            "light"
        );
    }

    const loading = el(view, "p", "Memuat…");

    try {

        // DASHBOARD ADMIN

        if (home) {
            const [
                people,
                services,
                orders
            ] = await Promise.all(
                [
                    "pelanggan",
                    "layanan",
                    "booking"
                ].map(k => api(k))
            );

            if (v !== version) return;

            const stats = el(
                view,
                "div",
                "",
                "stats"
            );

            const waiting = orders.filter(
                x => x.status_booking === "Menunggu"
            );

            const summary = [
                [
                    "pelanggan",
                    "Pelanggan",
                    people.length
                ],
                [
                    "layanan",
                    "Layanan",
                    services.length
                ],
                [
                    "booking",
                    "Menunggu",
                    waiting.length
                ]
            ];

            for (const [key, label, n] of summary) {
                el(
                    btn(
                        stats,
                        label,
                        () => show(key)
                    ),
                    "b",
                    n
                );
            }

            el(
                view,
                "h3",
                "Menunggu layanan"
            );

            if (!waiting.length) {
                el(
                    view,
                    "p",
                    "Belum ada antrean."
                );
            }

            const grid = el(
                view,
                "div",
                "",
                "grid"
            );

            waiting.forEach(x =>
                card(grid, "booking", x)
            );

        } else {

            // READ DAN SEARCH DATA

            const param =
                page === "jadwal"
                    ? "tanggal"
                    : "keyword";

            const list = await api(
                page +
                (
                    query
                        ? "?" +
                          param +
                          "=" +
                          encodeURIComponent(query)
                        : ""
                )
            );

            if (v !== version) return;

            if (!list.length) {
                el(
                    view,
                    "p",
                    query
                        ? "Tidak ada hasil yang cocok."
                        : "Belum ada data " + page + "."
                );
            }

            const grid = el(
                view,
                "div",
                "",
                "grid"
            );

            list.forEach(x =>
                card(grid, page, x)
            );
        }

    } catch (error) {
        if (v === version) {
            el(
                view,
                "p",
                error.message,
                "error"
            );
        }
    } finally {
        loading.remove();
    }
}

// MEMULAI WEBSITE

async function start() {
    if (!session) {
        return auth();
    }

    try {

        // Memeriksa identitas pengguna melalui JWT

        me = await api("auth/me");

        admin = me.role === "admin";

        $("main").className = "inside";

        $("#intro small").textContent =
            "BEAUTIME · KATALOG";

        $("#intro h1").textContent =
            "Pilih perawatanmu";

        $("#intro p").textContent =
            "Pilih layanan untuk melihat jam yang tersedia.";

        $("#account").textContent =
            cap(me.role) + " · " + me.nama;

        // Logout

        btn($("#account"), "Keluar", async () => {
            try {
                await api(
                    "auth/logout",
                    "POST",
                    {
                        refresh_token: session.refresh_token
                    },
                    false
                );
            } finally {
                exit();
            }
        }, "light");

        // Menentukan halaman berdasarkan role

        await show(
            admin ? "beranda" : "layanan"
        );

    } catch (error) {
        sessionStorage.removeItem("beautime");

        session = null;

        auth(false, error.message);
    }
}

start();