//const API_URL = "http://localhost:8080/api/entries";
const API_URL = "/api/entries";
let currentlyEditingId = null;
let allEntriesCache = [];          // globaler Cache für Entries
let selectedYear = null;           // aktuell gewähltes Jahr (string, z.B. "2025")

const MONATSNAMEN = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
];

// Betrag-Formatierung
function formatAmount(amount) {
    return Number(amount).toFixed(2) + " CHF";
}

// Datum ISO -> DE (tt.mm.jjjj)
function formatDateISOtoDE(dateStr) {
    const [yyyy, mm, dd] = dateStr.split("-");
    return `${dd}.${mm}.${yyyy}`;
}

// Jahre aus Einträgen ermitteln (einzigartig, absteigend)
function getYearsFromEntries(entries) {
    const years = new Set();
    for (const e of entries) {
        const y = e.date.slice(0,4);
        if (y && /^\d{4}$/.test(y)) years.add(y);
    }
    const out = Array.from(years);
    out.sort((a,b) => Number(b) - Number(a)); // absteigend
    return out;
}

// Year-Select befüllen
function populateYearSelect(entries) {
    const select = document.getElementById("year-select");
    select.innerHTML = "";
    const years = getYearsFromEntries(entries);
    const currentYear = String(new Date().getFullYear());
    const initial = years.includes(currentYear) ? currentYear : (years[0] || currentYear);

    for (const y of years.length ? years : [currentYear]) {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        select.appendChild(opt);
    }
    selectedYear = initial;
    select.value = selectedYear;

    // Change-Listener (einmalig sicherstellen)
    if (!select.dataset.bound) {
        select.addEventListener("change", () => {
            selectedYear = select.value;
            updateYearSummary(allEntriesCache, selectedYear);
            updateBarChart(allEntriesCache, selectedYear);
        });
        select.dataset.bound = "true";
    }
}

// Jahres-Summary (Einnahmen/Ausgaben/Saldo) berechnen & anzeigen
function updateYearSummary(entries, yearStr) {
    let income = 0, expense = 0;
    for (const e of entries) {
        const y = e.date.slice(0,4);
        if (y === yearStr) {
            if (e.category === "Einnahmen") income += Number(e.amount);
            else if (e.category === "Ausgaben") expense += Number(e.amount);
        }
    }
    document.getElementById("year-income").textContent  = income.toFixed(2) + " CHF";
    document.getElementById("year-expense").textContent = expense.toFixed(2) + " CHF";
    document.getElementById("year-balance").textContent = (income - expense).toFixed(2) + " CHF";
}

let barChart = null;

// Balkendiagramm für das gewählte Jahr
function updateBarChart(entries, yearStr) {
    // 12 Monate initialisieren
    const incomeByMonth  = Array(12).fill(0);
    const expenseByMonth = Array(12).fill(0);

    for (const e of entries) {
        const [y, m] = e.date.split("-");
        if (y === yearStr) {
            const mi = Number(m) - 1; // 0..11
            if (mi >= 0 && mi < 12) {
                if (e.category === "Einnahmen") incomeByMonth[mi]  += Number(e.amount);
                else if (e.category === "Ausgaben") expenseByMonth[mi] += Number(e.amount);
            }
        }
    }

    if (barChart) barChart.destroy();

    const ctx = document.getElementById('barChart').getContext('2d');
    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: MONATSNAMEN,
            datasets: [
                {
                    label: 'Einnahmen (CHF)',
                    data: incomeByMonth,
                    backgroundColor: 'rgba(40, 180, 99, 0.7)'
                },
                {
                    label: 'Ausgaben (CHF)',
                    data: expenseByMonth,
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

// Einträge laden & Tabelle bauen + Monats- und Jahres-Auswertungen
async function loadEntries() {
    const tbody = document.getElementById("entries-table-body");
    tbody.innerHTML = "<tr><td colspan='5'>Lade...</td></tr>";

    try {
        const res = await fetch(API_URL);
        const entries = await res.json();
        if (!Array.isArray(entries)) throw new Error("Ungültige Daten vom Server!");
        allEntriesCache = entries.slice(); // Cache aktualisieren

        // Sortierung nach Datum (neueste zuerst)
        entries.sort((a, b) => (a.date > b.date ? -1 : (a.date < b.date ? 1 : 0)));

        // Monats-Auswertung (aktueller Monat)
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();
        let sumIncome = 0, sumExpense = 0;

        for (const entry of entries) {
            const [year, month] = entry.date.split("-").map(Number);
            if (year === currentYear && month === currentMonth) {
                if (entry.category === "Einnahmen") sumIncome += Number(entry.amount);
                else if (entry.category === "Ausgaben") sumExpense += Number(entry.amount);
            }
        }
        document.getElementById("sum-income").textContent  = sumIncome.toFixed(2) + " CHF";
        document.getElementById("sum-expense").textContent = sumExpense.toFixed(2) + " CHF";
        document.getElementById("sum-balance").textContent = (sumIncome - sumExpense).toFixed(2) + " CHF";

        // Tabelle rendern
        tbody.innerHTML = "";
        if (entries.length === 0) {
            tbody.innerHTML = "<tr><td colspan='5'>Keine Einträge vorhanden.</td></tr>";
        } else {
            for (const entry of entries) {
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
            }
        }

        // Year-Select befüllen (falls nötig) und Year-View initialisieren
        populateYearSelect(allEntriesCache);
        updateYearSummary(allEntriesCache, selectedYear);
        updateBarChart(allEntriesCache, selectedYear);

    } catch (e) {
        tbody.innerHTML = `<tr><td colspan='5' style='color:red'>Fehler beim Laden der Einträge!</td></tr>`;
        // leere Year-Ansicht
        populateYearSelect([]);
        updateYearSummary([], String(new Date().getFullYear()));
        updateBarChart([], String(new Date().getFullYear()));
    }
}

// Bearbeiten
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

// Hinzufügen / Speichern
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
                body: JSON.stringify({ date, description, amount: Number(amount), category })
            });
            if (!res.ok) throw new Error("Fehler beim Bearbeiten!");
            currentlyEditingId = null;
            document.querySelector("#entry-form button[type=submit]").textContent = "Hinzufügen";
        } else {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({ date, description, amount: Number(amount), category })
            });
            if (!res.ok) throw new Error("Fehler beim Hinzufügen!");
        }
        document.getElementById("entry-form").reset();
        loadEntries();
    } catch (e) {
        alert("Fehler beim Speichern.");
    }
});

// Löschen
async function deleteEntry(id) {
    if (!confirm("Eintrag wirklich löschen?")) return;
    try {
        const res = await fetch(API_URL + "/" + id, { method: "DELETE" });
        if (res.ok) loadEntries();
        else alert("Fehler beim Löschen.");
    } catch (e) {
        alert("Server nicht erreichbar.");
    }
}

window.onload = loadEntries;
