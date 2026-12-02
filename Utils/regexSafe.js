// --- Екранує спецсимволи regex перед тим, як підставити довільний
// (наприклад, введений користувачем) рядок у `new RegExp(...)`.
//
// Без цього escaping'у будь-яке поле, що потрапляє у RegExp напряму
// (username, email, пошук по номеру телефону тощо), відкриває дві проблеми:
//   1) regex-injection — спецсимволи (.  *  +  ?  ^  $  {}  ()  |  []  \)
//      змінюють сенс патерну і можуть підвищити збіги ширше, ніж очікувалось;
//   2) ReDoS — спеціально підібраний патерн (напр. "(a+)+$") здатен
//      "підвісити" однопотоковий event loop Node.js.
//
// Використання:
//   const { escapeRegExp } = require("../Utils/regexSafe")
//   new RegExp(`^${ escapeRegExp(username) }$`, "i")

function escapeRegExp(str = "") {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}



// --- Формує query для точного пошуку юзера за username або email
// без урахування регістру. Значення екранується перед передачею в RegExp,
// щоб спецсимволи не впливали на pattern.

const getUsernameEmailQuery = (usernameEmail = "") => {
    const escapedUsernameEmail = escapeRegExp(usernameEmail)
    const searchRegExp = new RegExp(`^${ escapedUsernameEmail }$`, "i")

    return {
        $or: [
            { username: searchRegExp },
            { email: searchRegExp }
        ]
    }
}


module.exports = {
    escapeRegExp,
    getUsernameEmailQuery
}
