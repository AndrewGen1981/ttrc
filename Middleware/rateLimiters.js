/**
    * ============================================================================
    * МОДУЛЬ ОБМЕЖЕННЯ ЗАПИТІВ (RATE LIMITING & THROTTLING)
    * ============================================================================
    * 
    * АЛГОРИТМ ТА ЛОГІКА РОБОТИ:
    * 1. Гібридна ідентифікація (Per-Account / Per-IP):
    *    - Для авторизованих користувачів ліміт прив'язується до `req.session._id`.
    *      Це запобігає обходу лімітів через зміну IP (VPN/проксі).
    *    - Для гостей використовується безпечна нормалізація IP через хелпер 
    *      `ipKeyGenerator`, що захищає систему від обходу лімітів через IPv6-підмережі.
    * 
    * 2. Двохрівневий захист (Каскадне виконання):
    *    - `globalLimiter`: Глобальний фільтр (вмикається у server.js). Захищає сервер
    *      від загального перевантаження та DDoS.
    *    - `specLimiter`: Фабрика для створення жорстких локальних лімітів (наприклад, 
    *      для авторизації, пошуку, важких запитів). 
    *    - Спрацьовують ПОСЛІДОВНО. Запит блокується, якщо перевищено хоча б один із них.
    * 
    * 3. Логування та Моніторинг:
    *    - При спрацьовуванні `globalLimiter` у консоль виводиться детальне попередження
    *      з ID/Username користувача та його IP для швидкого виявлення аномальної активності.
    * 
    * ПРИМІТКА ДЛЯ ПРОДАКШЕНУ:
    * За замовчуванням ліміти зберігаються в оперативній пам'яті (MemoryStore).
    * При масштабуванні сервера (напр. PM2 Cluster або балансувальник) для синхронізації
    * лімітів між процесами необхідно підключити `rate-limit-redis`.
    * ============================================================================
*/


const { AppError } = require("../Utils/AppError.js")


// Імпортуємо лімітер (throttling, rate limiting) і функцію-хелпер для IPv6
const { rateLimit, ipKeyGenerator } = require('express-rate-limit')



// --- Головна логіка: динамічний вибір ключа

const keyGenerator = (req, res) => req.session?._id
    ? `user:${ req.session._id }`   // Якщо користувач автентифікований
    : ipKeyGenerator(req.ip)  // Якщо це гість, викликаємо вбудований безпечний генератор для IP



// --- Налаштування глобального лімітера. Встановлюється на всі раути з server.js

exports.globalLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 хвилин
    max: 100, // Максимум запитів на акаунт (або IP) за вікно
    
    keyGenerator,   // Динамічний вибір ключа
    
    // Пропускаємо експортні запити, їх може бути значна кількість за 1 хв
    // skip: (req) => req.path.startsWith("/admin/containers/search-jobs"),

    handler: (req, res) => {
        const { _id = "unauthorized", username } = req.session || {}
        
        const user = [ _id, username ]
            .filter(Boolean)
            .join(" ")

        console.warn(`Rate limit exceeded for user: ${ user } from IP: ${ req.ip }`)
        res.status(429).json({ issue: "Requests limit exceeded. Try please later." })
    },

    standardHeaders: true, // Повертає Info у заголовках RateLimit-*
    legacyHeaders: false,  // Вимикає застарілі заголовки X-RateLimit-*
})



// --- Специфічний лімітер. Встановлюється на окремий раут.
// По дефолту - дозволено 5 запитів на 1 хвилину.

exports.specLimiter = ({
    maxReq = 5,
    windowMin = 1,
    error = "Requests limit exceeded. Try please later."
} = {}) => rateLimit({

    windowMs: windowMin * 60 * 1000,    //  Вікно в мілісекундах
    max: maxReq, // Максимум запитів за вікно
    
    keyGenerator,   // Динамічний вибір ключа

    // message: { status: 429, error },
    handler: (req, res) => {
        // console.warn(`Rate limit exceeded for user: ${ user } from IP: ${ req.ip }`)
        // res.status(429).json({ issue: "Requests limit exceeded. Try please later." })
        throw new AppError(error, 429)
    },

    standardHeaders: true, // Повертає Info у заголовках RateLimit-*
    legacyHeaders: false,  // Вимикає застарілі заголовки X-RateLimit-*
})