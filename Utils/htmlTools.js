"use strict"
/**
 * Хелпери для шаблонів. Передавайте в locals: res.render(view, { tools, nav, configs, ... })
 * Структура медіа: <path>/<width>.<avif|webp>, наприклад /media/about/hero/1280.webp
 */
const WIDTHS = [ 640, 960, 1280, 1920 ]          // 2560 лишайте тільки для full-width hero
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

const getSrcset = (path = "", type = "webp", arr = WIDTHS) =>
    arr.map((w) => `${path}/${w}.${type} ${w}w`).join(", ")

/**
 * <picture> з avif/webp, sizes, width/height (проти CLS) та правильним пріоритетом.
 *  eager: true  -> fetchpriority="high" (максимум 1 такий елемент на сторінку, LCP)
 *  eager: false -> loading="lazy" decoding="async"
 */
const picture = (path, { alt = "", sizes = "100vw", width, height, eager = false, className = "", widths = WIDTHS, fallback = 1280 } = {}) => {
    const img = [
        `src="${path}/${fallback}.webp"`,
        `alt="${esc(alt)}"`,
        width ? `width="${width}"` : "",
        height ? `height="${height}"` : "",
        eager ? 'fetchpriority="high"' : 'loading="lazy"',
        'decoding="async"',
    ].filter(Boolean).join(" ")

    return `<picture${className ? ` class="${esc(className)}"` : ""}>` +
        `<source type="image/avif" srcset="${getSrcset(path, "avif", widths)}" sizes="${esc(sizes)}">` +
        `<source type="image/webp" srcset="${getSrcset(path, "webp", widths)}" sizes="${esc(sizes)}">` +
        `<img ${img}></picture>`
}



const posts = require("../Data/posts.json")


// Blog article header
const blogArticleHeader = ({ slug = "", description } = {}) => {

    const post = (posts || []).find(p => p.slug === slug)

    const { path, title, date, excerpt } = post
    if (!path?.trim()) return {}

    const thumb = `${ path }/640.webp`

    const page = {
        path,
        title,
        h1: title,
        description: description || excerpt,
        
        "schemaType": "WebPage",
        "breadcrumbs": [
            {"name": "Home", "path": "/"},
            {"name": "Blog", "path": "/blog"},
            {"name": title, path}
        ],

        "css": "/pages/blog/articles.css",
        "article": {"datePublished": date, "image": thumb},
        "ogImage": thumb,
    }

    return { page, title, date, post }
}



const specials = require("../Data/specials.json")
const { money } = require("./tools.js")


// Special price article header
const specialsHeader = ({ path = "", description } = {}) => {

    const spec = specials.find(s => s.href === path)
    
    const { href, title } = spec
    const desc = description?.trim() || title

    const page = {
        path: href,
        
        "title": `${ title } | Tacoma Truck Repair Center`,
        "description": desc, "h1": title, "schemaType": "WebPage",

        "breadcrumbs": [
            {"name": "Home", "path": "/"},
            {"name": "Specials", "path": "/specials"},
            {"name": title, "path": href}
        ],

        "css": "/pages/specials/specials.css",
        "noindex": true,
    }

    const price = parseFloat(spec.price)
    const special = parseFloat(spec.special)
    const discount = price - special

    return {
        page, spec,

        $price: money(price),
        $special: special ? money(special) : "FREE",
        $discount: money(discount),
    }
}


module.exports = {
    WIDTHS,

    getSrcset,
    picture,

    blogArticleHeader,
    specialsHeader
}