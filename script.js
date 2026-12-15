const TableEl = document.querySelector('#board-table');
const BoardEl = document.querySelector('#game-board');
const ScoreEl = document.querySelector('#score');
const BestScoreEl = document.querySelector('#best-score');
const RestartButtonEl = document.querySelector('#restart-button');
const RestartDialogEl = document.querySelector('#restart-dialog');
const BEST_SCORE_KEY = '2048-best-score';
const GAME_STATE_KEY = '2048-game-state';
const SWIPE_THRESHOLD_PX = 30;
const DIRECTIONS = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right'
};
let gameObject = {
    score: 0,
    gameboard: [],
    gameOver: false
}
let inputLocked = false;
let queuedDirection = null;
let gameGeneration = 0;
let bestScore = loadBestScore();
BestScoreEl.textContent = `${bestScore}`;
let savedGame = loadGame();
if (savedGame) {
    gameObject = savedGame;
    renderSavedGame();
} else {
    initializeGame();
    spawnNumber();
}

document.addEventListener('keydown', handleKeyPress);
RestartButtonEl.addEventListener('click', () => RestartDialogEl.showModal());
document.querySelector('#cancel-restart').addEventListener('click', () => RestartDialogEl.close());
document.querySelector('#confirm-restart').addEventListener('click', () => {
    restartGame();
    RestartDialogEl.close();
});
RestartDialogEl.addEventListener('click', event => {
    if (event.target === RestartDialogEl) {
        RestartDialogEl.close();
    }
});
let swipeStart = null;

BoardEl.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || swipeStart) {
        return;
    }

    swipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    BoardEl.setPointerCapture(event.pointerId);
});

BoardEl.addEventListener('pointerup', event => {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) {
        return;
    }

    let deltaX = event.clientX - swipeStart.x;
    let deltaY = event.clientY - swipeStart.y;
    swipeStart = null;

    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_THRESHOLD_PX) {
        return;
    }

    let direction = Math.abs(deltaX) > Math.abs(deltaY)
        ? (deltaX > 0 ? 'right' : 'left')
        : (deltaY > 0 ? 'down' : 'up');
    handleDirection(direction);
});

BoardEl.addEventListener('pointercancel', () => {
    swipeStart = null;
});

function handleKeyPress(event) {
    let direction = DIRECTIONS[event.key];
    if (!direction) {
        return;
    }
    event.preventDefault();
    handleDirection(direction);
}

function handleDirection(direction) {
    if (gameObject.gameOver) {
        return;
    }
    if (inputLocked) {
        queuedDirection = direction;
        return;
    }
    inputLocked = true;

    let moved = false;
    let previousBoard = JSON.stringify(gameObject.gameboard);
    let previousElements = Array.from(TableEl.querySelectorAll('td')).map(cell => cell.firstChild ? cell.firstChild.textContent : null);
    let merges = moveNumbers(direction);
    // Update the gameObject.gameboard accordingly
    let newBoard = JSON.stringify(gameObject.gameboard);
    moved = previousBoard !== newBoard;
    // console.log('New Board:', newBoard);
    // console.log('Moved:', moved);
    if (moved) {
        let moveGeneration = gameGeneration;
        //change the board visually
        let animationsFinished = updateBoardVisual(previousElements, direction, merges);
        // Update the score display
        ScoreEl.textContent = `${gameObject.score}`;
        if (gameObject.score > bestScore) {
            bestScore = gameObject.score;
            BestScoreEl.textContent = `${bestScore}`;
            saveBestScore();
        }
        animationsFinished.then(() => {
            if (moveGeneration !== gameGeneration) {
                return;
            }
            spawnNumber();
            unlockInput();
        });
    }
    else {
        unlockInput();
    }
}

function restartGame() {
    gameGeneration++;
    inputLocked = false;
    queuedDirection = null;
    document.querySelectorAll('.merge-ghost').forEach(ghost => ghost.remove());
    TableEl.querySelectorAll('td').forEach(cell => {
        cell.replaceChildren();
    });
    initializeGame();
    ScoreEl.textContent = '0';
    spawnNumber();
}

function unlockInput() {
    inputLocked = false;
    let direction = queuedDirection;
    queuedDirection = null;
    if (direction && !gameObject.gameOver) {
        handleDirection(direction);
    }
}

function loadBestScore() {
    try {
        let score = Number(localStorage.getItem(BEST_SCORE_KEY));
        return Number.isSafeInteger(score) && score >= 0 ? score : 0;
    } catch (error) {
        console.error('Unable to load best score from local storage.', error);
        return 0;
    }
}

function saveBestScore() {
    try {
        localStorage.setItem(BEST_SCORE_KEY, `${bestScore}`);
    } catch (error) {
        console.error('Unable to save best score to local storage.', error);
    }
}

function loadGame() {
    try {
        let savedState = localStorage.getItem(GAME_STATE_KEY);
        if (!savedState) {
            return null;
        }

        let game = JSON.parse(savedState);
        let isValidBoard = Array.isArray(game.gameboard) &&
            game.gameboard.length === 4 &&
            game.gameboard.every(row =>
                Array.isArray(row) &&
                row.length === 4 &&
                row.every(value =>
                    Number.isSafeInteger(value) &&
                    (value === 0 || (value >= 2 && Number.isInteger(Math.log2(value))))
                )
            );
        if (!isValidBoard ||
            !Number.isSafeInteger(game.score) ||
            game.score < 0 ||
            typeof game.gameOver !== 'boolean') {
            console.error('Saved game state is invalid.');
            return null;
        }

        return {
            score: game.score,
            gameboard: game.gameboard,
            gameOver: game.gameOver
        };
    } catch (error) {
        console.error('Unable to load game state from local storage.', error);
        return null;
    }
}

function saveGame() {
    try {
        localStorage.setItem(GAME_STATE_KEY, JSON.stringify(gameObject));
    } catch (error) {
        console.error('Unable to save game state to local storage.', error);
    }
}

function renderSavedGame() {
    ScoreEl.textContent = `${gameObject.score}`;
    for (let row = 0; row < gameObject.gameboard.length; row++) {
        for (let col = 0; col < gameObject.gameboard[row].length; col++) {
            let value = gameObject.gameboard[row][col];
            if (value === 0) {
                continue;
            }

            let number = document.createElement('div');
            number.classList.add('number', `number-${value}`);
            number.textContent = value;
            TableEl.rows[row].cells[col].appendChild(number);
        }
    }
}
//***Doesn't end game because of spawn logic ***/


//trys to move the numbers
function moveNumbers(direction) {
    let merges = [];
    if (direction === 'up') {
        for (let col = 0; col < 4; col++) {
            let columnValues = [];
            for (let row = 0; row < 4; row++) {
                // console.log(`Checking cell at row ${row}, col ${col}:`, gameObject.gameboard[row][col]);
                if (gameObject.gameboard[row][col] !== 0) {
                    columnValues.push(gameObject.gameboard[row][col]);
                }
                else {
                    columnValues.push(0);
                }
            }
            // console.log('Column values before merging:', columnValues);
            //After collecting the column values
            for (let row = 0; row < columnValues.length - 1; row++) {
                // Merge the numbers
                if (columnValues[row] !== 0) {
                    let nextNotZeroIndex = row + 1;
                    //finds the next non-zero number in the column
                    while (nextNotZeroIndex < columnValues.length && columnValues[nextNotZeroIndex] === 0) {
                        nextNotZeroIndex++;
                    }
                    if (columnValues[row] === columnValues[nextNotZeroIndex]) {
                        // console.log(`Merging numbers ${columnValues[row]} at row ${row}, col ${col}`);
                        columnValues[row] *= 2;
                        columnValues[nextNotZeroIndex] = 0; // Set the merged number to 0
                        recordMerge(merges, columnValues, direction, row, nextNotZeroIndex, col);
                        gameObject.score += columnValues[row]; // Update the score
                    }
                }
            }
            //move up
            for (let row = 0; row < columnValues.length - 1; row++) {
                if (columnValues[row] === 0) {
                    let nextNotZeroIndex = row + 1;
                    while (columnValues[nextNotZeroIndex] === 0 && nextNotZeroIndex < columnValues.length) {
                        nextNotZeroIndex++;
                    }
                    // Move the next non-zero number up
                    if (nextNotZeroIndex < columnValues.length) {
                        columnValues[row] = columnValues[nextNotZeroIndex];
                        columnValues[nextNotZeroIndex] = 0;
                    }
                }
            }
            // Update the gameboard with the new column values
            for (let row = 0; row < 4; row++) {
                gameObject.gameboard[row][col] = columnValues[row];
            }
        }
    }
    if (direction === 'down') {
        for (let col = 0; col < 4; col++) {
            let columnValues = [];
            for (let row = 0; row < 4; row++) {
                // console.log(`Checking cell at row ${row}, col ${col}:`, gameObject.gameboard[row][col]);
                if (gameObject.gameboard[row][col] !== 0) {
                    columnValues.push(gameObject.gameboard[row][col]);
                    // console.log('Column values:', columnValues);
                }
                else {
                    columnValues.push(0);
                }
            }
            // console.log('Column values before merging:', columnValues);
            //After collecting the column values
            for (let row = 3; row >= 0; row--) {
                // Merge the numbers
                if (columnValues[row] !== 0) {
                    let nextNotZeroIndex = row - 1;
                    //finds the next non-zero number in the column
                    while (nextNotZeroIndex >= 0 && columnValues[nextNotZeroIndex] === 0) {
                        nextNotZeroIndex--;
                    }
                    if (columnValues[row] === columnValues[nextNotZeroIndex]) {
                        // console.log(`Merging numbers ${columnValues[row]} at row ${row}, col ${col}`);
                        columnValues[row] *= 2;
                        columnValues[nextNotZeroIndex] = 0; // Set the merged number to 0
                        recordMerge(merges, columnValues, direction, row, nextNotZeroIndex, col);
                        gameObject.score += columnValues[row]; // Update the score
                    }
                }
            }
            //move down
            for (let row = 3; row > 0; row--) {
                if (columnValues[row] === 0) {
                    let nextNotZeroIndex = row - 1;
                    while (columnValues[nextNotZeroIndex] === 0 && nextNotZeroIndex >= 0) {
                        nextNotZeroIndex--;
                    }
                    // Move the next non-zero number down
                    if (nextNotZeroIndex >= 0) {
                        columnValues[row] = columnValues[nextNotZeroIndex];
                        columnValues[nextNotZeroIndex] = 0;
                    }
                }
            }
            // Update the gameboard with the new column values
            for (let row = 0; row < 4; row++) {
                gameObject.gameboard[row][col] = columnValues[row];
            }

        }
    }

    if (direction === 'left') {
        for (let row = 0; row < 4; row++) {
            let rowValues = [];
            for (let col = 0; col < 4; col++) {
                if (gameObject.gameboard[row][col] !== 0) {
                    rowValues.push(gameObject.gameboard[row][col]);
                }
                else {
                    rowValues.push(0);
                }
            }
            // console.log('Row values before merging:', rowValues);
            // After collecting the row values
            for (let col = 0; col < rowValues.length - 1; col++) {
                // Merge the numbers
                if (rowValues[col] !== 0) {
                    let nextNotZeroIndex = col + 1;
                    //finds the next non-zero number in the row
                    while (nextNotZeroIndex < rowValues.length && rowValues[nextNotZeroIndex] === 0) {
                        nextNotZeroIndex++;
                    }
                    if (rowValues[col] === rowValues[nextNotZeroIndex]) {
                        rowValues[col] *= 2;
                        rowValues[nextNotZeroIndex] = 0; // Set the merged number to 0
                        recordMerge(merges, rowValues, direction, col, nextNotZeroIndex, row);
                        gameObject.score += rowValues[col]; // Update the score
                    }
                }
            }
            //move left
            for (let col = 0; col < rowValues.length - 1; col++) {
                if (rowValues[col] === 0) {
                    let nextNotZeroIndex = col + 1;
                    while (rowValues[nextNotZeroIndex] === 0 && nextNotZeroIndex < rowValues.length) {
                        nextNotZeroIndex++;
                    }
                    // Move the next non-zero number left
                    if (nextNotZeroIndex < rowValues.length) {
                        rowValues[col] = rowValues[nextNotZeroIndex];
                        rowValues[nextNotZeroIndex] = 0;
                    }
                }
            }
            //Update the gameboard with the new row values
            for (let col = 0; col < 4; col++) {
                gameObject.gameboard[row][col] = rowValues[col];
            }
        }
    }
    if (direction === 'right') {
        for (let row = 0; row < 4; row++) {
            let rowValues = [];
            for (let col = 0; col < 4; col++) {
                if (gameObject.gameboard[row][col] !== 0) {
                    rowValues.push(gameObject.gameboard[row][col]);
                }
                else {
                    rowValues.push(0);
                }
            }
            // console.log('Row values before merging:', rowValues);
            // After collecting the row values
            for (let col = 3; col > 0; col--) {
                // Merge the numbers
                if (rowValues[col] !== 0) {
                    let nextNotZeroIndex = col - 1;
                    //finds the next non-zero number in the row
                    while (nextNotZeroIndex >= 0 && rowValues[nextNotZeroIndex] === 0) {
                        nextNotZeroIndex--;
                    }
                    if (rowValues[col] === rowValues[nextNotZeroIndex]) {
                        rowValues[col] *= 2;
                        rowValues[nextNotZeroIndex] = 0; // Set the merged number to 0
                        recordMerge(merges, rowValues, direction, col, nextNotZeroIndex, row);
                        gameObject.score += rowValues[col]; // Update the score
                    }
                }
            }
            //move right
            for (let col = 3; col > 0; col--) {
                if (rowValues[col] === 0) {
                    let nextNotZeroIndex = col - 1;
                    while (rowValues[nextNotZeroIndex] === 0 && nextNotZeroIndex >= 0) {
                        nextNotZeroIndex--;
                    }
                    // Move the next non-zero number right
                    if (nextNotZeroIndex >= 0) {
                        rowValues[col] = rowValues[nextNotZeroIndex];
                        rowValues[nextNotZeroIndex] = 0;
                    }
                }
            }
            //Update the gameboard with the new row values
            for (let col = 0; col < 4; col++) {
                gameObject.gameboard[row][col] = rowValues[col];
            }
        }
    }

    return merges;
}

function recordMerge(merges, values, direction, primaryPosition, sourcePosition, fixedPosition) {
    let isVertical = direction === 'up' || direction === 'down';
    let isReverse = direction === 'down' || direction === 'right';
    let positionsBeforeTarget = isReverse
        ? values.slice(primaryPosition + 1).filter(value => value !== 0).length
        : values.slice(0, primaryPosition).filter(value => value !== 0).length;
    let targetPosition = isReverse ? 3 - positionsBeforeTarget : positionsBeforeTarget;
    let targetIndex = isVertical
        ? targetPosition * 4 + fixedPosition
        : fixedPosition * 4 + targetPosition;
    let primaryIndex = isVertical
        ? primaryPosition * 4 + fixedPosition
        : fixedPosition * 4 + primaryPosition;
    let sourceIndex = isVertical
        ? sourcePosition * 4 + fixedPosition
        : fixedPosition * 4 + sourcePosition;

    merges.push({ targetIndex, primaryIndex, sourceIndex });
}

// spawn a new number (2 or 4) in a random empty cell
function spawnNumber() {
    // console.log('Spawning a new number...');
    let number = document.createElement('div');
    number.classList.add('number');
    let value = Math.random() < 0.9 ? 2 : 4;
    number.textContent = value;
    number.classList.add(`number-${value}`);

    let emptyCells = Array.from(TableEl.querySelectorAll('td')).filter(cell => !cell.hasChildNodes());
    if (emptyCells.length > 0) {
        //adds number
        let randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        gameObject.gameboard[randomCell.parentElement.rowIndex][randomCell.cellIndex] = value;
        // console.log('Gameboard after spawning:', gameObject.gameboard);
        randomCell.appendChild(number);
    }
    else {
        //GAME OVER
        gameObject.gameOver = true;
        alert('Game Over! No empty cells left.');
    }
    saveGame();
}

function updateBoardVisual(previousElements, direction, merges) {
    let animations = [];
    let usedPreviousCells = new Set();
    let mergesByTarget = new Map(merges.map(merge => {
        usedPreviousCells.add(merge.primaryIndex);
        usedPreviousCells.add(merge.sourceIndex);
        return [merge.targetIndex, merge];
    }));
    // console.log('Updating board visual...');
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            let cell = TableEl.rows[row].cells[col];
            let cellIndex = row * 4 + col;
            // Clear the cell
            if (cell.firstChild) {
                cell.removeChild(cell.firstChild);
            }
            let value = gameObject.gameboard[row][col];
            if (value !== 0) {
                let number = document.createElement('div');
                number.classList.add('number');
                number.textContent = value;
                number.classList.add(`number-${value}`);

                let merge = mergesByTarget.get(cellIndex);
                let sourceCellIndex = merge
                    ? merge.primaryIndex
                    : findPreviousCell(value, row, col, direction, previousElements, usedPreviousCells);
                if (sourceCellIndex !== null && sourceCellIndex !== cellIndex) {
                    let sourceCell = TableEl.rows[Math.floor(sourceCellIndex / 4)].cells[sourceCellIndex % 4];
                    let sourceRect = sourceCell.getBoundingClientRect();
                    let targetRect = cell.getBoundingClientRect();
                    number.style.transform = `translate(${sourceRect.left - targetRect.left}px, ${sourceRect.top - targetRect.top}px)`;
                }

                cell.appendChild(number);
                if (sourceCellIndex !== null && sourceCellIndex !== cellIndex) {
                    animations.push(waitForTransition(number, 'transform'));
                    number.getBoundingClientRect();
                    requestAnimationFrame(() => {
                        number.style.transform = '';
                    });
                }

                if (merge) {
                    animations.push(animateMergeSource(merge.sourceIndex, cell, previousElements[merge.sourceIndex]));
                }
            }
        }
    }
    return Promise.all(animations);
}

function waitForTransition(element, propertyName) {
    return new Promise(resolve => {
        function finish(event) {
            if (event.target !== element || event.propertyName !== propertyName) {
                return;
            }
            element.removeEventListener('transitionend', finish);
            element.removeEventListener('transitioncancel', finish);
            resolve();
        }

        element.addEventListener('transitionend', finish);
        element.addEventListener('transitioncancel', finish);
    });
}

function animateMergeSource(sourceCellIndex, targetCell, value) {
    let sourceCell = TableEl.rows[Math.floor(sourceCellIndex / 4)].cells[sourceCellIndex % 4];
    if (!value) {
        return Promise.resolve();
    }

    let sourceRect = sourceCell.getBoundingClientRect();
    let targetRect = targetCell.getBoundingClientRect();
    let ghost = document.createElement('div');
    ghost.classList.add('number', `number-${value}`);
    ghost.textContent = value;
    ghost.classList.add('merge-ghost');
    ghost.style.left = `${sourceRect.left}px`;
    ghost.style.top = `${sourceRect.top}px`;
    ghost.style.width = `${sourceRect.width}px`;
    ghost.style.height = `${sourceRect.height}px`;
    document.body.appendChild(ghost);
    let animationFinished = waitForTransition(ghost, 'opacity').then(() => ghost.remove());
    ghost.getBoundingClientRect();
    requestAnimationFrame(() => {
        ghost.style.transform = `translate(${targetRect.left - sourceRect.left}px, ${targetRect.top - sourceRect.top}px)`;
        ghost.style.opacity = '0';
    });
    return animationFinished;
}

function findPreviousCell(value, row, col, direction, previousElements, usedPreviousCells) {
    let candidates = [];
    for (let index = 0; index < previousElements.length; index++) {
        if (previousElements[index] !== String(value) || usedPreviousCells.has(index)) {
            continue;
        }

        let sourceRow = Math.floor(index / 4);
        let sourceCol = index % 4;
        let isInMovePath =
            (direction === 'left' && sourceRow === row && sourceCol >= col) ||
            (direction === 'right' && sourceRow === row && sourceCol <= col) ||
            (direction === 'up' && sourceCol === col && sourceRow >= row) ||
            (direction === 'down' && sourceCol === col && sourceRow <= row);
        if (isInMovePath) {
            candidates.push(index);
        }
    }

    if (candidates.length === 0) {
        return null;
    }

    let sourceCellIndex = candidates.reduce((closest, candidate) => {
        let closestDistance = Math.abs(Math.floor(closest / 4) - row) + Math.abs((closest % 4) - col);
        let candidateDistance = Math.abs(Math.floor(candidate / 4) - row) + Math.abs((candidate % 4) - col);
        return candidateDistance < closestDistance ? candidate : closest;
    });
    usedPreviousCells.add(sourceCellIndex);
    return sourceCellIndex;
}

//Initialize the game
function initializeGame() {
    gameObject.score = 0;
    gameObject.gameboard = [];
    gameObject.gameOver = false;
    // Initialize the gameboard with empty cells
    for (let i = 0; i < 4; i++) {
        let row = [];
        for (let j = 0; j < 4; j++) {
            row.push(0);
        }
        gameObject.gameboard.push(row);
    }
}