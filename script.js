const API =
"https://script.google.com/macros/s/AKfycbzf0WYpsM9oa4j7KplusuIvHzMJuKbxgvtgRt8zySKb0KUwzzmYYLDuJkN_oPMuoHU2kQ/exec";

/* ===================================
   العد التنازلي
=================================== */

let countdownInterval = null;

/* ===================================
   تحميل البيانات
=================================== */

async function loadData() {

    try {

        const res = await fetch(API + "?t=" + Date.now());

        if (!res.ok) {
            throw new Error("فشل الاتصال بالسيرفر");
        }

        const data = await res.json();

        updateStats(data);

        renderStations(
            data.stations,
            data.settings
        );

        renderStudents(
            data.students,
            data.stations,
            data.settings
        );

        if (data.settings.nextMeetingDate) {

            startCountdown(
                data.settings.nextMeetingDate
            );

        }

    } catch (error) {

        console.error("خطأ في تحميل البيانات:", error);

    }

}

/* ===================================
   تحديث الإحصائيات
=================================== */

function updateStats(data){

    document.getElementById("studentsCount").textContent =
        data.students.length;

    document.getElementById("qualified").textContent =
        `${data.students.filter(
            s=>Number(s.km)>=Number(data.settings.totalKm)
        ).length} / ${data.settings.qualifiedCount}`;

    document.getElementById("goalKm").textContent =
        `${data.settings.totalKm} كم`;

    document.getElementById("meetingNumber").textContent =
        data.settings.meeting;

    document.getElementById("tripName").textContent =
        "🚇 " + data.settings.tripName;

    document.getElementById("programName").textContent =
        data.settings.programName;

    document.getElementById("destination").textContent =
        "مقر برامج نقش " + data.settings.destination;

    const totalKm = data.students.reduce(
        (sum, student)=>
            sum + Number(student.km || 0),
        0
    );

    document.getElementById("totalKm").textContent =
        `${totalKm.toLocaleString()} كم`;

}
/* ===================================
   رسم المحطات
=================================== */

function renderStations(stations, settings){

    const stationsDiv = document.getElementById("stations");

    if(!stationsDiv) return;

    stationsDiv.innerHTML = "";

    const maxKm = Math.max(...stations.map(s => Number(s.km)));

    const meeting = Number(settings.meeting || 1);

    stations.forEach((station,index)=>{

        const position = (Number(station.km) / maxKm) * 100;

        const div = document.createElement("div");

        div.className = "station";
        div.style.left = position + "%";

        div.innerHTML = `
            <div class="station-name">${station.name}</div>
            <div class="station-circle"></div>
        `;

        const circle = div.querySelector(".station-circle");

        if(index === 0 || index === stations.length - 1){

            circle.style.background = "#FFD700";
            circle.style.boxShadow = "0 0 18px #FFD700";

        }

        else if(index < meeting){

            circle.style.background = "#22C55E";
            circle.style.boxShadow = "0 0 18px #22C55E";

        }

        else if(index === meeting){

            circle.style.background = "#F97316";
            circle.style.boxShadow = "0 0 18px #F97316";

        }

        else{

            circle.style.background = "#64748B";
            circle.style.boxShadow = "none";

        }

        stationsDiv.appendChild(div);

    });

}

/* ===================================
   رسم الطلاب
=================================== */

function renderStudents(students, stations, settings){

    const studentsBox = document.getElementById("students");
    const leadersBox = document.getElementById("leaders");

    studentsBox.innerHTML = "";
    leadersBox.innerHTML = "";

    const goal = Number(settings.totalKm);

    const maxKm = Math.max(...stations.map(s => Number(s.km)));

    // الأقرب للترشّح
    const closest = [...students]

        .filter(s => Number(s.km) < goal)

        .sort((a,b)=>
            (goal-Number(a.km)) -
            (goal-Number(b.km))
        )

        .slice(0,3);

    closest.forEach(student=>{

        const remain = goal - Number(student.km);

        const card = document.createElement("div");

        card.className = "student-card";

        card.style.border = "2px solid #f8961c";
        card.style.boxShadow = "0 0 18px rgba(248,150,28,.45)";

        card.innerHTML = `
            <h3>🔥 ${student.name}</h3>

            <p style="
                font-size:26px;
                font-weight:bold;
                color:#f8961c;
            ">
                باقي ${remain} كم
            </p>

            <p>🚇 الحالي ${student.km} كم</p>
        `;

        leadersBox.appendChild(card);

    });

    // جميع المشاركين (ترتيب أبجدي)

    const alphabetical = [...students].sort((a,b)=>
        a.name.localeCompare(b.name,"ar")
    );

    alphabetical.forEach(student=>{

        const progress = Math.min(
            (Number(student.km)/maxKm)*100,
            100
        );

        const qualified =
            Number(student.km) >= goal;

        const remain =
            Math.max(goal - Number(student.km),0);

        const card = document.createElement("div");

        card.className = "student-card";

        card.innerHTML = `
            <h3>
                👤 ${student.name}
                ${qualified ? '<span class="qualified-badge">🏆</span>' : ''}
            </h3>

            <div class="progress">
                <div
                    class="progress-bar"
                    style="width:${progress}%">
                </div>
            </div>

            <p>🚇 ${student.km} كم</p>

            <p>🛣️ المتبقي ${remain} كم</p>
        `;

        studentsBox.appendChild(card);

    });

}
/* ===================================
   البحث
=================================== */

function filterStudents(){

    const input = document.getElementById("searchStudent");

    if(!input) return;

    const value = input.value.trim().toLowerCase();

    document.querySelectorAll("#students .student-card").forEach(card=>{

        const name = card.querySelector("h3")
            .textContent
            .toLowerCase();

        card.style.display =
            name.includes(value) ? "flex" : "none";

    });

}

/* ===================================
   العد التنازلي
=================================== */

function startCountdown(targetDate){

    const countdown = document.getElementById("countdown");

    if(!countdown) return;

    if(countdownInterval){

        clearInterval(countdownInterval);

    }

    function update(){

        const now = Date.now();

        const target = new Date(targetDate).getTime();

        const diff = target - now;

        if(diff <= 0){

            countdown.textContent = "بدأ اللقاء 🎉";

            clearInterval(countdownInterval);

            return;

        }

        const days =
            Math.floor(diff / (1000*60*60*24));

        const hours =
            Math.floor(
                (diff % (1000*60*60*24))
                /(1000*60*60)
            );

        const minutes =
            Math.floor(
                (diff % (1000*60*60))
                /(1000*60)
            );

        const seconds =
            Math.floor(
                (diff % (1000*60))
                /1000
            );

        countdown.textContent =
            `${days} يوم • ${hours} ساعة • ${minutes} دقيقة • ${seconds} ثانية`;

    }

    update();

    countdownInterval = setInterval(update,1000);

}

/* ===================================
   تشغيل الموقع
=================================== */

loadData();

setInterval(loadData,30000);