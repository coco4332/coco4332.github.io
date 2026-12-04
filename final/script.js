const ANIMALS = ["🐌", "🐔", "🐷", "🐄", "🐑", "🐐", "🦆", "🐴", "🐇", "🦃"];

const START_COUNT = 10;      
const SPEED = 0.6;           // Pixels moved per frame
const TURN_CHANCE = 0.01;    // Chance per frame that an animal picks a new direction
const BREED_TIME = 2000;     // ms before the baby appears
const GROW_TIME = 2000;      // ms before a baby becomes an adult

const pen = document.getElementById("pen");
const statusText = document.getElementById("status");
let animals = [];   
let nextId = 0;     

let dragged = null;
let grabOffsetX = 0;
let grabOffsetY = 0;


function createAnimal(digit, x, y, stage) {
    // 1. Build the element
    const element = document.createElement("div");
    element.classList.add("animal");
    if (stage === "baby") {
        element.classList.add("baby");
    }
    element.dataset.digit = digit;
    element.innerHTML = `
        <span class="animal-emoji">${ANIMALS[digit]}</span>
        <span class="animal-digit">${digit}</span>
    `;
    pen.appendChild(element);

    // 2. Pick a random direction to start walking in
    const angle = Math.random() * Math.PI * 2;

    // 3. Store everything we need to know about this animal
    const animal = {
        id: nextId,
        digit: digit,
        x: x,
        y: y,
        dx: Math.cos(angle) * SPEED,
        dy: Math.sin(angle) * SPEED,
        stage: stage,          
        bornAt: Date.now(),    
        isBreeding: false,     
        element: element                 
    };
    nextId++;

    animals.push(animal);
    drawAnimal(animal);
    return animal;
}

function pickStartingDigits() {
    const digits = [];
    for (let i = 0; i < START_COUNT; i++) {
        digits.push(Math.floor(Math.random() * 10));
    }

    const hasGenerator = digits.some(d => d === 1 || d === 3 || d === 7 || d === 9);
    if (!hasGenerator) {
        const options = [1, 3, 7, 9];
        digits[0] = options[Math.floor(Math.random() * options.length)];
    }
    return digits;
}

function drawAnimal(animal) {
    animal.element.style.left = animal.x + "px";
    animal.element.style.top = animal.y + "px";
}

function moveAnimal(animal) {

    animal.x += animal.dx;
    animal.y += animal.dy;

    const maxX = pen.clientWidth - animal.element.offsetWidth;
    const maxY = pen.clientHeight - animal.element.offsetHeight;

    // Flip the horizontal direction
    if (animal.x < 0 || animal.x > maxX) {
        animal.dx = -animal.dx;
        animal.x = Math.max(0, Math.min(animal.x, maxX));
    }
    // Flip the vertical direction
    if (animal.y < 0 || animal.y > maxY) {
        animal.dy = -animal.dy;
        animal.y = Math.max(0, Math.min(animal.y, maxY));
    }
}


function gameLoop() {
    for (const animal of animals) {
        // Babies grow up once enough time has passed
        if (animal.stage === "baby" && Date.now() - animal.bornAt > GROW_TIME) {
            growUp(animal);
        }

        // The animal in your hand and animals that are breeding stand still
        if (animal !== dragged && !animal.isBreeding) {
            moveAnimal(animal);
        }
        drawAnimal(animal);
    }
    requestAnimationFrame(gameLoop);
}

function breed(parentA, parentB) {

    parentA.isBreeding = true;
    parentB.isBreeding = true;
    parentA.element.classList.add("breeding");
    parentB.element.classList.add("breeding");
    statusText.textContent = `${ANIMALS[parentA.digit]} + ${ANIMALS[parentB.digit]} are making a baby...`;

    setTimeout(function () {
        parentA.isBreeding = false;
        parentB.isBreeding = false;
        parentA.element.classList.remove("breeding");
        parentB.element.classList.remove("breeding");

        const babyDigit = (parentA.digit + parentB.digit) % 10;

        // The baby shows up halfway between its parents
        const x = (parentA.x + parentB.x) / 2;
        const y = (parentA.y + parentB.y) / 2;
        createAnimal(babyDigit, x, y, "baby");

    }, BREED_TIME);
}

function growUp(animal) {
    animal.stage = "adult";
    animal.element.classList.remove("baby");
}

function findAnimalByElement(element) {
    return animals.find(a => a.element === element);
}

function isPointOnAnimal(animal, clientX, clientY) {
    const box = animal.element.getBoundingClientRect();
    return clientX >= box.left && clientX <= box.right &&
           clientY >= box.top && clientY <= box.bottom;
}

// 1. Pick up
pen.addEventListener("pointerdown", function (event) {
    const element = event.target.closest(".animal");
    if (!element) return;

    const animal = findAnimalByElement(element);
    // Babies and busy parents can't be picked up
    if (!animal || animal.stage === "baby" || animal.isBreeding) return;

    event.preventDefault();
    dragged = animal;
    dragged.element.classList.add("dragging");

    // Remember where on the animal you grabbed it, so it doesn't jump
    const penBox = pen.getBoundingClientRect();
    grabOffsetX = event.clientX - penBox.left - animal.x;
    grabOffsetY = event.clientY - penBox.top - animal.y;
});

// 2. Follow the mouse
document.addEventListener("pointermove", function (event) {
    if (!dragged) return;

    const penBox = pen.getBoundingClientRect();
    const maxX = pen.clientWidth - dragged.element.offsetWidth;
    const maxY = pen.clientHeight - dragged.element.offsetHeight;

    // Convert the mouse position to pen coordinates, then keep it inside the pen
    dragged.x = Math.max(0, Math.min(event.clientX - penBox.left - grabOffsetX, maxX));
    dragged.y = Math.max(0, Math.min(event.clientY - penBox.top - grabOffsetY, maxY));
});

// 3. Let go
document.addEventListener("pointerup", function (event) {
    if (!dragged) return;

    // Is there another free adult under the mouse?
    const partner = animals.find(a =>
        a !== dragged &&
        a.stage === "adult" &&
        !a.isBreeding &&
        isPointOnAnimal(a, event.clientX, event.clientY)
    );

    dragged.element.classList.remove("dragging");
    if (partner) {
        breed(dragged, partner);
    }
    dragged = null;
});

function startGame() {

    pen.innerHTML = "";

    // Drop each starting animal somewhere random in the pen
    for (const digit of pickStartingDigits()) {
        const x = Math.random() * (pen.clientWidth - 60);
        const y = Math.random() * (pen.clientHeight - 80);
        createAnimal(digit, x, y, "adult");
    }

    requestAnimationFrame(gameLoop);
}

startGame();