"use strict";

// Untuk tahap pengujian nanti. Tidak membutuhkan server PostgreSQL atau akun asli.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");

Object.assign(process.env, {
    NODE_ENV: "development",
    DB_DIALECT: "postgres",
    DB_HOST: "127.0.0.1",
    DB_DATABASE: "beautime_dokumentasi",
    DB_PORT: "5432",
    DB_USER: "dokumentasi",
    DB_PASS: "",
    JWT_SECRET: randomBytes(48).toString("hex"),
    JWT_REFRESH_SECRET: randomBytes(48).toString("hex"),
    JWT_EXPIRES: "15m",
    JWT_REFRESH_EXPIRES: "7d"
});

// Pasang pengganti koneksi sebelum routes/api.js diimpor.
const db = require("../config/db");
let calls = 0;
db.connectDatabase = async () => { calls += 1; };
db.sequelize.query = async () => {
    throw new Error("Query database sungguhan tidak diizinkan dalam uji dokumentasi.");
};

const app = require("../index.js");
const router = require("../routes/api");

function checkReferences(value, spec) {
    if (!value || typeof value !== "object") return;
    if (value.$ref) {
        assert.ok(value.$ref.startsWith("#/"), value.$ref);
        let target = spec;
        for (const part of value.$ref.slice(2).split("/")) {
            target = target?.[part.replace(/~1/g, "/").replace(/~0/g, "~")];
        }
        assert.notEqual(target, undefined, "Referensi tidak ditemukan " + value.$ref);
    }
    for (const child of Object.values(value)) checkReferences(child, spec);
}

test("OpenAPI sesuai router dan akses endpoint dasar", async (t) => {
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(async () => {
        server.closeIdleConnections?.();
        await new Promise((resolve) => server.close(resolve));
        await db.sequelize.close();
    });
    const base = "http://127.0.0.1:" + server.address().port;
    const ui = await fetch(base + "/api-docs");
    assert.equal(ui.status, 200);
    assert.match(await ui.text(), /SwaggerUIBundle/);

    const document = await fetch(base + "/openapi.json");
    assert.equal(document.status, 200);
    const spec = await document.json();
    assert.equal(spec.openapi, "3.0.3");
    assert.equal(spec.servers[0].url, "/api");
    assert.equal(calls, 0);
    checkReferences(spec, spec);

    const actual = router.stack.filter((layer) => layer.route).flatMap(({ route }) => {
        const path = route.path.replace(/:(\w+)/g, "{$1}");
        return Object.keys(route.methods).map((verb) => verb + " " + path);
    });
    const publicPaths = ["/health", "/auth/register", "/auth/login", "/auth/refresh", "/auth/logout"];
    const documented = [];
    const ids = new Set();
    for (const [path, operations] of Object.entries(spec.paths)) {
        for (const [method, operation] of Object.entries(operations)) {
            documented.push(method + " " + path);
            assert.ok(operation.operationId && !ids.has(operation.operationId));
            ids.add(operation.operationId);
            assert.deepEqual(operation.security, publicPaths.includes(path) ? [] : [{ bearerAuth: [] }]);
            assert.ok(operation.responses["200"] || operation.responses["201"]);
        }
    }
    assert.deepEqual(actual.sort(), documented.sort());
    assert.equal(documented.length, 33);

    const health = await fetch(base + "/api/health");
    assert.equal(health.status, 200);
    assert.equal((await health.json()).data.database, "connected");
    assert.equal(calls, 1);

    for (const path of ["/auth/me", "/pelanggan", "/kategori", "/layanan", "/jadwal", "/booking"]) {
        const response = await fetch(base + "/api" + path);
        assert.equal(response.status, 401, path);
        assert.equal((await response.json()).success, false);
    }
    const invalid = await fetch(base + "/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{"
    });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).success, false);

    const missing = await fetch(base + "/api/tidak-ada");
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).success, false);
});