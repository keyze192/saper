let board = [];  
let rows = 9;
let cols = 9;
let totalMines = 10;
let gameActive = true;
// первый клик не будет миной
let firstMove = true;    
let timerSeconds = 0;
let timerInterval = null;
let flagsPlaced = 0;

// Текущий выбранный уровень (easy, medium, hard, custom)
let currentDifficulty = "medium";

// Таблицы лидеров (храним в localStorage) для каждого типа сложности
// ключи: leaderboard_easy, leaderboard_medium, leaderboard_hard, leaderboard_custom
// формат: массив объектов { time: число (сек), date: строка, moves?: нет, используем время }
// Рекорды сортируются по времени (меньше = лучше). Храним топ-10.
const boardDiv = document.getElementById("board");
const difficultySelect = document.getElementById("difficultySelect");
const newGameBtn = document.getElementById("newGameBtn");
const mineCounterSpan = document.getElementById("mineCounter");
const flagCounterSpan = document.getElementById("flagCounter");
const timerDisplay = document.getElementById("timerDisplay");
const customPanel = document.getElementById("customPanel");
const customRows = document.getElementById("customRows");
const customCols = document.getElementById("customCols");
const customMines = document.getElementById("customMines");
const applyCustomBtn = document.getElementById("applyCustomBtn");
const gameMessageDiv = document.getElementById("gameMessage");
const leaderboardList = document.getElementById("leaderboardList");
const resetLeaderboardBtn = document.getElementById("resetLeaderboardBtn");
const tabBtns = document.querySelectorAll(".tab-btn");

function getLeaderboardKey(diff) {
    return `leaderboard_${diff}`;
}

function loadLeaderboard(diff) {
    const key = getLeaderboardKey(diff);
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    try {
        return JSON.parse(stored);
    } catch(e) { return []; }
}

function saveLeaderboard(diff, records) {
    const key = getLeaderboardKey(diff);
    records.sort((a,b) => a.time - b.time);
    if(records.length > 10) records = records.slice(0,10);
    localStorage.setItem(key, JSON.stringify(records));
}

// Добавление рекорда (время в секундах)
function addRecordIfNeeded(diff, timeSeconds) {
    if(timeSeconds <= 0) return false;
    const records = loadLeaderboard(diff);
    let isBetter = false;
    if(records.length < 10) isBetter = true;
    else {
        const worst = records[records.length-1].time;
        if(timeSeconds < worst) isBetter = true;
    }
    if(isBetter) {
        const newRecord = {
            time: timeSeconds,
            date: new Date().toLocaleString(),
            diff: diff
        };
        records.push(newRecord);
        saveLeaderboard(diff, records);
        return true;
    }
    return false;
}

// Отображение таблицы лидеров
function renderLeaderboard(diff) {
    const records = loadLeaderboard(diff);
    leaderboardList.innerHTML = "";
    if(records.length === 0) {
        leaderboardList.innerHTML = '<div class="leaderboard-item">✨ Нет рекордов ✨</div>';
        return;
    }
    records.forEach((rec, idx) => {
        const minutes = Math.floor(rec.time / 60);
        const seconds = rec.time % 60;
        const timeStr = `${minutes}:${seconds.toString().padStart(2,'0')}`;
        const div = document.createElement("div");
        div.className = "leaderboard-item";
        div.innerHTML = `<span class="leaderboard-rank">#${idx+1}</span> 
                         <span>⏱️ ${timeStr}</span>
                         <span class="leaderboard-score">📅 ${rec.date.slice(0,10)}</span>`;
        leaderboardList.appendChild(div);
    });
}

function resetAllLeaderboards() {
    if(confirm("Сбросить рекорды для ВСЕХ уровней сложности?")) {
        localStorage.removeItem("leaderboard_easy");
        localStorage.removeItem("leaderboard_medium");
        localStorage.removeItem("leaderboard_hard");
        localStorage.removeItem("leaderboard_custom");
        const activeDiff = document.querySelector(".tab-btn.active").dataset.diff;
        renderLeaderboard(activeDiff);
    }
}

function stopTimer() {
    if(timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function startTimer() {
    if(timerInterval) stopTimer();
    timerInterval = setInterval(() => {
// таймер идет только после первого хода
        if(gameActive && !firstMove) { 
            timerSeconds++;
            timerDisplay.textContent = timerSeconds.toString().padStart(3,'0');
        }
    }, 1000);
}

function resetTimer() {
    stopTimer();
    timerSeconds = 0;
    timerDisplay.textContent = "000";
    if(gameActive && !firstMove) startTimer();
}

// Обновление счетчиков мин и флагов
function updateCounters() {
    const totalFlags = board.flat().filter(cell => cell.flag).length;
    flagsPlaced = totalFlags;
    flagCounterSpan.textContent = flagsPlaced;
    mineCounterSpan.textContent = totalMines;
}

function revealCell(row, col) {
    if(!gameActive) return;
    const cell = board[row][col];
    if(cell.revealed || cell.flag) return;
    cell.revealed = true;
    const element = getCellElement(row, col);
    element.classList.add("revealed");
    if(cell.isMine) {
// это для ситуации поражения – отдельно обрабатывается
        element.classList.add("mine-revealed");
        element.textContent = "💣";
        return;
    }
    const neighbors = cell.neighborMines;
    if(neighbors > 0) {
        element.textContent = neighbors;
        if(neighbors === 1) element.style.color = "#1e81b0";
        else if(neighbors === 2) element.style.color = "#2d6a4f";
        else if(neighbors === 3) element.style.color = "#c44536";
        else element.style.color = "#5f0f40";
    } else {
        element.textContent = "";
        for(let dr = -1; dr <= 1; dr++) {
            for(let dc = -1; dc <= 1; dc++) {
                if(dr === 0 && dc === 0) continue;
                const nr = row + dr, nc = col + dc;
                if(nr>=0 && nr<rows && nc>=0 && nc<cols && !board[nr][nc].revealed && !board[nr][nc].flag) {
                    revealCell(nr, nc);
                }
            }
        }
    }
}

// Проверка победы
function checkWin() {
    let allSafeRevealed = true;
    for(let i=0; i<rows; i++) {
        for(let j=0; j<cols; j++) {
            const cell = board[i][j];
            if(!cell.isMine && !cell.revealed) {
                allSafeRevealed = false;
                break;
            }
        }
    }
    if(allSafeRevealed && gameActive) {
        // победа
        gameActive = false;
        stopTimer();
        // финальное время
        const finalTime = timerSeconds;
        gameMessageDiv.textContent = `🎉 ПОБЕДА! 🎉 Время: ${Math.floor(finalTime/60)}:${(finalTime%60).toString().padStart(2,'0')}`;
        gameMessageDiv.classList.remove("hidden");
        
        // Добавляем рекорд
        const diffKey = currentDifficulty === "custom" ? "custom" : currentDifficulty;
        const added = addRecordIfNeeded(diffKey, finalTime);
        if(added) {
            gameMessageDiv.textContent += " ✨ НОВЫЙ РЕКОРД! ✨";
            const activeTabDiff = document.querySelector(".tab-btn.active").dataset.diff;
            if(activeTabDiff === diffKey) renderLeaderboard(diffKey);
        }
        const activeDiffNow = document.querySelector(".tab-btn.active").dataset.diff;
        if(activeDiffNow === diffKey) renderLeaderboard(diffKey);
        else renderLeaderboard(activeDiffNow);
    }
}

function loseGame() {
    if(!gameActive) return;
    gameActive = false;
    stopTimer();
    gameMessageDiv.textContent = " ПОДОРВАЛИСЬ! Игра проиграна ";
    gameMessageDiv.classList.remove("hidden");
    for(let i=0; i<rows; i++) {
        for(let j=0; j<cols; j++) {
            const cell = board[i][j];
            if(cell.isMine && !cell.revealed) {
                const el = getCellElement(i,j);
                if(!cell.flag) {
                    el.textContent = "💣";
                    el.classList.add("mine-revealed");
                }
                cell.revealed = true;
            }
        }
    }
}

// ЛКМ (открыть)
function handleLeftClick(row, col) {
    if(!gameActive) return;
    const cell = board[row][col];
    if(cell.revealed) return;
    if(cell.flag) return;
    
// первый ход: избегаем мины, перераспределяем мины
    if(firstMove) {
        firstMove = false;
        startTimer();
 // если текущая клетка мина - переставляем мину
        if(cell.isMine) {
// убираем мину из этой клетки
            cell.isMine = false;
            totalMines--;
// добавляем мину в другую случайную не открытую
            let placed = false;
            for(let i=0; i<rows && !placed; i++) {
                for(let j=0; j<cols; j++) {
                    if(!(i===row && j===col) && !board[i][j].isMine) {
                        board[i][j].isMine = true;
                        placed=true;
                        break;
                    }
                }
            }
            calculateNeighbors();
            updateCounters();
        }
    }
    
    if(cell.isMine) {
        loseGame();
        return;
    }
    revealCell(row, col);
    checkWin();
}

// ПКМ (поставить/снять флаг)
function handleRightClick(e, row, col) {
    e.preventDefault();
    if(!gameActive) return;
    const cell = board[row][col];
    if(cell.revealed) return;
    if(!cell.flag) {
        if(flagsPlaced >= totalMines) return;
        cell.flag = true;
        const el = getCellElement(row, col);
        el.classList.add("flagged");
        el.textContent = "";
    } else {
        cell.flag = false;
        const el = getCellElement(row, col);
        el.classList.remove("flagged");
        el.textContent = "";
    }
    updateCounters();
    // победа возможна если все мины правильно отмечены + все открыто (по факту открытие всех safe)
    checkWin(); 
    // дополнительная проверка: если все мины размечены флагами и все остальные открыты - победа
    let allMinesFlagged = true;
    let allSafeRevealed = true;
    for(let i=0;i<rows;i++) {
        for(let j=0;j<cols;j++) {
            const c = board[i][j];
            if(c.isMine && !c.flag) allMinesFlagged = false;
            if(!c.isMine && !c.revealed) allSafeRevealed = false;
        }
    }
    if(allMinesFlagged && allSafeRevealed && gameActive) {
        gameActive = false;
        stopTimer();
        const finalTime = timerSeconds;
        gameMessageDiv.textContent = `🏆 ФЛАГИ ПОБЕДЫ! ${Math.floor(finalTime/60)}:${(finalTime%60).toString().padStart(2,'0')}`;
        gameMessageDiv.classList.remove("hidden");
        const diffKey = currentDifficulty === "custom" ? "custom" : currentDifficulty;
        addRecordIfNeeded(diffKey, finalTime);
        const activeDiffNow = document.querySelector(".tab-btn.active").dataset.diff;
        renderLeaderboard(activeDiffNow);
    }
}
function getCellElement(row, col) {
    return document.querySelector(`.cell[data-row='${row}'][data-col='${col}']`);
}

// построение доски HTML
function renderBoard() {
    boardDiv.style.gridTemplateColumns = `repeat(${cols}, minmax(28px, 36px))`;
    boardDiv.innerHTML = "";
    for(let i=0; i<rows; i++) {
        for(let j=0; j<cols; j++) {
            const cell = board[i][j];
            const cellDiv = document.createElement("div");
            cellDiv.className = "cell";
            if(cell.revealed) {
                cellDiv.classList.add("revealed");
                if(cell.isMine) {
                    cellDiv.textContent = "💣";
                    cellDiv.classList.add("mine-revealed");
                } else if(cell.neighborMines > 0) {
                    cellDiv.textContent = cell.neighborMines;
                } else cellDiv.textContent = "";
            } else if(cell.flag) {
                cellDiv.classList.add("flagged");
                cellDiv.textContent = "";
            } else {
                cellDiv.textContent = "";
            }
            cellDiv.setAttribute("data-row", i);
            cellDiv.setAttribute("data-col", j);
            cellDiv.addEventListener("click", (function(r,c){ return function(){ handleLeftClick(r,c); }; })(i,j));
            cellDiv.addEventListener("contextmenu", (function(r,c){ return function(e){ handleRightClick(e,r,c); }; })(i,j));
            boardDiv.appendChild(cellDiv);
        }
    }
    updateCounters();
}

// вычисление количества мин вокруг
function calculateNeighbors() {
    const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    for(let i=0;i<rows;i++) {
        for(let j=0;j<cols;j++) {
            if(board[i][j].isMine) {
                board[i][j].neighborMines = -1;
                continue;
            }
            let cnt = 0;
            for(let d of dirs) {
                const ni = i+d[0], nj = j+d[1];
                if(ni>=0 && ni<rows && nj>=0 && nj<cols && board[ni][nj].isMine) cnt++;
            }
            board[i][j].neighborMines = cnt;
        }
    }
}
function initGame(newRows, newCols, newMines, difficultyType, preserveDifficulty = true) {
    rows = newRows;
    cols = newCols;
    totalMines = Math.min(newMines, rows*cols-1);
    if(totalMines<1) totalMines=1;
    gameActive = true;
    firstMove = true;
    stopTimer();
    timerSeconds = 0;
    timerDisplay.textContent = "000";
    gameMessageDiv.classList.add("hidden");
    
    // создаем поле
    board = Array(rows).fill().map(() => Array(cols).fill().map(() => ({
        isMine: false,
        revealed: false,
        flag: false,
        neighborMines: 0
    })));
    let minesPlaced = 0;
    while(minesPlaced < totalMines) {
        const r = Math.floor(Math.random()*rows);
        const c = Math.floor(Math.random()*cols);
        if(!board[r][c].isMine) {
            board[r][c].isMine = true;
            minesPlaced++;
        }
    }
    calculateNeighbors();
    renderBoard();
    updateCounters();
    if(difficultyType) currentDifficulty = difficultyType;
}

// предустановки уровней
function setDifficulty(level) {
    if(level === "easy") { initGame(8,8,10, "easy"); }
    else if(level === "medium") { initGame(12,12,40, "medium"); }
    else if(level === "hard") { initGame(16,16,99, "hard"); }
    else if(level === "custom") {
        let r = parseInt(customRows.value) || 9;
        let c = parseInt(customCols.value) || 9;
        let m = parseInt(customMines.value) || 15;
        r = Math.min(20, Math.max(4,r));
        c = Math.min(20, Math.max(4,c));
        m = Math.min(r*c-1, Math.max(1,m));
        initGame(r,c,m, "custom");
    }
}

// обработчики событий
difficultySelect.addEventListener("change", (e) => {
    const val = e.target.value;
    if(val === "custom") {
        customPanel.classList.remove("hidden");
    } else {
        customPanel.classList.add("hidden");
        setDifficulty(val);
    }
});

applyCustomBtn.addEventListener("click", () => {
    let r = parseInt(customRows.value);
    let c = parseInt(customCols.value);
    let m = parseInt(customMines.value);
    if(isNaN(r)) r=9; if(isNaN(c)) c=9; if(isNaN(m)) m=15;
    r = Math.min(20, Math.max(4,r));
    c = Math.min(20, Math.max(4,c));
    m = Math.min(r*c-1, Math.max(1,m));
    initGame(r,c,m, "custom");
    customPanel.classList.add("hidden");
    difficultySelect.value = "custom";
});

newGameBtn.addEventListener("click", () => {
    const curDiff = difficultySelect.value;
    if(curDiff === "custom") {
        let r = parseInt(customRows.value)||9;
        let c = parseInt(customCols.value)||9;
        let m = parseInt(customMines.value)||15;
        r = Math.min(20, Math.max(4,r));
        c = Math.min(20, Math.max(4,c));
        m = Math.min(r*c-1, Math.max(1,m));
        initGame(r,c,m, "custom");
    } else {
        setDifficulty(curDiff);
    }
});

// таблица лидеров 
tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        tabBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const diff = btn.dataset.diff;
        renderLeaderboard(diff);
    });
});
resetLeaderboardBtn.addEventListener("click", resetAllLeaderboards);

// Старт игры по умолчанию средний уровень
setDifficulty("medium");
renderLeaderboard("medium");