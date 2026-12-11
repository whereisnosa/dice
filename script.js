
const collection = document.getElementById("diceCollection");
const editor = document.getElementById("editorContent");
const results = document.getElementById("results");

const STORAGE_KEY = "rollit_custom_dice";

const types = {
    D4: 4,
    D6: 6,
    D8: 8,
    D12: 12,
    D20: 20
};

const defaultDice = [
    {
        id: 1,
        name: "Food Decider",
        type: "D6",
        faces: [
            { text: "PIZZA", color: "#F6C94A" },
            { text: "BURGER", color: "#E76D61" },
            { text: "PASTA", color: "#76B9A0" },
            { text: "RICE", color: "#8A83D6" },
            { text: "CHICKEN", color: "#E9B7A0" },
            { text: "SHAWARMA", color: "#76A9D6" }
        ]
    }
];

function loadDice() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (Array.isArray(saved) && saved.length) return saved;
    } catch (error) {
        console.warn("Could not load saved dice", error);
    }

    return JSON.parse(JSON.stringify(defaultDice));
}

let dice = loadDice();
let selectedId = dice[0]?.id ?? null;
let busy = false;
let lastResults = {};

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dice));
}

function createDie() {
    if (busy) return;

    const id = Date.now();

    dice.push({
        id,
        name: "My Custom Die",
        type: "D6",
        faces: Array.from({ length: 6 }, (_, i) => ({
            text: `FACE ${i + 1}`,
            color: "#F6C94A"
        }))
    });

    selectedId = id;

    save();
    render();
}

function selectedDie() {
    return dice.find(die => die.id === selectedId);
}

function renderCollection() {
    collection.innerHTML = "";

    dice.forEach(die => {
        const card = document.createElement("div");
        card.className = "die-card";

        if (die.id === selectedId) card.classList.add("selected");

        const faceIndex = lastResults[die.id] ?? 0;
        const face = die.faces[faceIndex];

        const preview = document.createElement("div");
        preview.className = "die-preview";
        preview.style.background = face.color;
        preview.style.color = readableTextColor(face.color);
        preview.textContent = face.text;

        const name = document.createElement("div");
        name.className = "die-card-name";

        const dieName = document.createElement("strong");
        dieName.textContent = die.name;

        const type = document.createElement("span");
        type.textContent = die.type;

        name.append(dieName, type);
        card.append(preview, name);

        card.addEventListener("click", () => {
            if (busy) return;
            selectedId = die.id;
            render();
        });

        collection.appendChild(card);
    });

    document.getElementById("diceCount").textContent =
        `${dice.length} DICE`;
}

function readableTextColor(hex) {
    const value = hex.replace("#", "");

    const r = parseInt(value.substring(0, 2), 16);
    const g = parseInt(value.substring(2, 4), 16);
    const b = parseInt(value.substring(4, 6), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;

    return brightness > 145 ? "#171717" : "#ffffff";
}

function renderEditor() {
    const die = selectedDie();

    if (!die) {
        document.getElementById("editorTitle").textContent =
            "Customize your die";

        document.getElementById("selectedLabel").textContent =
            "NO DIE SELECTED";

        editor.innerHTML =
            '<p class="empty">Create or select a die to start customizing.</p>';

        return;
    }

    document.getElementById("editorTitle").textContent = die.name;
    document.getElementById("selectedLabel").textContent =
        `EDITING ${die.type}`;

    editor.innerHTML = "";

    const top = document.createElement("div");
    top.className = "editor-top";

    const nameField = document.createElement("div");
    nameField.className = "field";

    const nameLabel = document.createElement("label");
    nameLabel.textContent = "DICE NAME";

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.maxLength = 30;
    nameInput.value = die.name;

    nameField.append(nameLabel, nameInput);

    const typeField = document.createElement("div");
    typeField.className = "field";

    const typeLabel = document.createElement("label");
    typeLabel.textContent = "NUMBER OF FACES";

    const typeSelect = document.createElement("select");

    Object.entries(types).forEach(([type, count]) => {
        const option = document.createElement("option");
        option.value = type;
        option.textContent = `${type} — ${count} faces`;
        typeSelect.appendChild(option);
    });

    typeSelect.value = die.type;

    typeField.append(typeLabel, typeSelect);

    top.append(nameField, typeField);

    const faceTitle = document.createElement("p");
    faceTitle.className = "field-title";
    faceTitle.textContent = "CUSTOMIZE EACH FACE";

    const faceEditor = document.createElement("div");
    faceEditor.className = "face-editor";

    die.faces.forEach((face, index) => {
        const box = document.createElement("div");
        box.className = "face-edit";

        const label = document.createElement("label");
        label.textContent = `FACE ${index + 1}`;

        const textInput = document.createElement("input");
        textInput.type = "text";
        textInput.maxLength = 20;
        textInput.value = face.text;
        textInput.placeholder = "Enter text";

        const colorInput = document.createElement("input");
        colorInput.type = "color";
        colorInput.value = face.color;

        box.append(label, textInput, colorInput);

        faceEditor.appendChild(box);

        textInput.addEventListener("input", () => {
            face.text = textInput.value || "EMPTY";
            updatePreview(die, index);
        });

        colorInput.addEventListener("input", () => {
            face.color = colorInput.value;
            updatePreview(die, index);
        });
    });

    const actions = document.createElement("div");
    actions.className = "editor-actions";

    const saveButton = document.createElement("button");
    saveButton.className = "save";
    saveButton.textContent = "SAVE CHANGES";

    saveButton.addEventListener("click", () => {
        die.name = nameInput.value.trim() || "My Custom Die";
        save();
        render();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete";
    deleteButton.textContent = "DELETE DIE";

    deleteButton.addEventListener("click", () => {
        if (busy) return;

        dice = dice.filter(item => item.id !== die.id);
        delete lastResults[die.id];

        selectedId = dice[0]?.id ?? null;

        save();
        render();
    });

    actions.append(saveButton, deleteButton);

    typeSelect.addEventListener("change", () => {
        if (busy) return;

        const count = types[typeSelect.value];

        die.type = typeSelect.value;

        die.faces = Array.from({ length: count }, (_, i) =>
            die.faces[i] || {
                text: `FACE ${i + 1}`,
                color: "#F6C94A"
            }
        );

        delete lastResults[die.id];

        save();
        render();
    });

    editor.append(top, faceTitle, faceEditor, actions);
}

function updatePreview(die, index) {
    const card = [...collection.children].find((item, i) =>
        dice[i].id === die.id
    );

    if (!card) return;

    const faceIndex = lastResults[die.id] ?? 0;

    if (faceIndex !== index) return;

    const preview = card.querySelector(".die-preview");
    preview.textContent = die.faces[index].text;
    preview.style.background = die.faces[index].color;
    preview.style.color = readableTextColor(die.faces[index].color);
}

function render() {
    renderCollection();
    renderEditor();
}

// ==================================
// ROLLING ENGINE
// ==================================

function rollOne(die) {
    return Math.floor(Math.random() * die.faces.length);
}

function rollAll() {
    if (busy || dice.length === 0) return;

    busy = true;

    const button = document.getElementById("rollAll");
    button.disabled = true;
    button.textContent = "ROLLING...";

    const cards = [...collection.children];

    const promises = dice.map((die, index) => {
        return new Promise(resolve => {
            const card = cards[index];
            const preview = card.querySelector(".die-preview");

            const original = preview.style.transform;

            let elapsed = 0;

            const interval = setInterval(() => {
                const temporaryIndex = rollOne(die);
                const face = die.faces[temporaryIndex];

                preview.textContent = face.text;
                preview.style.background = face.color;
                preview.style.color = readableTextColor(face.color);

                preview.style.transform =
                    `rotate(${Math.random() * 12 - 6}deg) scale(1.04)`;

                elapsed += 90;

                if (elapsed >= 1500 + index * 180) {
                    clearInterval(interval);

                    const finalIndex = rollOne(die);
                    const finalFace = die.faces[finalIndex];

                    lastResults[die.id] = finalIndex;

                    preview.textContent = finalFace.text;
                    preview.style.background = finalFace.color;
                    preview.style.color = readableTextColor(finalFace.color);
                    preview.style.transform = original;

                    resolve({
                        name: die.name,
                        text: finalFace.text,
                        color: finalFace.color
                    });
                }
            }, 90);
        });
    });

    Promise.all(promises).then(showResults);
}

function showResults(outcomes) {
    results.innerHTML = "";

    outcomes.forEach(outcome => {
        const row = document.createElement("div");
        row.className = "result-item";

        const name = document.createElement("span");
        name.textContent = outcome.name;

        const value = document.createElement("strong");
        value.textContent = outcome.text;
        value.style.color = outcome.color;

        row.append(name, value);
        results.appendChild(row);
    });

    busy = false;

    const button = document.getElementById("rollAll");
    button.disabled = false;
    button.textContent = "ROLL ALL DICE ↗";

    save();
    renderCollection();
}

document.getElementById("rollAll").addEventListener("click", rollAll);

document.getElementById("addDie").addEventListener("click", createDie);

document.getElementById("clearResults").addEventListener("click", () => {
    results.innerHTML =
        '<p class="empty">Your results will appear here.</p>';
});

render();
