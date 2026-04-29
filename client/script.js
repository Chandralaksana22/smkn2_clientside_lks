/**
 * BOMBSKUY GAME SCRIPT
 */

// --- Configuration & Constants ---
const GRID_COLS = 14;
const GRID_ROWS = 11;
const TILE_SIZE = 50;

// Emojis for assets
const ASSETS = {
    PLAYER: '🧙‍♂️',
    DOG: '🐶',
    BOMB: '💣',
    EXPLOSION: '💥',
    BRICK: '🧱',
    STONE: '🪨',
    ICE: '🧊',
    TNT: '🧨',
    BROKEN_HEART: '💔',
    HEART: '❤️'
};

// --- DOM Elements ---
const welcomeScreen = document.getElementById('welcome-screen');
const countdownScreen = document.getElementById('countdown-screen');
const gameScreen = document.getElementById('game-screen');
const gameBoard = document.getElementById('game-board');
const instructionModal = document.getElementById('instruction-modal');
const pauseModal = document.getElementById('pause-modal');
const gameOverModal = document.getElementById('game-over-modal');
const leaderboardsModal = document.getElementById('leaderboards-modal');

const usernameInput = document.getElementById('username');
const difficultySelect = document.getElementById('difficulty');
const btnPlay = document.getElementById('btn-play');
const btnInstruction = document.getElementById('btn-instruction');
const btnCloseInstruction = document.getElementById('btn-close-instruction');
const btnContinue = document.getElementById('btn-continue');
const btnSaveScore = document.getElementById('btn-save-score');
const btnLeaderboards = document.getElementById('btn-leaderboards');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnResetLb = document.getElementById('btn-reset-lb');

const displayUsername = document.getElementById('display-username');
const displayTime = document.getElementById('display-time');
const heartsContainer = document.getElementById('hearts-container');
const statWalls = document.getElementById('stat-walls');
const statTnt = document.getElementById('stat-tnt');
const statIce = document.getElementById('stat-ice');

// --- Game State ---
let gameState = {
    username: '',
    difficulty: 'easy',
    timeElapsed: 0,
    timerInterval: null,
    isPaused: false,
    isGameOver: false,
    hearts: 3,
    wallsDestroyed: 0,
    tntCollected: 0,
    iceCollected: 0,
    playerPos: { x: 0, y: 0 },
    playerFrozen: false,
    tntActive: false,
    dogs: [],
    bombs: [],
    map: [] // 2D array representing the board
};

// --- Initialization ---

// Username input validation
usernameInput.addEventListener('input', () => {
    btnPlay.disabled = !usernameInput.value.trim();
});

// Instruction handling
btnInstruction.addEventListener('click', () => instructionModal.classList.remove('hidden'));
btnCloseInstruction.addEventListener('click', () => instructionModal.classList.add('hidden'));

// Start game flow
btnPlay.addEventListener('click', () => {
    if (!difficultySelect.value) {
        alert("Please select a difficulty level.");
        return;
    }
    gameState.username = usernameInput.value.trim();
    gameState.difficulty = difficultySelect.value;
    startCountdown();
});

function startCountdown() {
    welcomeScreen.classList.add('hidden');
    countdownScreen.classList.remove('hidden');
    let count = 3;
    const countText = document.getElementById('countdown-text');
    countText.innerText = count;

    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            countText.innerText = count;
        } else {
            clearInterval(interval);
            countdownScreen.classList.add('hidden');
            initGame();
        }
    }, 1000);
}

// --- Map & Game Setup ---

function initGame() {
    gameScreen.classList.remove('hidden');
    displayUsername.innerText = gameState.username;
    
    // Reset state
    gameState.hearts = 3;
    gameState.timeElapsed = 0;
    gameState.wallsDestroyed = 0;
    gameState.tntCollected = 0;
    gameState.iceCollected = 0;
    gameState.isGameOver = false;
    gameState.isPaused = false;
    gameState.playerPos = { x: 0, y: 0 };
    gameState.playerFrozen = false;
    gameState.tntActive = false;
    gameState.bombs = [];
    gameState.dogs = [];
    
    updateStatsUI();
    generateMap();
    spawnDogs();
    startTimer();
    renderMap();
}

function generateMap() {
    gameState.map = [];
    for (let y = 0; y < GRID_ROWS; y++) {
        let row = [];
        for (let x = 0; x < GRID_COLS; x++) {
            // Edge stone walls
            if (x === 0 || x === GRID_COLS - 1 || y === 0 || y === GRID_ROWS - 1) {
                row.push('stone');
            } 
            // Internal stone walls (every odd tile)
            else if (x % 2 === 0 && y % 2 === 0) {
                row.push('stone');
            }
            // Empty space for player start
            else if (x === 1 && y === 1) {
                row.push('empty');
                gameState.playerPos = { x: 1, y: 1 };
            }
            // Bricks or empty
            else {
                // Buffer around player
                if ((x === 2 && y === 1) || (x === 1 && y === 2)) {
                    row.push('empty');
                } else {
                    // Random bricks (approx 40% chance)
                    if (Math.random() < 0.4) {
                        row.push('brick');
                    } else {
                        row.push('empty');
                    }
                }
            }
        }
        gameState.map.push(row);
    }
}

function spawnDogs() {
    let dogCount = 1;
    if (gameState.difficulty === 'medium') dogCount = 2;
    if (gameState.difficulty === 'hard') dogCount = 3;

    for (let i = 0; i < dogCount; i++) {
        let spawned = false;
        while (!spawned) {
            let x = Math.floor(Math.random() * (GRID_COLS - 2)) + 1;
            let y = Math.floor(Math.random() * (GRID_ROWS - 2)) + 1;
            
            // Don't spawn near player start
            if (gameState.map[y][x] === 'empty' && (x > 3 || y > 3)) {
                gameState.dogs.push({ x, y, lastMove: Date.now() });
                spawned = true;
            }
        }
    }
}

function renderMap() {
    gameBoard.innerHTML = '';
    
    // Render Tiles & Walls
    for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
            const tile = document.createElement('div');
            tile.className = 'cell';
            tile.style.left = (x * TILE_SIZE) + 'px';
            tile.style.top = (y * TILE_SIZE) + 'px';
            
            if (gameState.map[y][x] === 'stone') {
                tile.classList.add('wall-stone');
                tile.innerText = ASSETS.STONE;
            } else if (gameState.map[y][x] === 'brick') {
                tile.classList.add('wall-brick');
                tile.innerText = ASSETS.BRICK;
            } else if (gameState.map[y][x] === 'item-tnt') {
                tile.innerText = ASSETS.TNT;
            } else if (gameState.map[y][x] === 'item-ice') {
                tile.innerText = ASSETS.ICE;
            } else if (gameState.map[y][x] === 'item-heart') {
                tile.innerText = ASSETS.BROKEN_HEART;
            }
            
            gameBoard.appendChild(tile);
        }
    }

    // Render Bombs
    gameState.bombs.forEach(b => {
        const bombEl = document.createElement('div');
        bombEl.className = 'bomb';
        bombEl.style.left = (b.x * TILE_SIZE) + 'px';
        bombEl.style.top = (b.y * TILE_SIZE) + 'px';
        bombEl.innerText = ASSETS.BOMB;
        gameBoard.appendChild(bombEl);
    });

    // Render Dogs
    gameState.dogs.forEach(d => {
        const dogEl = document.createElement('div');
        dogEl.className = 'dog';
        dogEl.style.left = (d.x * TILE_SIZE) + 'px';
        dogEl.style.top = (d.y * TILE_SIZE) + 'px';
        dogEl.innerText = ASSETS.DOG;
        gameBoard.appendChild(dogEl);
    });

    // Render Player
    const playerEl = document.createElement('div');
    playerEl.className = 'character';
    playerEl.style.left = (gameState.playerPos.x * TILE_SIZE) + 'px';
    playerEl.style.top = (gameState.playerPos.y * TILE_SIZE) + 'px';
    
    let playerDisplay = ASSETS.PLAYER;
    if (gameState.playerFrozen) playerDisplay = '🥶';
    if (gameState.tntActive) playerDisplay += '🔥';
    
    playerEl.innerText = playerDisplay;
    gameBoard.appendChild(playerEl);
}

// --- Movement & Input ---

window.addEventListener('keydown', (e) => {
    if (gameState.isGameOver) return;

    if (e.key === 'Escape') {
        togglePause();
        return;
    }

    if (gameState.isPaused || gameState.playerFrozen) return;

    const { x, y } = gameState.playerPos;
    let nextX = x, nextY = y;

    switch (e.key.toLowerCase()) {
        case 'w': nextY--; break;
        case 's': nextY++; break;
        case 'a': nextX--; break;
        case 'd': nextX++; break;
        case ' ': placeBomb(x, y); return;
    }

    if (canMoveTo(nextX, nextY)) {
        gameState.playerPos.x = nextX;
        gameState.playerPos.y = nextY;
        
        // Trigger walking animation
        const playerEl = document.querySelector('.character');
        if (playerEl) {
            playerEl.classList.add('walking');
            setTimeout(() => playerEl.classList.remove('walking'), 300);
        }

        checkItemCollision(nextX, nextY);
        checkDogCollision();
        renderMap();
    }
});

function canMoveTo(x, y) {
    if (x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) return false;
    const tile = gameState.map[y][x];
    if (tile === 'stone' || tile === 'brick') return false;
    return true;
}

function placeBomb(x, y) {
    // Limit to 1 bomb at a time for simplicity or allow more? Let's allow 3.
    if (gameState.bombs.length >= 3) return;
    
    // Check if bomb already there
    if (gameState.bombs.some(b => b.x === x && b.y === y)) return;

    const bomb = { x, y, createdAt: Date.now(), range: gameState.tntActive ? 2 : 1 };
    gameState.bombs.push(bomb);
    renderMap();

    setTimeout(() => explode(bomb), 5000);
}

function explode(bomb) {
    const index = gameState.bombs.indexOf(bomb);
    if (index > -1) gameState.bombs.splice(index, 1);
    
    const explosionTiles = [{ x: bomb.x, y: bomb.y }];
    const directions = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];

    directions.forEach(dir => {
        for (let r = 1; r <= bomb.range; r++) {
            let tx = bomb.x + dir.dx * r;
            let ty = bomb.y + dir.dy * r;
            
            if (tx < 0 || tx >= GRID_COLS || ty < 0 || ty >= GRID_ROWS) break;
            
            const tile = gameState.map[ty][tx];
            explosionTiles.push({ x: tx, y: ty });
            
            if (tile === 'stone') break; // Stone stops explosion
            if (tile === 'brick') {
                destroyWall(tx, ty);
                break; // Brick stops explosion
            }
        }
    });

    renderExplosions(explosionTiles);
    
    // Check if player hit
    explosionTiles.forEach(t => {
        if (t.x === gameState.playerPos.x && t.y === gameState.playerPos.y) {
            takeDamage();
        }
        // Check if dogs hit
        gameState.dogs = gameState.dogs.filter(d => !(d.x === t.x && d.y === t.y));
    });
}

function renderExplosions(tiles) {
    tiles.forEach(t => {
        const exp = document.createElement('div');
        exp.className = 'explosion';
        exp.style.left = (t.x * TILE_SIZE) + 'px';
        exp.style.top = (t.y * TILE_SIZE) + 'px';
        exp.innerText = ASSETS.EXPLOSION;
        gameBoard.appendChild(exp);
        setTimeout(() => exp.remove(), 500);
    });
}

function destroyWall(x, y) {
    gameState.wallsDestroyed++;
    
    // Random chance for items
    let rand = Math.random();
    if (rand < 0.1) gameState.map[y][x] = 'item-tnt';
    else if (rand < 0.2) gameState.map[y][x] = 'item-ice';
    else if (rand < 0.3) gameState.map[y][x] = 'item-heart';
    else gameState.map[y][x] = 'empty';
    
    updateStatsUI();
    renderMap();
}

// --- Interaction Logic ---

function checkItemCollision(x, y) {
    const tile = gameState.map[y][x];
    if (tile === 'item-tnt') {
        gameState.tntCollected++;
        gameState.tntActive = true;
        gameState.map[y][x] = 'empty';
    } else if (tile === 'item-ice') {
        gameState.iceCollected++;
        freezePlayer();
        gameState.map[y][x] = 'empty';
    } else if (tile === 'item-heart') {
        gameState.hearts--;
        if (gameState.hearts <= 0) gameOver();
        gameState.map[y][x] = 'empty';
    }
    updateStatsUI();
}

function freezePlayer() {
    gameState.playerFrozen = true;
    renderMap();
    setTimeout(() => {
        gameState.playerFrozen = false;
        renderMap();
    }, 5000);
}

function takeDamage() {
    gameState.hearts--;
    // Animation/Flash
    gameScreen.style.backgroundColor = 'red';
    setTimeout(() => gameScreen.style.backgroundColor = '#3a3a3a', 200);
    
    updateStatsUI();
    if (gameState.hearts <= 0) gameOver();
}

function checkDogCollision() {
    gameState.dogs.forEach(d => {
        if (d.x === gameState.playerPos.x && d.y === gameState.playerPos.y) {
            takeDamage();
        }
    });
}

// Simple AI for dogs
function updateDogs() {
    if (gameState.isPaused || gameState.isGameOver) return;
    
    const now = Date.now();
    gameState.dogs.forEach(d => {
        if (now - d.lastMove > 800) {
            d.lastMove = now;
            moveDog(d);
        }
    });
}

function moveDog(dog) {
    // Simple pathfinding: move towards player
    let dx = 0, dy = 0;
    if (dog.x < gameState.playerPos.x) dx = 1;
    else if (dog.x > gameState.playerPos.x) dx = -1;
    else if (dog.y < gameState.playerPos.y) dy = 1;
    else if (dog.y > gameState.playerPos.y) dy = -1;

    // Try primary direction
    if (canMoveTo(dog.x + dx, dog.y + dy)) {
        dog.x += dx;
        dog.y += dy;
    } else {
        // Try random direction
        const dirs = [{dx:1, dy:0}, {dx:-1, dy:0}, {dx:0, dy:1}, {dx:0, dy:-1}];
        const valid = dirs.filter(dir => canMoveTo(dog.x + dir.dx, dog.y + dir.dy));
        if (valid.length > 0) {
            const pick = valid[Math.floor(Math.random() * valid.length)];
            dog.x += pick.dx;
            dog.y += pick.dy;
        }
    }
    
    if (dog.x === gameState.playerPos.x && dog.y === gameState.playerPos.y) {
        takeDamage();
    }
    renderMap();
}

setInterval(updateDogs, 100);

// --- Game Control ---

function startTimer() {
    if (gameState.timerInterval) clearInterval(gameState.timerInterval);
    gameState.timerInterval = setInterval(() => {
        if (!gameState.isPaused && !gameState.isGameOver) {
            gameState.timeElapsed++;
            updateTimerUI();
        }
    }, 1000);
}

function updateTimerUI() {
    const mins = Math.floor(gameState.timeElapsed / 60).toString().padStart(2, '0');
    const secs = (gameState.timeElapsed % 60).toString().padStart(2, '0');
    displayTime.innerText = `${mins}:${secs}`;
}

function updateStatsUI() {
    statWalls.innerText = gameState.wallsDestroyed;
    statTnt.innerText = gameState.tntCollected;
    statIce.innerText = gameState.iceCollected;
    
    heartsContainer.innerHTML = '';
    for (let i = 0; i < 3; i++) {
        heartsContainer.innerHTML += (i < gameState.hearts) ? ASSETS.HEART + ' ' : '🖤 ';
    }
}

function togglePause() {
    gameState.isPaused = !gameState.isPaused;
    if (gameState.isPaused) {
        pauseModal.classList.remove('hidden');
    } else {
        pauseModal.classList.add('hidden');
    }
}

btnContinue.addEventListener('click', togglePause);

function gameOver() {
    gameState.isGameOver = true;
    clearInterval(gameState.timerInterval);
    
    gameOverModal.classList.remove('hidden');
    document.getElementById('go-username').innerText = gameState.username;
    document.getElementById('go-time').innerText = displayTime.innerText;
    document.getElementById('go-walls').innerText = gameState.wallsDestroyed;
    document.getElementById('go-tnt').innerText = gameState.tntCollected;
    document.getElementById('go-ice').innerText = gameState.iceCollected;
}

// --- Storage & Leaderboards ---

btnSaveScore.addEventListener('click', () => {
    const scores = JSON.parse(localStorage.getItem('bombskuy_scores') || '[]');
    scores.push({
        name: gameState.username,
        time: displayTime.innerText,
        timeVal: gameState.timeElapsed,
        walls: gameState.wallsDestroyed,
        tnt: gameState.tntCollected,
        ice: gameState.iceCollected
    });
    localStorage.setItem('bombskuy_scores', JSON.stringify(scores));
    btnSaveScore.disabled = true;
    alert("Score saved!");
});

btnLeaderboards.addEventListener('click', showLeaderboards);
btnPlayAgain.addEventListener('click', () => location.reload()); // Reload to reset all

function showLeaderboards() {
    gameOverModal.classList.add('hidden');
    leaderboardsModal.classList.remove('hidden');
    
    const scores = JSON.parse(localStorage.getItem('bombskuy_scores') || '[]');
    
    // Sort by walls destroyed (desc), then TNT (desc), then Ice (desc)
    scores.sort((a, b) => b.walls - a.walls || b.tnt - a.tnt || b.ice - a.ice);
    
    const tbody = document.querySelector('#leaderboards-table tbody');
    tbody.innerHTML = '';
    scores.forEach(s => {
        const row = `<tr>
            <td>${s.name}</td>
            <td>${s.time}</td>
            <td>${s.walls}</td>
            <td>${s.tnt}</td>
            <td>${s.ice}</td>
        </tr>`;
        tbody.innerHTML += row;
    });
}

btnResetLb.addEventListener('click', () => {
    if (confirm("Clear all scores?")) {
        localStorage.removeItem('bombskuy_scores');
        showLeaderboards();
    }
});
