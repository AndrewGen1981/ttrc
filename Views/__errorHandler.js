export async function fetchWithHandler({
    action, method: _method = "GET", body = {},
    contentType = "application/json",
    options = {}
}) {
    const method = _method.toUpperCase()

    const {
        allowAlerts = true,
        allowPostLogs = true,
        allowClipboard = false,
        returnResponse = false,
        throwOnError = false,
    } = options

    try {
        if (!action) throw new Error("Action/endpoint should be defined")

        const fetchOptions = { method, headers: { 'Content-Type': contentType } }

        const hasBody = [ "POST", "PUT", "PATCH", "DELETE" ].includes(method)
        if (hasBody) fetchOptions.body = JSON.stringify(body)

        const response = await fetch(action, fetchOptions)
        const { status, statusText } = response
        const messageHeader = `${ status }. ${ statusText }`

        let data = {}

        try { data = await response.json() }
        catch (_) {}  // Якщо тіло не JSON — наприклад, пусте
        //  _ — це просто змінна для помилки, яку ми не використовуємо. Це стилістично вказує: "Так, помилка була, але вона мені не потрібна"
        //  catch (_) {} або навіть catch {} — це короткий варіант, де (_) підкреслює, що помилка свідомо ігнорується

        if (!response.ok) {
            const { issue = data } = data || {}

            const error = Array.isArray(issue)
                ? issue.map(err => ` - ${ err.msg || err }`).join("\n")
                : typeof issue === 'object'
                ? JSON.stringify(issue)
                : issue
           
            const serverErrorMessage = `❌ ${ messageHeader }\n${ error }`
            if (allowPostLogs) postForLogs(serverErrorMessage, "error")    // 🔵 пігную на "/log" для логів, async не потрібно

            if (allowClipboard && navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(serverErrorMessage)
            }

            if (allowAlerts) await showAlert({
                title: `❌ ${ messageHeader }`,
                html: error.replace(/\n/g, "<br>")
            })

            if (throwOnError) throw new Error(serverErrorMessage)
            return returnResponse ? data : null
        }
        
        return data     // Якщо все ок

    } catch (e) {
        const errMessage = `❌ ${ method } ${ method === "GET" ? "from" : "to" } "${ action }" failed:\n${ e.message }`
        
        if (allowPostLogs)
            postForLogs(errMessage, "error")    // 🔵 пігную на "/log" для логів, async не потрібно

        if (allowAlerts)
            await showAlert({ html: errMessage.replace(/\n/g, "<br>") })
        
        console.error(errMessage)
        
        if (throwOnError) throw e   // щоб можна було ловити у викликах
        return null
    }
}


// Стандартний метод відображення помилок.
// Зараз через Swal, але можна змінити просто на alert, наприклад чи інший метод
async function showAlert({
    icon = "error",
    title = "Request failed",
    html = "Unknown error"
} = {}) {

    const alertObj = { icon, title, html }

    const anyModals = document.querySelector("dialog[open]")
    if (anyModals) {
        alertObj.target = anyModals
        alertObj.allowOutsideClick = false
    }

    await Swal.fire(alertObj)
}


// Стандартний метод опрацювання помилок - блок try-catch-finally.
// Щоб уникнути дублювання логіки і коду при викликах fetchWithHandler.
export async function errorHandler({
    callback = async () => {},
    _onError = () => {},
    _finally = () => {},
} = {}) {
    try {
        await callback()
    } catch(error) {
        console.log("❌ Request failed: ", error.message || error)
        await Swal.fire({ icon: "error", title: "Request failed",
            text: error?.message || "An unexpected error occurred." })
        _onError()
    } finally {
        _finally()
    }
}


// Логування помилок при fetchWithHandler. За замовчуванням allowPostLogs дозволено.
// Без async - не чекаю завершення, просто пінгую серверу.
export function postForLogs(text, level = "info") {
    if (!text?.trim()) return

    fetch("/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, text })
    })
}