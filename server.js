const path = require("path")
const express = require("express")


// Node.js compression middleware
const compression = require("compression")


// Set environment
const devPORT = 5000
const devServer = `http://localhost:${ devPORT }`
const { NODE_ENV, PORT = devPORT } = process.env


const isProduction = NODE_ENV === "production"
if (!isProduction) require("dotenv").config()


const nav = []
const allNavs = require("./Data/nav.json")

for (const { children, ...rest } of allNavs) {
    const item = rest
    if (children) item.children = children.filter(el => !el.inactive)
    nav.push(item)
}


const posts = require("./Data/posts.json")
const specials = require("./Data/specials.json")

const configs = require("./Config/configs.js")
const redirects = require("./redirects.json")

const tools = {
    ...require("./Utils/tools.js"),
    ...require("./Utils/htmlTools.js"),
    ...require("./Utils/localDateTime.js")
}

const { createRouter } = require("./Routes/router.js")


// Express setup
const app = express()
    .use(compression())
    .disable("x-powered-by")
    .set('trust proxy', 1)  // must-have на Heroku/подібних, інакше щоразу створюється нова сесія
    .set("view engine", "ejs")
    .set("views", path.join(__dirname, "Views"))
    .use(express.static(path.join(__dirname, "Views")))
    .use(express.static(path.join(__dirname, "Public"), { maxAge: "7d" }))
    // .use(express.static(path.join(__dirname, "Config")))
    .use(express.urlencoded({ extended: true }))
    .use(express.json({
        type: [
            "application/json",
            "text/plain"
        ],
        limit: "100kb"
    }))


// *** Глобальні locals для всіх шаблонів
Object.assign(app.locals, {
    configs, tools, nav, posts, specials,
    isProduction, CAPTCHA_SITE_KEY: process.env.CAPTCHA_SITE_KEY
})


// *** CONFIG: в global конфігурації для server-side
Object.assign(global, { configs, isProduction })


// --- Антибот та антиспам ---
// Порядок грає роль, botFirewall працює до сесій і всього решту.

const { botFirewall } = require("./Middleware/botFirewall.js")
app.use(botFirewall)


// --- Сесії ---
// const { userSession } = require("./Controllers/sessionController")
// app.use(userSession())


// --- Глобальний limiter ---
// Працює після сесій, так як перевіряє per-ip + per-account.
const { globalLimiter } = require("./Middleware/rateLimiters.js")
app.use(globalLimiter)


// /about/ -> /about (одна канонічна форма URL)
app.use((req, res, next) => {

    if (/\.ejs$/i.test(req.path))
        return res.status(404).end()

    if (req.path.length > 1 && req.path.endsWith("/"))
        return res.redirect(301, req.path.replace(/\/+$/, "") + req.url.slice(req.path.length))

    next()
})


// --- Основні маршрути ---

app.use(createRouter({ configs, posts, redirects }))


// *** Технічні раути

// Для опису кодів помилок в шаблоні error.ejs
const { STATUS_CODES } = require("http")


// *** Глобальний error handler. Отримує всі виклики з контролерів catch(e) { next(e) }

app.use(
    // Обробка 404.Page not found
    (req, res, next) => {
        const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || "").split(",")[0].trim()
        const err = new Error(`Can't find "${ req.originalUrl }", fwd="${ ip }"`)
        err.status = 404
        next(err)
    },

    // Обробка інших викликів із шаблонів по catch(e) { next(e) }
    (err, req, res, next) => {
        const {
            status = 500,
            message = "Internal Server Error"
        } = err || {}

        // виводжу в консоль і записую в логи (для продакшена)
        isProduction
            ? console.error(`${ status }.${ message }`)
            : console.error(status, `\x1b[31m${ String(err) }\x1b[0m`, (err.stack?.split("\n")[1] || message).trim())

        // Цей механізм дозволяє (теоретично) повертати помилки в шаблони при обробці запитів (без переадресації) post і т.д.
        // Плюс підходу в тому, що з шаблону можна просто замість return.status(4..).json(...) і він опиниться тут throw new Error(...) і це забезпечує
        // однаковий шаблон відповіді в UI, наприклад { status: "error" | "ok", message } і т.д.
        
        const isFetchRequest = !req.headers.accept?.includes("text/html")
        if (isFetchRequest)
            return res.status(status).json({
                status: "error",
                result: false,
                message
            })

        // Відображає сторінку errors.ejs, якщо нічого вище не спрацювало
        res.status(status).render("../Views/__errors/errors.ejs", {
            error: err,
            statusCode: status,
            statusMeaning: STATUS_CODES[status],
            message, isProduction
        })
    }
)



app.listen(PORT, () => {
    console.log(`🚀 Сервер запущено на ${ isProduction ? `port: ${ PORT }` : devServer }`)
})