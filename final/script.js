const ANIMALS = ["🐌", "🐔", "🐷", "🐄", "🐑", "🐐", "🦆", "🐴", "🐇", "🦃"];

const START_COUNT = 10;      
const SPEED = 0.6;           // Pixels moved per frame
const TURN_CHANCE = 0.01;    // Chance per frame that an animal picks a new direction
const BREED_TIME = 2000;     // ms before the baby appears
const GROW_TIME = 2000;      // ms before a baby becomes an adult

const pen = document.getElementById("pen");
const statusText = document.getElementById("status");
const slots = document.querySelectorAll(".slot");
const enterBtn = document.getElementById("enter-btn");
let fence = [null, null, null, null, null, null, null, null, null, null];  // The 10 digits entered so far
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
    pen.classList.add("drag-active");   // Lets the animal leave the pen while held

    // Remember where on the animal you grabbed it, so it doesn't jump
    const penBox = pen.getBoundingClientRect();
    grabOffsetX = event.clientX - penBox.left - animal.x;
    grabOffsetY = event.clientY - penBox.top - animal.y;
});

// 2. Follow the mouse
document.addEventListener("pointermove", function (event) {
    if (!dragged) return;

    const penBox = pen.getBoundingClientRect();

    // Convert the mouse position to pen coordinates.
    dragged.x = event.clientX - penBox.left - grabOffsetX;
    dragged.y = event.clientY - penBox.top - grabOffsetY;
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
        keepInPen(dragged);                  // Missed: back into the pen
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

// Put an animal in a slot. The animal is used up and leaves the pen for good.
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

// Click a filled slot to clear it
slots.forEach((slot, i) => {
    slot.addEventListener("click", function () {
        if (fence[i] !== null) {
            clearSlot(i);
            statusText.textContent = "Slot cleared. That animal ran away.";
        }
    });
});

// Check that every slot is full, then read the number back
enterBtn.addEventListener("click", function () {
    const missing = fence.filter(d => d === null).length;
    if (missing > 0) {
        statusText.textContent = `You still need ${missing} more animal${missing === 1 ? "" : "s"}.`;
        return;
    }

    const n = fence.join("");
    const formatted = `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
    statusText.textContent = `Phone number entered: ${formatted}`;
});

function startGame() {

    // Clear out the placeholder animals and slots from the HTML
    pen.innerHTML = "";
    slots.forEach((slot, i) => clearSlot(i));

    // Drop each starting animal somewhere random in the pen
    for (const digit of pickStartingDigits()) {
        const x = Math.random() * (pen.clientWidth - 60);
        const y = Math.random() * (pen.clientHeight - 80);
        createAnimal(digit, x, y, "adult");
    }

    requestAnimationFrame(gameLoop);
}

startGame();