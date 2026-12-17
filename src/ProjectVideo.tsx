import { useEffect, useRef, useState } from 'react'

type Props = {
  src: string
  poster: string
  title: string
}

// Video demo yang ringan: tidak diunduh sebelum terlihat di layar (preload="none"),
// diputar otomatis tanpa suara saat terlihat, dan dijeda saat keluar layar.
// Untuk pengguna hemat data atau yang mengurangi animasi, hanya poster + tombol putar.
function prefersStill() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
  return reducedMotion || saveData
}

export default function ProjectVideo({ src, poster, title }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [autoplay] = useState(() => !prefersStill())

  useEffect(() => {
    const video = ref.current
    if (!video || !autoplay) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {})
        else video.pause()
      },
      { threshold: 0.5 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [autoplay])

  const toggle = () => {
    const video = ref.current
    if (!video) return
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  const fullscreen = () => {
    const video = ref.current
    if (!video) return
    video.muted = true
    video.play().catch(() => {})
    video.requestFullscreen?.().catch(() => {})
  }

  return (
    <div className="project-video">
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`Video demo ${title}`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
      />
      {!playing && (
        <button type="button" className="project-video-play" onClick={toggle} aria-label={`Putar demo ${title}`}>
          ▶ <span>Putar demo</span>
        </button>
      )}
      <button type="button" className="project-video-full" onClick={fullscreen} aria-label={`Tonton demo ${title} layar penuh`} title="Layar penuh">
        ⛶
      </button>
    </div>
  )
}
