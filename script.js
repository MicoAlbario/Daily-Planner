let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

function formatTimeToAMPM(time24) {
    const [hourStr, minStr] = time24.split(":");
    let hour = parseInt(hourStr);
    const minutes = minStr;
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour}:${minutes} ${ampm}`;
}

function convertTo24Hour(time12h) {
    const [time, modifier] = time12h.split(" ");
    let [hours, minutes] = time.split(":").map(Number);
    if (modifier.toUpperCase() === "PM" && hours !== 12) hours += 12;
    if (modifier.toUpperCase() === "AM" && hours === 12) hours = 0;
    return `${hours.toString().padStart(2,"0")}:${minutes.toString().padStart(2,"0")}`;
}

function getTimeLeft(date, time) {
    const now = new Date();
    const target = new Date(`${date}T${time}`);
    const diff = target - now;
    if (diff <= 0) return { text: "Expired" };
    const h = Math.floor(diff / (1000*60*60));
    const m = Math.floor((diff / (1000*60)) % 60);
    const s = Math.floor((diff / 1000) % 60);
    return { text: `${h}h ${m}m ${s}s` };
}

function systemMessage(msg) { alert("⚠️ System Rules say:\n" + msg); }

function renderTasks() {
    const active = document.getElementById("taskBody");
    const completed = document.getElementById("completedBody");
    const overdue = document.getElementById("unfinishedBody");
    active.innerHTML = ""; completed.innerHTML = ""; overdue.innerHTML = "";

    const now = new Date();
    const alarm = document.getElementById("alarmSound");

    tasks.forEach((task, index) => {
        if(!task.alerts) task.alerts = new Set();
        const taskTime = new Date(`${task.date}T${task.time}`);
        const diffMin = Math.ceil((taskTime - now) / (1000*60));
        if(!task.status && diffMin <= 0) task.status = "missed";

        const row = document.createElement("tr");
        const timeData = getTimeLeft(task.date, task.time);

        if(!task.status && diffMin > 0){
            [30,20,10,5,2].forEach(min => {
                if(diffMin <= min && !task.alerts.has(min)){
                    alarm.currentTime=0; alarm.play().catch(()=>{});
                    task.alerts.add(min);
                }
            });
        }

        if(task.status === "missed" && !task.alerts.has("overdue")){
            alarm.currentTime=0; alarm.play().catch(()=>{});
            task.alerts.add("overdue");
        }

        if(!task.status){
            row.innerHTML = `
                <td>${task.title}</td>
                <td>${task.desc}</td>
                <td>${task.date}</td>
                <td>${formatTimeToAMPM(task.time)}</td>
                <td class="${task.priority.toLowerCase()}">${task.priority}</td>
                <td>Active</td>
                <td>${timeData.text}</td>
                <td>
                    <button onclick="markDone(${index})">✔</button>
                    <button onclick="editTask(${index})">✏️</button>
                    <button onclick="deleteTask(${index})">❌</button>
                </td>`;
            active.appendChild(row);
        }

        if(task.status === "done"){
            row.classList.add("done");
            row.innerHTML = `
                <td>${task.title}</td>
                <td>${task.desc}</td>
                <td>${task.date}</td>
                <td>${formatTimeToAMPM(task.time)}</td>
                <td>${task.priority}</td>
                <td>Completed</td>
                <td>-</td>
                <td><button onclick="deleteTask(${index})">❌</button></td>`;
            completed.appendChild(row);
        }

        if(task.status === "missed"){
            row.classList.add("overdue");
            row.innerHTML = `
                <td>${task.title}</td>
                <td>${task.desc}</td>
                <td>${task.date}</td>
                <td>${formatTimeToAMPM(task.time)}</td>
                <td>${task.priority}</td>
                <td>Overdue</td>
                <td>Expired</td>
                <td><button onclick="deleteTask(${index})">❌</button></td>`;
            overdue.appendChild(row);
        }
    });

    localStorage.setItem("tasks", JSON.stringify(tasks));
}

function addTask(){
    const title = document.getElementById("taskTitle").value.trim();
    const desc = document.getElementById("taskDesc").value.trim();
    const date = document.getElementById("taskDate").value;
    const time = document.getElementById("taskTime").value;
    const priority = document.getElementById("taskPriority").value;

    if(!title||!desc||!date||!time) return systemMessage("All fields are required");

    const selected = new Date(`${date}T${time}`);
    const now = new Date();
    if(selected < now) return systemMessage("Cannot use past date/time.");

    tasks.push({title, desc, date, time, priority, status:null, alerts:new Set()});
    renderTasks();

    document.getElementById("taskTitle").value="";
    document.getElementById("taskDesc").value="";
    document.getElementById("taskDate").value="";
    document.getElementById("taskTime").value="";
}

function markDone(i){ tasks[i].status="done"; renderTasks(); }

function editTask(i){
    const t = tasks[i];
    const title = prompt("Edit Title:", t.title);
    if(title === null) return;
    const desc = prompt("Edit Description:", t.desc);
    if(desc === null) return;

    let date = prompt("Edit Date (YYYY-MM-DD):", t.date);
    if(date === null) return;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    while(!dateRegex.test(date) || new Date(date) < new Date().setHours(0,0,0,0)){
        date = prompt("Invalid date! Must be today or future (YYYY-MM-DD):", t.date);
        if(date === null) return;
    }

    let time = prompt("Edit Time (hh:mm AM/PM):", formatTimeToAMPM(t.time));
    if(time === null) return;
    const timeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;

    while(true){
        if(!timeRegex.test(time)){
            time = prompt("Invalid time! Enter time in hh:mm AM/PM format:", formatTimeToAMPM(t.time));
            if(time === null) return;
            continue;
        }

        // Restrict past time for today
        const editedDateTime = new Date(`${date}T${convertTo24Hour(time)}`);
        const now = new Date();
        if(editedDateTime < now){
            time = prompt("Time cannot be in the past! Enter a current or future time:", formatTimeToAMPM(t.time));
            if(time === null) return;
            continue;
        }

        break; // valid time
    }

    t.title = title;
    t.desc = desc;
    t.date = date;
    t.time = convertTo24Hour(time);
    t.alerts = new Set();

    renderTasks();
}

function deleteTask(i){ tasks.splice(i,1); renderTasks(); }

function clearAll(){ if(confirm("Clear all tasks?")){ tasks=[]; renderTasks(); } }

function toggleMode(){
    const body = document.body;
    const btn = document.getElementById("modeToggle");
    body.classList.toggle("dark");
    btn.textContent = body.classList.contains("dark")?"☀️ Light Mode":"🌙 Dark Mode";
    localStorage.setItem("mode", body.classList.contains("dark")?"dark":"light");
}

window.onload = () => {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("taskDate").setAttribute("min", today);

    if(localStorage.getItem("mode")==="dark"){
        document.body.classList.add("dark");
        document.getElementById("modeToggle").textContent="☀️ Light Mode";
    }

    renderTasks();
};

setInterval(renderTasks, 1000);

window.addEventListener('click',()=>{
    const alarm=document.getElementById("alarmSound");
    alarm.play().then(()=>alarm.pause()).catch(()=>{});
},{once:true});