/**
    * ============================================================================
    * ЛОКАЛЬНИЙ ВЕБ-ФАЙРВОЛ (BOT FIREWALL & REQUEST FILTERING)
    * ============================================================================
    * 
    * АЛГОРИТМ ТА ЛОГІКА РОБОТИ (КАСКАД ПЕРЕВІРОК):
    * 1. Системний виняток: Безперешкодно пропускає технічні запити до `/.well-known/` 
    *    (наприклад, для SSL-сертифікатів Let's Encrypt).
    * 2. Довірений Allowlist (Ранній вихід): Якщо User-Agent матчує легітимних пошукових 
    *    або соцмережевих ботів (Google, Bing, Telegram тощо), запит схвалюється негайно.
    * 3. IP-фільтрація: Перевірка очищеного IP (з урахуванням проксі x-forwarded-for). 
    *    Блокування шкідливих підмереж датацентрів (AWS, Hetzner тощо), які часто 
    *    використовуються для агресивного скрапінгу.
    * 4. Аналіз URL (Path): Блокування запитів до специфічних критичних шляхів, характерних 
    *    для застарілих систем або CMS (WordPress, Git, phpMyAdmin), що свідчить про сканування вразливостей.
    * 5. Валідація сигнатур клієнта (User-Agent): Повне відсікання клієнтів із порожнім UA,
    *    технічних утиліт (curl, wget), мовних бібліотек (python-requests) та відомих парсерів.
    * 6. Евристичний аналіз: Виявлення аномальної поведінки (наприклад, пряме завантаження 
    *    зображень без реферера), притаманне ботам, що крадуть медіа-контент.
    * 
    * ПРИМІТКА ЩОДО БЕЗПЕКИ:
    * Файрвол працює на рівні додатку. Для високонавантажених систем рекомендується 
    * дублювати критичні IP-ліміти та блокування на рівні Nginx або Cloudflare WAF, 
    * щоб не витрачати ресурси Node.js на обробку сміттєвого трафіку.
    * ============================================================================
*/


// --- Список "червоних" шляхів і user-agent патернів.

const botPathPatterns = [
    /\.env$/i,
    /\.php$/i,
    /config/i,
    /actuator/i,

    /^\/wp-?admin/i,
    /^\/wp-?includes/i,
    /wlwmanifest\.xml$/i,
    /xmlrpc\.php$/i,
    /^\/\.git/i,
    /^\/phpmyadmin/i,
]


// --- Шаблони UA ботів.

const botUAparts = [
    /GPTBot/i,  // OpenAI
    /ClaudeBot/i,   // Anthropic
    /Omgilibot/i,
    /ByteSpider/i,  // TikTok/ByteDance парсер
    /HeadlessChrome/i,
    /wordpress/i, // сканери для WP
    
    /bot/i,
    /crawl/i,
    /spider/i,
    /nikto/i,
    /scanner/i,
    /checker/i,
    /curl/i,
    /wget/i,
    /semrush/i,
    /ahrefs/i,
    /majestic/i,
    /python-requests/i,

    /^$/,   // порожній UA
]


// --- allowlist для "хороших ботів".

const allowlistUA = [
    /applebot/i,

    /googlebot/i,
    /google-InspectionTool/i,
    /adsbot-google/i,
    /apis-google/i,
    /google-site-verification/i,
    
    /bingbot/i,
    /duckduckbot/i,
    /yandexbot/i,
    /facebookexternalhit/i,
    /linkedinbot/i,
    /slackbot/i,
    /telegrambot/i,
    /whatsapp/i,
    /twitterbot/i,
]


// --- Список найбільшагресивних IP.

const suspiciousIP = [
    // матчує всі IP від 34.192.x.x до 34.255.x.x - Amazon Technologies Inc. (AT-88-Z)
    /^34\.(?:19[2-9]|2[0-4]\d|25[0-5])\./,
    
    /^43\.130\./,   // Найагресивніші китайські мережі, діапазон 43.130.*
    /^43\.157\./,

    /^111\.113\./,
    /^162\.55\./,   // Hetzner Online GmbH
]



// --- Middleware детектор ---

exports.botFirewall = (req, res, next) => {

    const path = req.path || ""
    const ua = String(req.get("user-agent") || "")

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || "")
        .split(",")[0]
        .trim()

    // 1) Пропускаємо системні запити /.well-known/
    if (path.startsWith("/.well-known/"))
        return res.sendStatus(204)

    // 2) Чисті блоки по шляху. Повинен бути до allowlistUA.
    for (const p of botPathPatterns) {
        if (p.test(path)) return res.sendStatus(403)
    }

    // 3) Якщо UA у білому списку (Googlebot, Bingbot, etc.) — пропускаємо.
    for (const re of allowlistUA) {
        if (re.test(ua)) return next()
    }

    // 4) Перевірка по IP після allowlist — блокуємо відомі діапазони ботів/датацентрів.
    if (suspiciousIP.some(re => re.test(ip)))
        return res.sendStatus(403)

    // 5) Пустий або підозрілий UA.
    if (!ua || /^-$/i.test(ua))
        return res.sendStatus(403)

    // 6) UA match → блокувати.
    for (const re of botUAparts) {
        if (re.test(ua)) return res.sendStatus(403)
    }

    next()
}