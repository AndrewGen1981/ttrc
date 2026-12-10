/**
 * Авто-роутер: кожен views/pages/**\/*.ejs стає GET-маршрутом за шляхом файлу.
 *   pages/index.ejs            -> /
 *   pages/about.ejs            -> /about
 *   pages/blog.ejs             -> /blog
 *   pages/blog/some-post.ejs   -> /blog/some-post
 * Файли, що починаються з "_", та 404.ejs / 500.ejs маршрутами не стають.
 * Додатково: 301-редіректи (redirects.json), /sitemap.xml, /robots.txt, POST форм.
 */

const fs = require("fs")
const path = require("path")
const express = require("express")

const { AppError } = require("../Utils/AppError")
const { specLimiter } = require("../Middleware/rateLimiters")

const { smartCapitalize } = require("../Utils/tools")

const { Resend } = require("resend")
const resend = new Resend(process.env.RESEND_API_KEY)

const VIEWS_DIR = path.join(__dirname, "..", "Views")
const PAGES_DIR = path.join(VIEWS_DIR, "pages")

const SKIP = new Set([ "404", "500" ])


const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])


function discoverRoutes(pagesDir = PAGES_DIR) {
    return walk(pagesDir)
        .filter((f) => f.endsWith(".ejs") && !path.basename(f).startsWith("_"))
        .map((file) => {
            const rel = path.relative(pagesDir, file).split(path.sep).join("/").replace(/\.ejs$/, "")
            if (SKIP.has(rel)) return null
            const url = rel === "index" ? "/" : "/" + rel.replace(/\/index$/, "")
            const src = fs.readFileSync(file, "utf8")
            return {
                url,
                // view: "../Views/pages/" + rel,
                view: path.relative(VIEWS_DIR, file).split(path.sep).join("/").replace(/\.ejs$/, ""),
                noindex: /"noindex"\s*:\s*true/.test(src),   // береться з `page` у самому шаблоні
                lastmod: fs.statSync(file).mtime,
            }
        })
        .filter(Boolean)
        .sort((a, b) => a.url.localeCompare(b.url))
}


const xmlEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")


function buildSitemap(routes, { siteUrl, posts = [] }) {
    const postDate = new Map(posts.map((p) => [p.path, p.date]))
    const urls = routes
        .filter((r) => !r.noindex)
        .map((r) => {
            const lastmod = postDate.get(r.url) || r.lastmod.toISOString().slice(0, 10)
            return `  <url><loc>${xmlEsc(siteUrl + r.url)}</loc><lastmod>${lastmod}</lastmod></url>`
        })
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`
}


/* ---------- форми: Resend (npm i resend). Змінні: RESEND_API_KEY, MAIL_FROM, MAIL_TO, CAPTCHA_SECRET ---------- */
const FORM_BACK = { "/feed": "/contact", "/appointment": "/appointment" }
const REQUIRED = {
    "/feed": ["name", "contact_email", "subject", "message"],
    "/appointment": ["name", "email", "daytime_phone"],
}


async function verifyCaptcha(token) {

    if (!token) throw new AppError("♻️ reCaptcha is required.", 400)

    const { CAPTCHA_SECRET_KEY } = process.env
    if (!CAPTCHA_SECRET_KEY) throw new AppError("Environment has no ♻️ reCaptcha secret.", 500)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)  // 10s таймаут - це передається в POST

    const cResp = await fetch("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            secret: CAPTCHA_SECRET_KEY,
            response: token,
            // remoteip: req.ip
        }),
        signal: controller.signal
    })

    clearTimeout(timeout)

    const gData = await cResp.json()

    if (!gData.success) throw new AppError(
        `♻️ reCaptcha: ${
            (gData[ "error-codes" ] || [ "failed" ])
                .map(c => smartCapitalize(c.replace(/-/g, " ")))
                .join(", ")
        }.`, 403
    )

    if (gData.action !== "request_form" || gData.score < 0.5)   //  0.9 людина; 0.7 майже точно людина; 0.5 баланс
        throw new AppError("♻️ reCaptcha: Score too low.", 403)

    return true
}


function formHandler(path_) {
    return async (req, res, next) => {
        try {
            const body = req.body || {}
            const wantsJson = req.xhr || req.accepts(["html", "json"]) === "json"
            const missing = REQUIRED[path_].filter((k) => !String(body[k] || "").trim())

            const fail = (status, error) => (
                wantsJson
                    ? res.status(status).json({ ok: false, error })
                    : res.status(status).send(error)
                )
            
            if (missing.length) return fail(400, "Please fill in all required fields.")

            await verifyCaptcha(body.token || body["g-recaptcha-response"])

            const rows = Object.entries(body)
                .filter(([ k ]) => ![ "token", "g-recaptcha-response" ].includes(k))
                .map(([ k, v ]) => `<tr><th align="left">${ xmlEsc(k) }</th><td>${ xmlEsc(v) }</td></tr>`)
                .join("")

            const { error } = await resend.emails.send({
                from: process.env.MAIL_FROM,
                to: process.env.MAIL_TO || req.app.locals.configs.email,
                replyTo: body.email || body.contact_email || undefined,

                subject: path_ === "/appointment"
                    ? "New appointment request"
                    : `Website message: ${ body.subject || "" }`.slice(0, 120),

                html: `<table cellpadding="6">${ rows }</table>`,
            })

            if (error) throw new Error(error.message)

            return wantsJson
                ? res.json({ ok: true })
                : res.redirect(303, `${FORM_BACK[path_]}?sent=1`)

        } catch (e) { next(e) }
    }
}


function createRouter({ configs, posts = [], redirects = [] }) {
    const router = express.Router()
    const routes = discoverRoutes()
    const sitemap = buildSitemap(routes, { siteUrl: configs.siteUrl, posts })

    // Редіректи
    redirects.forEach((r) => router.get(r.from, (req, res) => res.redirect(r.status || 301, r.to)))

    // Всі GET-раути.
    routes.forEach((r) => router.get(r.url, ({ path, params, query }, res) => res.render(r.view, { path, params, query })))

    router.get("/sitemap.xml", (req, res) => res.type("application/xml").send(sitemap))

    router.get("/robots.txt", (req, res) =>
        res.type("text/plain").send(`User-agent: *\nAllow: /\n\nSitemap: ${configs.siteUrl}/sitemap.xml\n`))

    // POST-запити з форм.
    Object.keys(FORM_BACK)
        .forEach((p) => router.post(p, specLimiter({ maxReq: 1 }), formHandler(p)))

    return router
}


module.exports = { createRouter, discoverRoutes, buildSitemap }