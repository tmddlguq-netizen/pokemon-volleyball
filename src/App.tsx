/// <reference path="./vite-env.d.ts" />
import { useEffect, useRef, useState, useCallback } from 'react'
import './App.css'

interface Player {
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  isJumping: boolean
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

const CANVAS_WIDTH = 800
const CANVAS_HEIGHT = 500
const GROUND = 400
const NET_X = CANVAS_WIDTH / 2
const NET_HEIGHT = 100
const GRAVITY = 0.6
const JUMP_POWER = -15
const MOVE_SPEED = 5
const PLAYER_WIDTH = 60
const PLAYER_HEIGHT = 60
const BALL_RADIUS = 20
const SERVE_TIME = 20
const HIT_BOUNCE_SPEED = 5.5
const HIT_UPWARD_BOOST = -2.5
const HIT_MAX_UPWARD_VY = -5

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [player1Score, setPlayer1Score] = useState(0)
  const [player2Score, setPlayer2Score] = useState(0)
  const [serveTimer, setServeTimer] = useState(SERVE_TIME)
  const [servingPlayer, setServingPlayer] = useState<1 | 2>(1)
  const [gameOver, setGameOver] = useState(false)
  const [winner, setWinner] = useState<1 | 2 | null>(null)
  const [phase, setPhase] = useState<'menu' | 'playing' | 'gameOver'>('menu')
  
  const keysPressed = useRef<Set<string>>(new Set())
  const gameLoopRef = useRef<number | undefined>(undefined)
  const audioContextRef = useRef<AudioContext | null>(null)
  const serveTimerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const melodyTimeoutRef = useRef<number | undefined>(undefined)
  const bgmActiveRef = useRef(false)

  const player1Ref = useRef<Player>({
    x: 150,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
  })

  const player2Ref = useRef<Player>({
    x: CANVAS_WIDTH - 150 - PLAYER_WIDTH,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
  })

  const ballRef = useRef<Ball>({
    x: servingPlayer === 1 ? 200 : CANVAS_WIDTH - 200,
    y: GROUND - 150,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS
  })

  // 배경음악 (사용자 제스처 후 AudioContext resume 필요)
  const playBackgroundMusic = useCallback(() => {
    const ctx = audioContextRef.current
    if (!ctx) return

    const notes = [523.25, 587.33, 659.25, 783.99, 880.00] // C, D, E, G, A

    const playNote = (frequency: number, startTime: number, duration: number) => {
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()
      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)
      oscillator.frequency.value = frequency
      oscillator.type = 'square'
      gainNode.gain.setValueAtTime(0.18, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.02, startTime + duration)
      oscillator.start(startTime)
      oscillator.stop(startTime + duration)
    }

    const playMelody = () => {
      if (!bgmActiveRef.current || ctx.state === 'closed') return
      const currentTime = ctx.currentTime
      const noteDuration = 0.2
      notes.forEach((note, i) => {
        playNote(note, currentTime + i * noteDuration, noteDuration)
      })
      melodyTimeoutRef.current = window.setTimeout(playMelody, 2000)
    }

    if (melodyTimeoutRef.current) {
      clearTimeout(melodyTimeoutRef.current)
      melodyTimeoutRef.current = undefined
    }
    bgmActiveRef.current = true
    ctx.resume().then(() => playMelody()).catch(() => {})
  }, [])

  // 효과음 재생
  const playSound = useCallback((frequency: number, duration: number) => {
    if (!audioContextRef.current) return
    
    const ctx = audioContextRef.current
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    
    oscillator.frequency.value = frequency
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration)
    
    oscillator.start()
    oscillator.stop(ctx.currentTime + duration)
  }, [])

  // 공 초기화
  const resetBall = useCallback((servingPlayerNum: 1 | 2) => {
    const ball = ballRef.current
    ball.x = servingPlayerNum === 1 ? 200 : CANVAS_WIDTH - 200
    ball.y = GROUND - 150
    ball.vx = 0
    ball.vy = 0
    setServeTimer(SERVE_TIME)
  }, [])

  // 점수 업데이트
  const updateScore = useCallback((scoringPlayer: 1 | 2) => {
    playSound(800, 0.2)
    
    if (scoringPlayer === 1) {
      setPlayer1Score((prev: number) => {
        const newScore = prev + 1
        if (newScore >= 10) {
          setGameOver(true)
          setWinner(1)
          setPhase('gameOver')
          return newScore
        }
        setServingPlayer(1)
        resetBall(1)
        return newScore
      })
    } else {
      setPlayer2Score((prev: number) => {
        const newScore = prev + 1
        if (newScore >= 10) {
          setGameOver(true)
          setWinner(2)
          setPhase('gameOver')
          return newScore
        }
        setServingPlayer(2)
        resetBall(2)
        return newScore
      })
    }
  }, [resetBall, playSound])

  // 충돌 감지
  const checkCollision = useCallback((player: Player, ball: Ball): boolean => {
    const closestX = Math.max(player.x, Math.min(ball.x, player.x + player.width))
    const closestY = Math.max(player.y, Math.min(ball.y, player.y + player.height))
    
    const distanceX = ball.x - closestX
    const distanceY = ball.y - closestY
    
    return (distanceX * distanceX + distanceY * distanceY) < (ball.radius * ball.radius)
  }, [])

  // 게임 루프
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || gameOver || phase !== 'playing') return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const player1 = player1Ref.current
    const player2 = player2Ref.current
    const ball = ballRef.current

    // 플레이어 1 이동 (WASD)
    if (keysPressed.current.has('a') && player1.x > 0) {
      player1.x -= MOVE_SPEED
    }
    if (keysPressed.current.has('d') && player1.x < NET_X - player1.width - 10) {
      player1.x += MOVE_SPEED
    }
    if (keysPressed.current.has('w') && !player1.isJumping) {
      player1.vy = JUMP_POWER
      player1.isJumping = true
      playSound(400, 0.1)
    }

    // 플레이어 2 이동 (화살표)
    if (keysPressed.current.has('arrowleft') && player2.x > NET_X + 10) {
      player2.x -= MOVE_SPEED
    }
    if (keysPressed.current.has('arrowright') && player2.x < CANVAS_WIDTH - player2.width) {
      player2.x += MOVE_SPEED
    }
    if (keysPressed.current.has('arrowup') && !player2.isJumping) {
      player2.vy = JUMP_POWER
      player2.isJumping = true
      playSound(400, 0.1)
    }

    // 중력 적용
    player1.vy += GRAVITY
    player1.y += player1.vy
    
    player2.vy += GRAVITY
    player2.y += player2.vy

    // 지면 충돌
    if (player1.y >= GROUND - player1.height) {
      player1.y = GROUND - player1.height
      player1.vy = 0
      player1.isJumping = false
    }
    
    if (player2.y >= GROUND - player2.height) {
      player2.y = GROUND - player2.height
      player2.vy = 0
      player2.isJumping = false
    }

    // 공 물리
    ball.vy += GRAVITY * 0.8
    ball.x += ball.vx
    ball.y += ball.vy

    // 공 지면 충돌
    if (ball.y + ball.radius >= GROUND) {
      // 득점 판정
      if (ball.x < NET_X) {
        updateScore(2) // 플레이어 2 득점
      } else {
        updateScore(1) // 플레이어 1 득점
      }
    }

    // 공 천장 충돌
    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius
      ball.vy *= -0.8
    }

    // 공 벽 충돌
    if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= CANVAS_WIDTH) {
      ball.vx *= -1
      ball.x = ball.x - ball.radius <= 0 ? ball.radius : CANVAS_WIDTH - ball.radius
    }

    // 공 네트 충돌
    if (Math.abs(ball.x - NET_X) < ball.radius && ball.y + ball.radius > GROUND - NET_HEIGHT) {
      ball.vx *= -1
      ball.x = ball.x < NET_X ? NET_X - ball.radius : NET_X + ball.radius
      playSound(300, 0.1)
    }

    // 플레이어-공 충돌 (탄성 소폭 감소, 반응 자연스럽게)
    if (checkCollision(player1, ball)) {
      const py = player1.y + player1.height / 2
      const hitRatio = Math.max(-0.5, Math.min(0.5, (ball.y - py) / player1.height))
      const hitAngle = hitRatio * Math.PI * 0.85
      const vyRaw = Math.sin(hitAngle) * HIT_BOUNCE_SPEED + HIT_UPWARD_BOOST
      ball.vx = Math.cos(hitAngle) * HIT_BOUNCE_SPEED
      ball.vy = Math.max(vyRaw, HIT_MAX_UPWARD_VY)
      if (ball.vx < 1) ball.vx = HIT_BOUNCE_SPEED * 0.7
      ball.x = player1.x + player1.width + ball.radius + 2
      playSound(600, 0.15)
    }
    
    if (checkCollision(player2, ball)) {
      const py = player2.y + player2.height / 2
      const hitRatio = Math.max(-0.5, Math.min(0.5, (ball.y - py) / player2.height))
      const hitAngle = hitRatio * Math.PI * 0.85
      const vyRaw = Math.sin(hitAngle) * HIT_BOUNCE_SPEED + HIT_UPWARD_BOOST
      ball.vx = -Math.cos(hitAngle) * HIT_BOUNCE_SPEED
      ball.vy = Math.max(vyRaw, HIT_MAX_UPWARD_VY)
      if (ball.vx > -1) ball.vx = -HIT_BOUNCE_SPEED * 0.7
      ball.x = player2.x - ball.radius - 2
      playSound(600, 0.15)
    }

    // 렌더링
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    
    // 배경 그라데이션
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
    gradient.addColorStop(0, '#87CEEB')
    gradient.addColorStop(1, '#E0F6FF')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // 구름
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
    ctx.beginPath()
    ctx.arc(150, 80, 30, 0, Math.PI * 2)
    ctx.arc(180, 70, 40, 0, Math.PI * 2)
    ctx.arc(210, 80, 30, 0, Math.PI * 2)
    ctx.fill()
    
    ctx.beginPath()
    ctx.arc(550, 100, 35, 0, Math.PI * 2)
    ctx.arc(585, 90, 45, 0, Math.PI * 2)
    ctx.arc(620, 100, 35, 0, Math.PI * 2)
    ctx.fill()

    // 지면
    ctx.fillStyle = '#90EE90'
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND)
    
    // 지면 라인
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, GROUND)
    ctx.lineTo(CANVAS_WIDTH, GROUND)
    ctx.stroke()

    // 네트
    ctx.fillStyle = '#FFD700'
    ctx.fillRect(NET_X - 2, GROUND - NET_HEIGHT, 4, NET_HEIGHT)
    
    // 네트 상단
    ctx.fillStyle = '#FFA500'
    ctx.fillRect(NET_X - 10, GROUND - NET_HEIGHT - 5, 20, 10)

    // 피카츄 1 그리기
    drawPikachu(ctx, player1.x, player1.y, player1.width, player1.height, false)
    
    // 피카츄 2 그리기
    drawPikachu(ctx, player2.x, player2.y, player2.width, player2.height, true)

    // 배구공 (포켓볼 스타일)
    const ballGradient = ctx.createRadialGradient(ball.x - 5, ball.y - 5, 2, ball.x, ball.y, ball.radius)
    ballGradient.addColorStop(0, '#FFFFFF')
    ballGradient.addColorStop(0.3, '#FF6B6B')
    ballGradient.addColorStop(1, '#CC0000')
    ctx.fillStyle = ballGradient
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
    ctx.fill()
    
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 3
    ctx.stroke()
    
    // 볼 중앙 흰색 원
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, ball.radius * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2
    ctx.stroke()

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }, [gameOver, phase, updateScore, checkCollision, playSound])

  // 피카츄 그리기 함수 (포켓몬 스타일)
  const drawPikachu = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, flip: boolean) => {
    ctx.save()
    
    if (flip) {
      ctx.translate(x + width, y)
      ctx.scale(-1, 1)
      ctx.translate(-x, -y)
    }

    const cx = x + width / 2
    const stroke = () => { ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke() }
    const yellow = '#F7DC2A'
    const brown = '#6B4423'
    const cream = '#FFFACD'

    // 몸통 (둥근 포켓몬 비율)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.62, width * 0.38, height * 0.32, 0, 0, Math.PI * 2)
    ctx.fill()
    stroke()

    // 배 부분 (크림색)
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.68, width * 0.28, height * 0.2, 0, Math.PI * 0.3, Math.PI * 1.7)
    ctx.fill()
    ctx.strokeStyle = '#1a1a1a'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // 머리 (더 둥글게)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.32, width * 0.36, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 2.5
    stroke()

    // 귀 (왼쪽) – 뾰족한 포켓몬 스타일
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.moveTo(x + width * 0.28, y + height * 0.12)
    ctx.lineTo(x + width * 0.12, y - height * 0.12)
    ctx.lineTo(x + width * 0.36, y + height * 0.08)
    ctx.closePath()
    ctx.fill()
    stroke()
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.moveTo(x + width * 0.22, y + height * 0.02)
    ctx.lineTo(x + width * 0.16, y - height * 0.06)
    ctx.lineTo(x + width * 0.28, y + height * 0.04)
    ctx.closePath()
    ctx.fill()

    // 귀 (오른쪽)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.moveTo(x + width * 0.72, y + height * 0.12)
    ctx.lineTo(x + width * 0.88, y - height * 0.12)
    ctx.lineTo(x + width * 0.64, y + height * 0.08)
    ctx.closePath()
    ctx.fill()
    stroke()
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.moveTo(x + width * 0.78, y + height * 0.02)
    ctx.lineTo(x + width * 0.84, y - height * 0.06)
    ctx.lineTo(x + width * 0.72, y + height * 0.04)
    ctx.closePath()
    ctx.fill()

    // 눈 (포켓몬 스타일 – 흰자 + 눈동자 + 하이라이트)
    const eyeY = y + height * 0.28
    const eyeR = width * 0.065
    const eyeL = x + width * 0.34
    const eyeR_x = x + width * 0.66
    ctx.fillStyle = '#2d2d2d'
    ctx.beginPath()
    ctx.arc(eyeL, eyeY, eyeR, 0, Math.PI * 2)
    ctx.arc(eyeR_x, eyeY, eyeR, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(eyeL - width * 0.02, eyeY - height * 0.02, width * 0.02, 0, Math.PI * 2)
    ctx.arc(eyeR_x - width * 0.02, eyeY - height * 0.02, width * 0.02, 0, Math.PI * 2)
    ctx.fill()

    // 볼 (분홍)
    ctx.fillStyle = '#FF9EAA'
    ctx.beginPath()
    ctx.arc(x + width * 0.18, y + height * 0.36, width * 0.09, 0, Math.PI * 2)
    ctx.arc(x + width * 0.82, y + height * 0.36, width * 0.09, 0, Math.PI * 2)
    ctx.fill()

    // 코
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.38, width * 0.035, 0, Math.PI * 2)
    ctx.fill()

    // 입 (미소)
    ctx.strokeStyle = brown
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.42, width * 0.12, 0.25, Math.PI - 0.25)
    ctx.stroke()

    // 팔 (둥근 포켓몬 스타일)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.ellipse(x + width * 0.12, y + height * 0.62, width * 0.1, height * 0.16, -0.25, 0, Math.PI * 2)
    ctx.fill()
    stroke()
    ctx.beginPath()
    ctx.ellipse(x + width * 0.88, y + height * 0.62, width * 0.1, height * 0.16, 0.25, 0, Math.PI * 2)
    ctx.fill()
    stroke()

    // 꼬리 (번개 꼬리 – 포켓몬 테마)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.moveTo(x + width * 0.72, y + height * 0.72)
    ctx.lineTo(x + width * 0.98, y + height * 0.55)
    ctx.lineTo(x + width * 0.92, y + height * 0.58)
    ctx.lineTo(x + width * 1.06, y + height * 0.72)
    ctx.lineTo(x + width * 0.9, y + height * 0.68)
    ctx.lineTo(x + width * 0.96, y + height * 0.88)
    ctx.closePath()
    ctx.fill()
    stroke()
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.moveTo(x + width * 0.94, y + height * 0.6)
    ctx.lineTo(x + width * 0.98, y + height * 0.62)
    ctx.lineTo(x + width * 0.92, y + height * 0.7)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  // 전체화면 토글
  const toggleFullscreen = useCallback(() => {
    const doc = document.documentElement
    if (!document.fullscreenElement && !(document as { webkitFullscreenElement?: Element }).webkitFullscreenElement) {
      doc.requestFullscreen?.() ?? (doc as { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen?.()
    } else {
      document.exitFullscreen?.() ?? (document as { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.()
    }
  }, [])

  // 키보드 이벤트
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
        return
      }
      keysPressed.current.add(e.key.toLowerCase())
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') return
      keysPressed.current.delete(e.key.toLowerCase())
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [toggleFullscreen])

  // 서브 타이머
  useEffect(() => {
    if (gameOver || phase !== 'playing') return

    serveTimerRef.current = setInterval(() => {
      setServeTimer((prev: number) => {
        if (prev <= 1) {
          // 서브 타임 아웃 - 상대방 득점
          updateScore(servingPlayer === 1 ? 2 : 1)
          return SERVE_TIME
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (serveTimerRef.current) {
        clearInterval(serveTimerRef.current)
      }
    }
  }, [gameOver, phase, servingPlayer, updateScore])

  // 게임 루프 시작 (BGM은 사용자 클릭 시에만 재생)
  useEffect(() => {
    if (phase !== 'playing') return
    gameLoopRef.current = requestAnimationFrame(gameLoop)

    return () => {
      bgmActiveRef.current = false
      if (melodyTimeoutRef.current) {
        clearTimeout(melodyTimeoutRef.current)
        melodyTimeoutRef.current = undefined
      }
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameLoop, phase])

  const resetGame = () => {
    setPlayer1Score(0)
    setPlayer2Score(0)
    setServingPlayer(1)
    setGameOver(false)
    setWinner(null)
    setPhase('playing')
    resetBall(1)
    if (audioContextRef.current) {
      audioContextRef.current.resume().then(() => playBackgroundMusic()).catch(() => {})
    }
    
    player1Ref.current = {
      x: 150,
      y: GROUND - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      isJumping: false
    }
    
    player2Ref.current = {
      x: CANVAS_WIDTH - 150 - PLAYER_WIDTH,
      y: GROUND - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      isJumping: false
    }
  }

  const goToMenu = () => {
    setPlayer1Score(0)
    setPlayer2Score(0)
    setServingPlayer(1)
    setGameOver(false)
    setWinner(null)
    setPhase('menu')
    resetBall(1)
    player1Ref.current = {
      x: 150,
      y: GROUND - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      isJumping: false
    }
    player2Ref.current = {
      x: CANVAS_WIDTH - 150 - PLAYER_WIDTH,
      y: GROUND - PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      isJumping: false
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-200 p-8">
      <div className="mb-6 text-center">
        <h1 className="text-5xl font-bold text-yellow-400 mb-2" style={{ textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000' }}>
          ⚡ 피카츄 배구 ⚡
        </h1>
        <div className="flex gap-8 justify-center items-center text-2xl font-bold">
          <div className="bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg border-4 border-red-700">
            플레이어 1: {player1Score}
          </div>
          <div className={`px-6 py-3 rounded-lg shadow-lg border-4 ${
            serveTimer <= 5 ? 'bg-red-600 border-red-800 animate-pulse' : 'bg-blue-500 border-blue-700'
          } text-white`}>
            서브 타이머: {serveTimer}초
          </div>
          <div className="bg-blue-500 text-white px-6 py-3 rounded-lg shadow-lg border-4 border-blue-700">
            플레이어 2: {player2Score}
          </div>
        </div>
        <div className="mt-4 text-lg font-semibold text-gray-800">
          <span className="bg-yellow-300 px-3 py-1 rounded">서브권: 플레이어 {servingPlayer}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="border-8 border-yellow-400 rounded-lg shadow-2xl"
        style={{ imageRendering: 'crisp-edges' }}
      />

      <div className="mt-6 text-center space-y-2">
        <div className="bg-white bg-opacity-90 px-6 py-3 rounded-lg shadow-lg">
          <p className="font-bold text-lg mb-2">조작법</p>
          <div className="flex gap-8 justify-center text-sm">
            <div>
              <p className="font-semibold text-red-600">플레이어 1 (왼쪽)</p>
              <p>이동: A / D</p>
              <p>점프: W</p>
            </div>
            <div>
              <p className="font-semibold text-blue-600">플레이어 2 (오른쪽)</p>
              <p>이동: ← / →</p>
              <p>점프: ↑</p>
            </div>
          </div>
          <p className="mt-2 text-gray-600">전체화면: F</p>
        </div>
      </div>

      {gameOver && winner && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-yellow-300 to-yellow-500 p-12 rounded-3xl shadow-2xl text-center border-8 border-yellow-600">
            <h2 className="text-6xl font-bold mb-4 text-red-600" style={{ textShadow: '2px 2px 0 #000' }}>
              🎉 게임 종료! 🎉
            </h2>
            <p className="text-4xl font-bold mb-6 text-blue-800">
              플레이어 {winner} 승리!
            </p>
            <p className="text-2xl mb-8 text-gray-800">
              최종 점수: {player1Score} - {player2Score}
            </p>
            <div className="flex flex-row gap-6 justify-center items-center flex-nowrap">
              <button
                onClick={resetGame}
                className="inline-flex items-center justify-center gap-2 bg-orange-400 hover:bg-orange-500 text-white font-bold text-xl px-8 py-4 rounded-2xl shadow-lg transform hover:scale-105 transition-all border-4 border-orange-600 min-w-[180px] whitespace-nowrap"
              >
                <span className="text-2xl">⚡</span>
                <span>다시하기</span>
              </button>
              <button
                onClick={goToMenu}
                className="inline-flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-bold text-xl px-8 py-4 rounded-2xl shadow-lg transform hover:scale-105 transition-all border-4 border-blue-700 min-w-[180px] whitespace-nowrap"
              >
                <span className="text-2xl">🏠</span>
                <span>메인 메뉴</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'menu' && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-yellow-300 to-yellow-500 p-12 rounded-3xl shadow-2xl text-center border-8 border-yellow-600">
            <h2 className="text-6xl font-bold mb-6 text-yellow-400" style={{ textShadow: '3px 3px 0 #000' }}>
              ⚡ 피카츄 배구 ⚡
            </h2>
            <p className="text-xl mb-8 text-gray-800">플레이어 1 (WASD) vs 플레이어 2 (화살표)</p>
            <button
              onClick={() => {
                if (!audioContextRef.current) audioContextRef.current = new AudioContext()
                audioContextRef.current.resume().then(() => {
                  playBackgroundMusic()
                  setPhase('playing')
                }).catch(() => setPhase('playing'))
              }}
              className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold text-2xl px-10 py-4 rounded-2xl shadow-lg transform hover:scale-105 transition-all border-4 border-green-700 whitespace-nowrap"
            >
              게임 시작
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
