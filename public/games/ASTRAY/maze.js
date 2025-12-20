// --- Seeded RNG so mazes are ALWAYS the same ---
function createSeededRandom(seed) {
    return function () {
        // LCG (Linear Congruential Generator)
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
}

function generateSquareMaze(dimension, level = 1) {

    // Each level gets a UNIQUE, FIXED seed
    // So Level 1 always same, Level 2 always same, etc.
    let rand = createSeededRandom(level * 99991);

    function iterate(field, x, y) {
        field[x][y] = false;

        while (true) {
            let directions = [];

            if (x > 1 && field[x - 2][y] === true) {
                directions.push([-1, 0]);
            }
            if (x < field.dimension - 2 && field[x + 2][y] === true) {
                directions.push([1, 0]);
            }
            if (y > 1 && field[x][y - 2] === true) {
                directions.push([0, -1]);
            }
            if (y < field.dimension - 2 && field[x][y + 2] === true) {
                directions.push([0, 1]);
            }

            if (directions.length === 0) {
                return field;
            }

            // --- KEY FIX: use deterministic RNG instead of Math.random() ---
            let dir = directions[Math.floor(rand() * directions.length)];

            field[x + dir[0]][y + dir[1]] = false;
            field = iterate(field, x + dir[0] * 2, y + dir[1] * 2);
        }
    }

    // Initialize the maze grid
    var field = new Array(dimension);
    field.dimension = dimension;

    for (var i = 0; i < dimension; i++) {
        field[i] = new Array(dimension);
        for (var j = 0; j < dimension; j++) {
            field[i][j] = true;
        }
    }

    // Generate maze
    field = iterate(field, 1, 1);
    return field;
}
