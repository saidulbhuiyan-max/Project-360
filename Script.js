// ===== FIREBASE SETUP =====
// ⬇️ এই config টা আপনার Firebase project থেকে বসাতে হবে (নিচের instructions দেখুন)
const firebaseConfig = {
  apiKey: "AIzaSyD6o-x1jbn0TyGc29NeIf_pqVIBYx0rR7g",
  authDomain: "vote-casting-project.firebaseapp.com",
  databaseURL: "https://vote-casting-project-default-rtdb.firebaseio.com",
  projectId: "vote-casting-project",
  storageBucket: "vote-casting-project.firebasestorage.app",
  messagingSenderId: "520885344110",
  appId: "1:520885344110:web:eb1ef1c1c78cf3dff9137f"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const votesRef = db.ref('votes');

// ===== 32 STUDENTS WITH REAL DATA =====
const STUDENTS = [
    { id: '251802', password: 'pass959', name: 'MD. SABBIN AHMED SANDO'},
    { id: '251803', password: 'pass170', name: 'SABRINA YASMIN' },
    { id: '251804', password: 'pass328', name: 'KH. SABBIR AHAMMED' },
    { id: '251806', password: 'pass505', name: 'LABANNO ROY' },
    { id: '251808', password: 'pass111', name: 'SABRINA YASMIN BORNA'},
    { id: '251809', password: 'pass999', name: 'MD. JAHID HASAN'},
    { id: '251810', password: 'pass325', name: 'MD. TAHMID SAYEM'},
    { id: '251811', password: 'pass436', name: 'MD. MOSTAKIM BILLAH MOON'},
    { id: '251813', password: 'pass547', name: 'SANAULLAH KAISHER JONY'},
    { id: '251814', password: 'pass658', name: 'SUMIYA ISLAM'},
    { id: '251815', password: 'pass069', name: 'PRANTA PAUL'},
    { id: '251816', password: 'pass780', name: 'SHAHARIA HASSAN AKASH'},
    { id: '251817', password: 'pass322', name: 'ARONNO KUMAR TARAFDER'},
    { id: '251819', password: 'pass599', name: 'ROCON UDDIN MAHMUD'},
    { id: '251820', password: 'pass989', name: 'MUBTASIM FUAD SAMIN'},
    { id: '251821', password: 'pass202', name: 'SOYAIB AHAMMEFD'},
    { id: '251822', password: 'pass317', name: 'SAKIM AHSAN'},
    { id: '251824', password: 'pass369', name: 'SHAIDUL BHUYAN'},
    { id: '251825', password: 'pass000', name: 'MD. ASHRAFUL ISLAM RAFI'},
    { id: '251826', password: 'pass490', name: 'MOTASADDIK AHAMMED'},
    { id: '251827', password: 'pass539', name: 'MD. MOSHIUR RAHMAN'},
    { id: '251828', password: 'pass686', name: 'SUPTO GHOSH'},
    { id: '251829', password: 'pass792', name: 'ALVEE HASAN'},
    { id: '251830', password: 'pass801', name: 'HOBAYSHA HAFIZ SAJUTY'},
    { id: '251831', password: 'pass912', name: 'MD. RATHUL HOSSEN'},
    { id: '251832', password: 'pass780', name: 'MD. HAFIZUR RAHMAN ZAHID'},
    { id: '251834', password: 'pass892', name: 'SAMIA FERDOUS MOHUA'},
    { id: '251835', password: 'pass275', name: 'TITU ROY'},
    { id: '251837', password: 'pass386', name: 'MD. IMAM MEHEDI'},
    { id: '251838', password: 'pass497', name: 'TIRTHA RAY'},
    { id: '251839', password: 'pass508', name: 'PIOUS DEWAN'},
    { id: '241822', password: 'pass670', name: 'DIGANTA DAS TONOY'}
];

const CANDIDATES = STUDENTS.map(s => ({
    id: s.id,
    name: s.name,
    bg: s.bg,
    home: s.home
}));

// ===== STATE =====
let currentUser = null;
let selectedCR = null;
let selectedACR = null;
let currentVotesData = null; // local cache of latest data from Firebase

// ===== SECURE INITIALIZATION =====
function initializeSystem() {
    votesRef.once('value', (snapshot) => {
        if (!snapshot.exists()) {
            const initialVotes = {
                cr: {},
                acr: {},
                votedStudents: [], // will store as object map for Firebase safety
                voterHistory: {}
            };
            CANDIDATES.forEach(c => {
                initialVotes.cr[c.id] = 0;
                initialVotes.acr[c.id] = 0;
            });
            votesRef.set(initialVotes);
            console.log('✅ System initialized with 32 students (Firebase)');
        }
        console.log('🔒 Double-vote protection: ENABLED');
    });

    // Keep a live local cache updated whenever Firebase data changes
    votesRef.on('value', (snapshot) => {
        currentVotesData = snapshot.val() || { cr: {}, acr: {}, votedStudents: [], voterHistory: {} };
    });
}

// Helper: votedStudents may come back as array or object from Firebase — normalize to array
function getVotedList() {
    if (!currentVotesData || !currentVotesData.votedStudents) return [];
    return Array.isArray(currentVotesData.votedStudents)
        ? currentVotesData.votedStudents
        : Object.values(currentVotesData.votedStudents);
}

// ===== LOGIN =====
function login() {
    const id = document.getElementById('studentId').value.trim();
    const password = document.getElementById('password').value.trim();
    const messageDiv = document.getElementById('loginMessage');

    if (!id || !password) {
        messageDiv.className = 'message error';
        messageDiv.textContent = '❌ Please enter both ID and Password';
        return;
    }

    const student = STUDENTS.find(s => s.id === id);
    if (!student) {
        messageDiv.className = 'message error';
        messageDiv.textContent = '❌ Invalid Student ID';
        return;
    }

    if (student.password !== password) {
        messageDiv.className = 'message error';
        messageDiv.textContent = '❌ Incorrect Password';
        return;
    }

    // Check if already voted (reads fresh from Firebase to avoid race conditions)
    votesRef.once('value', (snapshot) => {
        const votesData = snapshot.val() || { votedStudents: [] };
        const votedList = Array.isArray(votesData.votedStudents)
            ? votesData.votedStudents
            : Object.values(votesData.votedStudents || {});

        if (votedList.includes(id)) {
            messageDiv.className = 'message error';
            messageDiv.textContent = `❌ SECURITY: ${student.name} has already voted! One vote per student.`;
            console.warn(`🔒 ${student.name} (${id}) attempted to vote again`);
            return;
        }

        // Login success
        currentUser = student;
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('votingSection').style.display = 'block';
        document.getElementById('welcomeFutureChemist').innerHTML = `
            👋 Welcome, <strong>${student.name}</strong> (ID: ${student.id})
            <span class="security-badge">🔒 Secure Session</span>
        `;
        messageDiv.textContent = '';
        messageDiv.className = 'message';

        loadCandidates('cr');
        loadCandidates('acr');
        console.log(`✅ ${student.name} logged in at ${new Date().toLocaleString()}`);
    });
}

// ===== LOAD CANDIDATES (Show Names Only) =====
function loadCandidates(position) {
    const container = document.getElementById(`${position}Candidates`);
    const currentUserId = currentUser ? currentUser.id : null;

    container.innerHTML = CANDIDATES.map(c => {
        const isSelf = c.id === currentUserId;
        const student = STUDENTS.find(s => s.id === c.id);
        return `
            <div class="candidate-card" onclick="selectCandidate('${position}', '${c.id}')" id="${position}_${c.id}">
                <div class="name">${student.name} ${isSelf ? '🙋' : ''}</div>
                <div class="details">ID: ${c.id} | ${student.home}</div>
                ${isSelf ? '<div class="self-badge">YOU</div>' : ''}
            </div>
        `;
    }).join('');
}

// ===== SELECT CANDIDATE =====
function selectCandidate(position, candidateId) {
    document.querySelectorAll(`#${position}Candidates .candidate-card`).forEach(card => {
        card.classList.remove('selected');
    });

    const selectedCard = document.getElementById(`${position}_${candidateId}`);
    if (selectedCard) {
        selectedCard.classList.add('selected');
    }

    if (position === 'cr') {
        selectedCR = candidateId;
    } else {
        selectedACR = candidateId;
    }

    if (selectedCR && selectedACR && selectedCR === selectedACR) {
        document.getElementById('voteMessage').className = 'message error';
        document.getElementById('voteMessage').textContent = '⚠️ CR and ACR cannot be the same person!';
    } else {
        document.getElementById('voteMessage').textContent = '';
        document.getElementById('voteMessage').className = 'message';
    }
}

// ===== SUBMIT VOTE =====
function submitVote() {
    if (!currentUser) return;

    const messageDiv = document.getElementById('voteMessage');

    if (!selectedCR || !selectedACR) {
        messageDiv.className = 'message error';
        messageDiv.textContent = '❌ Please select both CR and ACR candidates';
        return;
    }

    if (selectedCR === selectedACR) {
        messageDiv.className = 'message error';
        messageDiv.textContent = '❌ CR and ACR cannot be the same person!';
        return;
    }

    // Use a Firebase transaction so two simultaneous votes can never both slip through
    votesRef.transaction((votesData) => {
        if (!votesData) {
            votesData = { cr: {}, acr: {}, votedStudents: [], voterHistory: {} };
        }
        const votedList = Array.isArray(votesData.votedStudents)
            ? votesData.votedStudents
            : Object.values(votesData.votedStudents || {});

        if (votedList.includes(currentUser.id)) {
            // Abort transaction — already voted (return same data unchanged)
            return votesData;
        }

        const crCandidate = STUDENTS.find(s => s.id === selectedCR);
        const acrCandidate = STUDENTS.find(s => s.id === selectedACR);

        votesData.cr = votesData.cr || {};
        votesData.acr = votesData.acr || {};
        votesData.cr[selectedCR] = (votesData.cr[selectedCR] || 0) + 1;
        votesData.acr[selectedACR] = (votesData.acr[selectedACR] || 0) + 1;

        votedList.push(currentUser.id);
        votesData.votedStudents = votedList;

        votesData.voterHistory = votesData.voterHistory || {};
        votesData.voterHistory[currentUser.id] = {
            voterName: currentUser.name,
            votedForCR: crCandidate.name,
            votedForACR: acrCandidate.name,
            timestamp: new Date().toISOString()
        };

        return votesData;
    }, (error, committed, snapshot) => {
        if (error) {
            messageDiv.className = 'message error';
            messageDiv.textContent = '❌ Error saving vote. Please try again.';
            console.error(error);
            return;
        }

        const finalData = snapshot.val();
        const votedList = Array.isArray(finalData.votedStudents)
            ? finalData.votedStudents
            : Object.values(finalData.votedStudents || {});

        if (!votedList.includes(currentUser.id) || !finalData.voterHistory[currentUser.id]) {
            messageDiv.className = 'message error';
            messageDiv.textContent = '❌ SECURITY: You have already voted!';
            return;
        }

        const crCandidate = STUDENTS.find(s => s.id === selectedCR);
        const acrCandidate = STUDENTS.find(s => s.id === selectedACR);

        let successMsg = `✅ VOTE RECORDED!<br>`;
        successMsg += `📌 CR: <strong>${crCandidate.name}</strong><br>`;
        successMsg += `📌 ACR: <strong>${acrCandidate.name}</strong>`;
        messageDiv.className = 'message success';
        messageDiv.innerHTML = successMsg;

        console.log(`✅ ${currentUser.name} voted for CR: ${crCandidate.name}, ACR: ${acrCandidate.name}`);

        document.querySelectorAll('.candidate-card').forEach(card => {
            card.style.pointerEvents = 'none';
            card.style.opacity = '0.6';
            card.classList.add('disabled');
        });
        document.getElementById('submitBtn').disabled = true;
    });
}

// ===== LOGOUT =====
function logout() {
    if (currentUser) {
        console.log(`👋 ${currentUser.name} logged out`);
    }
    currentUser = null;
    selectedCR = null;
    selectedACR = null;
    document.getElementById('loginSection').style.display = 'block';
    document.getElementById('votingSection').style.display = 'none';
    document.getElementById('studentId').value = '';
    document.getElementById('password').value = '';
    document.getElementById('loginMessage').textContent = '';
    document.getElementById('loginMessage').className = 'message';
    document.getElementById('voteMessage').textContent = '';
    document.getElementById('voteMessage').className = 'message';
    document.getElementById('submitBtn').disabled = false;
}

// ===== SHOW RESULTS =====

// Onno jaygay ADMIN_PASSWORD age theke thakle nicher line ta muche din
const ADMIN_PASSWORD = "apnar-password";

// Button eta call korbe (lock)
function showResults() {
    const pass = prompt("🔒 Admin password din:");
    if (pass === null) return;

    if (pass !== ADMIN_PASSWORD) {
        alert("❌ Wrong password!");
        return;
    }
    renderResults();
}

// Result dekhanor asol kaj
function renderResults() {
    votesRef.once('value', (snapshot) => {
        const votesData = snapshot.val() || { cr: {}, acr: {}, votedStudents: [] };
        const resultsDiv = document.getElementById('results');

        let crWinner = null, crMaxVotes = -1;
        let acrWinner = null, acrMaxVotes = -1;

        CANDIDATES.forEach(c => {
            const crVotes = (votesData.cr && votesData.cr[c.id]) || 0;
            const acrVotes = (votesData.acr && votesData.acr[c.id]) || 0;
            if (crVotes > crMaxVotes) {
                crMaxVotes = crVotes;
                crWinner = c;
            }
            if (acrVotes > acrMaxVotes) {
                acrMaxVotes = acrVotes;
                acrWinner = c;
            }
        });

        const votedList = Array.isArray(votesData.votedStudents)
            ? votesData.votedStudents
            : Object.values(votesData.votedStudents || {});
        const totalVotes = votedList.length;
        const remainingVoters = 32 - totalVotes;

        let html = `<h4>📊 Election Results</h4>`;
        html += `<div class="result-item" style="background:#e8f0fe;border-left-color:#667eea;">
            <strong>📌 Voter Turnout:</strong> ${totalVotes}/32 (${Math.round(totalVotes/32*100)}%)
            ${remainingVoters > 0 ? `- ${remainingVoters} haven't voted` : ' 🎉 ALL VOTED!'}
        </div>`;

        if (totalVotes > 0 && crWinner && acrWinner) {
            const crStudent = STUDENTS.find(s => s.id === crWinner.id);
            const acrStudent = STUDENTS.find(s => s.id === acrWinner.id);
            html += `<div class="result-item winner">🏆 <strong>CR Winner:</strong> ${crStudent.name} (ID: ${crWinner.id}) - ${crMaxVotes} votes</div>`;
            html += `<div class="result-item winner">🏆 <strong>ACR Winner:</strong> ${acrStudent.name} (ID: ${acrWinner.id}) - ${acrMaxVotes} votes</div>`;
        }

        html += `<h4 style="margin-top:20px;">📋 Full Vote Breakdown</h4>`;
        CANDIDATES.forEach(c => {
            const crVotes = (votesData.cr && votesData.cr[c.id]) || 0;
            const acrVotes = (votesData.acr && votesData.acr[c.id]) || 0;
            if (crVotes > 0 || acrVotes > 0) {
                const student = STUDENTS.find(s => s.id === c.id);
                html += `<div class="result-item">${student.name} → CR: ${crVotes} | ACR: ${acrVotes}</div>`;
            }
        });

        resultsDiv.innerHTML = html;
    });
}
// ===== EXPORT DATA =====
function exportData() {
    const adminPass = prompt('🔐 Enter admin password to export data:');
    if (adminPass !== 'Bhuiyan@322') {
        alert('❌ Wrong admin password! Export cancelled.');
        return;
    }
    votesRef.once('value', (snapshot) => {
        const votesData = snapshot.val();
        const dataStr = JSON.stringify(votesData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `voting_data_${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        alert('📥 Data exported successfully!');
    });
}

// ===== RESET SYSTEM =====
function resetSystem() {
    const adminPass = prompt('🔐 Enter admin password to reset:');
    if (adminPass !== 'Bhuiyan@322') {
        alert('❌ Wrong admin password! Reset cancelled.');
        return;
    }
    if (confirm('⚠️ ARE YOU SURE? This will delete ALL votes permanently!')) {
        if (confirm('🔒 FINAL WARNING: All voting data will be deleted. Continue?')) {
            votesRef.remove(() => {
                initializeSystem();
                document.getElementById('results').innerHTML = '<p style="color:green;">✅ System has been reset</p>';
                logout();
                alert('🔄 System reset successfully!');
            });
        }
    }
}

// ===== KEYBOARD SUPPORT =====
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        if (document.getElementById('loginSection').style.display !== 'none') {
            login();
        }
    }
});

// Start listening for live data as soon as the script loads
initializeSystem();
