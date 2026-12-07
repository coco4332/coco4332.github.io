const ANIMALS = ["🐌", "🐔", "🐷", "🐄", "🐑", "🐐", "🦆", "🐴", "🐇", "🦃"];

const START_COUNT = 10;
const SPEED = 0.6;           // Pixels moved per frame
const TURN_CHANCE = 0.01;    // Chance per frame that an animal picks a new direction
const BREED_TIME = 2000;     // ms before the baby appears
const GROW_TIME = 2000;      // ms before a baby becomes an adult
const SPAWN_TIME = 10000;    // ms between new animals wandering in
const MAX_ANIMALS = 20;      // no new animals wander in once the pen has this many
const RESET_TIME = 3000;     // ms the success banner shows before everything resets

const pen = document.getElementById("pen");
const banner = document.getElementById("banner");
const slots = document.querySelectorAll(".slot");
const enterBtn = document.getElementById("enter-btn");
let fence = [null, null, null, null, null, null, null, null, null, null];  // The 10 digits entered so far
let animals = [];
let nextId = 0;

let dragged = null;
let grabOffsetX = 0;
let grabOffsetY = 0;

let resetting = false;
let bannerTimer = null;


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
    //Starting with digits 1,3,7, and 9 means user will always be able to breed for every digit with mod 10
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
    if (!animal || animal.stage === "baby" || animal.isBreeding || resetting) return;

    event.preventDefault();

    // Remember where on the animal you grabbed it so it doesn't jump
    const penBox = pen.getBoundingClientRect();
    startDrag(animal, event.clientX - penBox.left - animal.x, event.clientY - penBox.top - animal.y);
});

// Shared by picking up from the pen and pulling out of a slot
function startDrag(animal, offsetX, offsetY) {
    dragged = animal;
    grabOffsetX = offsetX;
    grabOffsetY = offsetY;
    dragged.element.classList.add("dragging");
    pen.classList.add("drag-active");   // Lets the animal leave the pen while held
}

// Pull an animal out of a slot
slots.forEach((slot, i) => {
    slot.addEventListener("pointerdown", function (event) {
        if (fence[i] === null || resetting) return;
        event.preventDefault();

        const digit = fence[i];
        clearSlot(i);

        const animal = createAnimal(digit, 0, 0, "adult");

        // Grabbed animal stays on mouse
        const offsetX = animal.element.offsetWidth / 2;
        const offsetY = animal.element.offsetHeight / 2;
        const penBox = pen.getBoundingClientRect();
        animal.x = event.clientX - penBox.left - offsetX;
        animal.y = event.clientY - penBox.top - offsetY;
        drawAnimal(animal);

        startDrag(animal, offsetX, offsetY);
    });
});

// 2. Follow the mouse
document.addEventListener("pointermove", function (event) {
    if (!dragged) return;

    const penBox = pen.getBoundingClientRect();

    // Convert the mouse position to pen coordinates.
    dragged.x = event.clientX - penBox.left - grabOffsetX;
    dragged.y = event.clientY - penBox.top - grabOffsetY;

    // Light up an empty slot when you're hovering over it
    const slotIndex = findSlotAt(event.clientX, event.clientY);
    slots.forEach((slot, i) => {
        slot.classList.toggle("drop-target", i === slotIndex && fence[i] === null);
    });
});

// 3. Let go
document.addEventListener("pointerup", function (event) {
    if (!dragged) return;

    const partner = animals.find(a =>
        a !== dragged &&
        a.stage === "adult" &&
        !a.isBreeding &&
        isPointOnAnimal(a, event.clientX, event.clientY)
    );

    const slotIndex = findSlotAt(event.clientX, event.clientY);

    dragged.element.classList.remove("dragging");
    pen.classList.remove("drag-active");
    slots.forEach(slot => slot.classList.remove("drop-target"));

    if (slotIndex !== -1 && fence[slotIndex] === null) {
        placeInSlot(dragged, slotIndex);     // Goes into the phone number
    } else if (partner) {
        breed(dragged, partner);             // Makes a baby
    } else {
        keepInPen(dragged);
    }
    dragged = null;
});

function findSlotAt(clientX, clientY) {
    for (let i = 0; i < slots.length; i++) {
        const box = slots[i].getBoundingClientRect();
        if (clientX >= box.left && clientX <= box.right &&
            clientY >= box.top && clientY <= box.bottom) {
            return i;
        }
    }
    return -1;
}

// Pull an animal that was dropped outside back inside the pen walls
function keepInPen(animal) {
    const maxX = pen.clientWidth - animal.element.offsetWidth;
    const maxY = pen.clientHeight - animal.element.offsetHeight;
    animal.x = Math.max(0, Math.min(animal.x, maxX));
    animal.y = Math.max(0, Math.min(animal.y, maxY));
}

// Put an animal in a slot
function placeInSlot(animal, index) {
    fence[index] = animal.digit;

    slots[index].classList.add("filled");
    slots[index].innerHTML = `
        <span class="slot-emoji">${ANIMALS[animal.digit]}</span>
        <span class="slot-digit">${animal.digit}</span>
    `;

    animal.element.remove();
    animals = animals.filter(a => a !== animal);
}

function clearSlot(index) {
    fence[index] = null;
    slots[index].classList.remove("filled");
    slots[index].innerHTML = "";
}

function showBanner(message, isSuccess, hideAfter) {
    clearTimeout(bannerTimer);
    banner.textContent = message;
    banner.classList.toggle("success", isSuccess);
    banner.classList.add("show");
    if (hideAfter) {
        bannerTimer = setTimeout(() => banner.classList.remove("show"), hideAfter);
    }
}

// Enter the phone number
enterBtn.addEventListener("click", function () {
    if (resetting) return;

    const missing = fence.filter(d => d === null).length;
    if (missing > 0) {
        void enterBtn.offsetWidth;
        enterBtn.classList.add("shake");
        showBanner(`${missing} empty slot(s) left!`, false, 2000);
        return;
    }

    const n = fence.join("");
    const formatted = `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
    showBanner(`Number accepted! ${formatted}`, true);

    resetting = true;
    setTimeout(function () {
        banner.classList.remove("show");
        resetGame();
    }, RESET_TIME);
});


// A new random adult wanders in from the left or right edge
function spawnWanderer() {
    if (resetting || animals.length >= MAX_ANIMALS) return;

    const digit = Math.floor(Math.random() * 10);
    const animal = createAnimal(digit, 0, 0, "adult");

    const fromLeft = Math.random() < 0.5;
    animal.x = fromLeft ? 0 : pen.clientWidth - animal.element.offsetWidth;
    animal.y = Math.random() * (pen.clientHeight - animal.element.offsetHeight);

    // Make sure it walks into the pen, not into the wall
    animal.dx = fromLeft ? Math.abs(animal.dx) : -Math.abs(animal.dx);
    drawAnimal(animal);
}

// Wipe the fence and the pen, then start over with 10 new animals
function resetGame() {

    dragged = null;
    animals = [];
    pen.innerHTML = "";
    pen.classList.remove("drag-active");
    slots.forEach((slot, i) => clearSlot(i));

    // Drop each starting animal somewhere random in the pen
    for (const digit of pickStartingDigits()) {
        const x = Math.random() * (pen.clientWidth - 60);
        const y = Math.random() * (pen.clientHeight - 80);
        createAnimal(digit, x, y, "adult");
    }

    resetting = false;
}

function startGame() {
    resetGame();
    requestAnimationFrame(gameLoop);
    setInterval(spawnWanderer, SPAWN_TIME);
}

startGame();