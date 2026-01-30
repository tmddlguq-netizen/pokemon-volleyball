/// <reference path="./vite-env.d.ts" />
import { useEffect, useRef, useState, useCallback } from 'react'
import './App.css'
import { StartScreen } from './components/StartScreen'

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

const CANVAS_WIDTH = 1100
const CANVAS_HEIGHT = 650
const GROUND = 520
const NET_X = CANVAS_WIDTH / 2
const NET_HEIGHT = 130
const GRAVITY = 0.6
const JUMP_POWER = -15
const MOVE_SPEED = 5
const PLAYER_WIDTH = 60
const PLAYER_HEIGHT = 60
const BALL_RADIUS = 20
const WINNING_SCORE = 10
const PLAYER1_CENTER_X = NET_X / 2 - PLAYER_WIDTH / 2
const PLAYER2_CENTER_X = (NET_X + CANVAS_WIDTH) / 2 - PLAYER_WIDTH / 2
const BALL_ABOVE_HEAD_OFFSET = 28

type MapType = 'grassland' | 'construction' | 'beach' | 'school'
const MAP_TYPES: MapType[] = ['grassland', 'construction', 'beach', 'school']

function getRandomMap(): MapType {
  return MAP_TYPES[Math.floor(Math.random() * MAP_TYPES.length)]
}

function drawMapBackground(ctx: CanvasRenderingContext2D, mapType: MapType) {
  const attackLineY = GROUND + (CANVAS_HEIGHT - GROUND) * 0.35

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  // 1) 하늘 + 맵별 배경 장식 (코트 제외) - 실사 그라데이션
  if (mapType === 'grassland') {
    const skyG = ctx.createLinearGradient(0, 0, 0, GROUND)
    skyG.addColorStop(0, '#4A90D9')
    skyG.addColorStop(0.3, '#6BB3F0')
    skyG.addColorStop(0.6, '#8FC8F5')
    skyG.addColorStop(1, '#B5DCF5')
    ctx.fillStyle = skyG
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND)
    ctx.fillStyle = 'rgba(94, 141, 51, 0.85)'
    ctx.beginPath()
    ctx.ellipse(CANVAS_WIDTH * 0.25, GROUND + 35, 240, 90, 0, 0, Math.PI * 2)
    ctx.ellipse(CANVAS_WIDTH * 0.75, GROUND + 30, 220, 85, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (mapType === 'construction') {
    const skyG = ctx.createLinearGradient(0, 0, 0, GROUND)
    skyG.addColorStop(0, '#9E9E9E')
    skyG.addColorStop(0.5, '#BDBDBD')
    skyG.addColorStop(1, '#E0E0E0')
    ctx.fillStyle = skyG
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND)
    ctx.fillStyle = '#FF9800'
    ctx.beginPath()
    ctx.moveTo(120, GROUND - 15)
    ctx.lineTo(140, GROUND + 20)
    ctx.lineTo(100, GROUND + 20)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#F57C00'
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(CANVAS_WIDTH - 120, GROUND - 15)
    ctx.lineTo(CANVAS_WIDTH - 140, GROUND + 20)
    ctx.lineTo(CANVAS_WIDTH - 100, GROUND + 20)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (mapType === 'beach') {
    const skyG = ctx.createLinearGradient(0, 0, 0, GROUND * 0.6)
    skyG.addColorStop(0, '#42A5F5')
    skyG.addColorStop(0.7, '#64B5F6')
    skyG.addColorStop(1, '#90CAF9')
    ctx.fillStyle = skyG
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND)
    const seaG = ctx.createLinearGradient(0, GROUND * 0.5, 0, CANVAS_HEIGHT)
    seaG.addColorStop(0, '#0288D1')
    seaG.addColorStop(0.4, '#03A9F4')
    seaG.addColorStop(0.7, '#4FC3F7')
    ctx.fillStyle = seaG
    ctx.fillRect(0, GROUND * 0.55, CANVAS_WIDTH, GROUND - GROUND * 0.55)
  } else {
    const skyG = ctx.createLinearGradient(0, 0, 0, GROUND)
    skyG.addColorStop(0, '#5B8DEF')
    skyG.addColorStop(0.7, '#87CEEB')
    skyG.addColorStop(1, '#B8E0F0')
    ctx.fillStyle = skyG
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND)
    ctx.fillStyle = '#78909C'
    ctx.fillRect(0, GROUND - 60, CANVAS_WIDTH, 60)
    ctx.fillStyle = '#90A4AE'
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(40 + i * 90, GROUND - 55, 50, 50)
    }
  }

  // 2) 관중석 (코트 뒤) - 입체감 그림자
  const standColor = mapType === 'beach' ? '#4E342E' : mapType === 'construction' ? '#455A64' : mapType === 'school' ? '#37474F' : '#3E4A52'
  const standGrad = ctx.createLinearGradient(0, GROUND - 20, 0, CANVAS_HEIGHT + 20)
  standGrad.addColorStop(0, standColor)
  standGrad.addColorStop(0.4, standColor)
  standGrad.addColorStop(1, '#263238')
  ctx.fillStyle = standGrad
  ctx.beginPath()
  ctx.moveTo(0, GROUND - 20)
  ctx.lineTo(CANVAS_WIDTH, GROUND - 20)
  ctx.lineTo(CANVAS_WIDTH + 80, CANVAS_HEIGHT + 20)
  ctx.lineTo(-80, CANVAS_HEIGHT + 20)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  for (let i = 1; i <= 4; i++) {
    const ty = GROUND - 20 + (CANVAS_HEIGHT - GROUND + 40) * (i / 5)
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'
    ctx.beginPath()
    ctx.moveTo(-20, ty)
    ctx.lineTo(CANVAS_WIDTH + 20, ty)
    ctx.stroke()
  }

  // 3) 맵별 코트 바닥 (관중석 앞) - 실사 그라데이션 + 약한 그림자
  if (mapType === 'grassland') {
    const courtG = ctx.createLinearGradient(0, GROUND, 0, CANVAS_HEIGHT)
    courtG.addColorStop(0, '#7DA83D')
    courtG.addColorStop(0.25, '#8FBA4A')
    courtG.addColorStop(0.5, '#9BC754')
    courtG.addColorStop(0.75, '#8AAF48')
    courtG.addColorStop(1, '#6B8E35')
    ctx.fillStyle = courtG
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND)
  } else if (mapType === 'construction') {
    const courtG = ctx.createLinearGradient(0, GROUND, 0, CANVAS_HEIGHT)
    courtG.addColorStop(0, '#795548')
    courtG.addColorStop(0.4, '#8D6E63')
    courtG.addColorStop(0.7, '#6D4C41')
    courtG.addColorStop(1, '#5D4037')
    ctx.fillStyle = courtG
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND)
  } else if (mapType === 'beach') {
    const courtG = ctx.createLinearGradient(0, GROUND, 0, CANVAS_HEIGHT)
    courtG.addColorStop(0, '#F5D76E')
    courtG.addColorStop(0.35, '#F7DC6F')
    courtG.addColorStop(0.65, '#F4D03F')
    courtG.addColorStop(1, '#E6C229')
    ctx.fillStyle = courtG
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND)
  } else {
    const courtG = ctx.createLinearGradient(0, GROUND, 0, CANVAS_HEIGHT)
    courtG.addColorStop(0, '#B8956A')
    courtG.addColorStop(0.3, '#D4B896')
    courtG.addColorStop(0.6, '#C9A86C')
    courtG.addColorStop(1, '#A67C52')
    ctx.fillStyle = courtG
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND)
  }

  // 네트 그림자 (코트 위)
  ctx.fillStyle = 'rgba(0,0,0,0.12)'
  ctx.fillRect(NET_X - 6, GROUND, 12, 25)

  // 공통: 코트 라인 - 깔끔한 실사 라인
  const lineColor = mapType === 'beach' ? 'rgba(101,67,33,0.85)' : 'rgba(255,255,255,0.92)'
  ctx.strokeStyle = lineColor
  ctx.lineWidth = 3
  ctx.strokeRect(10, GROUND + 10, CANVAS_WIDTH - 20, CANVAS_HEIGHT - GROUND - 20)
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(NET_X, GROUND)
  ctx.lineTo(NET_X, CANVAS_HEIGHT)
  ctx.stroke()
  ctx.setLineDash([14, 12])
  ctx.beginPath()
  ctx.moveTo(0, attackLineY)
  ctx.lineTo(CANVAS_WIDTH, attackLineY)
  ctx.stroke()
  ctx.setLineDash([])

  // 공통: 네트 - 입체감
  const netPoleG = ctx.createLinearGradient(NET_X - 6, 0, NET_X + 6, 0)
  netPoleG.addColorStop(0, '#1A365D')
  netPoleG.addColorStop(0.3, '#2C5282')
  netPoleG.addColorStop(0.7, '#2C5282')
  netPoleG.addColorStop(1, '#1A365D')
  ctx.fillStyle = netPoleG
  ctx.fillRect(NET_X - 4, GROUND - NET_HEIGHT, 8, NET_HEIGHT)
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.fillRect(NET_X - 1, GROUND - NET_HEIGHT, 2, NET_HEIGHT)
  const netTopG = ctx.createLinearGradient(NET_X - 16, 0, NET_X + 16, 0)
  netTopG.addColorStop(0, '#1A365D')
  netTopG.addColorStop(0.5, '#2C5282')
  netTopG.addColorStop(1, '#1A365D')
  ctx.fillStyle = netTopG
  ctx.fillRect(NET_X - 14, GROUND - NET_HEIGHT - 8, 28, 14)
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [player1Score, setPlayer1Score] = useState(0)
  const [player2Score, setPlayer2Score] = useState(0)
  const [isServePhase, setIsServePhase] = useState(true)
  const [gameElapsedSeconds, setGameElapsedSeconds] = useState(0)
  const [servingPlayer, setServingPlayer] = useState<1 | 2>(1)
  const [gameOver, setGameOver] = useState(false)
  const [winner, setWinner] = useState<1 | 2 | null>(null)
  const [phase, setPhase] = useState<'menu' | 'playing' | 'paused' | 'gameOver'>('menu')
  const [soundEnabled, setSoundEnabled] = useState(true)

  const keysPressed = useRef<Set<string>>(new Set())
  const currentMapRef = useRef<MapType>('grassland')
  const gameLoopRef = useRef<number | undefined>(undefined)
  const audioContextRef = useRef<AudioContext | null>(null)
  const gameTimeIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const melodyTimeoutRef = useRef<number | undefined>(undefined)
  const bgmActiveRef = useRef(false)
  const soundEnabledRef = useRef(true)
  const servingPlayerRef = useRef<1 | 2>(1)

  const player1Ref = useRef<Player>({
    x: 200,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
  })

  const player2Ref = useRef<Player>({
    x: CANVAS_WIDTH - 200 - PLAYER_WIDTH,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
  })

  const ballRef = useRef<Ball>({
    x: servingPlayer === 1 ? 280 : CANVAS_WIDTH - 280,
    y: GROUND - 180,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS
  })

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    servingPlayerRef.current = servingPlayer
  }, [servingPlayer])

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
      if (!bgmActiveRef.current || ctx.state === 'closed' || !soundEnabledRef.current) return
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
    if (!audioContextRef.current || !soundEnabledRef.current) return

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

  // 플레이어를 각자 진영 가운데로
  const resetPlayersToCenter = useCallback(() => {
    const p1 = player1Ref.current
    const p2 = player2Ref.current
    p1.x = PLAYER1_CENTER_X
    p1.y = GROUND - PLAYER_HEIGHT
    p1.vx = 0
    p1.vy = 0
    p1.isJumping = false
    p2.x = PLAYER2_CENTER_X
    p2.y = GROUND - PLAYER_HEIGHT
    p2.vx = 0
    p2.vy = 0
    p2.isJumping = false
  }, [])

  // 공 초기화: 서브하는 플레이어 머리 위에 고정
  const resetBall = useCallback((servingPlayerNum: 1 | 2) => {
    const ball = ballRef.current
    const p1 = player1Ref.current
    const p2 = player2Ref.current
    if (servingPlayerNum === 1) {
      ball.x = p1.x + p1.width / 2
      ball.y = p1.y - BALL_RADIUS - BALL_ABOVE_HEAD_OFFSET
    } else {
      ball.x = p2.x + p2.width / 2
      ball.y = p2.y - BALL_RADIUS - BALL_ABOVE_HEAD_OFFSET
    }
    ball.vx = 0
    ball.vy = 0
  }, [])

  // 점수 업데이트 (라운드 끝날 때 플레이어 진영 가운데로 + 공은 서브자 머리 위에)
  const updateScore = useCallback((scoringPlayer: 1 | 2) => {
    playSound(800, 0.2)
    resetPlayersToCenter()

    if (scoringPlayer === 1) {
      setPlayer1Score((prev: number) => {
        const newScore = prev + 1
        if (newScore >= WINNING_SCORE) {
          setGameOver(true)
          setWinner(1)
          setPhase('gameOver')
          return newScore
        }
        setServingPlayer(1)
        setIsServePhase(true)
        resetBall(1)
        return newScore
      })
    } else {
      setPlayer2Score((prev: number) => {
        const newScore = prev + 1
        if (newScore >= WINNING_SCORE) {
          setGameOver(true)
          setWinner(2)
          setPhase('gameOver')
          return newScore
        }
        setServingPlayer(2)
        setIsServePhase(true)
        resetBall(2)
        return newScore
      })
    }
  }, [resetBall, resetPlayersToCenter, playSound])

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

    // 서브 대기 중: 공을 서브 권한 플레이어 머리 위에 고정
    if (ball.vx === 0 && ball.vy === 0) {
      const server = servingPlayerRef.current === 1 ? player1 : player2
      ball.x = server.x + server.width / 2
      ball.y = server.y - ball.radius - BALL_ABOVE_HEAD_OFFSET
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

    // 플레이어-공 충돌 (서브 대기 중이면 공을 치면 서브 완료 → 경기 시간 시작)
    const wasServePhase = ball.vx === 0 && ball.vy === 0
    if (checkCollision(player1, ball)) {
      const hitAngle = ((ball.y - player1.y - player1.height / 2) / player1.height) * Math.PI
      ball.vx = Math.cos(hitAngle) * 8
      ball.vy = Math.sin(hitAngle) * 8 - 5
      if (wasServePhase && servingPlayerRef.current === 1) {
        setIsServePhase(false)
        setGameElapsedSeconds(0)
      }
      playSound(600, 0.15)
    }
    if (checkCollision(player2, ball)) {
      const hitAngle = ((ball.y - player2.y - player2.height / 2) / player2.height) * Math.PI
      ball.vx = -Math.cos(hitAngle) * 8
      ball.vy = Math.sin(hitAngle) * 8 - 5
      if (wasServePhase && servingPlayerRef.current === 2) {
        setIsServePhase(false)
        setGameElapsedSeconds(0)
      }
      playSound(600, 0.15)
    }

    // 렌더링
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    drawMapBackground(ctx, currentMapRef.current)

    // 포켓몬 캐릭터: 플1 피카츄, 플2 파이리
    drawPikachu(ctx, player1.x, player1.y, player1.width, player1.height, false)
    drawCharmander(ctx, player2.x, player2.y, player2.width, player2.height, true)

    // 배구공 + 움직임 방향
    const speed = Math.hypot(ball.vx, ball.vy)
    if (speed > 0.5) {
      const ax = ball.x + (ball.vx / speed) * (ball.radius + 14)
      const ay = ball.y + (ball.vy / speed) * (ball.radius + 14)
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.fillStyle = 'rgba(255,200,100,0.85)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(ball.x + (ball.vx / speed) * ball.radius * 0.7, ball.y + (ball.vy / speed) * ball.radius * 0.7)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ax, ay, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    // 배구공 (실사: 그라데이션 + 부드러운 테두리)
    const ballGradient = ctx.createRadialGradient(ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, 0, ball.x, ball.y, ball.radius)
    ballGradient.addColorStop(0, '#FFFFFF')
    ballGradient.addColorStop(0.25, '#E3F2FD')
    ballGradient.addColorStop(0.6, '#90CAF9')
    ballGradient.addColorStop(1, '#1976D2')
    ctx.fillStyle = ballGradient
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(25,118,210,0.6)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, ball.radius * 0.88, 0, Math.PI * 2)
    ctx.stroke()

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }, [gameOver, phase, updateScore, checkCollision, playSound, setIsServePhase, setGameElapsedSeconds])

  // 피카츄 그리기 (실사화: 부드러운 라인, 쉐이딩)
  const drawPikachu = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, flip: boolean) => {
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    if (flip) {
      ctx.translate(x + width, y)
      ctx.scale(-1, 1)
      ctx.translate(-x, -y)
    }

    const cx = x + width / 2
    const stroke = (col = '#3d2e1f') => { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke() }
    const yellow = '#F5D726'
    const yellowLight = '#FFF176'
    const brown = '#5D4037'
    const cream = '#FFF8E1'

    // 몸통 (그라데이션 + 하단 그림자)
    const bodyG = ctx.createRadialGradient(cx, y + height * 0.5, 0, cx, y + height * 0.65, width * 0.45)
    bodyG.addColorStop(0, yellowLight)
    bodyG.addColorStop(0.6, yellow)
    bodyG.addColorStop(1, '#E6C229')
    ctx.fillStyle = bodyG
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.62, width * 0.38, height * 0.32, 0, 0, Math.PI * 2)
    ctx.fill()
    stroke('#4a3c2a')

    // 배 부분 (크림색)
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.68, width * 0.28, height * 0.2, 0, Math.PI * 0.3, Math.PI * 1.7)
    ctx.fill()
    stroke('#5D4037')

    // 머리 (그라데이션)
    const headG = ctx.createRadialGradient(cx - width * 0.1, y + height * 0.2, 0, cx, y + height * 0.35, width * 0.45)
    headG.addColorStop(0, yellowLight)
    headG.addColorStop(0.5, yellow)
    headG.addColorStop(1, '#E6C229')
    ctx.fillStyle = headG
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.32, width * 0.36, 0, Math.PI * 2)
    ctx.fill()
    stroke('#4a3c2a')

    // 귀 (왼쪽)
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.moveTo(x + width * 0.28, y + height * 0.12)
    ctx.lineTo(x + width * 0.12, y - height * 0.12)
    ctx.lineTo(x + width * 0.36, y + height * 0.08)
    ctx.closePath()
    ctx.fill()
    stroke('#4a3c2a')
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
    stroke('#4a3c2a')
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.moveTo(x + width * 0.78, y + height * 0.02)
    ctx.lineTo(x + width * 0.84, y - height * 0.06)
    ctx.lineTo(x + width * 0.72, y + height * 0.04)
    ctx.closePath()
    ctx.fill()

    // 눈 (깔끔한 실사)
    const eyeY = y + height * 0.28
    const eyeR = width * 0.06
    const eyeL = x + width * 0.34
    const eyeR_x = x + width * 0.66
    ctx.fillStyle = '#37474F'
    ctx.beginPath()
    ctx.arc(eyeL, eyeY, eyeR, 0, Math.PI * 2)
    ctx.arc(eyeR_x, eyeY, eyeR, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.beginPath()
    ctx.arc(eyeL - width * 0.018, eyeY - height * 0.018, width * 0.018, 0, Math.PI * 2)
    ctx.arc(eyeR_x - width * 0.018, eyeY - height * 0.018, width * 0.018, 0, Math.PI * 2)
    ctx.fill()

    // 볼 (부드러운 분홍)
    ctx.fillStyle = '#F8BBD9'
    ctx.beginPath()
    ctx.arc(x + width * 0.18, y + height * 0.36, width * 0.085, 0, Math.PI * 2)
    ctx.arc(x + width * 0.82, y + height * 0.36, width * 0.085, 0, Math.PI * 2)
    ctx.fill()

    // 코
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.38, width * 0.032, 0, Math.PI * 2)
    ctx.fill()

    // 입 (미소)
    ctx.strokeStyle = brown
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.42, width * 0.11, 0.25, Math.PI - 0.25)
    ctx.stroke()

    // 팔
    ctx.fillStyle = yellow
    ctx.beginPath()
    ctx.ellipse(x + width * 0.12, y + height * 0.62, width * 0.1, height * 0.16, -0.25, 0, Math.PI * 2)
    ctx.fill()
    stroke('#4a3c2a')
    ctx.beginPath()
    ctx.ellipse(x + width * 0.88, y + height * 0.62, width * 0.1, height * 0.16, 0.25, 0, Math.PI * 2)
    ctx.fill()
    stroke('#4a3c2a')

    // 꼬리 (번개)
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
    stroke('#4a3c2a')
    ctx.fillStyle = brown
    ctx.beginPath()
    ctx.moveTo(x + width * 0.94, y + height * 0.6)
    ctx.lineTo(x + width * 0.98, y + height * 0.62)
    ctx.lineTo(x + width * 0.92, y + height * 0.7)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  // 파이리 그리기 (실사화: 부드러운 라인, 쉐이딩)
  const drawCharmander = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, flip: boolean) => {
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    if (flip) {
      ctx.translate(x + width, y)
      ctx.scale(-1, 1)
      ctx.translate(-x, -y)
    }
    const cx = x + width / 2
    const stroke = (col = '#4a3020') => { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke() }
    const orange = '#EF6C00'
    const orangeLight = '#FF9800'
    const belly = '#FFF8E1'
    const cream = '#FFE0B2'

    // 몸통 (그라데이션)
    const bodyG = ctx.createRadialGradient(cx, y + height * 0.5, 0, cx, y + height * 0.65, width * 0.45)
    bodyG.addColorStop(0, orangeLight)
    bodyG.addColorStop(0.5, orange)
    bodyG.addColorStop(1, '#E65100')
    ctx.fillStyle = bodyG
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.6, width * 0.35, height * 0.28, 0, 0, Math.PI * 2)
    ctx.fill()
    stroke()
    ctx.fillStyle = belly
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.68, width * 0.26, height * 0.18, 0, Math.PI * 0.35, Math.PI * 1.65)
    ctx.fill()
    stroke('#5D4037')

    // 머리 (그라데이션)
    const headG = ctx.createRadialGradient(cx - width * 0.08, y + height * 0.18, 0, cx, y + height * 0.32, width * 0.42)
    headG.addColorStop(0, orangeLight)
    headG.addColorStop(0.5, orange)
    headG.addColorStop(1, '#E65100')
    ctx.fillStyle = headG
    ctx.beginPath()
    ctx.arc(cx, y + height * 0.3, width * 0.34, 0, Math.PI * 2)
    ctx.fill()
    stroke()

    // 눈
    const eyeY = y + height * 0.26
    ctx.fillStyle = '#37474F'
    ctx.beginPath()
    ctx.arc(x + width * 0.34, eyeY, width * 0.055, 0, Math.PI * 2)
    ctx.arc(x + width * 0.66, eyeY, width * 0.055, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.beginPath()
    ctx.arc(x + width * 0.32, eyeY - height * 0.018, width * 0.018, 0, Math.PI * 2)
    ctx.arc(x + width * 0.64, eyeY - height * 0.018, width * 0.018, 0, Math.PI * 2)
    ctx.fill()

    // 주둥이
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(cx, y + height * 0.38, width * 0.11, height * 0.07, 0, 0, Math.PI * 2)
    ctx.fill()
    stroke('#5D4037')

    // 팔
    ctx.fillStyle = orange
    ctx.beginPath()
    ctx.ellipse(x + width * 0.12, y + height * 0.58, width * 0.1, height * 0.14, -0.2, 0, Math.PI * 2)
    ctx.fill()
    stroke()
    ctx.beginPath()
    ctx.ellipse(x + width * 0.88, y + height * 0.58, width * 0.1, height * 0.14, 0.2, 0, Math.PI * 2)
    ctx.fill()
    stroke()

    // 꼬리 + 불꽃
    ctx.fillStyle = orange
    ctx.beginPath()
    ctx.moveTo(x + width * 0.78, y + height * 0.7)
    ctx.lineTo(x + width * 1.02, y + height * 0.58)
    ctx.lineTo(x + width * 0.92, y + height * 0.78)
    ctx.closePath()
    ctx.fill()
    stroke()
    ctx.fillStyle = '#FF5722'
    ctx.beginPath()
    ctx.ellipse(x + width * 0.98, y + height * 0.66, width * 0.12, height * 0.14, 0.3, 0, Math.PI * 2)
    ctx.fill()
    stroke()
    ctx.fillStyle = '#FFAB91'
    ctx.beginPath()
    ctx.arc(x + width * 0.96, y + height * 0.62, width * 0.04, 0, Math.PI * 2)
    ctx.arc(x + width * 0.98, y + height * 0.72, width * 0.035, 0, Math.PI * 2)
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
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (phase === 'playing') setPhase('paused')
        return
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
        return
      }
      keysPressed.current.add(e.key.toLowerCase())
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'f' || e.key === 'F') return
      keysPressed.current.delete(e.key.toLowerCase())
    }

    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [toggleFullscreen, phase])

  // 경기 시간 (서브를 친 후에만 1초마다 증가, MM:SS)
  useEffect(() => {
    if (gameOver || phase !== 'playing' || isServePhase) return

    gameTimeIntervalRef.current = setInterval(() => {
      setGameElapsedSeconds((prev: number) => prev + 1)
    }, 1000)

    return () => {
      if (gameTimeIntervalRef.current) {
        clearInterval(gameTimeIntervalRef.current)
      }
    }
  }, [gameOver, phase, isServePhase])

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

  const formatGameTime = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`

  const resetGame = () => {
    currentMapRef.current = getRandomMap()
    setPlayer1Score(0)
    setPlayer2Score(0)
    setServingPlayer(1)
    setIsServePhase(true)
    setGameElapsedSeconds(0)
    setGameOver(false)
    setWinner(null)
    setPhase('playing')
    resetPlayersToCenter()
    resetBall(1)
    if (audioContextRef.current) {
      audioContextRef.current.resume().then(() => playBackgroundMusic()).catch(() => {})
    }
  }

  const goToMenu = () => {
    setPlayer1Score(0)
    setPlayer2Score(0)
    setServingPlayer(1)
    setIsServePhase(true)
    setGameElapsedSeconds(0)
    setGameOver(false)
    setWinner(null)
    setPhase('menu')
    resetPlayersToCenter()
    resetBall(1)
  }

  return (
    <div className="app-container flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-200 p-4 sm:p-6">
      <div className="game-score-panel mb-3 sm:mb-4 text-center shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-yellow-400 mb-2" style={{ textShadow: '2px 2px 0 #000' }}>
          포켓몬 배구
        </h1>
        <div className="flex flex-wrap gap-4 justify-center items-center text-lg sm:text-xl font-bold">
          <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow border-2 border-red-700">
            플레이어 1: {player1Score}
          </div>
          <div className="bg-blue-500 text-white px-4 py-2 rounded-lg shadow border-2 border-blue-700 min-w-[120px]">
            {isServePhase ? (
              <>서브 대기 (플레이어 {servingPlayer})</>
            ) : (
              <>경기 시간 {formatGameTime(gameElapsedSeconds)}</>
            )}
          </div>
          <div className="bg-blue-500 text-white px-4 py-2 rounded-lg shadow border-2 border-blue-700">
            플레이어 2: {player2Score}
          </div>
        </div>
        {isServePhase && (
          <div className="mt-2 text-sm font-semibold text-gray-800">
            <span className="bg-yellow-300/90 px-2 py-0.5 rounded">공을 쳐서 서브하세요 (플레이어 {servingPlayer})</span>
          </div>
        )}
      </div>

      <div className="game-canvas-wrapper w-full flex-1 min-h-0 flex items-center justify-center rounded-lg overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="game-canvas max-w-full max-h-full rounded-lg border-2 border-amber-600/50"
          style={{ imageRendering: 'auto', objectFit: 'contain' }}
        />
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

      {phase === 'paused' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl sm:max-w-2xl bg-white rounded-3xl shadow-2xl text-center overflow-hidden border-4 border-amber-400/90">
            <div className="bg-gradient-to-b from-amber-100 to-yellow-100 pt-12 pb-8 px-8 sm:pt-14 sm:pb-10 sm:px-10">
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-amber-800 drop-shadow-sm" style={{ WebkitTextStroke: '3px #2c72b8', color: '#ffcb05', textShadow: '3px 3px 0 #1d4e8c, -1px -1px 0 #1d4e8c, 1px -1px 0 #1d4e8c, -1px 1px 0 #1d4e8c' }}>
                일시정지
              </h2>
              <p className="text-amber-800/80 text-base sm:text-lg mt-3 font-medium">게임이 일시 정지되었습니다</p>
            </div>
            <div className="py-10 px-8 sm:py-12 sm:px-10 bg-white">
              <div className="flex flex-col sm:flex-row gap-5 sm:gap-8 justify-center items-stretch sm:items-center">
                <button
                  onClick={() => setPhase('playing')}
                  className="flex-1 sm:flex-none min-h-[56px] px-12 py-5 sm:px-14 sm:py-6 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xl sm:text-2xl rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 border-4 border-emerald-700/60"
                >
                  계속하기
                </button>
                <button
                  onClick={goToMenu}
                  className="flex-1 sm:flex-none min-h-[56px] px-12 py-5 sm:px-14 sm:py-6 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-bold text-xl sm:text-2xl rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 border-4 border-blue-700/60"
                >
                  메인 메뉴
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === 'menu' && (
        <StartScreen
          soundEnabled={soundEnabled}
          onSoundToggle={() => setSoundEnabled((prev) => !prev)}
          onStart={() => {
            currentMapRef.current = getRandomMap()
            setIsServePhase(true)
            setGameElapsedSeconds(0)
            resetPlayersToCenter()
            resetBall(1)
            if (!audioContextRef.current) audioContextRef.current = new AudioContext()
            audioContextRef.current.resume().then(() => {
              if (soundEnabled) playBackgroundMusic()
              setPhase('playing')
            }).catch(() => setPhase('playing'))
          }}
        />
      )}
    </div>
  )
}

export default App
