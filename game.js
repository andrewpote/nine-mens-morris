
// GAME STATE -----------------------------

let currentPlayer = 1;
let boardStatus = Array(24).fill(0);
let playerTray = [9, 9];
let playerPins = [9, 9];
let selectedPos = null;
let takeMode = false;

// UI references ---------------------------

const posEls = document.querySelectorAll(".pos");
const piecesContainer = document.getElementById("pieces");
const redTray = document.getElementById("redTray");
const blueTray = document.getElementById("blueTray");
const positions = {};

// Coordinates for all 24 Merils positions
// These assume a 600×600 board. You can adjust or I can generate from SVG.
const coords = {
    1:{x:50,y:50},     2:{x:300,y:50},     3:{x:550,y:50},
    4:{x:120,y:120},   5:{x:300,y:120},    6:{x:480,y:120},
    7:{x:190,y:190},   8:{x:300,y:190},    9:{x:410,y:190},
    10:{x:50,y:300},   11:{x:120,y:300},   12:{x:190,y:300},
    13:{x:410,y:300},  14:{x:480,y:300},   15:{x:550,y:300},
    16:{x:190,y:410},  17:{x:300,y:410},   18:{x:410,y:410},
    19:{x:120,y:480},  20:{x:300,y:480},   21:{x:480,y:480},
    22:{x:50,y:550},   23:{x:300,y:550},   24:{x:550,y:550}
};

const trayCoords = {
    red: [
        {x:60, y:0}, {x:120, y:0}, {x:180, y:0}, {x:240, y:0}, {x:300, y:0},
        {x:360, y:0}, {x:420, y:0}, {x:480, y:0}, {x:540, y:0}
    ],
    blue: [
        {x:60, y:600}, {x:120, y:600}, {x:180, y:600}, {x:240, y:600}, {x:300, y:600},
        {x:360, y:600}, {x:420, y:600}, {x:480, y:600}, {x:540, y:600}
    ]
};

// adjacency list (same as your pinJoins)
const joins = [
    [2,10], [1,3,5], [2,15],
    [5,11], [2,4,6,8], [5,14],
    [8,12], [7,9,5], [8,13],
    [1,11,13], [4,10,12,19], [11,7,16],
    [9,14,18], [13,15,6,21], [3,14,24],
    [12,17], [16,18,20], [17,13],
    [20,11], [19,21,23,17], [20,14],
    [10,23], [22,24,20], [23,15]
];

const mills = [
    [1,2,3],[4,5,6],[7,8,9],[10,11,12],
    [13,14,15],[16,17,18],[19,20,21],[22,23,24],
    [1,10,22],[4,11,19],[7,12,16],
    [2,5,8],[17,20,23],[9,13,18],
    [6,14,21],[3,15,24]
];


// INIT -----------------------------------

posEls.forEach(el => {
    const p = parseInt(el.dataset.pos);
    const c = coords[p];

    el.style.left = c.x + "px";
    el.style.top  = c.y + "px";

    el.addEventListener("click", () => clickPos(p));
});

resetGame();


// RESET -----------------------------------

function resetGame() {
    boardStatus.fill(0);
    selectedPos = null;
    takeMode = false;

    playerTray = [9,9];
    playerPins = [9,9];
    currentPlayer = 1;

    // Clear tray highlights and set for red player
    redTray.classList.remove("redTrayighlight", "blueTrayighlight");
    redTray.classList.add("redTrayighlight");

    piecesContainer.innerHTML = "";
    setupTray();
}

function setupTray() {
    redTray.innerHTML = "";
    blueTray.innerHTML = "";
    piecesContainer.innerHTML = "";

    for (let i = 0; i < playerTray[0]; i++) {
        const piece = document.createElement("div");
        piece.className = "piece red";
        piece.dataset.player = 1;
        piece.dataset.inTray = "true";
        piece.dataset.trayIndex = i;

        piecesContainer.appendChild(piece);
        movePiece(piece, `red${i+1}`);
    }

    for (let i = 0; i < playerTray[1]; i++) {
        const piece = document.createElement("div");
        piece.className = "piece blue";
        piece.dataset.player = 2;
        piece.dataset.inTray = "true";
        piece.dataset.trayIndex = i;

        piecesContainer.appendChild(piece);
        movePiece(piece, `blue${i+1}`);
    }
}


// CREATE PIECES ----------------------------

function getTrayPiece(player) {
    const selector = `.piece.${player === 1 ? "red" : "blue"}[data-in-tray="true"]`;
    const trayPiece = piecesContainer.querySelector(selector);
    if (!trayPiece) return null;

    trayPiece.dataset.inTray = "false";
    return trayPiece;
}

function placePiece(pos, player) {
    let piece = getTrayPiece(player);

    if (!piece) {
        piece = document.createElement("div");
        piece.className = "piece " + (player === 1 ? "red" : "blue");
        piece.dataset.player = player;
    }

    movePiece(piece, pos);

    if (!piecesContainer.contains(piece)) {
        piecesContainer.appendChild(piece);
    }

    return piece;
}

function movePiece(piece, pos) {
    let c;

    if (typeof pos === "number" || !isNaN(pos)) {
        // board position
        c = coords[Number(pos)];
    } else if (typeof pos === "string") {
        if (pos.startsWith("red")) {
            const idx = Number(pos.slice(3)) - 1;
            c = trayCoords.red[idx];
        } else if (pos.startsWith("blue")) {
            const idx = Number(pos.slice(4)) - 1;
            c = trayCoords.blue[idx];
        } else {
            c = coords[Number(pos)];
        }
    }

    if (!c) return;

    piece.style.transform = `translate(${c.x}px, ${c.y}px)`;
    piece.dataset.pos = pos;
}


// CLICK HANDLER ---------------------------------

function clickPos(pos) {

    const cellOwner = boardStatus[pos-1];

    if (takeMode) {
        tryTake(pos);
        return;
    }

    // PHASE 1: placing pieces
    if (playerTray[currentPlayer-1] > 0) {
        if (cellOwner === 0) {
            doPlace(pos);
        }
    }

    // PHASE 2: movement
    if (selectedPos && tryMove(selectedPos, pos)) {
        return; // Return if successfull otherwise dont
    }

    // Select piece to move
    if (cellOwner === currentPlayer) {
        selectPiece(pos);
    }
}


// SELECT ----------------------------------------

function selectPiece(pos) {
    // Only if not in phase 1 and if player has pieces to move
    if (playerTray[currentPlayer-1] <= 0) {
        clearHighlights();

        selectedPos = pos;
        const piece = findPieceAt(pos);
        piece.classList.add("selected");

        const moves = getValidMoves(pos, currentPlayer);
        moves.forEach(m => getPosEl(m).classList.add("highlight"));
    }
}

function getValidMoves(pos, player) {
    if (playerPins[player-1] > 3) {
        // normal join-based moves
        return joins[pos-1].filter(j => boardStatus[j-1] === 0);
    } else {
        // flying
        const empty = [];
        for (let i=1;i<=24;i++) {
            if (boardStatus[i-1] === 0) empty.push(i);
        }
        return empty;
    }
}


// PLACE ------------------------------------------

function doPlace(pos) {
    boardStatus[pos-1] = currentPlayer;
    playerTray[currentPlayer-1]--;

    placePiece(pos, currentPlayer);
    const foundMill = getMillPositions(pos, currentPlayer);

    if (foundMill.length > 0) {
        highlightMill(foundMill);
        setTakeMode();
    } else {
        endTurn();
    }
}


// MOVE -------------------------------------------

function tryMove(from, to) {
    const moves = getValidMoves(from, currentPlayer);

    if (!moves.includes(to)) return false;

    boardStatus[from-1] = 0;
    boardStatus[to-1] = currentPlayer;

    const piece = findPieceAt(from);
    movePiece(piece, to);

    clearHighlights();
    selectedPos = null;

    const foundMill = getMillPositions(to, currentPlayer);
    if (foundMill.length > 0) {
        highlightMill(foundMill);
        setTakeMode();
    } else {
        endTurn();
    }
    return true;
}


// TAKE --------------------------------------------

function tryTake(pos) {
    const owner = boardStatus[pos-1];
    if (owner === 0 || owner === currentPlayer) return;

    // can't take from mill unless all enemy pieces are in mills
    if (isInMill(pos, owner) && !allEnemyInMills()) return;

    boardStatus[pos-1] = 0;
    playerPins[owner-1]--;

    const piece = findPieceAt(pos);
    piece.classList.add("taken");

    setTimeout(() => piece.remove(), 300);

    takeMode = false;

    if (playerPins[owner-1] < 3) {
        alert(currentPlayer === 1 ? "Red wins!" : "Blue wins!");
        resetGame();
        return;
    }

    endTurn();
}


// TURN END ----------------------------------------

function endTurn() {
    currentPlayer = currentPlayer === 1 ? 2 : 1;
    clearHighlights();

    // Update tray highlights
    redTray.classList.remove("redTrayighlight");
    blueTray.classList.remove("blueTrayighlight");
    if (currentPlayer === 1) {
        redTray.classList.add("redTrayighlight");
    } else {
        blueTray.classList.add("blueTrayighlight");
    }
}


// UTILS -------------------------------------------

function getPosEl(p) {
    return document.querySelector(`.pos[data-pos="${p}"]`);
}

function findPieceAt(pos) {
    return document.querySelector(`.piece[data-pos="${pos}"]`);
}

function clearHighlights() {
    posEls.forEach(el => el.classList.remove("highlight"));
    const sel = document.querySelectorAll(".piece.selected");
    sel.forEach(el => el.classList.remove("selected"));
}

function getMillPositions(pos, player) {
    const mill = mills.find(m => m.includes(pos) &&
        m.every(p => boardStatus[p-1] === player));
    return mill || [];
}

function isInMill(pos, player) {
    return getMillPositions(pos, player).length > 0;
}

function allEnemyInMills() {
    const enemy = currentPlayer === 1 ? 2 : 1;
    return boardStatus.every((v,i) =>
        v !== enemy || isInMill(i+1, enemy));
}

function highlightMill(mill) {
    mill.forEach(pos => {
        const piece = findPieceAt(pos);
        piece.classList.add("selected");
    });
}

function circlePositions(positions) {
    positions.forEach(pos => {
        const posEl = getPosEl(pos);
        posEl.classList.add("highlight");
    });
}

function getPiecesPlayerCanTake() {
    const enemy = currentPlayer === 1 ? 2 : 1;
    const canTake = [];
    for (let i = 1; i <= 24; i++) {
        if (boardStatus[i-1] === enemy && !isInMill(i, enemy)) {
            canTake.push(i);
        }
    }
    return canTake;
}

function setTakeMode() {
    const canTake =getPiecesPlayerCanTake();
    circlePositions(canTake);
    takeMode = true;
}
