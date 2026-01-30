import { useEffect, useRef, useCallback } from 'react'

interface StartScreenProps {
  soundEnabled: boolean
  onSoundToggle: () => void
  onStart: () => void
}

const YOUTUBE_VIDEO_ID = 'RzpqdX_XkHs'

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        options: {
          videoId: string
          playerVars?: Record<string, number | string>
          events?: { onReady?: (event: { target: YTPlayer }) => void }
        }
      ) => YTPlayer
      PlayerState?: { PLAYING: number; PAUSED: number }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

interface YTPlayer {
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
}

export function StartScreen({ soundEnabled, onSoundToggle, onStart }: StartScreenProps) {
  const youtubePlayerRef = useRef<YTPlayer | null>(null)

  const handleStart = useCallback(() => {
    if (youtubePlayerRef.current?.pauseVideo) {
      youtubePlayerRef.current.pauseVideo()
    }
    onStart()
  }, [onStart])

  useEffect(() => {
    const initYouTube = () => {
      if (youtubePlayerRef.current) return
      if (!document.getElementById('youtube-bg-player')) return
      if (!window.YT?.Player) return

      new window.YT!.Player('youtube-bg-player', {
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          mute: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
          playsinline: 1,
          iv_load_policy: 3,
          modestbranding: 1,
        },
        events: {
          onReady: (event: { target: YTPlayer }) => {
            youtubePlayerRef.current = event.target
            if (soundEnabled) {
              event.target.unMute?.()
              event.target.playVideo()
            } else {
              event.target.mute?.()
              event.target.playVideo()
            }
          },
        },
      })
    }

    if (window.YT?.Player) {
      initYouTube()
      return () => {
        if (youtubePlayerRef.current?.pauseVideo) {
          youtubePlayerRef.current.pauseVideo()
        }
      }
    }

    window.onYouTubeIframeAPIReady = () => {
      initYouTube()
    }

    const checkReady = setInterval(() => {
      if (window.YT?.Player) {
        clearInterval(checkReady)
        initYouTube()
      }
    }, 100)

    return () => {
      clearInterval(checkReady)
      if (youtubePlayerRef.current?.pauseVideo) {
        youtubePlayerRef.current.pauseVideo()
      }
      window.onYouTubeIframeAPIReady = undefined
    }
  }, [])

  useEffect(() => {
    const player = youtubePlayerRef.current
    if (!player) return
    if (soundEnabled) {
      player.unMute?.()
    } else {
      player.mute?.()
    }
  }, [soundEnabled])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center pt-[68vh] start-screen-bg">
      {/* 숨겨진 YouTube 플레이어 (배경음 전용) */}
      <div
        id="youtube-bg-player"
        className="absolute w-px h-px opacity-0 pointer-events-none overflow-hidden"
        aria-hidden
      />

      {/* 제목 + 서브타이틀: 포켓몬 스타일 한 덩어리 */}
      <div className="text-center pokemon-title-block mt-12">
        <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black pokemon-title">
          포켓몬 배구
        </h1>
        <p className="pokemon-subtitle">
          POKÉMON VOLLEY
        </p>
      </div>

      {/* 화면 중앙 아래: PLAY 버튼 (게임 버튼 스타일, 크게) */}
      <button
        onClick={handleStart}
        className="start-button fixed top-[62%] left-1/2 w-full max-w-2xl mx-4 py-12 px-16 text-white font-black rounded-3xl transition-[background,box-shadow] duration-300 text-6xl"
      >
        <span className="relative z-10 drop-shadow-md">PLAY</span>
      </button>

      {/* 오른쪽 하단: 소리 버튼 (최신 스타일) */}
      <button
        type="button"
        onClick={onSoundToggle}
        className="sound-button fixed bottom-6 right-6 inline-flex items-center justify-center w-14 h-14 rounded-2xl text-2xl transition-all duration-300"
        aria-label={soundEnabled ? '소리 끄기' : '소리 켜기'}
      >
        {soundEnabled ? '🔊' : '🔇'}
      </button>
    </div>
  )
}
