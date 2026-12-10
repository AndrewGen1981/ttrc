// Використовується для форм #appointment та #contact


const reqForm = document.querySelector("#contact, #appointment")
const token = reqForm && reqForm.querySelector("input[name='token']")
const submitBtn = reqForm && reqForm.querySelector("button[type='submit']")


if (reqForm && token) reqForm.addEventListener("submit", async(e) => {
    e.preventDefault()
    
    try {
        if (submitBtn) submitBtn.disabled = true
        
        if (!reqForm) {
            await Swal.fire({ icon: "error", title: "Missing data",
                text: "Cannot find a request form" })
            return
        }

        if (!reqForm.checkValidity()) {
            reqForm.reportValidity()   // покаже нативну валідацію
            return
        }

        const SITE_KEY = reqForm.dataset.gcap
        const captchaToken = await grecaptcha?.execute(SITE_KEY, { action: "request_form" })

        token.value = captchaToken

        reqForm.submit()

    } catch (error) {
        console.error(error)
        await Swal.fire({ icon: "error", title: "Something went wrong",
            text: error?.message || "An unexpected error occurred. Please try again." })
    } finally {
        if (submitBtn) submitBtn.disabled = false
    }
})