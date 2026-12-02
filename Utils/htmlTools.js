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

module.exports = { WIDTHS, getSrcset, picture }