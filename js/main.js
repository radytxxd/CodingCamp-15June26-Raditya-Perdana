// --- 1. THEME TOGGLE (Challenge) ---
const themeToggleBtn = document.getElementById('themeToggle');
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

themeToggleBtn.addEventListener('click', () => {
    let theme = document.documentElement.getAttribute('data-theme');
    if (theme === 'dark') {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    }
});

// --- 2. GREETING & CLOCK ---
function updateClock() {
    const now = new Date();
    document.getElementById('clockDisplay').textContent = now.toLocaleTimeString();
    document.getElementById('dateDisplay').textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    const hour = now.getHours();
    let greeting = "Good Evening!";
    if (hour >= 5 && hour < 12) greeting = "Good Morning!";
    else if (hour >= 12 && hour < 18) greeting = "Good Afternoon!";
    document.getElementById('greetingMsg').textContent = greeting;
}
setInterval(updateClock, 1000);
updateClock();

// --- 3. FOCUS TIMER (with Challenge: Change Time) ---
let timerInterval;
let timeLeft = 25 * 60; // Default 25 mins

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    document.getElementById('timerDisplay').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

document.getElementById('btnStart').addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (timeLeft > 0) {
            timeLeft--;
            updateTimerDisplay();
        } else {
            clearInterval(timerInterval);
            alert("Focus session completed!");
        }
    }, 1000);
});

document.getElementById('btnStop').addEventListener('click', () => clearInterval(timerInterval));

document.getElementById('btnReset').addEventListener('click', () => {
    clearInterval(timerInterval);
    const customMins = parseInt(document.getElementById('customTime').value) || 25;
    timeLeft = customMins * 60;
    updateTimerDisplay();
});

document.getElementById('btnSetTime').addEventListener('click', () => {
    clearInterval(timerInterval);
    const customMins = parseInt(document.getElementById('customTime').value) || 25;
    timeLeft = customMins * 60;
    updateTimerDisplay();
});

// --- 4. TO-DO LIST (with Challenge: Sort) ---
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

function renderTasks() {
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = '';
    
    // Sort logic
    const sortVal = document.getElementById('sortTasks').value;
    let displayTasks = [...tasks];
    if (sortVal === 'newest') displayTasks.reverse();

    displayTasks.forEach((task, index) => {
        // Find original index for editing/deleting
        const originalIndex = tasks.findIndex(t => t.id === task.id);
        
        const li = document.createElement('li');
        if (task.completed) li.classList.add('completed');
        
        li.innerHTML = `
            <span onclick="toggleTask(${originalIndex})" style="cursor:pointer; flex-grow:1">${task.text}</span>
            <button class="btn" onclick="editTask(${originalIndex})">Edit</button>
            <button class="delete-btn" onclick="deleteTask(${originalIndex})">X</button>
        `;
        taskList.appendChild(li);
    });
}

document.getElementById('addTaskBtn').addEventListener('click', () => {
    const input = document.getElementById('taskInput');
    if (input.value.trim() !== '') {
        tasks.push({ id: Date.now(), text: input.value.trim(), completed: false });
        localStorage.setItem('tasks', JSON.stringify(tasks));
        input.value = '';
        renderTasks();
    }
});

function toggleTask(index) {
    tasks[index].completed = !tasks[index].completed;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    renderTasks();
}

function deleteTask(index) {
    tasks.splice(index, 1);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    renderTasks();
}

function editTask(index) {
    const newText = prompt("Edit task:", tasks[index].text);
    if (newText !== null && newText.trim() !== '') {
        tasks[index].text = newText.trim();
        localStorage.setItem('tasks', JSON.stringify(tasks));
        renderTasks();
    }
}

document.getElementById('sortTasks').addEventListener('change', renderTasks);
renderTasks();

// --- 5. QUICK LINKS ---
let links = JSON.parse(localStorage.getItem('quicklinks')) || [];

function renderLinks() {
    const container = document.getElementById('quickLinksContainer');
    container.innerHTML = '';
    links.forEach((link, index) => {
        const a = document.createElement('a');
        a.href = link.url;
        a.textContent = link.name;
        a.target = "_blank";
        a.className = "quick-link";
        
        const delBtn = document.createElement('button');
        delBtn.textContent = "x";
        delBtn.style.marginLeft = "5px";
        delBtn.onclick = (e) => {
            e.preventDefault();
            links.splice(index, 1);
            localStorage.setItem('quicklinks', JSON.stringify(links));
            renderLinks();
        };
        
        const wrapper = document.createElement('div');
        wrapper.appendChild(a);
        a.appendChild(delBtn);
        container.appendChild(wrapper);
    });
}

document.getElementById('addLinkBtn').addEventListener('click', () => {
    const name = document.getElementById('linkName').value.trim();
    let url = document.getElementById('linkUrl').value.trim();
    
    if (name && url) {
        if (!url.startsWith('http')) url = 'https://' + url;
        links.push({ name, url });
        localStorage.setItem('quicklinks', JSON.stringify(links));
        document.getElementById('linkName').value = '';
        document.getElementById('linkUrl').value = '';
        renderLinks();
    }
});
renderLinks();