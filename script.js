const workoutForm = document.getElementById("workoutForm");
const workoutModal = document.getElementById("workoutModal");
const goalModal = document.getElementById("goalModal");

let workouts = JSON.parse(
    localStorage.getItem("fittrack_workouts_v1") || "[]"
);

let weeklyGoal = Number(
    localStorage.getItem("fittrack_weekly_goal_v1") || 4
);

const icons = {
    Strength: "🏋️",
    Cardio: "❤️",
    Running: "🏃",
    Cycling: "🚴",
    Yoga: "🧘",
    Sports: "⚽",
    Other: "⚡"
};

const today = new Date();

function dateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getMonday(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
}

function saveData() {
    localStorage.setItem(
        "fittrack_workouts_v1",
        JSON.stringify(workouts)
    );

    localStorage.setItem(
        "fittrack_weekly_goal_v1",
        weeklyGoal
    );
}

function renderDashboard() {

    const totalWorkouts = workouts.length;

    const totalMinutes = workouts.reduce(
        (sum, w) => sum + w.duration, 0
    );

    const totalCalories = workouts.reduce(
        (sum, w) => sum + w.calories, 0
    );

    const monday = getMonday(today);

    const thisWeek = workouts.filter(w => {
        const d = new Date(w.date + "T12:00:00");
        return d >= monday && d <= today;
    });

    const percentage = Math.min(
        100,
        Math.round(thisWeek.length / weeklyGoal * 100)
    );

    document.getElementById("totalWorkouts").textContent =
        totalWorkouts;

    document.getElementById("totalMinutes").textContent =
        totalMinutes;

    document.getElementById("totalCalories").textContent =
        totalCalories.toLocaleString("en-IN");

    document.getElementById("goalProgress").textContent =
        percentage + "%";

    document.getElementById("goalTargetText").textContent =
        weeklyGoal + " Sessions";

    document.getElementById("ringPercent").textContent =
        percentage + "%";

    document.getElementById("goalRing").style.background =
        `conic-gradient(#9bd657 ${percentage * 3.6}deg, #edf1e9 0deg)`;

    document.getElementById("goalMessage").textContent =
        percentage >= 100 ?
        "Weekly goal completed! Great work!" :
        `${weeklyGoal - thisWeek.length} more workouts to reach your goal.`;

    const weekMinutes = thisWeek.reduce(
        (sum, w) => sum + w.duration, 0
    );

    document.getElementById("weekMinutes").textContent =
        weekMinutes + " Minutes This Week";

    calculateStreak();
    renderChart();
    renderWorkoutList();
}

function calculateStreak() {

    const days = new Set(workouts.map(w => w.date));

    let current = new Date(today);
    current.setHours(0, 0, 0, 0);

    if (!days.has(dateString(current))) {
        current.setDate(current.getDate() - 1);
    }

    let streak = 0;

    while (days.has(dateString(current))) {
        streak++;
        current.setDate(current.getDate() - 1);
    }

    document.getElementById("streak").textContent =
        streak + " day streak";
}

function renderChart() {

    const monday = getMonday(today);

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const values = days.map((day, index) => {

        const date = new Date(monday);
        date.setDate(date.getDate() + index);

        const key = dateString(date);

        return workouts
            .filter(w => w.date === key)
            .reduce((sum, w) => sum + w.duration, 0);
    });

    const max = Math.max(30, ...values);

    document.getElementById("weeklyChart").innerHTML =
        days.map((day, index) => {

            const height = values[index] / max * 100;

            const isToday = index === (today.getDay() + 6) % 7;

            return `
                <div class="bar-item">
                    <div class="bar-track">
                        <div class="bar-fill ${isToday ? "today" : ""}"
                             style="height:${height}%">
                        </div>
                    </div>
                    <span class="bar-day">${day}</span>
                </div>
            `;

        }).join("");
}

function renderWorkoutList() {

    const list = document.getElementById("workoutList");
    const empty = document.getElementById("emptyState");

    const sorted = [...workouts].sort(
        (a, b) => b.date.localeCompare(a.date) || b.id - a.id
    );

    list.innerHTML = sorted.slice(0, 5).map(w => {

        return `
            <div class="workout-row">

                <div class="workout-symbol">
                    ${icons[w.type] || "⚡"}
                </div>

                <div class="workout-info">
                    <strong>${escapeHTML(w.name)}</strong>
                    <small>
                        ${escapeHTML(w.type)} · ${w.date}
                        · Felt ${escapeHTML(w.mood.toLowerCase())}
                    </small>
                </div>

                <span class="workout-duration">
                    ${w.duration} min
                </span>

                <span class="workout-calories">
                    ${w.calories} kcal
                </span>

                <button class="delete-workout"
                        data-id="${w.id}">
                    ×
                </button>

            </div>
        `;

    }).join("");

    empty.style.display = sorted.length ? "none" : "block";
    list.style.display = sorted.length ? "block" : "none";
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

// Open workout form

document.getElementById("openForm").onclick = () => {

    document.getElementById("workoutDate").value =
        dateString(today);

    workoutModal.classList.add("show");
};

// Close workout form

document.getElementById("closeForm").onclick = () => {
    workoutModal.classList.remove("show");
};

// Add new workout

workoutForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("workoutName").value.trim();

    const date = document.getElementById("workoutDate").value;

    const duration = Number(
        document.getElementById("workoutDuration").value
    );

    const calories = Number(
        document.getElementById("workoutCalories").value || 0
    );

    if (!name || !date || duration < 1 || duration > 600 ||
        calories < 0 || calories > 5000) {
        alert("Please enter valid workout details.");
        return;
    }

    if (date > dateString(today)) {
        alert("Future workout date is not allowed.");
        return;
    }

    const workout = {
        id: Date.now(),
        name: name,
        type: document.getElementById("workoutType").value,
        date: date,
        duration: duration,
        calories: calories,
        mood: document.getElementById("workoutMood").value
    };

    workouts.push(workout);

    saveData();
    renderDashboard();

    workoutForm.reset();
    workoutModal.classList.remove("show");

    alert("Workout added successfully!");
});

// Delete workout

document.getElementById("workoutList").addEventListener(
    "click",
    function(event) {

        const button = event.target.closest("[data-id]");

        if (!button) return;

        const id = Number(button.dataset.id);

        workouts = workouts.filter(w => w.id !== id);

        saveData();
        renderDashboard();
    }
);

// Open goal form

document.getElementById("editGoal").onclick = () => {

    document.getElementById("goalInput").value = weeklyGoal;

    goalModal.classList.add("show");
};

// Close goal form

document.getElementById("closeGoal").onclick = () => {
    goalModal.classList.remove("show");
};

// Update weekly goal

document.getElementById("goalForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();

        const value = Number(
            document.getElementById("goalInput").value
        );

        if (value < 1 || value > 21) {
            alert("Enter a goal between 1 and 21.");
            return;
        }

        weeklyGoal = value;

        saveData();
        renderDashboard();

        goalModal.classList.remove("show");

        alert("Weekly goal updated!");
    }
);

// Initial dashboard load

renderDashboard();