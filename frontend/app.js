const API_URL = "http://localhost:8080/api/entries";
let currentlyEditingId = null;

const MONATSNAMEN = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
];

// Hilfsfunktion: Betrag-Formatierung
function formatAmount(amount) {
    return Number(amount).toFixed(2) + " CHF";
}

// Hilfsfunktion: Datum ISO zu DE (tt.mm.jjjj)
function formatDateISOtoDE(dateStr) {
    const [yyyy, mm, dd] = dateStr.split("-");
    return `${dd}.${mm}.${yyyy}`;
}

let barChart = null;

function updateBarChart(entries) {
    const monatMap = {};
    entries.forEach(entry => {
        const monat = entry.date.slice(0, 7); // "YYYY-MM"
        if (!monatMap[monat]) monatMap[monat] = {income: 0, expense: 0};
        if (entry.category === "Einnahmen") monatMap[monat].income += Number(entry.amount);
        if (entry.category === "Ausgaben") monatMap[monat].expense += Number(entry.amount);
    });

    const monateKeys = Object.keys(monatMap).sort();
    const einnahmen = monateKeys.map(m => monatMap[m].income);
    const ausgaben = monateKeys.map(m => monatMap[m].expense);

    // Deutsche Monatsnamen als Label (z.B. "März 2025")
    const monate = monateKeys.map(key => {
        const [jahr, monat] = key.split("-");
        return `${MONATSNAMEN[parseInt(monat) - 1]} ${jahr}`;
    });

    if (barChart) barChart.destroy();

    const ctx = document.getElementById('barChart').getContext('2d');
    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: monate,
            datasets: [
                {
                    label: 'Einnahmen (CHF)',
                    data: einnahmen,
                    backgroundColor: 'rgba(40, 180, 99, 0.7)'
                },
                {
                    label: 'Ausgaben (CHF)',
                    data: ausgaben,
                    backgroundColor: 'rgba(231, 76, 60, 0.7)'
                }
            ]
        },
        options: {
            responsive: false,
            plugins: {
                legend: { position: 'top' }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: "CHF" }
                },
                x: {
                    title: { display: true, text: "Monat" }
                }
            }
        }
    });
}

// Einträge laden & Tabelle bauen
async function loadEntries() {
    const tbody = document.getElementById("entries-table-body");
    tbody.innerHTML = "<tr><td colspan='5'>Lade...</td></tr>";

    try {
        const res = await fetch(API_URL);
        const entries = await res.json();
        if (!Array.isArray(entries)) throw new Error("Ungültige Daten vom Server!");

        // Sortierung nach Datum (neueste zuerst)
        entries.sort((a, b) => {
            if (a.date > b.date) return -1;
            if (a.date < b.date) return 1;
            return 0;
        });

        // Auswertung berechnen
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        let sumIncome = 0;
        let sumExpense = 0;
        entries.forEach(entry => {
            const [year, month] = entry.date.split("-").map(Number);
            if (year === currentYear && month === currentMonth) {
                if (entry.category === "Einnahmen") sumIncome += Number(entry.amount);
                else if (entry.category === "Ausgaben") sumExpense += Number(entry.amount);
            }
        });
        document.getElementById("sum-income").textContent = sumIncome.toFixed(2) + " CHF";
        document.getElementById("sum-expense").textContent = sumExpense.toFixed(2) + " CHF";
        document.getElementById("sum-balance").textContent = (sumIncome - sumExpense).toFixed(2) + " CHF";

        tbody.innerHTML = "";
        if (entries.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5'>Keine Einträge vorhanden.</td></tr>";
            updateBarChart([]);
            return;
        }
        entries.forEach(entry => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${formatDateISOtoDE(entry.date)}</td>
                <td>${entry.description}</td>
                <td>${formatAmount(entry.amount)}</td>
                <td>${entry.category}</td>
                <td>
                    <button class="action-btn" onclick="editEntry(${entry.id})">Bearbeiten</button>
                    <button class="action-btn" onclick="deleteEntry(${entry.id})">Löschen</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        updateBarChart(entries);

    } catch (e) {
        tbody.innerHTML = `<tr><td colspan='5' style='color:red'>Fehler beim Laden der Einträge!</td></tr>`;
        updateBarChart([]);
    }
}

async function editEntry(id) {
    const res = await fetch(API_URL);
    const entries = await res.json();
    const entry = entries.find(e => e.id === id);
    if (!entry) return alert("Eintrag nicht gefunden!");

    document.getElementById("date").value = entry.date;
    document.getElementById("description").value = entry.description;
    document.getElementById("amount").value = entry.amount;
    document.getElementById("category").value = entry.category;
    currentlyEditingId = id;

    document.querySelector("#entry-form button[type=submit]").textContent = "Speichern";
}

document.getElementById("entry-form").addEventListener("submit", async function(e) {
    e.preventDefault();
    const date = document.getElementById("date").value;
    const description = document.getElementById("description").value;
    const amount = document.getElementById("amount").value;
    const category = document.getElementById("category").value;

    if (!date || !description || !amount || !category) return;

    try {
        if (currentlyEditingId) {
            const res = await fetch(API_URL + "/" + currentlyEditingId, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    date,
                    description,
                    amount: Number(amount),
                    category
                })
            });
            if (!res.ok) throw new Error("Fehler beim Bearbeiten!");
            currentlyEditingId = null;
            document.querySelector("#entry-form button[type=submit]").textContent = "Hinzufügen";
        } else {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    date,
                    description,
                    amount: Number(amount),
                    category
                })
            });
            if (!res.ok) throw new Error("Fehler beim Hinzufügen!");
        }
        document.getElementById("entry-form").reset();
        loadEntries();
    } catch (e) {
        alert("Fehler beim Speichern.");
    }
});

async function deleteEntry(id) {
    if (!confirm("Eintrag wirklich löschen?")) return;
    try {
        const res = await fetch(API_URL + "/" + id, {method: "DELETE"});
        if (res.ok) loadEntries();
        else alert("Fehler beim Löschen.");
    } catch (e) {
        alert("Server nicht erreichbar.");
    }
}

window.onload = loadEntries;
