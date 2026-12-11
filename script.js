const TableEl = document.querySelector('#board-table');
const ScoreEl = document.querySelector('#score');
const INPUT_DEBOUNCE_MS = 150;
const SPAWN_DELAY_MS = 250;
let gameObject = {
    score: 0,
    gameboard: [],
    gameOver: false
}
let inputLocked = false;
initializeGame();
spawnNumber();

document.addEventListener('keydown', handleKeyPress);

function handleKeyPress(event) {
    let directions = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right'
    };
    let direction = directions[event.key];
    if (!direction) {
        return;
    }
    event.preventDefault();
    if (gameObject.gameOver || inputLocked) {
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
    console.log('New Board:', newBoard);
    console.log('Moved:', moved);
    if (moved) {
        //change the board visually
        updateBoardVisual(previousElements, direction, merges);
        // Update the score display
        ScoreEl.textContent = `${gameObject.score}`;
        setTimeout(() => {
            spawnNumber();
            inputLocked = false;
        }, SPAWN_DELAY_MS);
    }
    else {
        setTimeout(() => {
            inputLocked = false;
        }, INPUT_DEBOUNCE_MS);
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
                console.log(`Checking cell at row ${row}, col ${col}:`, gameObject.gameboard[row][col]);
                if (gameObject.gameboard[row][col] !== 0) {
                    columnValues.push(gameObject.gameboard[row][col]);
                }
                else {
                    columnValues.push(0);
                }
            }
            console.log('Column values before merging:', columnValues);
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
                        console.log(`Merging numbers ${columnValues[row]} at row ${row}, col ${col}`);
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
                console.log(`Checking cell at row ${row}, col ${col}:`, gameObject.gameboard[row][col]);
                if (gameObject.gameboard[row][col] !== 0) {
                    columnValues.push(gameObject.gameboard[row][col]);
                    console.log('Column values:', columnValues);
                }
                else {
                    columnValues.push(0);
                }
            }
            console.log('Column values before merging:', columnValues);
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
                        console.log(`Merging numbers ${columnValues[row]} at row ${row}, col ${col}`);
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
            console.log('Row values before merging:', rowValues);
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
            console.log('Row values before merging:', rowValues);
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
    console.log('Spawning a new number...');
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
        console.log('Gameboard after spawning:', gameObject.gameboard);
        randomCell.appendChild(number);
    }
    else {
        //GAME OVER
        gameObject.gameOver = true;
        alert('Game Over! No empty cells left.');
    }
}

function updateBoardVisual(previousElements, direction, merges) {
    let usedPreviousCells = new Set();
    let mergesByTarget = new Map(merges.map(merge => {
        usedPreviousCells.add(merge.primaryIndex);
        usedPreviousCells.add(merge.sourceIndex);
        return [merge.targetIndex, merge];
    }));
    console.log('Updating board visual...');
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
                    number.getBoundingClientRect();
                    requestAnimationFrame(() => {
                        number.style.transform = '';
                    });
                }

                if (merge) {
                    animateMergeSource(merge.sourceIndex, cell, previousElements[merge.sourceIndex]);
                }
            }
        }
    }
}

function animateMergeSource(sourceCellIndex, targetCell, value) {
    let sourceCell = TableEl.rows[Math.floor(sourceCellIndex / 4)].cells[sourceCellIndex % 4];
    if (!value) {
        return;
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
    ghost.getBoundingClientRect();
    requestAnimationFrame(() => {
        ghost.style.transform = `translate(${targetRect.left - sourceRect.left}px, ${targetRect.top - sourceRect.top}px)`;
        ghost.style.opacity = '0';
    });
    ghost.addEventListener('transitionend', event => {
        if (event.propertyName === 'opacity') {
            ghost.remove();
        }
    });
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