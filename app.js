// =========================================================================
    // 4. APPLICATION STATE & UI VIEW STATE
    // =========================================================================
    let APP_STATE = createDemoData();

    const UI = {
      currentPage: 'home',
      darkMode: false,
      calMode: 'year', // 'day' | 'week' | 'month' | 'year'
      calYear: new Date().getFullYear(),
      calMonth: new Date().getMonth(),
      calSelectedDate: todayISO(),
      calFilterSubject: 'all',
      calFilterType: 'all',
      calFilterSemester: 'all',
      libSearch: '',
      libFilterType: 'Tất cả',
      libFilterSubject: 'all',
      libViewMode: 'grid', // 'grid' | 'list'
      libPage: 1,
      libPerPage: 40,
      notesSelectedSubject: 'all',
      notesSelectedTopic: 'all',
      notesActiveNoteId: null,
      notesEditorMode: false,
      reviewIndex: 0,
      reviewRevealed: false,
      reviewFilter: 'due', // 'due' | 'upcoming' | 'all'
    };

    let countdownTimerId = null;
    let charts = {};

    // =========================================================================
    // 5. NAVIGATION, THEME & GLOBAL SEARCH
    // =========================================================================
    function renderNavigation() {
      const desktop = document.getElementById('desktopNav');
      if (desktop) {
        desktop.innerHTML = NAV_ITEMS.map(item => `
          <button type="button" onclick="navigateTo('${item.id}')"
            class="nav-tab ${UI.currentPage === item.id ? 'active bg-white/10 font-bold' : 'font-medium text-white/85'} text-white text-[13.5px] px-4 py-3.5 flex items-center gap-2 whitespace-nowrap shrink-0">
            <i data-lucide="${item.icon}" class="w-4 h-4"></i>
            <span>${item.label}</span>
          </button>
        `).join('');
      }
      const mobile = document.getElementById('mobileNav');
      if (mobile) {
        const mobItems = NAV_ITEMS.slice(0, 6);
        mobile.innerHTML = mobItems.map(item => `
          <button type="button" onclick="navigateTo('${item.id}')"
            class="flex flex-col items-center justify-center py-1 rounded-xl transition ${UI.currentPage === item.id ? 'text-[#F36B61] font-bold bg-white/10' : 'text-white/75'}">
            <i data-lucide="${item.icon}" class="w-4 h-4 mb-0.5"></i>
            <span class="text-[10px] leading-tight truncate max-w-full px-0.5">${item.shortLabel}</span>
          </button>
        `).join('');
      }
      refreshIcons();
    }

    function navigateTo(pageId) {
      if (!NAV_ITEMS.some(n => n.id === pageId)) pageId = 'home';
      UI.currentPage = pageId;
      NAV_ITEMS.forEach(item => {
        const el = document.getElementById(`page-${item.id}`);
        if (el) el.classList.toggle('hidden', item.id !== pageId);
      });
      renderNavigation();
      renderCurrentPage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function renderCurrentPage() {
      updateHeaderAndNotifs();
      switch (UI.currentPage) {
        case 'home': renderHomePage(); break;
        case 'calendar': renderCalendarPage(); break;
        case 'library': renderLibraryPage(); break;
        case 'notes': renderNotesPage(); break;
        case 'dashboard': renderDashboardPage(); break;
        case 'review': renderReviewPage(); break;
        case 'settings': renderSettingsPage(); break;
      }
      refreshIcons();
    }

    function refreshIcons() {
      if (window.lucide) {
        try { lucide.createIcons(); } catch {}
      }
    }

    function toggleDarkMode() {
      UI.darkMode = !UI.darkMode;
      document.documentElement.classList.toggle('dark', UI.darkMode);
      const icon = document.getElementById('themeIcon');
      if (icon) icon.setAttribute('data-lucide', UI.darkMode ? 'sun' : 'moon');
      try { localStorage.setItem('medstudy_dark', UI.darkMode ? '1' : '0'); } catch {}
      refreshIcons();
      if (UI.currentPage === 'dashboard') renderDashboardPage();
    }

    function updateHeaderAndNotifs() {
      const av = document.getElementById('headerAvatar');
      const nm = document.getElementById('headerUserName');
      if (av) av.textContent = APP_STATE.profile.initials || 'MD';
      if (nm) nm.textContent = APP_STATE.profile.name || 'Sinh viên Y';

      const dueNotes = getDueReviewNotes();
      const todayEvs = APP_STATE.events.filter(e => e.date === todayISO() && e.status !== 'completed');
      const totalNotif = dueNotes.length + todayEvs.length;
      const badge = document.getElementById('notifBadge');
      if (badge) {
        badge.textContent = totalNotif > 99 ? '99+' : String(totalNotif);
        badge.classList.toggle('hidden', totalNotif === 0);
      }
      const list = document.getElementById('notifList');
      if (list) {
        const items = [];
        todayEvs.forEach(e => {
          items.push(`<button type="button" onclick="toggleNotifications();openEventDetailModal('${e.id}')" class="w-full text-left p-2.5 rounded-xl bg-[#E6F7F1]/60 dark:bg-slate-800 hover:bg-[#E6F7F1] transition"><div class="font-bold text-[#0B3B2E] dark:text-white">${escapeHtml(e.title)}</div><div class="text-[#567068]">Hôm nay • ${e.startTime}–${e.endTime}</div></button>`);
        });
        dueNotes.slice(0, 4).forEach(n => {
          items.push(`<button type="button" onclick="toggleNotifications();navigateTo('review')" class="w-full text-left p-2.5 rounded-xl bg-[#FFE7EB]/60 dark:bg-rose-900/20 hover:bg-[#FFE7EB] transition"><div class="font-bold text-[#D32F45]">Cần ôn tập: ${escapeHtml(n.title)}</div><div class="text-[#567068]">Đến hạn ${formatDateVN(n.nextReviewDate)}</div></button>`);
        });
        list.innerHTML = items.length ? items.join('') : `<p class="text-center text-[#567068] py-4">Bạn đã hoàn thành hết thông báo hôm nay!</p>`;
      }
    }

    function toggleNotifications() {
      const dd = document.getElementById('notifDropdown');
      if (dd) dd.classList.toggle('hidden');
    }

    function handleGlobalSearch(val) {
      const q = (val || '').trim();
      if (q.length >= 2) {
        UI.libSearch = q;
        UI.libPage = 1;
        if (UI.currentPage !== 'library') navigateTo('library');
        else renderLibraryPage();
      } else if (q.length === 0 && UI.currentPage === 'library') {
        UI.libSearch = '';
        renderLibraryPage();
      }
    }

    // =========================================================================
    // 6. ANALYTICS & DATA HELPERS
    // =========================================================================
    function getSubjectById(id) {
      return APP_STATE.subjects.find(s => s.id === id) || { id: '', name: 'Khác', color: '#1E8A6A', icon: 'book-open' };
    }
    function getTopicById(id) {
      return APP_STATE.topics.find(t => t.id === id) || { id: '', name: 'Chung' };
    }
    function getDueReviewNotes() {
      const t = todayISO();
      return APP_STATE.notes.filter(n => n.nextReviewDate && n.nextReviewDate <= t);
    }

    function computeStreak() {
      const activeDates = new Set(APP_STATE.studySessions.filter(s => s.durationMinutes > 0).map(s => s.date));
      let streak = 0;
      const d = new Date();
      for (let i = 0; i < 365; i++) {
        const iso = toDateISO(d);
        if (activeDates.has(iso)) {
          streak++;
          d.setDate(d.getDate() - 1);
        } else {
          if (i === 0) { d.setDate(d.getDate() - 1); continue; }
          break;
        }
      }
      return streak;
    }

    function computeWeeklyHours() {
      const t = new Date();
      const weekAgo = new Date(t);
      weekAgo.setDate(weekAgo.getDate() - 6);
      const minIso = toDateISO(weekAgo);
      const mins = APP_STATE.studySessions
        .filter(s => s.date >= minIso)
        .reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
      return (mins / 60).toFixed(1);
    }

    function getTotalHours() {
      const mins = APP_STATE.studySessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
      return (mins / 60).toFixed(1);
    }

    function findNextStudySession() {
      const now = new Date();
      const candidates = APP_STATE.events
        .filter(e => e.status !== 'completed')
        .map(e => ({
          ev: e,
          start: parseEventDateTime(e, e.startTime),
          end: parseEventDateTime(e, e.endTime),
        }))
        .filter(item => item.end.getTime() > now.getTime())
        .sort((a, b) => a.start.getTime() - b.start.getTime());
      return candidates[0] || null;
    }

    // =========================================================================
    // 7. HOME PAGE & LIVE COUNTDOWN TIMER
    // =========================================================================
    function renderHomePage() {
      const container = document.getElementById('page-home');
      if (!container) return;
      const now = new Date();
      const todayStr = formatWeekdayDateVN(todayISO());
      const weeklyHours = computeWeeklyHours();
      const streak = computeStreak();
      const dueCount = getDueReviewNotes().length;
      const nextItem = findNextStudySession();
      const todayEvents = APP_STATE.events
        .filter(e => e.date === todayISO())
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

      let nextCardHtml = '';
      if (nextItem) {
        const ev = nextItem.ev;
        const sub = getSubjectById(ev.subjectId);
        const top = getTopicById(ev.topicId);
        const dur = calcDurationMinutes(ev.startTime, ev.endTime);
        const linkedNotes = (ev.linkedNoteIds || []).map(id => APP_STATE.notes.find(n => n.id === id)).filter(Boolean);
        nextCardHtml = `
          <div class="glass-card p-6 md:p-7 border-l-4" style="border-left-color: ${sub.color}">
            <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div class="space-y-3 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase px-3 py-1 rounded-full bg-[#FFE7EB] text-[#D32F45]">
                    <span class="w-2 h-2 rounded-full bg-[#D32F45] animate-pulse"></span> BUỔI HỌC TIẾP THEO
                  </span>
                  <span id="nextSessionStatusBadge" class="text-[11px] font-bold px-2.5 py-1 rounded-full ${EVENT_STATUS[ev.status]?.cls || ''}">
                    ${EVENT_STATUS[ev.status]?.label || 'Chưa bắt đầu'}
                  </span>
                </div>
                <div>
                  <div class="text-[13px] font-bold mb-0.5" style="color: ${sub.color}">${escapeHtml(sub.name)}</div>
                  <h2 class="text-[22px] md:text-[26px] font-extrabold text-[#0B3B2E] dark:text-white leading-tight">${escapeHtml(ev.title)}</h2>
                  <p class="text-[14px] text-[#567068] dark:text-slate-300 mt-1">Chủ đề: ${escapeHtml(top.name)}</p>
                </div>
                <div class="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#102A23] dark:text-slate-200 pt-1">
                  <span class="inline-flex items-center gap-1.5"><i data-lucide="calendar" class="w-4 h-4 text-[#1E8A6A]"></i>${formatDateVN(ev.date)}</span>
                  <span class="inline-flex items-center gap-1.5"><i data-lucide="clock" class="w-4 h-4 text-[#1E8A6A]"></i>${ev.startTime}–${ev.endTime} (${dur} phút)</span>
                  ${linkedNotes.length ? `<span class="inline-flex items-center gap-1.5"><i data-lucide="file-text" class="w-4 h-4 text-[#F36B61]"></i>${linkedNotes.length} bài soạn liên kết</span>` : ''}
                </div>
                <div class="flex flex-wrap gap-2 pt-2">
                  <button type="button" onclick="openEventDetailModal('${ev.id}')" class="px-4 py-2 rounded-xl bg-[#0F4C3A] hover:bg-[#14634C] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition shadow-sm">
                    <i data-lucide="arrow-up-right" class="w-4 h-4"></i> Chi tiết buổi học
                  </button>
                  <button type="button" onclick="navigateTo('calendar')" class="px-4 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-[#E6F7F1] text-[#0B3B2E] dark:text-white text-[13px] font-semibold transition">
                    Xem lịch học
                  </button>
                </div>
              </div>

              <div class="flex flex-col items-start lg:items-end gap-2 shrink-0">
                <span id="countdownCaption" class="text-[11px] font-bold uppercase tracking-wider text-[#567068] dark:text-slate-300">Đếm ngược đến giờ học</span>
                <div class="grid grid-cols-4 gap-2.5 sm:gap-3" id="countdownBoxes">
                  ${['NGÀY', 'GIỜ', 'PHÚT', 'GIÂY'].map((lbl, idx) => `
                    <div class="countdown-box w-[64px] sm:w-[76px] py-3 px-2 text-center text-white">
                      <div id="cd_${idx}" class="text-[22px] sm:text-[26px] font-extrabold leading-none tabular-nums">00</div>
                      <div class="text-[10px] font-semibold tracking-wider text-white/80 mt-1.5">${lbl}</div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        `;
      } else {
        nextCardHtml = `
          <div class="glass-card p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span class="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#E7F9F4] text-[#047857]">HOÀN TẤT</span>
              <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white mt-2">Chưa có buổi học sắp tới</h2>
              <p class="text-[14px] text-[#567068] mt-1">Thêm lịch học mới để kích hoạt bộ đếm ngược tự động.</p>
            </div>
            <button type="button" onclick="openEventFormModal()" class="px-5 py-2.5 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-semibold hover:bg-[#14634C] transition shrink-0">+ Thêm lịch học</button>
          </div>
        `;
      }

      container.innerHTML = `
        <!-- HERO BANNER -->
        <div class="hero-banner rounded-[24px] p-6 sm:p-8 md:p-10 text-white shadow-[0_14px_40px_rgba(8,51,40,0.24)]">
          <div class="hero-grid-overlay"></div>
          <div class="hero-glow-dot w-56 h-56 -top-16 -right-12 bg-[#F36B61]/30"></div>
          <div class="hero-glow-dot w-64 h-64 -bottom-24 left-12 bg-[#34D399]/25"></div>

          <!-- Subtle ECG Medical Motif -->
          <svg class="hidden sm:block absolute right-6 top-8 w-[260px] md:w-[340px] h-24 opacity-30 pointer-events-none" viewBox="0 0 340 80" fill="none">
            <path class="ecg-line" d="M0 44 H55 L68 24 L82 62 L96 14 L112 68 L126 44 H170 L185 32 L198 44 H240 L254 18 L268 62 L282 44 H340" stroke="#6EE7B7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>

          <div class="relative z-10 space-y-6">
            <div class="max-w-2xl">
              <div class="inline-flex items-center gap-2 text-[12px] font-semibold bg-white/15 backdrop-blur-sm border border-white/20 rounded-full px-3.5 py-1 mb-4">
                <i data-lucide="calendar-heart" class="w-3.5 h-3.5 text-[#F36B61]"></i>
                <span>${todayStr}</span>
              </div>
              <h1 class="text-[32px] sm:text-[42px] md:text-[48px] font-extrabold tracking-tight leading-[1.12]">Chào mừng trở lại!</h1>
              <p class="text-[15px] sm:text-[17px] text-white/85 mt-2 font-medium">“Hôm nay bạn sẽ chinh phục kiến thức nào?”</p>
            </div>

            <!-- Hero Live Stats -->
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl">
              <div class="bg-white/12 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3">
                <div class="text-[11px] uppercase tracking-wider text-white/75 font-semibold">Tuần này</div>
                <div class="text-[22px] font-extrabold mt-0.5">${weeklyHours} <span class="text-[13px] font-semibold text-white/80">giờ</span></div>
              </div>
              <div class="bg-white/12 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3">
                <div class="text-[11px] uppercase tracking-wider text-white/75 font-semibold">Chuỗi ngày học</div>
                <div class="text-[22px] font-extrabold mt-0.5">${streak} <span class="text-[13px] font-semibold text-white/80">ngày 🔥</span></div>
              </div>
              <div class="col-span-2 sm:col-span-1 bg-white/12 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3">
                <div class="text-[11px] uppercase tracking-wider text-white/75 font-semibold">Cần ôn tập</div>
                <div class="text-[22px] font-extrabold mt-0.5 text-[#FFE7EB]">${dueCount} <span class="text-[13px] font-semibold text-white/80">bài</span></div>
              </div>
            </div>

            <!-- 4 Quick Action Buttons -->
            <div class="flex flex-wrap gap-2.5 pt-1">
              <button type="button" onclick="openEventFormModal()" class="px-4 py-2.5 rounded-xl bg-[#F36B61] hover:bg-[#e55a50] text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-md transition">
                <i data-lucide="calendar-plus" class="w-4 h-4"></i> Thêm lịch học
              </button>
              <button type="button" onclick="openNewNoteEditor()" class="px-4 py-2.5 rounded-xl bg-white text-[#0B3B2E] hover:bg-[#E6F7F1] text-[13px] font-bold inline-flex items-center gap-2 shadow-md transition">
                <i data-lucide="pen-square" class="w-4 h-4 text-[#14634C]"></i> Viết bài soạn
              </button>
              <button type="button" onclick="triggerFileUpload()" class="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[13px] font-semibold inline-flex items-center gap-2 backdrop-blur-sm transition">
                <i data-lucide="upload" class="w-4 h-4"></i> Tải tài liệu
              </button>
              <button type="button" onclick="navigateTo('review')" class="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[13px] font-semibold inline-flex items-center gap-2 backdrop-blur-sm transition">
                <i data-lucide="play-circle" class="w-4 h-4"></i> Bắt đầu ôn tập
              </button>
            </div>
          </div>
        </div>

        <!-- UPCOMING STUDY SESSION WITH COUNTDOWN -->
        ${nextCardHtml}

        <!-- BOTTOM GRID: Today's Schedule + Subjects Overview -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 glass-card p-6">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-[18px] font-extrabold text-[#0B3B2E] dark:text-white">Lịch học hôm nay</h3>
                <p class="text-[12.5px] text-[#567068]">${todayStr}</p>
              </div>
              <button type="button" onclick="openEventFormModal('${todayISO()}')" class="text-[12.5px] font-bold text-[#1E8A6A] dark:text-emerald-300 hover:underline">+ Thêm</button>
            </div>
            ${todayEvents.length ? `
              <div class="space-y-3">
                ${todayEvents.map(ev => {
                  const sub = getSubjectById(ev.subjectId);
                  const act = ACTIVITY_TYPES[ev.type] || ACTIVITY_TYPES.new;
                  return `
                    <div onclick="openEventDetailModal('${ev.id}')" class="cursor-pointer flex items-center justify-between gap-4 p-3.5 rounded-2xl border border-[#DCECE6] dark:border-slate-700 bg-white/80 dark:bg-slate-800/60 hover:border-[#1E8A6A]/50 transition">
                      <div class="flex items-center gap-3.5 min-w-0">
                        <div class="w-1.5 h-11 rounded-full shrink-0" style="background: ${act.color}"></div>
                        <div class="min-w-0">
                          <div class="text-[14px] font-bold text-[#102A23] dark:text-white truncate">${escapeHtml(ev.title)}</div>
                          <div class="text-[12px] text-[#567068] flex flex-wrap items-center gap-2 mt-0.5">
                            <span>${ev.startTime}–${ev.endTime}</span>
                            <span>•</span>
                            <span style="color: ${sub.color}" class="font-semibold">${escapeHtml(sub.name)}</span>
                          </div>
                        </div>
                      </div>
                      <span class="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full" style="background: ${act.soft}; color: ${act.text}">${act.label}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="text-center py-8 text-[#567068] text-[13.5px]">Chưa có buổi học nào cho hôm nay. Nghỉ ngơi hoặc thêm hoạt động mới nhé!</div>
            `}
          </div>

          <div class="glass-card p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-[18px] font-extrabold text-[#0B3B2E] dark:text-white">Môn học của bạn</h3>
              <button type="button" onclick="navigateTo('notes')" class="text-[12.5px] font-bold text-[#1E8A6A] dark:text-emerald-300 hover:underline">Quản lý</button>
            </div>
            <div class="space-y-2.5">
              ${APP_STATE.subjects.slice(0, 6).map(sub => {
                const count = APP_STATE.notes.filter(n => n.subjectId === sub.id).length;
                return `
                  <button type="button" onclick="UI.libFilterSubject='${sub.id}';navigateTo('library')" class="w-full flex items-center justify-between p-3 rounded-xl border border-[#DCECE6] dark:border-slate-700 bg-white/80 dark:bg-slate-800/60 hover:translate-x-1 transition text-left">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-xl flex items-center justify-center text-white" style="background: ${sub.color}">
                        <i data-lucide="${sub.icon || 'book-open'}" class="w-4 h-4"></i>
                      </div>
                      <span class="text-[13.5px] font-bold text-[#102A23] dark:text-white">${escapeHtml(sub.name)}</span>
                    </div>
                    <span class="text-[12px] font-semibold text-[#567068]">${count} bài</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      startCountdownTimer();
    }

    function startCountdownTimer() {
      if (countdownTimerId) {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
      }
      const tick = () => {
        const nextItem = findNextStudySession();
        const c0 = document.getElementById('cd_0');
        if (!c0 || !nextItem) return;

        const now = Date.now();
        const startMs = nextItem.start.getTime();
        const endMs = nextItem.end.getTime();
        const badge = document.getElementById('nextSessionStatusBadge');
        const cap = document.getElementById('countdownCaption');

        if (now >= startMs && now < endMs) {
          if (badge) {
            badge.textContent = 'Đang diễn ra';
            badge.className = 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E7F9F4] text-[#047857]';
          }
          if (cap) cap.textContent = 'Thời gian còn lại của buổi học';
          const diff = Math.max(0, endMs - now);
          updateCdDOM(diff);
        } else if (now < startMs) {
          const diff = Math.max(0, startMs - now);
          updateCdDOM(diff);
        } else {
          renderHomePage();
        }
      };

      const updateCdDOM = (diffMs) => {
        const totalSec = Math.floor(diffMs / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        const secs = totalSec % 60;
        const vals = [days, hours, mins, secs].map(pad2);
        vals.forEach((v, i) => {
          const el = document.getElementById(`cd_${i}`);
          if (el) el.textContent = v;
        });
      };

      tick();
      countdownTimerId = setInterval(tick, 1000);
    }

    // =========================================================================
    // 8. ACADEMIC CALENDAR (FLAGSHIP #1 — YEAR / MONTH / WEEK / DAY + TIMELINE)
    // =========================================================================
    function getFilteredCalendarEvents() {
      return APP_STATE.events.filter(e => {
        if (UI.calFilterSubject !== 'all' && e.subjectId !== UI.calFilterSubject) return false;
        if (UI.calFilterType !== 'all' && e.type !== UI.calFilterType) return false;
        return true;
      });
    }

    function renderCalendarPage() {
      const container = document.getElementById('page-calendar');
      if (!container) return;
      const events = getFilteredCalendarEvents();

      container.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Lịch học của tôi</h1>
            <p class="text-[14.5px] text-[#567068] mt-1">“Toàn bộ kế hoạch học tập trong một không gian.”</p>
          </div>
          <button type="button" onclick="openEventFormModal('${UI.calSelectedDate}')" class="px-5 py-2.5 rounded-xl bg-[#F36B61] hover:bg-[#e55a50] text-white text-[13.5px] font-bold inline-flex items-center gap-2 shadow-md transition self-start">
            <i data-lucide="plus" class="w-4 h-4"></i> Thêm hoạt động
          </button>
        </div>

        <!-- Filters & Mode Switcher -->
        <div class="glass-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <select onchange="UI.calFilterSubject=this.value;renderCalendarPage()" class="text-[13px] font-medium px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[#102A23] dark:text-white">
              <option value="all">Tất cả môn học</option>
              ${APP_STATE.subjects.map(s => `<option value="${s.id}" ${UI.calFilterSubject === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
            <select onchange="UI.calFilterType=this.value;renderCalendarPage()" class="text-[13px] font-medium px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[#102A23] dark:text-white">
              <option value="all">Tất cả hoạt động</option>
              ${Object.entries(ACTIVITY_TYPES).map(([k, v]) => `<option value="${k}" ${UI.calFilterType === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
            <div class="inline-flex items-center gap-1 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1">
              <button type="button" onclick="shiftCalendarYear(-1)" class="p-1 hover:bg-[#E6F7F1] rounded-lg"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
              <span class="text-[13px] font-bold px-2 tabular-nums">Năm ${UI.calYear}</span>
              <button type="button" onclick="shiftCalendarYear(1)" class="p-1 hover:bg-[#E6F7F1] rounded-lg"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
            </div>
          </div>

          <div class="inline-flex p-1 rounded-xl bg-[#E6F7F1]/80 dark:bg-slate-800 self-start lg:self-auto">
            ${[['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm học']].map(([mode, label]) => `
              <button type="button" onclick="UI.calMode='${mode}';renderCalendarPage()"
                class="px-3.5 py-1.5 rounded-lg text-[12.5px] font-bold transition ${UI.calMode === mode ? 'bg-[#0F4C3A] text-white shadow-sm' : 'text-[#102A23] dark:text-slate-300 hover:bg-white/60'}">
                ${label}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Color Coding Legend -->
        <div class="flex flex-wrap items-center gap-3 px-1">
          ${Object.entries(ACTIVITY_TYPES).map(([k, v]) => `
            <span class="inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-1 rounded-full bg-white/80 dark:bg-slate-800/80 border border-[#DCECE6] dark:border-slate-700">
              <span class="w-2.5 h-2.5 rounded-full" style="background: ${v.color}"></span>${v.label}
            </span>
          `).join('')}
        </div>

        <!-- Calendar View Content -->
        <div id="calendarViewBody">
          ${UI.calMode === 'year' ? renderYearCalendarHtml(events) : ''}
          ${UI.calMode === 'month' ? renderMonthCalendarHtml(events) : ''}
          ${UI.calMode === 'week' ? renderWeekCalendarHtml(events) : ''}
          ${UI.calMode === 'day' ? renderDayCalendarHtml(events) : ''}
        </div>

        <!-- Academic Timeline -->
        <div class="glass-card p-6 md:p-7">
          <div class="flex items-center justify-between mb-6">
            <div>
              <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">Dòng thời gian học thuật</h2>
              <p class="text-[13px] text-[#567068]">Các mốc thi cử, deadline và ôn tập trọng điểm trong năm học ${APP_STATE.profile.academicYear}</p>
            </div>
          </div>
          <div class="relative">
            <!-- Horizontal connecting line on desktop -->
            <div class="hidden md:block absolute left-0 right-0 top-[22px] h-[3px] bg-gradient-to-r from-[#1E8A6A] via-[#F36B61] to-[#059669] rounded-full opacity-35"></div>
            <div class="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 relative z-10">
              ${APP_STATE.milestones.map((ms, idx) => {
                const act = ACTIVITY_TYPES[ms.type] || ACTIVITY_TYPES.new;
                return `
                  <div class="flex md:flex-col items-start md:items-center gap-3 md:text-center">
                    <div class="w-11 h-11 rounded-2xl text-white font-extrabold text-[13px] flex items-center justify-center shrink-0 shadow-md" style="background: ${act.color}">
                      ${idx + 1}
                    </div>
                    <div class="bg-white/90 dark:bg-slate-800/80 border border-[#DCECE6] dark:border-slate-700 rounded-2xl p-3.5 w-full">
                      <div class="text-[11px] font-extrabold uppercase tracking-wider" style="color: ${act.color}">${escapeHtml(ms.month)}</div>
                      <div class="text-[13.5px] font-bold text-[#0B3B2E] dark:text-white mt-0.5">${escapeHtml(ms.title)}</div>
                      <div class="text-[12px] text-[#567068] mt-1">${escapeHtml(ms.desc)}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    function shiftCalendarYear(delta) {
      UI.calYear += delta;
      renderCalendarPage();
    }

    function renderYearCalendarHtml(events) {
      const today = todayISO();
      const evMap = {};
      events.forEach(e => {
        if (!evMap[e.date]) evMap[e.date] = [];
        evMap[e.date].push(e);
      });

      const cards = [];
      for (let m = 0; m < 12; m++) {
        const firstDay = new Date(UI.calYear, m, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(UI.calYear, m + 1, 0).getDate();
        let cells = '';
        for (let i = 0; i < startOffset; i++) cells += `<div class="h-8"></div>`;
        for (let d = 1; d <= daysInMonth; d++) {
          const iso = `${UI.calYear}-${pad2(m + 1)}-${pad2(d)}`;
          const dayEvs = evMap[iso] || [];
          const isToday = iso === today;
          const hasExam = dayEvs.some(e => e.type === 'exam');
          const hasReview = dayEvs.some(e => e.type === 'review');
          const ringCls = isToday
            ? 'bg-[#0F4C3A] text-white font-extrabold shadow-sm'
            : hasExam
              ? 'bg-[#FFE7EB] text-[#D32F45] font-bold'
              : hasReview
                ? 'bg-[#E7F9F4] text-[#047857] font-bold'
                : 'hover:bg-[#E6F7F1] dark:hover:bg-slate-700 text-[#102A23] dark:text-slate-200';
          const dots = dayEvs.slice(0, 3).map(e => `<span class="w-1 h-1 rounded-full" style="background:${(ACTIVITY_TYPES[e.type]||ACTIVITY_TYPES.new).color}"></span>`).join('');
          cells += `
            <button type="button" onclick="openDayModal('${iso}')" class="h-8 rounded-lg flex flex-col items-center justify-center transition ${ringCls}">
              <span class="text-[11px] leading-none tabular-nums">${d}</span>
              ${dots ? `<div class="flex gap-0.5 mt-0.5">${dots}</div>` : ''}
            </button>
          `;
        }
        const monthCount = events.filter(e => e.date.startsWith(`${UI.calYear}-${pad2(m + 1)}`)).length;
        cards.push(`
          <div class="glass-card glass-card-hover p-4 bg-white/95 dark:bg-slate-800/80">
            <div class="flex items-center justify-between mb-2.5">
              <button type="button" onclick="UI.calMonth=${m};UI.calMode='month';renderCalendarPage()" class="text-[14.5px] font-extrabold text-[#0B3B2E] dark:text-white hover:text-[#F36B61] transition">${MONTH_NAMES_VI[m]}</button>
              ${monthCount ? `<span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#E6F7F1] text-[#14634C]">${monthCount}</span>` : ''}
            </div>
            <div class="grid grid-cols-7 gap-0.5 mb-1 text-center">
              ${WEEKDAY_SHORT.map(w => `<div class="text-[10px] font-bold text-[#567068]">${w}</div>`).join('')}
            </div>
            <div class="grid grid-cols-7 gap-0.5">${cells}</div>
          </div>
        `);
      }

      return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">${cards.join('')}</div>`;
    }

    function renderMonthCalendarHtml(events) {
      const today = todayISO();
      const firstDay = new Date(UI.calYear, UI.calMonth, 1);
      const startOffset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(UI.calYear, UI.calMonth + 1, 0).getDate();

      let cells = '';
      for (let i = 0; i < startOffset; i++) cells += `<div class="min-h-[96px] rounded-xl bg-slate-50/50 dark:bg-slate-900/30"></div>`;
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${UI.calYear}-${pad2(UI.calMonth + 1)}-${pad2(d)}`;
        const dayEvs = events.filter(e => e.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));
        const isToday = iso === today;
        cells += `
          <div onclick="openDayModal('${iso}')" class="cursor-pointer min-h-[96px] p-2 rounded-xl border ${isToday ? 'border-[#0F4C3A] bg-[#E6F7F1]/70 dark:bg-emerald-900/30' : 'border-[#DCECE6] dark:border-slate-700 bg-white/85 dark:bg-slate-800/70'} hover:border-[#1E8A6A] transition flex flex-col">
            <div class="text-[12px] font-bold ${isToday ? 'text-[#0F4C3A] dark:text-emerald-200' : 'text-[#102A23] dark:text-slate-200'} mb-1">${d}</div>
            <div class="space-y-1 flex-1">
              ${dayEvs.slice(0, 3).map(e => {
                const act = ACTIVITY_TYPES[e.type] || ACTIVITY_TYPES.new;
                return `<div class="text-[10.5px] font-semibold px-1.5 py-0.5 rounded truncate" style="background:${act.soft};color:${act.text}">${e.startTime} ${escapeHtml(e.title)}</div>`;
              }).join('')}
              ${dayEvs.length > 3 ? `<div class="text-[10px] font-bold text-[#567068]">+${dayEvs.length - 3} khác</div>` : ''}
            </div>
          </div>
        `;
      }

      return `
        <div class="glass-card p-5">
          <div class="flex items-center justify-between mb-4">
            <button type="button" onclick="shiftMonth(-1)" class="p-2 rounded-xl border border-[#DCECE6] hover:bg-[#E6F7F1]"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
            <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">${MONTH_NAMES_VI[UI.calMonth]}, ${UI.calYear}</h2>
            <button type="button" onclick="shiftMonth(1)" class="p-2 rounded-xl border border-[#DCECE6] hover:bg-[#E6F7F1]"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
          </div>
          <div class="grid grid-cols-7 gap-2 mb-2 text-center text-[12px] font-bold text-[#567068]">
            ${WEEKDAY_SHORT.map(w => `<div>${w}</div>`).join('')}
          </div>
          <div class="grid grid-cols-7 gap-2">${cells}</div>
        </div>
      `;
    }

    function shiftMonth(delta) {
      UI.calMonth += delta;
      if (UI.calMonth < 0) { UI.calMonth = 11; UI.calYear--; }
      if (UI.calMonth > 11) { UI.calMonth = 0; UI.calYear++; }
      renderCalendarPage();
    }

    function renderWeekCalendarHtml(events) {
      const [y, m, d] = UI.calSelectedDate.split('-').map(Number);
      const base = new Date(y, m - 1, d);
      const mondayOffset = (base.getDay() + 6) % 7;
      const monday = new Date(base);
      monday.setDate(base.getDate() - mondayOffset);

      const cols = [];
      for (let i = 0; i < 7; i++) {
        const dt = new Date(monday);
        dt.setDate(monday.getDate() + i);
        const iso = toDateISO(dt);
        const dayEvs = events.filter(e => e.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));
        const isToday = iso === todayISO();
        cols.push(`
          <div class="glass-card p-3.5 flex flex-col min-h-[220px] ${isToday ? 'ring-2 ring-[#F36B61]' : ''}">
            <div class="flex items-center justify-between pb-2 mb-2 border-b border-[#DCECE6] dark:border-slate-700">
              <span class="text-[12px] font-bold text-[#567068]">${WEEKDAY_SHORT[i]}</span>
              <span class="text-[14px] font-extrabold ${isToday ? 'text-[#D32F45]' : 'text-[#0B3B2E] dark:text-white'}">${dt.getDate()}/${dt.getMonth() + 1}</span>
            </div>
            <div class="space-y-2 flex-1">
              ${dayEvs.length ? dayEvs.map(e => {
                const act = ACTIVITY_TYPES[e.type] || ACTIVITY_TYPES.new;
                return `<button type="button" onclick="openEventDetailModal('${e.id}')" class="w-full text-left p-2 rounded-xl transition hover:opacity-90" style="background:${act.soft};color:${act.text}">
                  <div class="text-[10.5px] font-bold">${e.startTime}–${e.endTime}</div>
                  <div class="text-[12px] font-bold leading-snug mt-0.5">${escapeHtml(e.title)}</div>
                </button>`;
              }).join('') : `<div class="text-[11px] text-[#567068] text-center py-6">Trống</div>`}
            </div>
            <button type="button" onclick="openEventFormModal('${iso}')" class="mt-2 text-[11px] font-bold text-[#1E8A6A] hover:underline">+ Thêm</button>
          </div>
        `);
      }

      return `
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <button type="button" onclick="UI.calSelectedDate=addDaysISO(UI.calSelectedDate,-7);renderCalendarPage()" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCECE6] text-[12.5px] font-semibold">← Tuần trước</button>
            <button type="button" onclick="UI.calSelectedDate=todayISO();renderCalendarPage()" class="px-3 py-1.5 rounded-xl bg-[#E6F7F1] text-[#0F4C3A] text-[12.5px] font-bold">Hôm nay</button>
            <button type="button" onclick="UI.calSelectedDate=addDaysISO(UI.calSelectedDate,7);renderCalendarPage()" class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCECE6] text-[12.5px] font-semibold">Tuần sau →</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">${cols.join('')}</div>
        </div>
      `;
    }

    function renderDayCalendarHtml(events) {
      const iso = UI.calSelectedDate;
      const dayEvs = events.filter(e => e.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));
      return `
        <div class="glass-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div class="flex items-center gap-2">
              <button type="button" onclick="UI.calSelectedDate=addDaysISO(UI.calSelectedDate,-1);renderCalendarPage()" class="p-2 rounded-xl border border-[#DCECE6] hover:bg-[#E6F7F1]"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
              <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">${formatWeekdayDateVN(iso)}</h2>
              <button type="button" onclick="UI.calSelectedDate=addDaysISO(UI.calSelectedDate,1);renderCalendarPage()" class="p-2 rounded-xl border border-[#DCECE6] hover:bg-[#E6F7F1]"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
            </div>
            <button type="button" onclick="openEventFormModal('${iso}')" class="px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">+ Thêm hoạt động ngày này</button>
          </div>
          ${dayEvs.length ? `<div class="space-y-3">
            ${dayEvs.map(e => {
              const sub = getSubjectById(e.subjectId);
              const act = ACTIVITY_TYPES[e.type] || ACTIVITY_TYPES.new;
              return `
                <div onclick="openEventDetailModal('${e.id}')" class="cursor-pointer flex items-center justify-between p-4 rounded-2xl border border-[#DCECE6] dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-[#1E8A6A] transition">
                  <div class="flex items-center gap-4">
                    <div class="w-2 h-12 rounded-full" style="background:${act.color}"></div>
                    <div>
                      <div class="text-[12px] font-bold" style="color:${act.color}">${e.startTime}–${e.endTime} • ${act.label}</div>
                      <div class="text-[16px] font-extrabold text-[#0B3B2E] dark:text-white">${escapeHtml(e.title)}</div>
                      <div class="text-[12.5px] text-[#567068]">${escapeHtml(sub.name)}</div>
                    </div>
                  </div>
                  <span class="text-[11px] font-bold px-2.5 py-1 rounded-full ${EVENT_STATUS[e.status]?.cls || ''}">${EVENT_STATUS[e.status]?.label || ''}</span>
                </div>
              `;
            }).join('')}
          </div>` : `<div class="text-center py-10 text-[#567068]">Không có hoạt động nào trong ngày ${formatDateVN(iso)}.</div>`}
        </div>
      `;
    }

    // =========================================================================
    // 9. STUDY LIBRARY (FLAGSHIP #2 — 3:4 CARDS, CHIPS, SEARCH, UPLOAD, PAGINATION)
    // =========================================================================
    function getUnifiedLibraryItems() {
      const noteItems = APP_STATE.notes.map(n => ({
        kind: 'note',
        id: n.id,
        title: n.title,
        subjectId: n.subjectId,
        topicId: n.topicId,
        docType: 'Bài soạn',
        tags: n.tags || [],
        contentText: (n.content || '').replace(/<[^>]+>/g, ' '),
        updatedAt: n.updatedAt || n.createdAt,
        meta: `${n.mastery || 0}% thành thạo`,
      }));
      const docItems = APP_STATE.attachments.map(a => ({
        kind: 'attachment',
        id: a.id,
        title: a.title,
        subjectId: a.subjectId,
        topicId: a.topicId,
        docType: a.docType || 'PDF',
        tags: [a.ext || 'file'],
        contentText: a.title,
        updatedAt: a.updatedAt,
        meta: a.fileSize || 'Tài liệu',
        isSample: a.isSample,
        ext: a.ext,
      }));
      return [...docItems, ...noteItems].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    }

    function renderLibraryPage() {
      const container = document.getElementById('page-library');
      if (!container) return;

      const allItems = getUnifiedLibraryItems();
      const q = (UI.libSearch || '').trim().toLowerCase();
      const filtered = allItems.filter(item => {
        if (UI.libFilterType !== 'Tất cả' && item.docType !== UI.libFilterType) return false;
        if (UI.libFilterSubject !== 'all' && item.subjectId !== UI.libFilterSubject) return false;
        if (q) {
          const sub = getSubjectById(item.subjectId).name.toLowerCase();
          const top = getTopicById(item.topicId).name.toLowerCase();
          const hay = `${item.title} ${sub} ${top} ${(item.tags || []).join(' ')} ${item.contentText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / UI.libPerPage));
      if (UI.libPage > totalPages) UI.libPage = totalPages;
      const paged = filtered.slice((UI.libPage - 1) * UI.libPerPage, UI.libPage * UI.libPerPage);

      // Group paged items by subject
      const groups = {};
      paged.forEach(item => {
        if (!groups[item.subjectId]) groups[item.subjectId] = [];
        groups[item.subjectId].push(item);
      });

      const docTypePastels = {
        'Tất cả': 'bg-[#E6F7F1] text-[#14634C]',
        'Bài soạn': 'bg-[#E7F9F4] text-[#047857]',
        'PDF': 'bg-[#FFE7EB] text-[#D32F45]',
        'Slide': 'bg-[#FFEDD5] text-[#C2410C]',
        'Word': 'bg-[#E6F7F1] text-[#1D4ED8]',
        'Hình ảnh': 'bg-[#F3E8FF] text-[#6D28D9]',
        'Tài liệu tham khảo': 'bg-[#FCE7F3] text-[#BE185D]',
      };

      container.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Thư viện học tập</h1>
            <p class="text-[14.5px] text-[#567068] mt-1">“Toàn bộ tài liệu và kiến thức của bạn trong một không gian.”</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="triggerFileUpload()" class="px-4 py-2.5 rounded-xl bg-[#0F4C3A] hover:bg-[#14634C] text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-sm transition">
              <i data-lucide="upload" class="w-4 h-4"></i> Tải tài liệu
            </button>
            <button type="button" onclick="openNewNoteEditor()" class="px-4 py-2.5 rounded-xl bg-[#F36B61] hover:bg-[#e55a50] text-white text-[13px] font-bold inline-flex items-center gap-2 shadow-sm transition">
              <i data-lucide="plus" class="w-4 h-4"></i> Viết bài soạn
            </button>
          </div>
        </div>

        <!-- Search & Filter Chips -->
        <div class="glass-card p-5 space-y-4">
          <div class="flex flex-col sm:flex-row gap-3">
            <div class="relative flex-1">
              <i data-lucide="search" class="w-4 h-4 text-[#567068] absolute left-4 top-1/2 -translate-y-1/2"></i>
              <input id="libSearchInput" type="text" value="${escapeHtml(UI.libSearch)}" oninput="UI.libSearch=this.value;UI.libPage=1;renderLibraryListOnly()"
                placeholder="Tìm bài soạn, tài liệu, chủ đề…"
                class="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px] text-[#102A23] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E8A6A]/30" />
            </div>
            <div class="inline-flex p-1 rounded-xl bg-[#E6F7F1]/80 dark:bg-slate-800 self-start">
              <button type="button" onclick="UI.libViewMode='grid';renderLibraryPage()" class="px-3 py-2 rounded-lg text-[12.5px] font-bold inline-flex items-center gap-1.5 ${UI.libViewMode==='grid'?'bg-[#0F4C3A] text-white':'text-[#102A23] dark:text-slate-300'}"><i data-lucide="layout-grid" class="w-4 h-4"></i> Lưới</button>
              <button type="button" onclick="UI.libViewMode='list';renderLibraryPage()" class="px-3 py-2 rounded-lg text-[12.5px] font-bold inline-flex items-center gap-1.5 ${UI.libViewMode==='list'?'bg-[#0F4C3A] text-white':'text-[#102A23] dark:text-slate-300'}"><i data-lucide="list" class="w-4 h-4"></i> Danh sách</button>
            </div>
          </div>

          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11.5px] font-bold uppercase tracking-wider text-[#567068] mr-1">Loại:</span>
              ${['Tất cả', ...DOC_TYPES].map(dt => {
                const cnt = dt === 'Tất cả' ? allItems.length : allItems.filter(it => it.docType === dt).length;
                return `
                <button type="button" onclick="UI.libFilterType='${dt}';UI.libPage=1;renderLibraryPage()"
                  class="filter-chip text-[12.5px] font-semibold px-3.5 py-1.5 rounded-full border border-transparent ${UI.libFilterType === dt ? 'active' : docTypePastels[dt] || 'bg-slate-100 text-slate-700'}">
                  ${dt} <span class="opacity-70 text-[11px] ml-0.5">(${cnt})</span>
                </button>
              `;
              }).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11.5px] font-bold uppercase tracking-wider text-[#567068] mr-1">Môn:</span>
              <button type="button" onclick="UI.libFilterSubject='all';UI.libPage=1;renderLibraryPage()"
                class="filter-chip text-[12.5px] font-semibold px-3.5 py-1.5 rounded-full border border-[#DCECE6] ${UI.libFilterSubject === 'all' ? 'active' : 'bg-white dark:bg-slate-800 text-[#102A23] dark:text-slate-200'}">
                Tất cả môn
              </button>
              ${APP_STATE.subjects.map(sub => `
                <button type="button" onclick="UI.libFilterSubject='${sub.id}';UI.libPage=1;renderLibraryPage()"
                  class="filter-chip text-[12.5px] font-semibold px-3.5 py-1.5 rounded-full border border-[#DCECE6] ${UI.libFilterSubject === sub.id ? 'active' : 'bg-white dark:bg-slate-800 text-[#102A23] dark:text-slate-200'}">
                  ${escapeHtml(sub.name)}
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div id="libraryResultsContainer" class="space-y-8">
          ${renderLibraryGroupsHtml(groups, filtered.length, totalPages)}
        </div>
      `;
    }

    function renderLibraryListOnly() {
      const box = document.getElementById('libraryResultsContainer');
      if (!box) return renderLibraryPage();
      const allItems = getUnifiedLibraryItems();
      const q = (UI.libSearch || '').trim().toLowerCase();
      const filtered = allItems.filter(item => {
        if (UI.libFilterType !== 'Tất cả' && item.docType !== UI.libFilterType) return false;
        if (UI.libFilterSubject !== 'all' && item.subjectId !== UI.libFilterSubject) return false;
        if (q) {
          const sub = getSubjectById(item.subjectId).name.toLowerCase();
          const top = getTopicById(item.topicId).name.toLowerCase();
          const hay = `${item.title} ${sub} ${top} ${(item.tags || []).join(' ')} ${item.contentText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const totalPages = Math.max(1, Math.ceil(filtered.length / UI.libPerPage));
      const paged = filtered.slice((UI.libPage - 1) * UI.libPerPage, UI.libPage * UI.libPerPage);
      const groups = {};
      paged.forEach(item => {
        if (!groups[item.subjectId]) groups[item.subjectId] = [];
        groups[item.subjectId].push(item);
      });
      box.innerHTML = renderLibraryGroupsHtml(groups, filtered.length, totalPages);
      refreshIcons();
    }

    function renderLibraryGroupsHtml(groups, totalCount, totalPages) {
      if (!totalCount) {
        return `<div class="glass-card p-10 text-center text-[#567068]">Không tìm thấy tài liệu hoặc bài soạn phù hợp.</div>`;
      }

      const sections = Object.entries(groups).map(([subId, items]) => {
        const sub = getSubjectById(subId);
        return `
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-[#DCECE6] dark:border-slate-700 pb-2.5">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-xl text-white flex items-center justify-center" style="background:${sub.color}">
                  <i data-lucide="${sub.icon || 'book-open'}" class="w-4 h-4"></i>
                </div>
                <h2 class="text-[19px] font-extrabold text-[#0B3B2E] dark:text-white uppercase tracking-wide">${escapeHtml(sub.name)}</h2>
              </div>
              <span class="text-[12.5px] font-semibold text-[#567068]">${items.length} tài liệu hiển thị</span>
            </div>

            ${UI.libViewMode === 'grid' ? `
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                ${items.map(item => renderDocCardHtml(item, sub)).join('')}
              </div>
            ` : `
              <div class="space-y-2.5">
                ${items.map(item => renderDocRowHtml(item, sub)).join('')}
              </div>
            `}
          </div>
        `;
      }).join('');

      const pagination = totalPages > 1 ? `
        <div class="flex items-center justify-center gap-2 pt-2">
          <button type="button" ${UI.libPage <= 1 ? 'disabled' : ''} onclick="UI.libPage=Math.max(1,UI.libPage-1);renderLibraryPage()" class="px-3.5 py-2 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-800 text-[13px] font-semibold disabled:opacity-40">Trước</button>
          <span class="text-[13px] font-bold text-[#0B3B2E] dark:text-white px-3">Trang ${UI.libPage} / ${totalPages}</span>
          <button type="button" ${UI.libPage >= totalPages ? 'disabled' : ''} onclick="UI.libPage=Math.min(${totalPages},UI.libPage+1);renderLibraryPage()" class="px-3.5 py-2 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-800 text-[13px] font-semibold disabled:opacity-40">Sau</button>
        </div>
      ` : '';

      return sections + pagination;
    }

    function renderDocCardHtml(item, sub) {
      const top = getTopicById(item.topicId);
      const isNote = item.kind === 'note';
      const clickAttr = isNote ? `openNoteFromLibrary('${item.id}')` : `openAttachmentModal('${item.id}')`;
      const iconName = isNote ? 'file-text' : item.docType === 'Slide' ? 'presentation' : item.docType === 'Hình ảnh' ? 'image' : item.docType === 'Word' ? 'file-type' : 'file-down';

      return `
        <div class="doc-card overflow-hidden flex flex-col">
          <!-- 3:4 Aspect Ratio Thumbnail -->
          <div onclick="${clickAttr}" class="cursor-pointer relative aspect-[3/4] p-4 flex flex-col justify-between overflow-hidden"
               style="background: linear-gradient(160deg, ${sub.color}18 0%, ${sub.color}36 100%)">
            <div class="absolute -right-6 -bottom-6 w-28 h-28 rounded-full opacity-20" style="background:${sub.color}"></div>
            <div class="flex items-center justify-between relative z-10">
              <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white/90 text-[#0B3B2E] shadow-sm">${escapeHtml(item.docType)}</span>
              ${item.isSample ? `<span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-black/10 text-[#0B3B2E]">Mẫu</span>` : ''}
            </div>
            <div class="relative z-10 my-auto text-center px-2">
              <div class="w-12 h-12 mx-auto rounded-2xl text-white flex items-center justify-center shadow-md mb-3" style="background:${sub.color}">
                <i data-lucide="${iconName}" class="w-6 h-6"></i>
              </div>
              <div class="text-[13px] font-extrabold text-[#0B3B2E] leading-snug line-clamp-3">${escapeHtml(item.title)}</div>
            </div>
            <div class="text-[10.5px] font-semibold text-[#102A23]/75 relative z-10 truncate">${escapeHtml(top.name)}</div>
          </div>

          <div class="p-3.5 flex flex-col gap-2 flex-1 justify-between">
            <div>
              <h3 onclick="${clickAttr}" class="cursor-pointer text-[13.5px] font-bold text-[#102A23] dark:text-white line-clamp-2 hover:text-[#1E8A6A]">${escapeHtml(item.title)}</h3>
              <div class="text-[11px] text-[#567068] mt-1">Cập nhật: ${formatDateVN(item.updatedAt)} • ${escapeHtml(item.meta)}</div>
            </div>
            <button type="button" onclick="${clickAttr}" class="w-full py-1.5 rounded-xl bg-[#E6F7F1] dark:bg-slate-700 hover:bg-[#0F4C3A] hover:text-white text-[#0F4C3A] dark:text-emerald-200 text-[12px] font-bold transition">
              Mở tài liệu
            </button>
          </div>
        </div>
      `;
    }

    function renderDocRowHtml(item, sub) {
      const top = getTopicById(item.topicId);
      const isNote = item.kind === 'note';
      const clickAttr = isNote ? `openNoteFromLibrary('${item.id}')` : `openAttachmentModal('${item.id}')`;
      return `
        <div onclick="${clickAttr}" class="cursor-pointer glass-card p-3.5 flex items-center justify-between gap-4 hover:border-[#1E8A6A] transition">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0" style="background:${sub.color}">
              <i data-lucide="${isNote ? 'file-text' : 'file'}" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <div class="text-[14px] font-bold text-[#102A23] dark:text-white truncate">${escapeHtml(item.title)}</div>
              <div class="text-[12px] text-[#567068]">${escapeHtml(top.name)} • ${escapeHtml(item.docType)} • ${formatDateVN(item.updatedAt)}</div>
            </div>
          </div>
          <span class="shrink-0 text-[12px] font-bold text-[#0F4C3A] dark:text-emerald-300 px-3 py-1 rounded-xl bg-[#E6F7F1] dark:bg-slate-700">Mở</span>
        </div>
      `;
    }

    function openNoteFromLibrary(noteId) {
      UI.notesActiveNoteId = noteId;
      UI.notesEditorMode = false;
      navigateTo('notes');
    }

    function triggerFileUpload() {
      const input = document.getElementById('globalFileInput');
      if (input) { input.value = ''; input.click(); }
    }

    async function handleDirectFileUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      let docType = 'Tài liệu tham khảo';
      if (ext === 'pdf') docType = 'PDF';
      else if (ext === 'ppt' || ext === 'pptx') docType = 'Slide';
      else if (ext === 'doc' || ext === 'docx') docType = 'Word';
      else if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') docType = 'Hình ảnh';

      const subId = UI.libFilterSubject !== 'all' ? UI.libFilterSubject : (APP_STATE.subjects[0]?.id || 'sub_physio');
      const topId = APP_STATE.topics.find(t => t.subjectId === subId)?.id || '';
      const id = uid('doc');
      const saved = await saveBlob(id, file);
      const sizeStr = file.size > 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;

      APP_STATE.attachments.unshift({
        id,
        subjectId: subId,
        topicId: topId,
        title: file.name,
        docType,
        fileSize: sizeStr,
        updatedAt: todayISO(),
        isSample: false,
        ext,
        hasBlob: saved,
      });
      await persistState();
      showToast(`Đã lưu "${file.name}" vào thư viện!`);
      navigateTo('library');
    }

    async function openAttachmentModal(id) {
      const att = APP_STATE.attachments.find(a => a.id === id);
      if (!att) return;
      const sub = getSubjectById(att.subjectId);
      const blobRec = att.hasBlob ? await getBlobRecord(att.id) : null;
      let previewHtml = `<div class="p-8 rounded-2xl bg-[#F3FAF7] dark:bg-slate-800 text-center space-y-2"><i data-lucide="file-text" class="w-12 h-12 mx-auto text-[#1E8A6A]"></i><p class="text-[14px] font-semibold text-[#102A23] dark:text-white">${att.isSample ? 'Tài liệu mẫu minh họa giao diện thư viện' : 'Không thể xem trước định dạng này trực tiếp'}</p><p class="text-[12px] text-[#567068]">Bạn có thể tải tệp thật (PDF/PNG/JPG) từ nút Tải tài liệu để xem trước trực tiếp.</p></div>`;
      let downloadUrl = null;
      if (blobRec && blobRec.blob) {
        downloadUrl = URL.createObjectURL(blobRec.blob);
        if (blobRec.type.includes('pdf')) {
          previewHtml = `<iframe src="${downloadUrl}" class="w-full h-[420px] rounded-2xl border border-[#DCECE6]"></iframe>`;
        } else if (blobRec.type.startsWith('image/')) {
          previewHtml = `<img src="${downloadUrl}" alt="${escapeHtml(att.title)}" class="max-h-[420px] mx-auto rounded-2xl shadow-md" />`;
        }
      }

      openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white" style="background:${sub.color}">${escapeHtml(sub.name)} • ${escapeHtml(att.docType)}</span>
              <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white mt-2">${escapeHtml(att.title)}</h2>
              <p class="text-[12px] text-[#567068]">Dung lượng: ${escapeHtml(att.fileSize)} • Cập nhật: ${formatDateVN(att.updatedAt)}</p>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"><i data-lucide="x" class="w-5 h-5"></i></button>
          </div>
          ${previewHtml}
          <div class="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#DCECE6] dark:border-slate-700">
            <button type="button" onclick="confirmDeleteAttachment('${att.id}')" class="px-4 py-2 rounded-xl bg-[#FFE7EB] text-[#D32F45] text-[13px] font-bold hover:bg-rose-200 transition">Xóa tài liệu</button>
            <div class="flex gap-2">
              ${downloadUrl ? `<a href="${downloadUrl}" download="${escapeHtml(att.title)}" class="px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold inline-flex items-center gap-1.5"><i data-lucide="download" class="w-4 h-4"></i> Tải về</a>` : ''}
              <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Đóng</button>
            </div>
          </div>
        </div>
      `, 'max-w-3xl');
    }

    function confirmDeleteAttachment(id) {
      const att = APP_STATE.attachments.find(a => a.id === id);
      if (!att) return;
      openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[#FFE7EB] text-[#D32F45] flex items-center justify-center shrink-0">
                <i data-lucide="trash-2" class="w-5 h-5"></i>
              </div>
              <div>
                <h3 class="text-[19px] font-extrabold text-[#D32F45]">Xác nhận xóa tài liệu?</h3>
                <p class="text-[12.5px] text-[#567068] mt-0.5">Hành động này không thể hoàn tác.</p>
              </div>
            </div>
            <button type="button" onclick="openAttachmentModal('${id}')" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <div class="p-3.5 rounded-xl bg-[#F3FAF7] dark:bg-slate-800 border border-[#DCECE6] dark:border-slate-700">
            <div class="text-[13.5px] font-bold text-[#0B3B2E] dark:text-white">${escapeHtml(att.title)}</div>
            <div class="text-[12px] text-[#567068] mt-0.5">${escapeHtml(att.docType)} • ${escapeHtml(att.fileSize)}</div>
          </div>
          <p class="text-[13px] text-[#567068] dark:text-slate-300">Bạn có chắc chắn muốn xóa tài liệu này khỏi thư viện không?</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="openAttachmentModal('${id}')" class="px-4 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 text-[13px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">Hủy</button>
            <button type="button" onclick="deleteAttachment('${id}')" class="px-5 py-2 rounded-xl bg-[#D32F45] hover:bg-rose-700 text-white text-[13px] font-bold transition shadow-sm">Xác nhận xóa</button>
          </div>
        </div>
      `);
    }

    async function deleteAttachment(id) {
      APP_STATE.attachments = APP_STATE.attachments.filter(a => a.id !== id);
      await deleteBlob(id);
      await persistState();
      closeModal();
      renderLibraryPage();
      showToast('Đã xóa tài liệu khỏi thư viện.');
    }

    // =========================================================================
    // 10. NOTES MANAGEMENT (MÔN HỌC → CHỦ ĐỀ → BÀI SOẠN + NOTION-LIKE EDITOR)
    // =========================================================================
    function renderNotesPage() {
      const container = document.getElementById('page-notes');
      if (!container) return;

      const subjects = APP_STATE.subjects;
      const filteredTopics = UI.notesSelectedSubject === 'all'
        ? APP_STATE.topics
        : APP_STATE.topics.filter(t => t.subjectId === UI.notesSelectedSubject);
      const filteredNotes = APP_STATE.notes.filter(n => {
        if (UI.notesSelectedSubject !== 'all' && n.subjectId !== UI.notesSelectedSubject) return false;
        if (UI.notesSelectedTopic !== 'all' && n.topicId !== UI.notesSelectedTopic) return false;
        return true;
      });

      let activeNote = APP_STATE.notes.find(n => n.id === UI.notesActiveNoteId) || filteredNotes[0] || null;
      if (activeNote) UI.notesActiveNoteId = activeNote.id;

      container.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Quản lý bài soạn</h1>
            <p class="text-[14px] text-[#567068] mt-1">Cấu trúc hệ thống: <strong>Môn học → Chủ đề → Bài soạn</strong></p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="openSubjectModal()" class="px-3.5 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[13px] font-semibold hover:bg-[#E6F7F1]">+ Môn học</button>
            <button type="button" onclick="openTopicModal()" class="px-3.5 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[13px] font-semibold hover:bg-[#E6F7F1]">+ Chủ đề</button>
            <button type="button" onclick="openNewNoteEditor()" class="px-4 py-2 rounded-xl bg-[#F36B61] hover:bg-[#e55a50] text-white text-[13px] font-bold shadow-sm">+ Viết bài soạn</button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- Left hierarchy list -->
          <div class="lg:col-span-4 glass-card p-4 space-y-4">
            <div class="space-y-2">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#567068]">Lọc theo Môn học</div>
              <select onchange="UI.notesSelectedSubject=this.value;UI.notesSelectedTopic='all';UI.notesEditorMode=false;renderNotesPage()" class="w-full text-[13px] font-semibold px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                <option value="all">Tất cả môn học (${subjects.length})</option>
                ${subjects.map(s => `<option value="${s.id}" ${UI.notesSelectedSubject===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="space-y-2">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#567068]">Lọc theo Chủ đề</div>
              <select onchange="UI.notesSelectedTopic=this.value;UI.notesEditorMode=false;renderNotesPage()" class="w-full text-[13px] font-semibold px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                <option value="all">Tất cả chủ đề (${filteredTopics.length})</option>
                ${filteredTopics.map(t => `<option value="${t.id}" ${UI.notesSelectedTopic===t.id?'selected':''}>${escapeHtml(t.name)}</option>`).join('')}
              </select>
            </div>

            <div class="space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
              ${filteredNotes.length ? filteredNotes.map(n => {
                const sub = getSubjectById(n.subjectId);
                const isAct = activeNote && activeNote.id === n.id && !UI.notesEditorMode;
                return `
                  <button type="button" onclick="UI.notesActiveNoteId='${n.id}';UI.notesEditorMode=false;renderNotesPage()"
                    class="w-full text-left p-3 rounded-xl border transition ${isAct ? 'border-[#0F4C3A] bg-[#E6F7F1] dark:bg-emerald-900/40' : 'border-[#DCECE6] dark:border-slate-700 bg-white/80 dark:bg-slate-800/50 hover:bg-[#E6F7F1]/40'}">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="w-2 h-2 rounded-full" style="background:${sub.color}"></span>
                      <span class="text-[11px] font-bold" style="color:${sub.color}">${escapeHtml(sub.name)}</span>
                      <span class="ml-auto text-[10.5px] text-[#567068]">${n.mastery || 0}%</span>
                    </div>
                    <div class="text-[13.5px] font-bold text-[#102A23] dark:text-white line-clamp-2">${escapeHtml(n.title)}</div>
                  </button>
                `;
              }).join('') : `<p class="text-[13px] text-[#567068] text-center py-6">Chưa có bài soạn nào.</p>`}
            </div>
          </div>

          <!-- Right Detail / Editor Panel -->
          <div class="lg:col-span-8">
            ${UI.notesEditorMode ? renderNoteEditorHtml(activeNote) : (activeNote ? renderNoteDetailHtml(activeNote) : `<div class="glass-card p-10 text-center text-[#567068]">Chọn một bài soạn bên trái hoặc nhấn <strong>+ Viết bài soạn</strong> để bắt đầu.</div>`)}
          </div>
        </div>
      `;
    }

    function renderNoteDetailHtml(note) {
      const sub = getSubjectById(note.subjectId);
      const top = getTopicById(note.topicId);
      const stLabels = { not_started: 'Chưa học', learning: 'Đang học', learned: 'Đã học' };
      return `
        <div class="glass-card p-6 md:p-7 space-y-5">
          <!-- Breadcrumb -->
          <div class="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#567068]">
            <div class="flex items-center gap-1.5 font-semibold">
              <span style="color:${sub.color}">${escapeHtml(sub.name)}</span>
              <span>→</span>
              <span>${escapeHtml(top.name)}</span>
              <span>→</span>
              <span class="text-[#0B3B2E] dark:text-white font-bold truncate max-w-[200px]">${escapeHtml(note.title)}</span>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F7F1] text-[#14634C]">${stLabels[note.status] || 'Đang học'}</span>
          </div>

          <h2 class="text-[24px] md:text-[28px] font-extrabold text-[#0B3B2E] dark:text-white leading-tight">${escapeHtml(note.title)}</h2>

          <div class="flex flex-wrap gap-1.5">
            ${(note.tags || []).map(tag => `<span class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FFE7EB]/70 text-[#D32F45]">#${escapeHtml(tag)}</span>`).join('')}
          </div>

          <div class="grid grid-cols-1 xl:grid-cols-4 gap-5 pt-2">
            <!-- Main Content -->
            <div class="xl:col-span-3 note-content text-[14.5px] text-[#102A23] dark:text-slate-100 bg-white/75 dark:bg-slate-900/40 rounded-2xl p-5 border border-[#DCECE6] dark:border-slate-700">
              ${note.content || '<p>Chưa có nội dung.</p>'}
            </div>

            <!-- Right Metadata Sidebar -->
            <div class="space-y-3 bg-[#F3FAF7] dark:bg-slate-800/70 rounded-2xl p-4 border border-[#DCECE6] dark:border-slate-700 text-[12.5px]">
              <div class="font-extrabold text-[#0B3B2E] dark:text-white uppercase text-[11px] tracking-wider">Thông tin bài soạn</div>
              <div><span class="text-[#567068]">Ngày tạo:</span> <strong class="block">${formatDateVN(note.createdAt)}</strong></div>
              <div><span class="text-[#567068]">Cập nhật:</span> <strong class="block">${formatDateVN(note.updatedAt)}</strong></div>
              <div><span class="text-[#567068]">Ôn tiếp theo:</span> <strong class="block text-[#D32F45]">${formatDateVN(note.nextReviewDate)}</strong></div>
              <div>
                <div class="flex justify-between mb-1"><span class="text-[#567068]">Thành thạo</span><strong>${note.mastery || 0}%</strong></div>
                <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div class="h-full rounded-full" style="width:${note.mastery || 0}%;background:${sub.color}"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Actions -->
          <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DCECE6] dark:border-slate-700">
            <button type="button" onclick="confirmDeleteNote('${note.id}')" class="px-3.5 py-2 rounded-xl bg-[#FFE7EB] text-[#D32F45] text-[12.5px] font-bold hover:bg-rose-200 transition">Xóa bài</button>
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="UI.notesEditorMode=true;renderNotesPage()" class="px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5"><i data-lucide="edit-3" class="w-3.5 h-3.5"></i> Chỉnh sửa</button>
              <button type="button" onclick="markNoteLearned('${note.id}')" class="px-4 py-2 rounded-xl bg-[#E7F9F4] text-[#047857] text-[12.5px] font-bold">✓ Đánh dấu đã học</button>
              <button type="button" onclick="scheduleNoteReview('${note.id}')" class="px-4 py-2 rounded-xl bg-[#E6F7F1] text-[#14634C] text-[12.5px] font-bold">Lên lịch ôn tập</button>
            </div>
          </div>
        </div>
      `;
    }

    function openNewNoteEditor() {
      UI.notesActiveNoteId = '__NEW__';
      UI.notesEditorMode = true;
      navigateTo('notes');
    }

    function renderNoteEditorHtml(existingNote) {
      const isNew = UI.notesActiveNoteId === '__NEW__' || !existingNote;
      const n = isNew ? {
        title: '',
        subjectId: UI.notesSelectedSubject !== 'all' ? UI.notesSelectedSubject : (APP_STATE.subjects[0]?.id || ''),
        topicId: '',
        tags: [],
        content: '<h2>Mục tiêu bài học</h2><ul><li>Điểm trọng tâm 1</li></ul>',
      } : existingNote;

      const topicsForSub = APP_STATE.topics.filter(t => t.subjectId === n.subjectId);

      return `
        <div class="glass-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">${isNew ? 'Viết bài soạn mới' : 'Chỉnh sửa bài soạn'}</h2>
            <button type="button" onclick="UI.notesEditorMode=false;renderNotesPage()" class="text-[13px] font-semibold text-[#567068] hover:text-[#D32F45]">Hủy</button>
          </div>

          <input id="ed_title" type="text" value="${escapeHtml(n.title)}" placeholder="Tên bài soạn (vd: Sinh lý điều hòa huyết áp)..."
            class="w-full text-[18px] font-extrabold px-4 py-3 rounded-2xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[#0B3B2E] dark:text-white" />

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select id="ed_subject" onchange="updateEditorTopics()" class="text-[13px] px-3 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
              ${APP_STATE.subjects.map(s => `<option value="${s.id}" ${s.id===n.subjectId?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
            <select id="ed_topic" class="text-[13px] px-3 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
              ${topicsForSub.map(t => `<option value="${t.id}" ${t.id===n.topicId?'selected':''}>${escapeHtml(t.name)}</option>`).join('')}
            </select>
            <input id="ed_tags" type="text" value="${escapeHtml((n.tags||[]).join(', '))}" placeholder="Tags cách nhau bởi dấu phẩy"
              class="text-[13px] px-3 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800" />
          </div>

          <!-- Notion-like Formatting Toolbar -->
          <div class="flex flex-wrap gap-1 p-2 rounded-xl bg-[#E6F7F1]/70 dark:bg-slate-800 border border-[#DCECE6] dark:border-slate-700">
            ${[
              ['H2', "execEditorCmd('formatBlock','H2')"],
              ['B', "execEditorCmd('bold')"],
              ['I', "execEditorCmd('italic')"],
              ['U', "execEditorCmd('underline')"],
              ['Highlight', "execEditorCmd('hiliteColor','#FEF08A')"],
              ['• List', "execEditorCmd('insertUnorderedList')"],
              ['1. List', "execEditorCmd('insertOrderedList')"],
              ['Quote', "execEditorCmd('formatBlock','BLOCKQUOTE')"],
              ['+ Bảng', "insertEditorTable()"],
              ['+ Checklist', "insertEditorChecklist()"],
              ['+ Công thức', "insertEditorFormula()"],
            ].map(([lbl, fn]) => `<button type="button" onclick="${fn}" class="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 hover:bg-[#0F4C3A] hover:text-white text-[12px] font-bold transition">${lbl}</button>`).join('')}
          </div>

          <div id="ed_content" contenteditable="true" class="note-editor-area note-content min-h-[260px] p-4 rounded-2xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-900/60 text-[14.5px]">${n.content}</div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="saveNoteFromEditor(${isNew ? 'true' : 'false'})" class="px-6 py-2.5 rounded-xl bg-[#0F4C3A] hover:bg-[#14634C] text-white text-[13.5px] font-bold shadow-md transition">
              Lưu bài soạn
            </button>
          </div>
        </div>
      `;
    }

    function updateEditorTopics() {
      const subId = document.getElementById('ed_subject')?.value;
      const topSel = document.getElementById('ed_topic');
      if (!topSel) return;
      const list = APP_STATE.topics.filter(t => t.subjectId === subId);
      topSel.innerHTML = list.map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
    }

    function execEditorCmd(cmd, val = null) {
      document.execCommand(cmd, false, val);
      document.getElementById('ed_content')?.focus();
    }
    function insertEditorTable() {
      document.execCommand('insertHTML', false, `<table><tr><th>Khái niệm</th><th>Cơ chế / Ghi nhớ</th></tr><tr><td>Mục 1</td><td>Nội dung</td></tr></table><p></p>`);
    }
    function insertEditorChecklist() {
      document.execCommand('insertHTML', false, `<ul><li><input type="checkbox" /> Nhiệm vụ ôn tập cần hoàn thành</li></ul>`);
    }
    function insertEditorFormula() {
      document.execCommand('insertHTML', false, `<p><code>Công thức: CO = HR × SV (ml/phút)</code></p>`);
    }

    async function saveNoteFromEditor(isNew) {
      const title = (document.getElementById('ed_title')?.value || '').trim();
      const subjectId = document.getElementById('ed_subject')?.value;
      const topicId = document.getElementById('ed_topic')?.value;
      const tags = (document.getElementById('ed_tags')?.value || '').split(',').map(s => s.trim()).filter(Boolean);
      const content = document.getElementById('ed_content')?.innerHTML || '';
      if (!title) return showToast('Vui lòng nhập tên bài soạn.', 'error');

      if (isNew) {
        const id = uid('note');
        APP_STATE.notes.unshift({
          id, title, subjectId, topicId, tags, content,
          docType: 'Bài soạn', status: 'learning', mastery: 40, reviewStage: 0,
          nextReviewDate: addDaysISO(todayISO(), 1), createdAt: todayISO(), updatedAt: todayISO(), attachmentIds: []
        });
        UI.notesActiveNoteId = id;
        showToast('Đã tạo bài soạn mới!');
      } else {
        const idx = APP_STATE.notes.findIndex(x => x.id === UI.notesActiveNoteId);
        if (idx >= 0) {
          APP_STATE.notes[idx] = { ...APP_STATE.notes[idx], title, subjectId, topicId, tags, content, updatedAt: todayISO() };
          showToast('Đã cập nhật bài soạn!');
        }
      }
      UI.notesEditorMode = false;
      await persistState();
      renderNotesPage();
    }

    async function markNoteLearned(id) {
      const n = APP_STATE.notes.find(x => x.id === id);
      if (!n) return;
      n.status = 'learned';
      n.mastery = Math.max(n.mastery || 0, 80);
      n.updatedAt = todayISO();
      await persistState();
      renderNotesPage();
      showToast('Đã đánh dấu đã học bài này!');
    }

    async function scheduleNoteReview(id) {
      const n = APP_STATE.notes.find(x => x.id === id);
      if (!n) return;
      const nextDate = addDaysISO(todayISO(), 1);
      n.nextReviewDate = nextDate;
      APP_STATE.events.push({
        id: uid('ev_rev'),
        title: `Ôn tập: ${n.title}`,
        subjectId: n.subjectId,
        topicId: n.topicId,
        date: nextDate,
        startTime: '20:00',
        endTime: '20:30',
        type: 'review',
        status: 'not_started',
        priority: 'medium',
        linkedNoteIds: [n.id],
        notes: 'Lịch ôn tập lặp lại ngắt quãng từ bài soạn.',
        recurrence: 'none',
        agenda: [{ time: '20:00–20:30', content: 'Ôn lại kiến thức trọng tâm & tự kiểm tra' }],
        reflection: null,
      });
      await persistState();
      showToast(`Đã lên lịch ôn tập vào ${formatDateVN(nextDate)}!`);
    }

    function confirmDeleteNote(id) {
      const note = APP_STATE.notes.find(n => n.id === id);
      if (!note) return;
      openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[#FFE7EB] text-[#D32F45] flex items-center justify-center shrink-0">
                <i data-lucide="trash-2" class="w-5 h-5"></i>
              </div>
              <div>
                <h3 class="text-[19px] font-extrabold text-[#D32F45]">Xác nhận xóa bài soạn?</h3>
                <p class="text-[12.5px] text-[#567068] mt-0.5">Hành động này không thể hoàn tác.</p>
              </div>
            </div>
            <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <div class="p-3.5 rounded-xl bg-[#F3FAF7] dark:bg-slate-800 border border-[#DCECE6] dark:border-slate-700 text-[13.5px] font-bold text-[#0B3B2E] dark:text-white">
            ${escapeHtml(note.title)}
          </div>
          <p class="text-[13px] text-[#567068] dark:text-slate-300">Bạn có chắc chắn muốn xóa bài soạn này khỏi hệ thống và lịch ôn tập không?</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 text-[13px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">Hủy</button>
            <button type="button" onclick="deleteNote('${id}')" class="px-5 py-2 rounded-xl bg-[#D32F45] hover:bg-rose-700 text-white text-[13px] font-bold transition shadow-sm">Xác nhận xóa</button>
          </div>
        </div>
      `);
    }

    async function deleteNote(id) {
      APP_STATE.notes = APP_STATE.notes.filter(n => n.id !== id);
      UI.notesActiveNoteId = APP_STATE.notes[0]?.id || null;
      await persistState();
      closeModal();
      renderNotesPage();
      updateHeaderAndNotifs();
      showToast('Đã xóa bài soạn.');
    }

    function openSubjectModal() {
      openModal(`
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="text-[19px] font-extrabold text-[#0B3B2E] dark:text-white">Thêm môn học mới</h3>
            <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <input id="sub_name" placeholder="Tên môn học (vd: Nhi khoa)" class="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px]" />
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-[12px] font-bold text-[#567068]">Màu nhận diện</label>
              <input id="sub_color" type="color" value="#1E8A6A" class="w-full h-10 rounded-xl mt-1 cursor-pointer" />
            </div>
            <div>
              <label class="text-[12px] font-bold text-[#567068]">Biểu tượng</label>
              <select id="sub_icon" class="w-full h-10 px-2 rounded-xl border border-[#DCECE6] mt-1 bg-white dark:bg-slate-800 text-[13px]">
                ${SUBJECT_ICONS.map(ic => `<option value="${ic}">${ic}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Hủy</button>
            <button type="button" onclick="createSubject()" class="px-5 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">Tạo môn học</button>
          </div>
        </div>
      `);
    }

    async function createSubject() {
      const name = (document.getElementById('sub_name')?.value || '').trim();
      const color = document.getElementById('sub_color')?.value || '#1E8A6A';
      const icon = document.getElementById('sub_icon')?.value || 'heart-pulse';
      if (!name) return showToast('Vui lòng nhập tên môn học.', 'error');
      const id = uid('sub');
      APP_STATE.subjects.push({ id, name, color, icon, description: '' });
      APP_STATE.topics.push({ id: uid('top'), subjectId: id, name: 'Tổng quan', order: 1 });
      await persistState();
      closeModal();
      renderCurrentPage();
      showToast(`Đã thêm môn học "${name}"!`);
    }

    function openTopicModal() {
      openModal(`
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="text-[19px] font-extrabold text-[#0B3B2E] dark:text-white">Thêm chủ đề mới</h3>
            <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <select id="top_sub" class="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[13.5px]">
            ${APP_STATE.subjects.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
          </select>
          <input id="top_name" placeholder="Tên chủ đề (vd: Cấp cứu nội khoa)" class="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px]" />
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Hủy</button>
            <button type="button" onclick="createTopic()" class="px-5 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">Thêm chủ đề</button>
          </div>
        </div>
      `);
    }

    async function createTopic() {
      const subjectId = document.getElementById('top_sub')?.value;
      const name = (document.getElementById('top_name')?.value || '').trim();
      if (!name) return showToast('Vui lòng nhập tên chủ đề.', 'error');
      APP_STATE.topics.push({ id: uid('top'), subjectId, name, order: APP_STATE.topics.length + 1 });
      await persistState();
      closeModal();
      renderNotesPage();
      showToast(`Đã thêm chủ đề "${name}"!`);
    }

    // =========================================================================
    // 11. DASHBOARD & ANALYTICS (LIVE CHARTS + 35-DAY HEATMAP + MASTERY)
    // =========================================================================
    function renderDashboardPage() {
      const container = document.getElementById('page-dashboard');
      if (!container) return;

      const totalHours = getTotalHours();
      const streak = computeStreak();
      const noteCount = APP_STATE.notes.length;
      const learnedCount = APP_STATE.notes.filter(n => n.status === 'learned').length;
      const pendingTasks = APP_STATE.tasks.filter(t => !t.done).length;
      const dueReviews = getDueReviewNotes().length;

      // Build 35-day heatmap cells
      const sessionByDate = {};
      APP_STATE.studySessions.forEach(s => {
        sessionByDate[s.date] = (sessionByDate[s.date] || 0) + (Number(s.durationMinutes) || 0);
      });
      const heatmapCells = [];
      for (let i = 34; i >= 0; i--) {
        const iso = addDaysISO(todayISO(), -i);
        const mins = sessionByDate[iso] || 0;
        let bg = '#DCECE6';
        if (mins >= 140) bg = '#083328';
        else if (mins >= 100) bg = '#1E8A6A';
        else if (mins >= 60) bg = '#34D399';
        else if (mins > 0) bg = '#A7F3D0';
        heatmapCells.push(`<div title="${formatDateVN(iso)}: ${mins} phút" class="h-8 rounded-lg transition hover:scale-105 cursor-pointer flex items-center justify-center text-[10px] font-bold ${mins >= 100 ? 'text-white' : 'text-[#102A23]'}" style="background:${bg}">${new Date(iso).getDate()}</div>`);
      }

      container.innerHTML = `
        <div>
          <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Tiến độ & Phân tích học tập</h1>
          <p class="text-[14px] text-[#567068] mt-1">Số liệu được tính toán trực tiếp từ các buổi học, bài soạn và lịch ôn tập thực tế.</p>
        </div>

        <!-- 6 KPI Cards -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          ${[
            ['Tổng giờ học', `${totalHours}h`, 'clock', '#1E8A6A', '#E6F7F1'],
            ['Chuỗi ngày học', `${streak} ngày`, 'flame', '#EA580C', '#FFEDD5'],
            ['Số bài soạn', `${noteCount}`, 'notebook-pen', '#7C3AED', '#F3E8FF'],
            ['Đã hoàn thành', `${learnedCount}`, 'check-circle-2', '#059669', '#E7F9F4'],
            ['Nhiệm vụ còn lại', `${pendingTasks}`, 'list-todo', '#D32F45', '#FFE7EB'],
            ['Cần ôn tập', `${dueReviews}`, 'brain-circuit', '#DB2777', '#FCE7F3'],
          ].map(([label, val, icon, color, bg]) => `
            <div class="glass-card p-4">
              <div class="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style="background:${bg};color:${color}">
                <i data-lucide="${icon}" class="w-4 h-4"></i>
              </div>
              <div class="text-[22px] font-extrabold text-[#0B3B2E] dark:text-white leading-none">${val}</div>
              <div class="text-[11.5px] font-semibold text-[#567068] mt-1.5">${label}</div>
            </div>
          `).join('')}
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card p-5">
            <h2 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white mb-3">Xu hướng thời gian học (14 ngày gần nhất)</h2>
            <div class="relative h-64"><canvas id="chartTrend"></canvas></div>
          </div>
          <div class="glass-card p-5">
            <h2 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white mb-3">Phân bổ học tập theo ngày trong tuần</h2>
            <div class="relative h-64"><canvas id="chartWeekly"></canvas></div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="glass-card p-5 lg:col-span-2">
            <h2 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white mb-3">Tiến độ thành thạo theo môn học</h2>
            <div class="relative h-64"><canvas id="chartSubjects"></canvas></div>
          </div>

          <div class="glass-card p-5 space-y-3">
            <h2 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white">Heatmap 35 ngày gần nhất</h2>
            <div class="grid grid-cols-7 gap-1.5">${heatmapCells.join('')}</div>
            <div class="flex items-center justify-between text-[11px] text-[#567068] pt-1">
              <span>Ít</span>
              <div class="flex gap-1">
                <span class="w-3.5 h-3.5 rounded bg-[#DCECE6]"></span>
                <span class="w-3.5 h-3.5 rounded bg-[#A7F3D0]"></span>
                <span class="w-3.5 h-3.5 rounded bg-[#34D399]"></span>
                <span class="w-3.5 h-3.5 rounded bg-[#1E8A6A]"></span>
                <span class="w-3.5 h-3.5 rounded bg-[#083328]"></span>
              </div>
              <span>Nhiều</span>
            </div>
          </div>
        </div>

        <!-- Topic Mastery Progress Bars -->
        <div class="glass-card p-6">
          <h2 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white mb-4">Mức độ thành thạo các môn học</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${APP_STATE.subjects.map(sub => {
              const ns = APP_STATE.notes.filter(n => n.subjectId === sub.id);
              const avg = ns.length ? Math.round(ns.reduce((a, b) => a + (b.mastery || 0), 0) / ns.length) : 0;
              return `
                <div class="space-y-1.5">
                  <div class="flex justify-between text-[13px] font-bold">
                    <span class="text-[#102A23] dark:text-white">${escapeHtml(sub.name)} (${ns.length} bài)</span>
                    <span style="color:${sub.color}">${avg}%</span>
                  </div>
                  <div class="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-500" style="width:${avg}%;background:${sub.color}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      initDashboardCharts();
    }

    function initDashboardCharts() {
      if (!window.Chart) return;
      Object.values(charts).forEach(c => { try { c.destroy(); } catch {} });
      charts = {};
      const textColor = UI.darkMode ? '#CBD5E1' : '#567068';
      const gridColor = UI.darkMode ? 'rgba(110,231,183,0.12)' : 'rgba(220,236,230,0.85)';

      // 1. Trend (14 days)
      const labels14 = [];
      const data14 = [];
      for (let i = 13; i >= 0; i--) {
        const iso = addDaysISO(todayISO(), -i);
        labels14.push(`${iso.slice(8, 10)}/${iso.slice(5, 7)}`);
        const mins = APP_STATE.studySessions.filter(s => s.date === iso).reduce((a, b) => a + b.durationMinutes, 0);
        data14.push(+(mins / 60).toFixed(2));
      }
      const c1 = document.getElementById('chartTrend');
      if (c1) {
        charts.trend = new Chart(c1, {
          type: 'line',
          data: {
            labels: labels14,
            datasets: [{
              label: 'Giờ học',
              data: data14,
              borderColor: '#1E8A6A',
              backgroundColor: 'rgba(16, 185, 129, 0.16)',
              fill: true,
              tension: 0.38,
              pointRadius: 4,
              pointBackgroundColor: '#F36B61',
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: textColor }, grid: { display: false } },
              y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
            }
          }
        });
      }

      // 2. Weekly Distribution
      const weekTotals = [0, 0, 0, 0, 0, 0, 0];
      APP_STATE.studySessions.forEach(s => {
        const [y, m, d] = s.date.split('-').map(Number);
        const day = (new Date(y, m - 1, d).getDay() + 6) % 7;
        weekTotals[day] += s.durationMinutes / 60;
      });
      const c2 = document.getElementById('chartWeekly');
      if (c2) {
        charts.weekly = new Chart(c2, {
          type: 'bar',
          data: {
            labels: WEEKDAY_SHORT,
            datasets: [{
              label: 'Tổng giờ',
              data: weekTotals.map(v => +v.toFixed(1)),
              backgroundColor: ['#1E8A6A', '#14634C', '#1E8A6A', '#14634C', '#1E8A6A', '#F36B61', '#D32F45'],
              borderRadius: 8,
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: textColor }, grid: { display: false } },
              y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
            }
          }
        });
      }

      // 3. Subject Progress Horizontal Bar
      const subNames = APP_STATE.subjects.map(s => s.name);
      const subColors = APP_STATE.subjects.map(s => s.color);
      const subAvgs = APP_STATE.subjects.map(s => {
        const ns = APP_STATE.notes.filter(n => n.subjectId === s.id);
        return ns.length ? Math.round(ns.reduce((a, b) => a + (b.mastery || 0), 0) / ns.length) : 0;
      });
      const c3 = document.getElementById('chartSubjects');
      if (c3) {
        charts.subjects = new Chart(c3, {
          type: 'bar',
          data: {
            labels: subNames,
            datasets: [{
              label: '% thành thạo',
              data: subAvgs,
              backgroundColor: subColors,
              borderRadius: 8,
            }]
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { max: 100, ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true },
              y: { ticks: { color: textColor }, grid: { display: false } }
            }
          }
        });
      }
    }

    // =========================================================================
    // 12. REVIEW SYSTEM (SPACED REPETITION 1 → 3 → 7 → 14 → 30 DAYS)
    // =========================================================================
    function renderReviewPage() {
      const container = document.getElementById('page-review');
      if (!container) return;

      const due = getDueReviewNotes();
      const intervals = APP_STATE.profile.defaultIntervals || [1, 3, 7, 14, 30];
      const current = due[UI.reviewIndex % Math.max(1, due.length)] || null;

      container.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Trung tâm ôn tập ngắt quãng</h1>
            <p class="text-[14px] text-[#567068] mt-1">Chu kỳ mặc định: <strong>${intervals.join(' → ')} ngày</strong> • Tự động cập nhật sang Lịch học.</p>
          </div>
          <span class="px-4 py-2 rounded-full bg-[#FFE7EB] text-[#D32F45] text-[13px] font-extrabold self-start">${due.length} bài đến hạn hôm nay</span>
        </div>

        ${current ? `
          <div class="glass-card p-6 md:p-8 max-w-3xl mx-auto space-y-6">
            <div class="flex items-center justify-between">
              <span class="text-[12px] font-bold px-3 py-1 rounded-full text-white" style="background:${getSubjectById(current.subjectId).color}">${escapeHtml(getSubjectById(current.subjectId).name)} • ${escapeHtml(getTopicById(current.topicId).name)}</span>
              <span class="text-[12px] font-semibold text-[#567068]">Bài ${(UI.reviewIndex % due.length) + 1} / ${due.length}</span>
            </div>

            <div class="text-center py-4">
              <h2 class="text-[24px] md:text-[28px] font-extrabold text-[#0B3B2E] dark:text-white">${escapeHtml(current.title)}</h2>
              <div class="flex flex-wrap justify-center gap-1.5 mt-3">
                ${(current.tags || []).map(t => `<span class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E6F7F1] text-[#14634C]">#${escapeHtml(t)}</span>`).join('')}
              </div>
            </div>

            ${UI.reviewRevealed ? `
              <div class="note-content p-5 rounded-2xl bg-[#F3FAF7] dark:bg-slate-800/80 border border-[#DCECE6] dark:border-slate-700 text-[14.5px]">
                ${current.content}
              </div>
              <div class="space-y-2.5">
                <div class="text-center text-[12.5px] font-bold text-[#567068]">Bạn nhớ bài này ở mức nào?</div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button type="button" onclick="rateReview('${current.id}', 'again')" class="py-3 rounded-xl bg-[#FFE7EB] text-[#D32F45] font-extrabold text-[13px] hover:bg-rose-200 transition">Chưa nhớ<br><span class="text-[11px] font-semibold">+1 ngày</span></button>
                  <button type="button" onclick="rateReview('${current.id}', 'hard')" class="py-3 rounded-xl bg-[#FFEDD5] text-[#C2410C] font-extrabold text-[13px] hover:bg-orange-200 transition">Khó<br><span class="text-[11px] font-semibold">+${intervals[1]||3} ngày</span></button>
                  <button type="button" onclick="rateReview('${current.id}', 'good')" class="py-3 rounded-xl bg-[#E6F7F1] text-[#14634C] font-extrabold text-[13px] hover:bg-emerald-200 transition">Tốt<br><span class="text-[11px] font-semibold">+${intervals[2]||7} ngày</span></button>
                  <button type="button" onclick="rateReview('${current.id}', 'easy')" class="py-3 rounded-xl bg-[#E7F9F4] text-[#047857] font-extrabold text-[13px] hover:bg-emerald-200 transition">Rất tốt<br><span class="text-[11px] font-semibold">+${intervals[3]||14} ngày</span></button>
                </div>
              </div>
            ` : `
              <div class="text-center">
                <button type="button" onclick="UI.reviewRevealed=true;renderReviewPage()" class="px-8 py-3.5 rounded-2xl bg-[#0F4C3A] hover:bg-[#14634C] text-white text-[14px] font-bold shadow-md transition">
                  Hiện đáp án & Nội dung bài soạn
                </button>
              </div>
            `}
          </div>
        ` : `
          <div class="glass-card p-10 text-center space-y-2">
            <div class="w-14 h-14 mx-auto rounded-2xl bg-[#E7F9F4] text-[#047857] flex items-center justify-center"><i data-lucide="party-popper" class="w-7 h-7"></i></div>
            <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">Tuyệt vời! Bạn đã ôn hết bài hôm nay.</h2>
            <p class="text-[13.5px] text-[#567068]">Tất cả các bài tiếp theo đã được lên lịch tự động trên Lịch học.</p>
          </div>
        `}

        <!-- Full upcoming schedule table -->
        <div class="glass-card p-6">
          <h3 class="text-[17px] font-extrabold text-[#0B3B2E] dark:text-white mb-3">Danh sách lịch ôn tập tất cả bài soạn</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-[13px] text-left">
              <thead>
                <tr class="border-b border-[#DCECE6] dark:border-slate-700 text-[#567068]">
                  <th class="py-2.5 pr-3">Bài soạn</th>
                  <th class="py-2.5 px-3">Môn học</th>
                  <th class="py-2.5 px-3">Thành thạo</th>
                  <th class="py-2.5 pl-3">Ôn tiếp theo</th>
                </tr>
              </thead>
              <tbody>
                ${APP_STATE.notes.slice().sort((a,b)=>(a.nextReviewDate||'').localeCompare(b.nextReviewDate||'')).map(n => {
                  const isDue = n.nextReviewDate <= todayISO();
                  return `
                    <tr class="border-b border-[#DCECE6]/60 dark:border-slate-700/60">
                      <td class="py-2.5 pr-3 font-bold text-[#102A23] dark:text-white">${escapeHtml(n.title)}</td>
                      <td class="py-2.5 px-3">${escapeHtml(getSubjectById(n.subjectId).name)}</td>
                      <td class="py-2.5 px-3">${n.mastery || 0}%</td>
                      <td class="py-2.5 pl-3 font-bold ${isDue ? 'text-[#D32F45]' : 'text-[#059669]'}">${formatDateVN(n.nextReviewDate)} ${isDue ? '(Đến hạn)' : ''}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    async function rateReview(noteId, rating) {
      const n = APP_STATE.notes.find(x => x.id === noteId);
      if (!n) return;
      const intervals = APP_STATE.profile.defaultIntervals || [1, 3, 7, 14, 30];
      let days = 1;
      if (rating === 'again') { days = intervals[0] || 1; n.mastery = Math.max(20, (n.mastery || 50) - 10); }
      else if (rating === 'hard') { days = intervals[1] || 3; n.mastery = Math.min(100, (n.mastery || 50) + 5); }
      else if (rating === 'good') { days = intervals[2] || 7; n.mastery = Math.min(100, (n.mastery || 50) + 12); }
      else { days = intervals[3] || 14; n.mastery = Math.min(100, (n.mastery || 50) + 20); }

      const nextDate = addDaysISO(todayISO(), days);
      n.nextReviewDate = nextDate;
      n.lastReviewedAt = todayISO();
      n.status = n.mastery >= 75 ? 'learned' : 'learning';

      APP_STATE.events.push({
        id: uid('ev_r'),
        title: `Ôn tập: ${n.title}`,
        subjectId: n.subjectId,
        topicId: n.topicId,
        date: nextDate,
        startTime: '20:00',
        endTime: '20:25',
        type: 'review',
        status: 'not_started',
        priority: 'medium',
        linkedNoteIds: [n.id],
        notes: `Lên lịch tự động sau đánh giá (${rating}).`,
        recurrence: 'none',
        agenda: [{ time: '20:00–20:25', content: 'Ôn lại ý chính & câu hỏi tự kiểm tra' }],
        reflection: null,
      });

      UI.reviewRevealed = false;
      await persistState();
      renderReviewPage();
      updateHeaderAndNotifs();
      showToast(`Đã lên lịch ôn lại sau ${days} ngày (${formatDateVN(nextDate)})!`);
    }

    // =========================================================================
    // 13. SETTINGS & DATA PERSISTENCE
    // =========================================================================
    function renderSettingsPage() {
      const container = document.getElementById('page-settings');
      if (!container) return;
      container.innerHTML = `
        <div>
          <h1 class="text-[28px] md:text-[34px] font-extrabold text-[#0B3B2E] dark:text-white tracking-tight">Cài đặt hệ thống</h1>
          <p class="text-[14px] text-[#567068] mt-1">Quản lý hồ sơ, chu kỳ ôn tập và sao lưu dữ liệu cục bộ (${storageMode}).</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card p-6 space-y-4">
            <h2 class="text-[18px] font-extrabold text-[#0B3B2E] dark:text-white">Thông tin cá nhân</h2>
            <div class="grid grid-cols-3 gap-3">
              <div class="col-span-2">
                <label class="text-[12px] font-bold text-[#567068]">Tên hiển thị</label>
                <input id="set_name" value="${escapeHtml(APP_STATE.profile.name)}" class="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px]" />
              </div>
              <div>
                <label class="text-[12px] font-bold text-[#567068]">Chữ viết tắt</label>
                <input id="set_init" maxlength="3" value="${escapeHtml(APP_STATE.profile.initials)}" class="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px] text-center font-bold uppercase" />
              </div>
            </div>
            <div>
              <label class="text-[12px] font-bold text-[#567068]">Chu kỳ ôn tập mặc định (ngày, cách nhau bởi dấu phẩy)</label>
              <input id="set_intervals" value="${(APP_STATE.profile.defaultIntervals || [1,3,7,14,30]).join(', ')}" class="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px]" />
            </div>
            <button type="button" onclick="saveProfileSettings()" class="px-5 py-2.5 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">Lưu thay đổi</button>
          </div>

          <div class="glass-card p-6 space-y-4">
            <h2 class="text-[18px] font-extrabold text-[#0B3B2E] dark:text-white">Dữ liệu & Sao lưu</h2>
            <div class="grid grid-cols-2 gap-3 text-[13px]">
              <div class="p-3 rounded-xl bg-[#E6F7F1]/70 dark:bg-slate-800"><strong>${APP_STATE.subjects.length}</strong> môn học</div>
              <div class="p-3 rounded-xl bg-[#E7F9F4]/70 dark:bg-slate-800"><strong>${APP_STATE.notes.length}</strong> bài soạn</div>
              <div class="p-3 rounded-xl bg-[#FFE7EB]/70 dark:bg-slate-800"><strong>${APP_STATE.events.length}</strong> sự kiện lịch</div>
              <div class="p-3 rounded-xl bg-[#F3E8FF]/70 dark:bg-slate-800"><strong>${APP_STATE.studySessions.length}</strong> phiên học</div>
            </div>
            <div class="flex flex-wrap gap-2.5 pt-2">
              <button type="button" onclick="exportJsonBackup()" class="px-4 py-2.5 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold inline-flex items-center gap-2"><i data-lucide="download" class="w-4 h-4"></i> Xuất JSON</button>
              <button type="button" onclick="document.getElementById('importJsonInput').click()" class="px-4 py-2.5 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-800 text-[13px] font-bold inline-flex items-center gap-2"><i data-lucide="upload" class="w-4 h-4"></i> Nhập JSON</button>
              <button type="button" onclick="confirmResetDemoData()" class="px-4 py-2.5 rounded-xl bg-[#E6F7F1] text-[#14634C] text-[13px] font-bold">Khôi phục mẫu</button>
              <button type="button" onclick="confirmClearDemoData()" class="px-4 py-2.5 rounded-xl bg-[#FFE7EB] text-[#D32F45] text-[13px] font-bold">Xóa dữ liệu mẫu</button>
            </div>
          </div>
        </div>
      `;
    }

    async function saveProfileSettings() {
      APP_STATE.profile.name = (document.getElementById('set_name')?.value || 'Sinh viên Y').trim();
      APP_STATE.profile.initials = (document.getElementById('set_init')?.value || 'MD').trim().toUpperCase();
      const ivs = (document.getElementById('set_intervals')?.value || '1,3,7,14,30').split(',').map(n => Math.max(1, parseInt(n, 10) || 1));
      APP_STATE.profile.defaultIntervals = ivs;
      await persistState();
      updateHeaderAndNotifs();
      showToast('Đã lưu cài đặt!');
    }

    function exportJsonBackup() {
      const blob = new Blob([JSON.stringify(APP_STATE, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hoc-y-cung-tui-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã xuất tệp sao lưu JSON.');
    }

    function handleImportJson(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed.subjects || !parsed.notes || !parsed.events) throw new Error('Invalid format');
          APP_STATE = parsed;
          await persistState();
          renderCurrentPage();
          showToast('Đã nhập dữ liệu thành công!');
        } catch {
          showToast('Tệp JSON không hợp lệ.', 'error');
        }
      };
      reader.readAsText(file);
    }

    function confirmClearDemoData() {
      openModal(`
        <div class="space-y-4">
          <h3 class="text-[19px] font-extrabold text-[#D32F45]">Xóa toàn bộ dữ liệu mẫu?</h3>
          <p class="text-[13.5px] text-[#567068]">Hành động này sẽ làm trống bài soạn, sự kiện và lịch sử học tập để bạn tự nhập dữ liệu mới. Hãy xuất JSON trước nếu muốn giữ bản sao lưu.</p>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Hủy</button>
            <button type="button" onclick="executeClearDemoData()" class="px-4 py-2 rounded-xl bg-[#D32F45] text-white text-[13px] font-bold">Xác nhận xóa</button>
          </div>
        </div>
      `);
    }

    async function executeClearDemoData() {
      APP_STATE = {
        ...APP_STATE,
        notes: [],
        attachments: [],
        events: [],
        studySessions: [],
        tasks: [],
        hasDemoData: false,
      };
      await persistState();
      closeModal();
      renderCurrentPage();
      showToast('Đã xóa dữ liệu mẫu.');
    }

    function confirmResetDemoData() {
      openModal(`
        <div class="space-y-4">
          <h3 class="text-[19px] font-extrabold text-[#0B3B2E] dark:text-white">Khôi phục dữ liệu mẫu Y khoa?</h3>
          <p class="text-[13.5px] text-[#567068]">Tải lại 6 môn học, 24+ bài soạn, 35+ sự kiện lịch và 35 ngày lịch sử học tập.</p>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Hủy</button>
            <button type="button" onclick="executeResetDemoData()" class="px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">Khôi phục ngay</button>
          </div>
        </div>
      `);
    }

    async function executeResetDemoData() {
      APP_STATE = createDemoData();
      await persistState();
      closeModal();
      renderCurrentPage();
      showToast('Đã khôi phục đầy đủ dữ liệu mẫu!');
    }

    // =========================================================================
    // 14. MODALS: DAY VIEW, STUDY EVENT DETAIL & EVENT FORM
    // =========================================================================
    function openModal(innerHtml, maxWidthCls = 'max-w-lg') {
      const root = document.getElementById('modalRoot');
      if (!root) return;
      root.innerHTML = `<div class="glass-card bg-white dark:bg-[#102E26] w-full ${maxWidthCls} max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-white/80 dark:border-slate-700">${innerHtml}</div>`;
      root.classList.remove('hidden');
      refreshIcons();
    }

    function closeModal() {
      const root = document.getElementById('modalRoot');
      if (root) {
        root.classList.add('hidden');
        root.innerHTML = '';
      }
    }

    function openDayModal(iso) {
      UI.calSelectedDate = iso;
      const dayEvs = APP_STATE.events.filter(e => e.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));
      openModal(`
        <div class="space-y-4">
          <div class="flex items-start justify-between">
            <div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-[#F36B61]">Lịch ngày</span>
              <h2 class="text-[22px] font-extrabold text-[#0B3B2E] dark:text-white">${formatWeekdayDateVN(iso)}</h2>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"><i data-lucide="x" class="w-5 h-5"></i></button>
          </div>
          ${dayEvs.length ? `<div class="space-y-2.5">
            ${dayEvs.map(e => {
              const act = ACTIVITY_TYPES[e.type] || ACTIVITY_TYPES.new;
              const sub = getSubjectById(e.subjectId);
              return `
                <button type="button" onclick="openEventDetailModal('${e.id}')" class="w-full text-left p-3.5 rounded-2xl border border-[#DCECE6] dark:border-slate-700 hover:border-[#1E8A6A] transition flex items-center justify-between gap-3">
                  <div>
                    <div class="text-[12px] font-bold" style="color:${act.color}">${e.startTime} — ${escapeHtml(e.title)}</div>
                    <div class="text-[11.5px] text-[#567068] mt-0.5">${escapeHtml(sub.name)} • ${act.label}</div>
                  </div>
                  <i data-lucide="chevron-right" class="w-4 h-4 text-[#567068]"></i>
                </button>
              `;
            }).join('')}
          </div>` : `<div class="p-6 text-center text-[#567068] bg-[#F3FAF7] dark:bg-slate-800 rounded-2xl text-[13.5px]">Chưa có hoạt động nào trong ngày này.</div>`}
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="openEventFormModal('${iso}')" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#F36B61] text-white text-[13.5px] font-bold hover:bg-[#e55a50] transition">+ Thêm hoạt động</button>
          </div>
        </div>
      `, 'max-w-lg');
    }

    function openEventDetailModal(eventId) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev) return;
      const sub = getSubjectById(ev.subjectId);
      const top = getTopicById(ev.topicId);
      const act = ACTIVITY_TYPES[ev.type] || ACTIVITY_TYPES.new;
      const linkedNotes = (ev.linkedNoteIds || []).map(id => APP_STATE.notes.find(n => n.id === id)).filter(Boolean);
      const agenda = ev.agenda || [];

      openModal(`
        <div class="space-y-5">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white" style="background:${sub.color}">${escapeHtml(sub.name)}</span>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full" style="background:${act.soft};color:${act.text}">${act.label}</span>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${EVENT_STATUS[ev.status]?.cls || ''}">${EVENT_STATUS[ev.status]?.label || ''}</span>
              </div>
              <h2 class="text-[22px] font-extrabold text-[#0B3B2E] dark:text-white">${escapeHtml(ev.title)}</h2>
              <p class="text-[13px] text-[#567068]">Chủ đề: ${escapeHtml(top.name)} • ${formatWeekdayDateVN(ev.date)} • ${ev.startTime}–${ev.endTime}</p>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"><i data-lucide="x" class="w-5 h-5"></i></button>
          </div>

          <!-- Editable Study Agenda Table -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h3 class="text-[14.5px] font-extrabold text-[#0B3B2E] dark:text-white">Lịch trình buổi học (Study Agenda)</h3>
              <button type="button" onclick="addAgendaRow('${ev.id}')" class="text-[12px] font-bold text-[#1E8A6A] hover:underline">+ Thêm mục</button>
            </div>
            <div class="rounded-2xl border border-[#DCECE6] dark:border-slate-700 overflow-hidden">
              <table class="w-full text-[13px]">
                <thead class="bg-[#E6F7F1]/70 dark:bg-slate-800 text-[#0B3B2E] dark:text-white">
                  <tr><th class="py-2 px-3 text-left w-32">Thời gian</th><th class="py-2 px-3 text-left">Nội dung</th><th class="w-10"></th></tr>
                </thead>
                <tbody>
                  ${agenda.map((row, idx) => `
                    <tr class="border-t border-[#DCECE6] dark:border-slate-700">
                      <td class="p-1.5"><input value="${escapeHtml(row.time)}" onchange="updateAgendaRow('${ev.id}',${idx},'time',this.value)" class="w-full px-2 py-1 rounded bg-transparent font-semibold text-[#14634C] dark:text-emerald-300 text-[12.5px]" /></td>
                      <td class="p-1.5"><input value="${escapeHtml(row.content)}" onchange="updateAgendaRow('${ev.id}',${idx},'content',this.value)" class="w-full px-2 py-1 rounded bg-transparent text-[13px]" /></td>
                      <td class="p-1.5 text-center"><button type="button" onclick="deleteAgendaRow('${ev.id}',${idx})" class="text-[#567068] hover:text-[#D32F45]">×</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Related Materials -->
          <div class="space-y-2">
            <h3 class="text-[14.5px] font-extrabold text-[#0B3B2E] dark:text-white">Tài liệu & Bài soạn liên quan</h3>
            ${linkedNotes.length ? `<div class="flex flex-wrap gap-2">
              ${linkedNotes.map(n => `<button type="button" onclick="closeModal();openNoteFromLibrary('${n.id}')" class="px-3 py-1.5 rounded-xl bg-[#E6F7F1] text-[#14634C] text-[12.5px] font-bold inline-flex items-center gap-1.5"><i data-lucide="file-text" class="w-3.5 h-3.5"></i>${escapeHtml(n.title)}</button>`).join('')}
            </div>` : `<p class="text-[12.5px] text-[#567068]">Chưa gắn bài soạn liên kết. Nhấn Chỉnh sửa để gắn bài soạn.</p>`}
          </div>

          <!-- Completion & Reflection Form -->
          <div class="p-4 rounded-2xl bg-[#F3FAF7] dark:bg-slate-800/70 border border-[#DCECE6] dark:border-slate-700 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[13px] font-extrabold text-[#0B3B2E] dark:text-white">Trạng thái & Ghi nhận sau buổi học</span>
              <div class="flex gap-1.5">
                ${[['not_started','Chưa bắt đầu'],['in_progress','Đang học'],['completed','Đã hoàn thành']].map(([k,v]) => `
                  <button type="button" onclick="setEventStatus('${ev.id}','${k}')" class="text-[11px] font-bold px-2.5 py-1 rounded-full border ${ev.status===k?'bg-[#0F4C3A] text-white border-[#0F4C3A]':'bg-white dark:bg-slate-700 border-[#DCECE6]'}">${v}</button>
                `).join('')}
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
              <div>
                <label class="text-[#567068] font-semibold">Thời gian thực tế (phút)</label>
                <input id="ref_mins" type="number" value="${ev.reflection?.actualMinutes || calcDurationMinutes(ev.startTime, ev.endTime) || 60}" class="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-900" />
              </div>
              <div>
                <label class="text-[#567068] font-semibold">Hiểu bài (1–5)</label>
                <input id="ref_und" type="number" min="1" max="5" value="${ev.reflection?.understanding || 4}" class="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-900" />
              </div>
              <div>
                <label class="text-[#567068] font-semibold">Điểm luyện tập (%)</label>
                <input id="ref_score" type="number" min="0" max="100" value="${ev.reflection?.score || 85}" class="w-full mt-1 px-3 py-1.5 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-900" />
              </div>
            </div>
            <textarea id="ref_note" rows="2" placeholder="Ghi chú sau buổi học..." class="w-full px-3 py-2 rounded-xl border border-[#DCECE6] bg-white dark:bg-slate-900 text-[13px]">${escapeHtml(ev.reflection?.note || '')}</textarea>
            <button type="button" onclick="saveEventCompletion('${ev.id}')" class="px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-[12.5px] font-bold transition">✓ Lưu hoàn thành & Cập nhật Tiến độ</button>
          </div>

          <div class="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#DCECE6] dark:border-slate-700">
            <button type="button" onclick="deleteEvent('${ev.id}')" class="px-3.5 py-2 rounded-xl bg-[#FFE7EB] text-[#D32F45] text-[12.5px] font-bold">Xóa sự kiện</button>
            <div class="flex gap-2">
              <button type="button" onclick="openEventFormModal(null,'${ev.id}')" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[12.5px] font-bold">Chỉnh sửa</button>
              <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#0F4C3A] text-white text-[12.5px] font-bold">Đóng</button>
            </div>
          </div>
        </div>
      `, 'max-w-2xl');
    }

    async function addAgendaRow(eventId) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev) return;
      if (!ev.agenda) ev.agenda = [];
      ev.agenda.push({ time: '10 phút', content: 'Mục mới' });
      await persistState();
      openEventDetailModal(eventId);
    }
    async function updateAgendaRow(eventId, idx, field, val) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev || !ev.agenda?.[idx]) return;
      ev.agenda[idx][field] = val;
      await persistState();
    }
    async function deleteAgendaRow(eventId, idx) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev || !ev.agenda) return;
      ev.agenda.splice(idx, 1);
      await persistState();
      openEventDetailModal(eventId);
    }
    async function setEventStatus(eventId, status) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev) return;
      ev.status = status;
      await persistState();
      openEventDetailModal(eventId);
      renderCurrentPage();
    }
    async function saveEventCompletion(eventId) {
      const ev = APP_STATE.events.find(e => e.id === eventId);
      if (!ev) return;
      const actualMinutes = Math.max(5, parseInt(document.getElementById('ref_mins')?.value || '60', 10));
      const understanding = Math.min(5, Math.max(1, parseInt(document.getElementById('ref_und')?.value || '4', 10)));
      const score = Math.min(100, Math.max(0, parseInt(document.getElementById('ref_score')?.value || '85', 10)));
      const note = document.getElementById('ref_note')?.value || '';

      ev.status = 'completed';
      ev.reflection = { actualMinutes, understanding, score, note };
      APP_STATE.studySessions.push({
        id: uid('ss'),
        date: ev.date <= todayISO() ? ev.date : todayISO(),
        subjectId: ev.subjectId,
        durationMinutes: actualMinutes,
        understanding,
        eventId: ev.id,
      });
      await persistState();
      closeModal();
      renderCurrentPage();
      showToast(`Đã ghi nhận ${actualMinutes} phút học vào Tiến độ!`);
    }

    async function deleteEvent(eventId) {
      APP_STATE.events = APP_STATE.events.filter(e => e.id !== eventId);
      await persistState();
      closeModal();
      renderCurrentPage();
      showToast('Đã xóa sự kiện.');
    }

    function openEventFormModal(defaultDate = null, editEventId = null) {
      const isEdit = Boolean(editEventId);
      const ev = isEdit ? APP_STATE.events.find(e => e.id === editEventId) : {
        title: '',
        subjectId: APP_STATE.subjects[0]?.id || '',
        topicId: APP_STATE.topics[0]?.id || '',
        date: defaultDate || todayISO(),
        startTime: '19:00',
        endTime: '20:30',
        type: 'new',
        priority: 'medium',
        linkedNoteIds: [],
        notes: '',
        recurrence: 'none',
      };
      if (!ev) return;

      openModal(`
        <div class="space-y-4">
          <div class="flex justify-between items-center">
            <h2 class="text-[20px] font-extrabold text-[#0B3B2E] dark:text-white">${isEdit ? 'Chỉnh sửa buổi học' : 'Thêm lịch học mới'}</h2>
            <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg hover:bg-slate-100"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <input id="evf_title" value="${escapeHtml(ev.title)}" placeholder="Tên buổi học (vd: Sinh lý hệ hô hấp)" class="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[14px] font-semibold" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div>
              <label class="text-[11.5px] font-bold text-[#567068]">Môn học</label>
              <select id="evf_sub" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                ${APP_STATE.subjects.map(s => `<option value="${s.id}" ${s.id===ev.subjectId?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[11.5px] font-bold text-[#567068]">Loại hoạt động</label>
              <select id="evf_type" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                ${Object.entries(ACTIVITY_TYPES).map(([k,v]) => `<option value="${k}" ${k===ev.type?'selected':''}>${v.label}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[11.5px] font-bold text-[#567068]">Ngày học</label>
              <input id="evf_date" type="date" value="${ev.date}" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[11.5px] font-bold text-[#567068]">Bắt đầu</label>
                <input id="evf_start" type="time" value="${ev.startTime}" class="w-full mt-1 px-2 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="text-[11.5px] font-bold text-[#567068]">Kết thúc</label>
                <input id="evf_end" type="time" value="${ev.endTime}" class="w-full mt-1 px-2 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800" />
              </div>
            </div>
            <div>
              <label class="text-[11.5px] font-bold text-[#567068]">Mức độ ưu tiên</label>
              <select id="evf_priority" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                <option value="high" ${ev.priority==='high'?'selected':''}>Cao</option>
                <option value="medium" ${ev.priority==='medium'?'selected':''}>Trung bình</option>
                <option value="low" ${ev.priority==='low'?'selected':''}>Thấp</option>
              </select>
            </div>
            <div>
              <label class="text-[11.5px] font-bold text-[#567068]">Lặp lại</label>
              <select id="evf_rec" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800">
                <option value="none">Không lặp</option>
                <option value="weekly">Hàng tuần (4 tuần)</option>
              </select>
            </div>
          </div>
          <div>
            <label class="text-[11.5px] font-bold text-[#567068]">Liên kết bài soạn</label>
            <select id="evf_note" class="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[13px]">
              <option value="">-- Không liên kết --</option>
              ${APP_STATE.notes.map(n => `<option value="${n.id}" ${(ev.linkedNoteIds||[]).includes(n.id)?'selected':''}>${escapeHtml(n.title)}</option>`).join('')}
            </select>
          </div>
          <textarea id="evf_notes" rows="2" placeholder="Ghi chú buổi học..." class="w-full px-3.5 py-2 rounded-xl border border-[#DCECE6] dark:border-slate-600 bg-white dark:bg-slate-800 text-[13px]">${escapeHtml(ev.notes||'')}</textarea>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-[#DCECE6] text-[13px] font-semibold">Hủy</button>
            <button type="button" onclick="saveEventForm('${isEdit ? ev.id : ''}')" class="px-5 py-2 rounded-xl bg-[#0F4C3A] text-white text-[13px] font-bold">Lưu lịch học</button>
          </div>
        </div>
      `, 'max-w-xl');
    }

    async function saveEventForm(editId) {
      const title = (document.getElementById('evf_title')?.value || '').trim();
      const subjectId = document.getElementById('evf_sub')?.value;
      const type = document.getElementById('evf_type')?.value;
      const date = document.getElementById('evf_date')?.value || todayISO();
      const startTime = document.getElementById('evf_start')?.value || '19:00';
      const endTime = document.getElementById('evf_end')?.value || '20:30';
      const priority = document.getElementById('evf_priority')?.value || 'medium';
      const recurrence = document.getElementById('evf_rec')?.value || 'none';
      const noteId = document.getElementById('evf_note')?.value || '';
      const notes = document.getElementById('evf_notes')?.value || '';
      if (!title) return showToast('Vui lòng nhập tên buổi học.', 'error');

      const topicId = APP_STATE.topics.find(t => t.subjectId === subjectId)?.id || '';
      const linkedNoteIds = noteId ? [noteId] : [];

      if (editId) {
        const idx = APP_STATE.events.findIndex(e => e.id === editId);
        if (idx >= 0) {
          APP_STATE.events[idx] = { ...APP_STATE.events[idx], title, subjectId, topicId, type, date, startTime, endTime, priority, linkedNoteIds, notes };
        }
        showToast('Đã cập nhật buổi học!');
      } else {
        const count = recurrence === 'weekly' ? 4 : 1;
        for (let i = 0; i < count; i++) {
          APP_STATE.events.push({
            id: uid('ev'),
            title,
            subjectId,
            topicId,
            date: addDaysISO(date, i * 7),
            startTime,
            endTime,
            type,
            status: 'not_started',
            priority,
            linkedNoteIds,
            notes,
            recurrence,
            agenda: [
              { time: 'Phần 1', content: 'Đọc tổng quan' },
              { time: 'Phần 2', content: 'Học kiến thức chính' },
              { time: 'Phần 3', content: 'Tổng kết & câu hỏi ôn tập' },
            ],
            reflection: null,
          });
        }
        showToast(count > 1 ? `Đã tạo lịch lặp lại (${count} buổi)!` : 'Đã thêm buổi học mới!');
      }

      await persistState();
      closeModal();
      renderCurrentPage();
    }

    // Close modal on backdrop click
    document.getElementById('modalRoot').addEventListener('click', (e) => {
      if (e.target.id === 'modalRoot') closeModal();
    });

    // =========================================================================
    // 15. INITIALIZATION
    // =========================================================================
    async function initApp() {
      try {
        if (localStorage.getItem('medstudy_dark') === '1') {
          UI.darkMode = true;
          document.documentElement.classList.add('dark');
          const icon = document.getElementById('themeIcon');
          if (icon) icon.setAttribute('data-lucide', 'sun');
        }
      } catch {}

      await openDB();
      const saved = await loadPersistedState();
      if (saved && Array.isArray(saved.subjects)) {
        APP_STATE = saved;
      } else {
        APP_STATE = createDemoData();
        await persistState();
      }

      renderNavigation();
      renderCurrentPage();
    }

    window.addEventListener('load', initApp);
