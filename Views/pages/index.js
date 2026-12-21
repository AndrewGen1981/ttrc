const video = document.getElementById("video")
const playBtn = document.getElementById("play")


const toggleVideo = () => {
    if (!video) return

    if (video.paused) {
        video.muted = false
        video.play()
    } else {
        video.pause()
        video.muted = true
    }

    video.dataset.status = !video.paused
}


if (playBtn) playBtn.addEventListener("click", toggleVideo)
if (video) video.addEventListener("click", toggleVideo)