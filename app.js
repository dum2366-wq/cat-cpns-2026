const STORAGE_QUESTIONS = 'cat_cpns_2026_questions';
const STORAGE_HISTORY = 'cat_cpns_2026_history';

const SAMPLE_QUESTIONS = [
  {
    category: 'TWK',
    no: 1,
    question: 'Seorang ASN menemukan rekan kerjanya menerima bingkisan dari vendor proyek setelah proses lelang selesai. Sikap yang paling mencerminkan nilai integritas adalah...',
    options: {
      A: 'Membiarkannya karena proyek sudah selesai dan tidak merugikan negara',
      B: 'Mengingatkan rekan tersebut secara baik dan melaporkan sesuai mekanisme gratifikasi',
      C: 'Meminta bagian agar tidak menimbulkan kecemburuan di kantor',
      D: 'Menyebarkan informasi tersebut di grup percakapan kantor',
      E: 'Menunggu pimpinan menegur jika suatu saat ketahuan'
    },
    answer: 'B',
    tkpWeights: null,
    explanation: 'Integritas menuntut ASN menolak gratifikasi yang berhubungan dengan jabatan dan melaporkannya melalui mekanisme resmi.'
  },
  {
    category: 'TIU',
    no: 2,
    question: 'Semua peserta SKD yang lolos passing grade berhak mengikuti pemeringkatan SKB. Sebagian peserta dari instansi X lolos passing grade. Simpulan yang tepat adalah...',
    options: {
      A: 'Semua peserta dari instansi X berhak mengikuti pemeringkatan SKB',
      B: 'Sebagian peserta dari instansi X berhak mengikuti pemeringkatan SKB',
      C: 'Tidak ada peserta dari instansi X yang mengikuti SKB',
      D: 'Semua peserta SKD berasal dari instansi X',
      E: 'Sebagian peserta yang tidak lolos passing grade tetap ikut SKB'
    },
    answer: 'B',
    tkpWeights: null,
    explanation: 'Karena hanya sebagian peserta instansi X yang lolos passing grade, maka hanya sebagian tersebut yang berhak mengikuti pemeringkatan SKB.'
  },
  {
    category: 'TIU',
    no: 3,
    question: 'Diketahui deret angka: 3, 6, 12, 24, 48, ... Angka selanjutnya adalah...',
    options: { A: '72', B: '84', C: '96', D: '108', E: '120' },
    answer: 'C',
    tkpWeights: null,
    explanation: 'Pola deret dikalikan 2 pada setiap suku berikutnya: 48 × 2 = 96.'
  },
  {
    category: 'TKP',
    no: 4,
    question: 'Sistem layanan publik di kantor Anda tiba-tiba mengalami gangguan saat antrean warga sedang ramai. Apa yang Anda lakukan?',
    options: {
      A: 'Meminta warga pulang dan datang lagi besok tanpa penjelasan',
      B: 'Menunggu tim IT datang sambil bermain ponsel',
      C: 'Segera melapor ke tim IT, menenangkan warga, dan mencatat data antrean secara manual agar tetap terlayani',
      D: 'Menyalahkan pihak IT di depan warga agar warga tidak marah kepada Anda',
      E: 'Menutup loket pelayanan sampai sistem kembali normal'
    },
    answer: 'C',
    tkpWeights: { A: 1, B: 2, C: 5, D: 1, E: 3 },
    explanation: 'Aspek Pelayanan Publik menuntut ASN tetap proaktif, komunikatif, dan mencari solusi alternatif agar masyarakat tetap terlayani.'
  },
  {
    category: 'TKP',
    no: 5,
    question: 'Kantor Anda menerapkan aplikasi pelaporan kinerja baru yang belum dikuasai oleh beberapa rekan senior. Sikap Anda adalah...',
    options: {
      A: 'Fokus mengerjakan tugas sendiri saja',
      B: 'Mempelajari aplikasi tersebut lalu membantu rekan senior yang kesulitan',
      C: 'Mengeluh karena aplikasi baru merepotkan',
      D: 'Meminta rekan senior belajar sendiri dari internet',
      E: 'Tetap memakai cara lama meskipun sudah dilarang'
    },
    answer: 'B',
    tkpWeights: { A: 3, B: 5, C: 1, D: 2, E: 1 },
    explanation: 'Aspek TIK dan Jejaring Kerja menilai keterbukaan terhadap teknologi baru sekaligus kesediaan berkolaborasi membantu tim.'
  }
];

let questions = [];
let currentMode = 'cat'; // 'cat' | 'practice'
let currentIndex = 0;
let userAnswers = {};
let doubtFlags = {};
let timerInterval = null;
let secondsLeft = 100 * 60;

// Register Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Init
async function init() {
  const saved = localStorage.getItem(STORAGE_QUESTIONS);
  if (saved) {
    questions = JSON.parse(saved);
  } else {
    try {
      const res = await fetch('./tryout_110.json');
      if (res.ok) {
        questions = await res.json();
        localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(questions));
      } else {
        questions = [...SAMPLE_QUESTIONS];
      }
    } catch {
      questions = [...SAMPLE_QUESTIONS];
    }
  }
  renderHome();
}

function renderHome() {
  document.getElementById('totalQuestionsCount').textContent = questions.length;
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  questions.forEach((q) => {
    if (counts[q.category] !== undefined) counts[q.category]++;
  });
  document.getElementById('catBreakdown').textContent =
    `TWK: ${counts.TWK}, TIU: ${counts.TIU}, TKP: ${counts.TKP}`;

  const history = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
  const historyEl = document.getElementById('historyList');
  if (!history.length) {
    historyEl.innerHTML = 'Belum ada riwayat ujian.';
  } else {
    historyEl.innerHTML = history.slice(0, 5).map((h) => `
      <div class="stat-row">
        <span>${h.date} (${h.mode.toUpperCase()})</span>
        <strong>Total: ${h.total}</strong>
      </div>
    `).join('');
  }
}

// PDF & Text Import
document.getElementById('pdfInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('importStatus');
  statusEl.textContent = 'Membaca file...';

  if (file.name.endsWith('.txt')) {
    const text = await file.text();
    document.getElementById('rawTextInput').value = text;
    statusEl.textContent = 'File teks siap di-import. Klik "Import & Simpan".';
    return;
  }

  try {
    if (typeof pdfjsLib === 'undefined') {
      statusEl.textContent = 'pdf.js belum termuat (butuh internet pertama kali). Gunakan paste teks.';
      return;
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map((item) => item.str).join(' ') + '\n';
    }
    document.getElementById('rawTextInput').value = fullText;
    statusEl.textContent = `PDF terbaca (${pdf.numPages} halaman). Klik "Import & Simpan".`;
  } catch (err) {
    statusEl.textContent = 'Gagal membaca PDF: ' + err.message;
  }
});

function parseQuestions(raw) {
  // Clean markdown bold/italic markers
  const cleaned = raw.replace(/\*\*/g, '').replace(/\r/g, '');

  // Split by --- or ___ if present, otherwise split before [KATEGORI: or No:
  let blocks = cleaned.split(/\s*-{3,}\s*|\s*_{3,}\s*/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length <= 1) {
    blocks = cleaned.split(/(?=\[?KATEGORI\s*:)/i).map((b) => b.trim()).filter(Boolean);
  }

  const parsed = [];

  for (const block of blocks) {
    const catMatch = block.match(/\[?KATEGORI\s*:\s*(TWK|TIU|TKP)\]?/i);
    const noMatch = block.match(/No\s*[:.]\s*(\d+)/i);
    const soalMatch = block.match(/Soal\s*:\s*([\s\S]*?)(?=\s+A[\.\)])/i);
    const optA = block.match(/\s+A[\.\)]\s*([\s\S]*?)(?=\s+B[\.\)])/);
    const optB = block.match(/\s+B[\.\)]\s*([\s\S]*?)(?=\s+C[\.\)])/);
    const optC = block.match(/\s+C[\.\)]\s*([\s\S]*?)(?=\s+D[\.\)])/);
    const optD = block.match(/\s+D[\.\)]\s*([\s\S]*?)(?=\s+E[\.\)])/);
    const optE = block.match(/\s+E[\.\)]\s*([\s\S]*?)(?=\s+(?:Kunci(?:\s+Jawaban)?|Jawaban)\s*:)/i);
    const kunciMatch = block.match(/(?:Kunci(?:\s+Jawaban)?|Jawaban)\s*:\s*([^\n]+?)(?=\s+(?:Alasan|Pembahasan)\s*:|$)/i);
    const alasanMatch = block.match(/(?:Alasan|Pembahasan)\s*:\s*([\s\S]*)$/i);

    if (!soalMatch || !optA || !optB || !optC || !optD || !optE || !kunciMatch) continue;

    const category = catMatch ? catMatch[1].toUpperCase() : 'TWK';
    const kunciRaw = kunciMatch[1].trim();
    let answer = kunciRaw.charAt(0).toUpperCase();
    let tkpWeights = null;

    if (category === 'TKP' && kunciRaw.includes('=')) {
      tkpWeights = {};
      let bestScore = -1;
      for (const pair of kunciRaw.split(',')) {
        const [k, v] = pair.trim().split('=');
        if (k && v) {
          const letter = k.trim().toUpperCase();
          const score = parseInt(v.trim(), 10) || 1;
          tkpWeights[letter] = score;
          if (score > bestScore) {
            bestScore = score;
            answer = letter;
          }
        }
      }
    }

    parsed.push({
      category,
      no: noMatch ? parseInt(noMatch[1], 10) : parsed.length + 1,
      question: soalMatch[1].trim(),
      options: {
        A: optA[1].trim(),
        B: optB[1].trim(),
        C: optC[1].trim(),
        D: optD[1].trim(),
        E: optE[1].trim()
      },
      answer,
      tkpWeights,
      explanation: alasanMatch ? alasanMatch[1].trim() : '-'
    });
  }
  return parsed;
}

function importFromText() {
  const raw = document.getElementById('rawTextInput').value.trim();
  const statusEl = document.getElementById('importStatus');
  if (!raw) {
    statusEl.textContent = 'Teks masih kosong.';
    return;
  }
  const parsed = parseQuestions(raw);
  if (!parsed.length) {
    statusEl.textContent = 'Format soal tidak dikenali. Pastikan sesuai template.';
    return;
  }
  questions = parsed;
  localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(questions));
  statusEl.textContent = `Berhasil mengimport ${parsed.length} soal!`;
  renderHome();
}

function resetToSample() {
  questions = [...SAMPLE_QUESTIONS];
  localStorage.setItem(STORAGE_QUESTIONS, JSON.stringify(questions));
  document.getElementById('importStatus').textContent = 'Dikembalikan ke 5 soal contoh.';
  renderHome();
}

// Exam Flow
function startExam(mode) {
  if (!questions.length) return alert('Belum ada soal.');
  currentMode = mode;
  currentIndex = 0;
  userAnswers = {};
  doubtFlags = {};

  document.getElementById('homeView').classList.add('hidden');
  document.getElementById('resultView').classList.add('hidden');
  document.getElementById('examView').classList.remove('hidden');

  const timerEl = document.getElementById('timerDisplay');
  const doubtBtn = document.getElementById('doubtBtn');
  if (mode === 'cat') {
    secondsLeft = 100 * 60;
    timerEl.classList.remove('hidden');
    doubtBtn.classList.remove('hidden');
    updateTimerDisplay();
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      secondsLeft--;
      updateTimerDisplay();
      if (secondsLeft <= 0) {
        clearInterval(timerInterval);
        finishExam();
      }
    }, 1000);
  } else {
    timerEl.classList.add('hidden');
    doubtBtn.classList.add('hidden');
  }

  renderQuestion();
}

function updateTimerDisplay() {
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${m}:${s}`;
}

function renderQuestion() {
  const q = questions[currentIndex];
  document.getElementById('qCategoryBadge').textContent = q.category;
  document.getElementById('qProgressText').textContent = `Soal ${currentIndex + 1} / ${questions.length}`;
  document.getElementById('qText').textContent = q.question;

  const optsEl = document.getElementById('optionsContainer');
  const selected = userAnswers[currentIndex];
  optsEl.innerHTML = ['A', 'B', 'C', 'D', 'E'].map((letter) => {
    let cls = 'option-btn';
    if (selected === letter) cls += ' selected';
    if (currentMode === 'practice' && selected) {
      if (letter === q.answer) cls += ' correct';
      else if (letter === selected) cls += ' wrong';
    }
    return `
      <button class="${cls}" onclick="selectOption('${letter}')">
        <strong>${letter}.</strong>
        <span>${q.options[letter]}</span>
      </button>
    `;
  }).join('');

  const fbEl = document.getElementById('practiceFeedback');
  if (currentMode === 'practice' && selected) {
    fbEl.classList.remove('hidden');
    const info = q.category === 'TKP' && q.tkpWeights
      ? `Poin pilihan Anda: ${q.tkpWeights[selected] || 1} | Poin tertinggi: ${q.answer} (5)`
      : `Kunci Jawaban: ${q.answer}`;
    fbEl.innerHTML = `<strong>${info}</strong><br>${q.explanation}`;
  } else {
    fbEl.classList.add('hidden');
  }

  renderNavGrid();
}

function selectOption(letter) {
  userAnswers[currentIndex] = letter;
  renderQuestion();
}

function toggleDoubt() {
  doubtFlags[currentIndex] = !doubtFlags[currentIndex];
  renderNavGrid();
}

function prevQuestion() {
  if (currentIndex > 0) {
    currentIndex--;
    renderQuestion();
  }
}

function nextQuestion() {
  if (currentIndex < questions.length - 1) {
    currentIndex++;
    renderQuestion();
  }
}

function jumpTo(idx) {
  currentIndex = idx;
  renderQuestion();
}

function renderNavGrid() {
  const grid = document.getElementById('navGrid');
  grid.innerHTML = questions.map((_, idx) => {
    let cls = 'nav-num';
    if (doubtFlags[idx]) cls += ' doubt';
    else if (userAnswers[idx]) cls += ' answered';
    if (idx === currentIndex) cls += ' current';
    return `<button class="${cls}" onclick="jumpTo(${idx})">${idx + 1}</button>`;
  }).join('');
}

function finishExam() {
  clearInterval(timerInterval);
  document.getElementById('timerDisplay').classList.add('hidden');
  document.getElementById('examView').classList.add('hidden');
  document.getElementById('resultView').classList.remove('hidden');

  const scores = { TWK: 0, TIU: 0, TKP: 0 };
  questions.forEach((q, idx) => {
    const ans = userAnswers[idx];
    if (!ans) return;
    if (q.category === 'TKP') {
      scores.TKP += q.tkpWeights ? (q.tkpWeights[ans] || 1) : (ans === q.answer ? 5 : 1);
    } else if (ans === q.answer) {
      scores[q.category] += 5;
    }
  });

  const total = scores.TWK + scores.TIU + scores.TKP;
  const passTWK = scores.TWK >= 65;
  const passTIU = scores.TIU >= 80;
  const passTKP = scores.TKP >= 166;

  document.getElementById('resultSummary').innerHTML = `
    <div class="stat-row"><span>TWK (Ambang: 65)</span><span class="${passTWK ? 'pass' : 'fail'}">${scores.TWK}</span></div>
    <div class="stat-row"><span>TIU (Ambang: 80)</span><span class="${passTIU ? 'pass' : 'fail'}">${scores.TIU}</span></div>
    <div class="stat-row"><span>TKP (Ambang: 166)</span><span class="${passTKP ? 'pass' : 'fail'}">${scores.TKP}</span></div>
    <div class="stat-row"><strong>Total Skor SKD</strong><strong>${total}</strong></div>
  `;

  const history = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
  history.unshift({
    date: new Date().toLocaleDateString('id-ID'),
    mode: currentMode,
    total
  });
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history.slice(0, 20)));

  document.getElementById('reviewContainer').innerHTML = questions.map((q, idx) => {
    const ans = userAnswers[idx] || '-';
    return `
      <div class="explanation-box">
        <strong>No. ${idx + 1} (${q.category})</strong> — Jawaban Anda: <strong>${ans}</strong> | Kunci: <strong>${q.answer}</strong>
        <p class="mt-2">${q.question}</p>
        <p class="muted mt-2">Pembahasan: ${q.explanation}</p>
      </div>
    `;
  }).join('');
}

function goHome() {
  document.getElementById('resultView').classList.add('hidden');
  document.getElementById('homeView').classList.remove('hidden');
  renderHome();
}

init();
