

// 1. SAVE DATA IN BROWSER


let vaccines = JSON.parse(localStorage.getItem("vaccines")) || [];

let user = JSON.parse(localStorage.getItem("user")) || {};

function saveData() {

    try {
        localStorage.setItem("vaccines", JSON.stringify(vaccines));
        return true;
    } catch (error) {
        alert("Storage is full. Try removing some attachments.");
        return false;
    }

}

function showPage(pageName) {

    let pages = document.querySelectorAll(".page");

    pages.forEach(function(page) {
        page.classList.remove("active");
    });

    document.getElementById(pageName).classList.add("active");

    window.scrollTo(0, 0);

}



// 3. DATE FUNCTIONS

function todayDate() {

    let today = new Date();

    let year = today.getFullYear();

    let month = String(today.getMonth() + 1).padStart(2, "0");

    let day = String(today.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;

}


function daysLeft(date) {

    if (!date) {
        return null;
    }

    let today = new Date(todayDate() + "T12:00:00");

    let due = new Date(date + "T12:00:00");

    let difference = due - today;

    return Math.round(difference / (1000 * 60 * 60 * 24));

}


// Calculate the next due date

function calculateDate(date, months) {

    if (!months) {
        return "";
    }

    let parts = date.split("-");

    let year = Number(parts[0]);

    let month = Number(parts[1]) - 1;

    let day = Number(parts[2]);

    let result = new Date(year, month + Number(months), 1);

    let lastDay = new Date(
        result.getFullYear(),
        result.getMonth() + 1,
        0
    ).getDate();

    result.setDate(Math.min(day, lastDay));

    let y = result.getFullYear();

    let m = String(result.getMonth() + 1).padStart(2, "0");

    let d = String(result.getDate()).padStart(2, "0");

    return y + "-" + m + "-" + d;

}



// 4. SAFE TEXT DISPLAY


function safeText(value) {

    let text = String(value || "");

    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

}



// 5. READ DOCUMENT


function readDocument(file) {

    return new Promise(function(resolve) {

        if (!file) {
            resolve(null);
            return;
        }

        let reader = new FileReader();

        reader.onload = function() {

            resolve({
                name: file.name,
                data: reader.result
            });

        };

        reader.onerror = function() {
            resolve(null);
        };

        reader.readAsDataURL(file);

    });

}



// 6. ADD OR EDIT VACCINE


document.getElementById("vaccineForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        let editId = document.getElementById("editId").value;

        let name = document.getElementById("vaccineName").value.trim();

        let dose = document.getElementById("dose").value;

        let date = document.getElementById("vaccineDate").value;

        let next = document.getElementById("nextDate").value;

        let months = document.getElementById("months").value;

        let hospital = document.getElementById("hospital").value;

        let notes = document.getElementById("notes").value;

        let file = document.getElementById("document").files[0];


        // Check document size

        if (file && file.size > 500 * 1024) {

            alert("Please upload a file smaller than 500 KB.");

            return;
        }


        // Calculate next due date

        if (!next && months) {

            next = calculateDate(date, months);

        }


        // Find old record

        let oldRecord = vaccines.find(function(item) {

            return String(item.id) === editId;

        });


        let savedDocument = oldRecord ? oldRecord.document : null;


        if (file) {

            savedDocument = await readDocument(file);

            if (!savedDocument) {
                alert("Unable to read the selected document.");
                return;
            }

        }


        // Create vaccine object

        let vaccine = {

            id: editId ? Number(editId) : Date.now(),

            name: name,

            dose: dose,

            date: date,

            next: next,

            hospital: hospital,

            notes: notes,

            document: savedDocument

        };


        // Update existing record or add new record

        if (editId) {

            let position = vaccines.findIndex(function(item) {

                return String(item.id) === editId;

            });

            if (position === -1) {
                alert("Record not found.");
                return;
            }

            vaccines[position] = vaccine;

        } else {

            vaccines.push(vaccine);

        }


        if (!saveData()) {
            return;
        }

        resetForm();

        updateWebsite();

        alert("Vaccination record saved successfully!");

    }
);



// 7. DISPLAY VACCINE RECORDS

function displayRecords() {

    let list = document.getElementById("recordList");

    let search = document.getElementById("search").value.toLowerCase();

    list.innerHTML = "";

    let found = 0;


    vaccines.forEach(function(vaccine) {

        if (!vaccine.name.toLowerCase().includes(search)) {

            return;

        }

        found++;

        let days = daysLeft(vaccine.next);

        let status = "No due date";

        let statusClass = "";


        if (days !== null) {

            if (days < 0) {

                status = "Overdue";

                statusClass = "late";

            } else if (days <= 30) {

                status = "Due Soon";

                statusClass = "soon";

            } else {

                status = "Scheduled";

            }

        }


        let box = document.createElement("div");

        box.className = "record";


        box.innerHTML = `

            <h3>${safeText(vaccine.name)}</h3>

            <span class="status ${statusClass}">
                ${status}
            </span>

            <p><b>Dose:</b> ${safeText(vaccine.dose)}</p>

            <p><b>Received:</b> ${safeText(vaccine.date)}</p>

            <p><b>Next Due:</b> ${safeText(vaccine.next || "Not set")}</p>

            <p><b>Hospital:</b> ${safeText(vaccine.hospital)}</p>

            <p><b>Notes:</b> ${safeText(vaccine.notes)}</p>

            <button onclick="editVaccine(${vaccine.id})">
                Edit
            </button>

            <button class="danger"
                    onclick="deleteVaccine(${vaccine.id})">
                Delete
            </button>

            ${vaccine.document ? `

                <button onclick="downloadDocument(${vaccine.id})">
                    Download Document
                </button>

            ` : ""}

        `;


        list.appendChild(box);

    });


    if (found === 0) {

        list.innerHTML = "<p>No matching records found.</p>";

    }

}



// 8. EDIT VACCINE


function editVaccine(id) {

    let vaccine = vaccines.find(function(item) {

        return item.id === id;

    });


    if (!vaccine) {
        return;
    }


    document.getElementById("editId").value = vaccine.id;

    document.getElementById("vaccineName").value = vaccine.name;

    document.getElementById("dose").value = vaccine.dose;

    document.getElementById("vaccineDate").value = vaccine.date;

    document.getElementById("nextDate").value = vaccine.next;

    document.getElementById("hospital").value = vaccine.hospital;

    document.getElementById("notes").value = vaccine.notes;


    showPage("records");

    document.getElementById("vaccineForm").scrollIntoView();

}



// 9. DELETE VACCINE

function deleteVaccine(id) {

    if (!confirm("Are you sure you want to delete this record?")) {

        return;

    }


    vaccines = vaccines.filter(function(item) {

        return item.id !== id;

    });


    saveData();

    updateWebsite();

}



// 10. CLEAR FORM

function resetForm() {

    document.getElementById("vaccineForm").reset();

    document.getElementById("editId").value = "";

}


// 11. DOWNLOAD DOCUMENT

function downloadDocument(id) {

    let vaccine = vaccines.find(function(item) {

        return item.id === id;

    });


    if (!vaccine || !vaccine.document) {
        return;
    }


    let link = document.createElement("a");

    link.href = vaccine.document.data;

    link.download = vaccine.document.name;

    document.body.appendChild(link);

    link.click();

    link.remove();

}



// 12. UPDATE DASHBOARD

function updateDashboard() {

    let upcoming = 0;

    let overdue = 0;


    vaccines.forEach(function(vaccine) {

        let days = daysLeft(vaccine.next);

        if (days === null) {
            return;
        }

        if (days < 0) {

            overdue++;

        } else if (days <= 30) {

            upcoming++;

        }

    });


    document.getElementById("total").textContent = vaccines.length;

    document.getElementById("upcoming").textContent = upcoming;

    document.getElementById("overdue").textContent = overdue;

}



// 13. DISPLAY REMINDERS


function displayReminders() {

    let list = document.getElementById("reminderList");

    let home = document.getElementById("homeReminders");

    list.innerHTML = "";

    home.innerHTML = "";

    let count = 0;


    vaccines.forEach(function(vaccine) {

        let days = daysLeft(vaccine.next);


        if (days === null || days > 30) {

            return;

        }


        count++;

        let message = "";


        if (days < 0) {

            message = "Overdue by " + Math.abs(days) + " day(s)";

        } else if (days === 0) {

            message = "Due Today";

        } else {

            message = "Due in " + days + " day(s)";

        }


        let box = document.createElement("div");

        box.className = "record";


        box.innerHTML = `

            <h3>${safeText(vaccine.name)}</h3>

            <p>Due Date: ${safeText(vaccine.next)}</p>

            <p><b>${message}</b></p>

        `;


        list.appendChild(box);

        home.appendChild(box.cloneNode(true));

    });


    if (count === 0) {

        list.innerHTML = "<p>No upcoming or overdue reminders.</p>";

        home.innerHTML = "<p>You're all caught up!</p>";

    }

}



// 14. BROWSER NOTIFICATIONS


function enableAlerts() {

    if (!("Notification" in window)) {

        alert("Notifications are not supported in this browser.");

        return;

    }


    Notification.requestPermission().then(function(permission) {

        if (permission === "granted") {

            alert("Browser alerts enabled!");

            checkAlerts();

        } else {

            alert("Notification permission was not granted.");

        }

    });

}


function checkAlerts() {

    if (!("Notification" in window)) {
        return;
    }

    if (Notification.permission !== "granted") {
        return;
    }


    vaccines.forEach(function(vaccine) {

        let days = daysLeft(vaccine.next);

        if (days !== null && days <= 7) {

            new Notification("Vaccination Reminder", {

                body: vaccine.name + " needs your attention."

            });

        }

    });

}



// 15. VACCINATION HISTORY


function displayHistory() {

    let list = document.getElementById("historyList");

    list.innerHTML = "";


    let history = [...vaccines];


    history.sort(function(a, b) {

        return b.date.localeCompare(a.date);

    });


    history.forEach(function(vaccine) {

        let box = document.createElement("div");

        box.className = "record";


        box.innerHTML = `

            <h3>${safeText(vaccine.name)}</h3>

            <p>Dose: ${safeText(vaccine.dose)}</p>

            <p>Date: ${safeText(vaccine.date)}</p>

            <p>Hospital: ${safeText(vaccine.hospital)}</p>

        `;


        list.appendChild(box);

    });


    if (history.length === 0) {

        list.innerHTML = "<p>No vaccination history available.</p>";

    }

}



// 16. EXPORT HISTORY AS CSV


function exportCSV() {

    let csv = "Vaccine,Dose,Date,Next Due,Hospital,Notes\n";


    vaccines.forEach(function(vaccine) {

        let values = [

            vaccine.name,

            vaccine.dose,

            vaccine.date,

            vaccine.next,

            vaccine.hospital,

            vaccine.notes

        ];


        let row = values.map(function(value) {

            return '"' + String(value || "").replaceAll('"', '""') + '"';

        });


        csv += row.join(",") + "\n";

    });


    downloadFile("vaccination-history.csv", csv, "text/csv");

}



// 17. DOWNLOAD FILE


function downloadFile(filename, content, type) {

    let file = new Blob([content], {type: type});

    let url = URL.createObjectURL(file);

    let link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();


    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);

}


// 18. SAVE PERSONAL PROFILE


document.getElementById("profileForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();


        user = {

            name: document.getElementById("name").value,

            dob: document.getElementById("dob").value,

            email: document.getElementById("email").value

        };


        localStorage.setItem("user", JSON.stringify(user));


        alert("Profile saved successfully!");

    }
);


function loadProfile() {

    document.getElementById("name").value = user.name || "";

    document.getElementById("dob").value = user.dob || "";

    document.getElementById("email").value = user.email || "";

}



// 19. DOWNLOAD COMPLETE BACKUP


function downloadBackup() {

    let backup = {

        vaccines: vaccines,

        user: user

    };


    let content = JSON.stringify(backup, null, 2);


    downloadFile(

        "immunote-backup.json",

        content,

        "application/json"

    );

}



// 20. RESTORE BACKUP


function restoreBackup() {

    let file = document.getElementById("backupFile").files[0];


    if (!file) {

        alert("Please select a backup file.");

        return;

    }


    let reader = new FileReader();


    reader.onload = function() {

        try {

            let backup = JSON.parse(reader.result);


            if (!Array.isArray(backup.vaccines)) {

                throw new Error("Invalid backup");

            }


            let valid = backup.vaccines.every(function(item) {

                return typeof item.name === "string" &&
                       typeof item.date === "string" &&
                       Number.isFinite(Number(item.id)) &&
                       typeof item.dose !== "object";

            });


            if (!valid) {

                throw new Error("Invalid records");

            }


            if (!confirm("Replace your existing saved records?")) {

                return;

            }


            vaccines = backup.vaccines.map(function(item) {

                return {

                    id: Number(item.id),

                    name: String(item.name).slice(0, 100),

                    dose: String(item.dose || "1"),

                    date: String(item.date),

                    next: String(item.next || ""),

                    hospital: String(item.hospital || ""),

                    notes: String(item.notes || ""),

                    document: item.document &&
                        typeof item.document.data === "string" &&
                        typeof item.document.name === "string"
                        ? item.document : null

                };

            });


            let restoredUser = backup.user || {};


            user = {

                name: String(restoredUser.name || ""),

                dob: String(restoredUser.dob || ""),

                email: String(restoredUser.email || "")

            };


            if (!saveData()) {
                return;
            }

            localStorage.setItem("user", JSON.stringify(user));


            updateWebsite();

            loadProfile();


            alert("Backup restored successfully!");

        } catch (error) {

            alert("Invalid backup file.");

        }

    };


    reader.readAsText(file);

}



// 21. SIMPLE PIN LOCK


function savePin() {

    let pin = document.getElementById("newPin").value;


    if (!/^[0-9]{4}$/.test(pin)) {

        alert("Please enter exactly 4 digits.");

        return;

    }


    localStorage.setItem("demoPin", pin);

    document.getElementById("newPin").value = "";


    alert("Demo PIN saved!");

}


function lockWebsite() {

    if (!localStorage.getItem("demoPin")) {

        alert("Please set a PIN first.");

        return;

    }


    sessionStorage.removeItem("unlocked");

    document.getElementById("lockScreen").style.display = "flex";

}


function unlockWebsite() {

    let entered = document.getElementById("unlockPin").value;

    let saved = localStorage.getItem("demoPin");


    if (entered === saved && saved) {

        document.getElementById("lockScreen").style.display = "none";

        sessionStorage.setItem("unlocked", "yes");

        document.getElementById("unlockPin").value = "";

    } else {

        alert("Incorrect PIN!");

    }

}


function removePin() {

    if (confirm("Remove the demo PIN?")) {

        localStorage.removeItem("demoPin");

        sessionStorage.removeItem("unlocked");

        document.getElementById("lockScreen").style.display = "none";

        alert("PIN removed.");

    }

}


function updateWebsite() {

    updateDashboard();

    displayRecords();

    displayReminders();

    displayHistory();

}




loadProfile();



updateWebsite();


showPage("home");



if (localStorage.getItem("demoPin") &&
    sessionStorage.getItem("unlocked") !== "yes") {

    document.getElementById("lockScreen").style.display = "flex";

}
