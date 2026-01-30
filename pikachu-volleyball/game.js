const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 게임 상수
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const GROUND = 400;
const NET_X = CANVAS_WIDTH / 2;
const NET_HEIGHT = 100;
const GRAVITY = 0.6;
const JUMP_POWER = -15;
const MOVE_SPEED = 5;
const PLAYER_WIDTH = 60;
const PLAYER_HEIGHT = 60;
const BALL_RADIUS = 20;
const SERVE_TIME = 20;
const WINNING_SCORE = 10;

// 게임 상태
let player1Score = 0;
let player2Score = 0;
let serveTimer = SERVE_TIME;
let servingPlayer = 1;
let gameOver = false;
let winner = null;

// 키 입력
const keysPressed = new Set();

// 플레이어 1
let player1 = {
    x: 150,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
};

// 플레이어 2
let player2 = {
    x: CANVAS_WIDTH - 150 - PLAYER_WIDTH,
    y: GROUND - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isJumping: false
};

// 공
let ball = {
    x: servingPlayer === 1 ? 200 : CANVAS_WIDTH - 200,
    y: GROUND - 150,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS
};

// 오디오 컨텍스트
let audioContext = null;

// 배경음악
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playBackgroundMusic() {
    if (!audioContext) initAudio();
    
    const notes = [523.25, 587.33, 659.25, 783.99, 880.00]; // C, D, E, G, A
    
    function playNote(frequency, startTime, duration) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'square';
        
        gainNode.gain.setValueAtTime(0.05, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }
    
    function playMelody() {
        const currentTime = audioContext.currentTime;
        const noteDuration = 0.2;
        
        notes.forEach((note, i) => {
            playNote(note, currentTime + i * noteDuration, noteDuration);
        });
        
        setTimeout(playMelody, 2000);
    }
    
    playMelody();
}

// 효과음
function playSound(frequency, duration) {
    if (!audioContext) initAudio();
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

// 공 초기화
function resetBall(servingPlayerNum) {
    ball.x = servingPlayerNum === 1 ? 200 : CANVAS_WIDTH - 200;
    ball.y = GROUND - 150;
    ball.vx = 0;
    ball.vy = 0;
    serveTimer = SERVE_TIME;
}

// 점수 업데이트
function updateScore(scoringPlayer) {
    playSound(800, 0.2);
    
    if (scoringPlayer === 1) {
        player1Score++;
        document.getElementById('player1Score').textContent = player1Score;
        if (player1Score >= WINNING_SCORE) {
            endGame(1);
            return;
        }
    } else {
        player2Score++;
        document.getElementById('player2Score').textContent = player2Score;
        if (player2Score >= WINNING_SCORE) {
            endGame(2);
            return;
        }
    }
    
    servingPlayer = scoringPlayer;
    document.getElementById('servingPlayer').textContent = `플레이어 ${servingPlayer}`;
    resetBall(scoringPlayer);
}

// 게임 종료
function endGame(winnerNum) {
    gameOver = true;
    winner = winnerNum;
    
    document.getElementById('winnerText').textContent = `플레이어 ${winner} 승리!`;
    document.getElementById('finalScore').textContent = `최종 점수: ${player1Score} - ${player2Score}`;
    document.getElementById('gameOver').classList.add('show');
}

// 게임 재시작
function restartGame() {
    player1Score = 0;
    player2Score = 0;
    servingPlayer = 1;
    gameOver = false;
    winner = null;
    
    document.getElementById('player1Score').textContent = '0';
    document.getElementById('player2Score').textContent = '0';
    document.getElementById('servingPlayer').textContent = '플레이어 1';
    document.getElementById('gameOver').classList.remove('show');
    
    player1 = {
        x: 150,
        y: GROUND - PLAYER_HEIGHT,
        vx: 0,
        vy: 0,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
        isJumping: false
    };
    
    player2 = {
        x: CANVAS_WIDTH - 150 - PLAYER_WIDTH,
        y: GROUND - PLAYER_HEIGHT,
        vx: 0,
        vy: 0,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
        isJumping: false
    };
    
    resetBall(1);
}

// 충돌 감지
function checkCollision(player, ball) {
    const closestX = Math.max(player.x, Math.min(ball.x, player.x + player.width));
    const closestY = Math.max(player.y, Math.min(ball.y, player.y + player.height));
    
    const distanceX = ball.x - closestX;
    const distanceY = ball.y - closestY;
    
    return (distanceX * distanceX + distanceY * distanceY) < (ball.radius * ball.radius);
}

// 피카츄 그리기
function drawPikachu(x, y, width, height, flip) {
    ctx.save();
    
    if (flip) {
        ctx.translate(x + width, y);
        ctx.scale(-1, 1);
        ctx.translate(-x, -y);
    }

    // 몸통
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height * 0.6, width * 0.4, height * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 머리
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height * 0.3, width * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 귀 (왼쪽)
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.3, y + height * 0.15);
    ctx.lineTo(x + width * 0.2, y - height * 0.1);
    ctx.lineTo(x + width * 0.35, y + height * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.25, y);
    ctx.lineTo(x + width * 0.22, y - height * 0.05);
    ctx.lineTo(x + width * 0.28, y);
    ctx.closePath();
    ctx.fill();

    // 귀 (오른쪽)
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.7, y + height * 0.15);
    ctx.lineTo(x + width * 0.8, y - height * 0.1);
    ctx.lineTo(x + width * 0.65, y + height * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.75, y);
    ctx.lineTo(x + width * 0.78, y - height * 0.05);
    ctx.lineTo(x + width * 0.72, y);
    ctx.closePath();
    ctx.fill();

    // 눈 (왼쪽)
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + width * 0.35, y + height * 0.28, width * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // 눈 (오른쪽)
    ctx.beginPath();
    ctx.arc(x + width * 0.65, y + height * 0.28, width * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // 볼 (왼쪽)
    ctx.fillStyle = '#FF6B6B';
    ctx.beginPath();
    ctx.arc(x + width * 0.2, y + height * 0.35, width * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // 볼 (오른쪽)
    ctx.beginPath();
    ctx.arc(x + width * 0.8, y + height * 0.35, width * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // 코
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.38, width * 0.03, 0, Math.PI * 2);
    ctx.fill();

    // 입
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.38, width * 0.15, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // 팔 (왼쪽)
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(x + width * 0.15, y + height * 0.65, width * 0.12, height * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 팔 (오른쪽)
    ctx.beginPath();
    ctx.ellipse(x + width * 0.85, y + height * 0.65, width * 0.12, height * 0.18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 꼬리
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.75, y + height * 0.75);
    ctx.quadraticCurveTo(x + width * 1.1, y + height * 0.6, x + width * 1.05, y + height * 0.3);
    ctx.quadraticCurveTo(x + width * 1.15, y + height * 0.25, x + width * 1.1, y + height * 0.15);
    ctx.quadraticCurveTo(x + width * 1.05, y + height * 0.1, x + width * 0.95, y + height * 0.2);
    ctx.quadraticCurveTo(x + width * 0.9, y + height * 0.5, x + width * 0.7, y + height * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.moveTo(x + width * 1.05, y + height * 0.3);
    ctx.quadraticCurveTo(x + width * 1.12, y + height * 0.28, x + width * 1.1, y + height * 0.18);
    ctx.quadraticCurveTo(x + width * 1.08, y + height * 0.15, x + width * 1.0, y + height * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// 게임 루프
function gameLoop() {
    if (gameOver) return;

    // 플레이어 1 이동 (WASD)
    if (keysPressed.has('a') && player1.x > 0) {
        player1.x -= MOVE_SPEED;
    }
    if (keysPressed.has('d') && player1.x < NET_X - player1.width - 10) {
        player1.x += MOVE_SPEED;
    }
    if (keysPressed.has('w') && !player1.isJumping) {
        player1.vy = JUMP_POWER;
        player1.isJumping = true;
        playSound(400, 0.1);
    }

    // 플레이어 2 이동 (화살표)
    if (keysPressed.has('arrowleft') && player2.x > NET_X + 10) {
        player2.x -= MOVE_SPEED;
    }
    if (keysPressed.has('arrowright') && player2.x < CANVAS_WIDTH - player2.width) {
        player2.x += MOVE_SPEED;
    }
    if (keysPressed.has('arrowup') && !player2.isJumping) {
        player2.vy = JUMP_POWER;
        player2.isJumping = true;
        playSound(400, 0.1);
    }

    // 중력 적용
    player1.vy += GRAVITY;
    player1.y += player1.vy;
    
    player2.vy += GRAVITY;
    player2.y += player2.vy;

    // 지면 충돌
    if (player1.y >= GROUND - player1.height) {
        player1.y = GROUND - player1.height;
        player1.vy = 0;
        player1.isJumping = false;
    }
    
    if (player2.y >= GROUND - player2.height) {
        player2.y = GROUND - player2.height;
        player2.vy = 0;
        player2.isJumping = false;
    }

    // 공 물리
    ball.vy += GRAVITY * 0.8;
    ball.x += ball.vx;
    ball.y += ball.vy;

    // 공 지면 충돌
    if (ball.y + ball.radius >= GROUND) {
        // 득점 판정
        if (ball.x < NET_X) {
            updateScore(2); // 플레이어 2 득점
        } else {
            updateScore(1); // 플레이어 1 득점
        }
    }

    // 공 천장 충돌
    if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy *= -0.8;
    }

    // 공 벽 충돌
    if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= CANVAS_WIDTH) {
        ball.vx *= -1;
        ball.x = ball.x - ball.radius <= 0 ? ball.radius : CANVAS_WIDTH - ball.radius;
    }

    // 공 네트 충돌
    if (Math.abs(ball.x - NET_X) < ball.radius && ball.y + ball.radius > GROUND - NET_HEIGHT) {
        ball.vx *= -1;
        ball.x = ball.x < NET_X ? NET_X - ball.radius : NET_X + ball.radius;
        playSound(300, 0.1);
    }

    // 플레이어-공 충돌
    if (checkCollision(player1, ball)) {
        const hitAngle = ((ball.y - player1.y - player1.height / 2) / player1.height) * Math.PI;
        ball.vx = Math.cos(hitAngle) * 8;
        ball.vy = Math.sin(hitAngle) * 8 - 5;
        playSound(600, 0.15);
    }
    
    if (checkCollision(player2, ball)) {
        const hitAngle = ((ball.y - player2.y - player2.height / 2) / player2.height) * Math.PI;
        ball.vx = -Math.cos(hitAngle) * 8;
        ball.vy = Math.sin(hitAngle) * 8 - 5;
        playSound(600, 0.15);
    }

    // 렌더링
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // 배경 그라데이션
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 구름
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(150, 80, 30, 0, Math.PI * 2);
    ctx.arc(180, 70, 40, 0, Math.PI * 2);
    ctx.arc(210, 80, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(550, 100, 35, 0, Math.PI * 2);
    ctx.arc(585, 90, 45, 0, Math.PI * 2);
    ctx.arc(620, 100, 35, 0, Math.PI * 2);
    ctx.fill();

    // 지면
    ctx.fillStyle = '#90EE90';
    ctx.fillRect(0, GROUND, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND);
    
    // 지면 라인
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(CANVAS_WIDTH, GROUND);
    ctx.stroke();

    // 네트
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(NET_X - 2, GROUND - NET_HEIGHT, 4, NET_HEIGHT);
    
    // 네트 상단
    ctx.fillStyle = '#FFA500';
    ctx.fillRect(NET_X - 10, GROUND - NET_HEIGHT - 5, 20, 10);

    // 피카츄 그리기
    drawPikachu(player1.x, player1.y, player1.width, player1.height, false);
    drawPikachu(player2.x, player2.y, player2.width, player2.height, true);

    // 배구공 (포켓볼 스타일)
    const ballGradient = ctx.createRadialGradient(ball.x - 5, ball.y - 5, 2, ball.x, ball.y, ball.radius);
    ballGradient.addColorStop(0, '#FFFFFF');
    ballGradient.addColorStop(0.3, '#FF6B6B');
    ballGradient.addColorStop(1, '#CC0000');
    ctx.fillStyle = ballGradient;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // 볼 중앙 흰색 원
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();

    requestAnimationFrame(gameLoop);
}

// 서브 타이머
let timerInterval = setInterval(() => {
    if (gameOver) return;
    
    serveTimer--;
    document.getElementById('timerValue').textContent = serveTimer;
    
    const timerElement = document.getElementById('timer');
    if (serveTimer <= 5) {
        timerElement.classList.add('warning');
    } else {
        timerElement.classList.remove('warning');
    }
    
    if (serveTimer <= 0) {
        // 서브 타임 아웃 - 상대방 득점
        updateScore(servingPlayer === 1 ? 2 : 1);
    }
}, 1000);

// 키보드 이벤트
window.addEventListener('keydown', (e) => {
    keysPressed.add(e.key.toLowerCase());
    
    // 첫 키 입력 시 오디오 시작
    if (!audioContext) {
        initAudio();
        playBackgroundMusic();
    }
});

window.addEventListener('keyup', (e) => {
    keysPressed.delete(e.key.toLowerCase());
});

// 게임 시작
gameLoop();