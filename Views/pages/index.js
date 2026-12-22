const video = document.getElementById("video")
const playBtn = document.getElementById("play")


const setVideoState = (on = false) => {
    if (!video) return

    if (on) {
        video.muted = false
        video.play()
    } else {
        video.pause()
        video.muted = true
    }

    video.dataset.status = !video.paused
}


const playVideo = () => setVideoState(true)
const stopVideo = () => setVideoState(false)

const toggleVideo = () => setVideoState(video?.paused)


if (playBtn) playBtn.addEventListener("click", toggleVideo)

if (video) video.addEventListener("click", toggleVideo)


const observer = new IntersectionObserver(
    (entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) stopVideo()
        }
    }, { threshold: 0.5 }
)


observer.observe(video)