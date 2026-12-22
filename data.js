// =========================================================================
    // 1. CONSTANTS, CONFIGURATION & HELPERS
    // =========================================================================
    const NAV_ITEMS = [
      { id: 'home', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: 'home' },
      { id: 'calendar', label: 'Lịch học', shortLabel: 'Lịch học', icon: 'calendar-days' },
      { id: 'library', label: 'Thư viện', shortLabel: 'Thư viện', icon: 'library' },
      { id: 'notes', label: 'Bài soạn', shortLabel: 'Bài soạn', icon: 'notebook-pen' },
      { id: 'dashboard', label: 'Tiến độ', shortLabel: 'Tiến độ', icon: 'bar-chart-3' },
      { id: 'review', label: 'Ôn tập', shortLabel: 'Ôn tập', icon: 'brain-circuit' },
      { id: 'settings', label: 'Cài đặt', shortLabel: 'Cài đặt', icon: 'settings' },
    ];

    const ACTIVITY_TYPES = {
      new: { label: 'Học bài mới', color: '#2563EB', soft: '#E6F7F1', text: '#1D4ED8' },
      note: { label: 'Soạn bài', color: '#7C3AED', soft: '#F3E8FF', text: '#6D28D9' },
      review: { label: 'Ôn tập', color: '#059669', soft: '#E7F9F4', text: '#047857' },
      practice: { label: 'Luyện đề', color: '#EA580C', soft: '#FFEDD5', text: '#C2410C' },
      exam: { label: 'Kiểm tra', color: '#D32F45', soft: '#FFE7EB', text: '#B91C1C' },
      deadline: { label: 'Deadline', color: '#DB2777', soft: '#FCE7F3', text: '#BE185D' },
    };

    const DOC_TYPES = ['Bài soạn', 'PDF', 'Slide', 'Word', 'Hình ảnh', 'Tài liệu tham khảo'];

    const SUBJECT_ICONS = ['heart-pulse', 'stethoscope', 'flask-conical', 'microscope', 'pill', 'brain', 'bone', 'activity', 'dna', 'shield-plus'];

    const PRIORITY_LABELS = {
      high: { label: 'Cao', cls: 'bg-[#FFE7EB] text-[#D32F45]' },
      medium: { label: 'Trung bình', cls: 'bg-[#E6F7F1] text-[#14634C]' },
      low: { label: 'Thấp', cls: 'bg-[#E7F9F4] text-[#047857]' },
    };

    const EVENT_STATUS = {
      not_started: { label: 'Chưa bắt đầu', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200' },
      in_progress: { label: 'Đang diễn ra', cls: 'bg-[#E6F7F1] text-[#14634C] dark:bg-emerald-900/50 dark:text-emerald-200' },
      completed: { label: 'Đã hoàn thành', cls: 'bg-[#E7F9F4] text-[#047857] dark:bg-emerald-900/50 dark:text-emerald-200' },
    };

    const MONTH_NAMES_VI = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const WEEKDAY_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

    function uid(prefix = 'id') {
      return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function pad2(n) { return String(n).padStart(2, '0'); }

    function toDateISO(d) {
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function addDaysISO(iso, days) {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      dt.setDate(dt.getDate() + days);
      return toDateISO(dt);
    }

    function formatDateVN(iso) {
      if (!iso) return '—';
      const [y, m, d] = iso.split('-').map(Number);
      return `${pad2(d)}/${pad2(m)}/${y}`;
    }

    function formatWeekdayDateVN(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return `${WEEKDAY_FULL[dt.getDay()]}, ${formatDateVN(iso)}`;
    }

    function parseEventDateTime(ev, timeStr) {
      const [y, m, d] = ev.date.split('-').map(Number);
      const [hh, mm] = (timeStr || '00:00').split(':').map(Number);
      return new Date(y, m - 1, d, hh, mm, 0);
    }

    function calcDurationMinutes(start, end) {
      const [sh, sm] = (start || '00:00').split(':').map(Number);
      const [eh, em] = (end || '00:00').split(':').map(Number);
      return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
    }

    function todayISO() { return toDateISO(new Date()); }

    function showToast(message, type = 'success') {
      const root = document.getElementById('toastRoot');
      if (!root) return;
      const colors = {
        success: 'bg-[#0B3B2E] text-white border-[#1E8A6A]',
        error: 'bg-[#D32F45] text-white border-[#F36B61]',
        info: 'bg-white text-[#102A23] border-[#DCECE6] dark:bg-slate-800 dark:text-white dark:border-slate-700',
      };
      const iconName = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-circle' : 'info';
      const el = document.createElement('div');
      el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-lg text-[13px] font-medium transition-all duration-300 ${colors[type] || colors.info}`;
      el.innerHTML = `<i data-lucide="${iconName}" class="w-4 h-4 shrink-0 text-[#F36B61]"></i><span>${escapeHtml(message)}</span>`;
      root.appendChild(el);
      if (window.lucide) lucide.createIcons({ nodes: [el] });
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 260);
      }, 2800);
    }

    // =========================================================================
    // 2. INDEXEDDB STORAGE LAYER (WITH SAFE LOCALSTORAGE FALLBACK)
    // =========================================================================
    const DB_NAME = 'HocYCungTui_MEDSTUDY_DB';
    const DB_VERSION = 1;
    let dbInstance = null;
    let storageMode = 'memory';

    function openDB() {
      return new Promise((resolve) => {
        if (!window.indexedDB) {
          storageMode = 'localStorage';
          return resolve(null);
        }
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('appState')) {
              db.createObjectStore('appState', { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains('blobs')) {
              db.createObjectStore('blobs', { keyPath: 'id' });
            }
          };
          req.onsuccess = (e) => {
            dbInstance = e.target.result;
            storageMode = 'IndexedDB';
            resolve(dbInstance);
          };
          req.onerror = () => {
            storageMode = 'localStorage';
            resolve(null);
          };
        } catch {
          storageMode = 'localStorage';
          resolve(null);
        }
      });
    }

    async function persistState() {
      const payload = { key: 'main', data: APP_STATE, updatedAt: new Date().toISOString() };
      if (dbInstance) {
        try {
          const tx = dbInstance.transaction('appState', 'readwrite');
          tx.objectStore('appState').put(payload);
        } catch {
          saveLocalFallback();
        }
      } else {
        saveLocalFallback();
      }
    }

    function saveLocalFallback() {
      try {
        localStorage.setItem('medstudy_hoc_y_cung_tui_v1', JSON.stringify(APP_STATE));
      } catch {}
    }

    async function loadPersistedState() {
      if (dbInstance) {
        return new Promise((resolve) => {
          try {
            const tx = dbInstance.transaction('appState', 'readonly');
            const req = tx.objectStore('appState').get('main');
            req.onsuccess = () => resolve(req.result ? req.result.data : null);
            req.onerror = () => resolve(loadLocalFallback());
          } catch {
            resolve(loadLocalFallback());
          }
        });
      }
      return loadLocalFallback();
    }

    function loadLocalFallback() {
      try {
        const raw = localStorage.getItem('medstudy_hoc_y_cung_tui_v1');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    // Store binary uploaded files inside IndexedDB
    async function saveBlob(id, file) {
      if (!dbInstance) return false;
      return new Promise((resolve) => {
        try {
          const tx = dbInstance.transaction('blobs', 'readwrite');
          tx.objectStore('blobs').put({ id, name: file.name, type: file.type, size: file.size, blob: file });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch { resolve(false); }
      });
    }

    async function getBlobRecord(id) {
      if (!dbInstance) return null;
      return new Promise((resolve) => {
        try {
          const tx = dbInstance.transaction('blobs', 'readonly');
          const req = tx.objectStore('blobs').get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
    }

    async function deleteBlob(id) {
      if (!dbInstance) return;
      try {
        const tx = dbInstance.transaction('blobs', 'readwrite');
        tx.objectStore('blobs').delete(id);
      } catch {}
    }

    // =========================================================================
    // 3. DEMO DATA GENERATOR (RICH VIETNAMESE MEDICAL STUDENT DATASET)
    // =========================================================================
    function createDemoData() {
      const today = todayISO();
      const currentYear = new Date().getFullYear();

      const subjects = [
        { id: 'sub_anatomy', name: 'Giải phẫu', color: '#2563EB', icon: 'bone', description: 'Giải phẫu đại thể & định khu các cơ quan' },
        { id: 'sub_physio', name: 'Sinh lý', color: '#059669', icon: 'heart-pulse', description: 'Chức năng sinh lý hệ cơ quan & điều hòa' },
        { id: 'sub_biochem', name: 'Hóa sinh', color: '#7C3AED', icon: 'flask-conical', description: 'Chuyển hóa năng lượng & sinh học phân tử' },
        { id: 'sub_histo', name: 'Mô phôi', color: '#DB2777', icon: 'microscope', description: 'Vi thể mô học & phát triển phôi thai' },
        { id: 'sub_pharma', name: 'Dược lý', color: '#EA580C', icon: 'pill', description: 'Cơ chế tác dụng, dược động học & kê đơn' },
        { id: 'sub_internal', name: 'Nội khoa', color: '#D32F45', icon: 'stethoscope', description: 'Chẩn đoán & điều trị bệnh lý nội khoa' },
      ];

      const topics = [
        // Giải phẫu
        { id: 'top_gp_1', subjectId: 'sub_anatomy', name: 'Chi trên & Đám rối cánh tay', order: 1 },
        { id: 'top_gp_2', subjectId: 'sub_anatomy', name: 'Tim & Trung thất', order: 2 },
        { id: 'top_gp_3', subjectId: 'sub_anatomy', name: 'Phổi & Màng phổi', order: 3 },
        { id: 'top_gp_4', subjectId: 'sub_anatomy', name: 'Hệ thần kinh trung ương', order: 4 },
        // Sinh lý
        { id: 'top_sl_1', subjectId: 'sub_physio', name: 'Sinh lý tim mạch', order: 1 },
        { id: 'top_sl_2', subjectId: 'sub_physio', name: 'Sinh lý hô hấp', order: 2 },
        { id: 'top_sl_3', subjectId: 'sub_physio', name: 'Sinh lý thận', order: 3 },
        { id: 'top_sl_4', subjectId: 'sub_physio', name: 'Sinh lý thần kinh', order: 4 },
        // Hóa sinh
        { id: 'top_hs_1', subjectId: 'sub_biochem', name: 'Chuyển hóa Glucid', order: 1 },
        { id: 'top_hs_2', subjectId: 'sub_biochem', name: 'Chuyển hóa Lipid', order: 2 },
        { id: 'top_hs_3', subjectId: 'sub_biochem', name: 'Acid amin & Chu trình Urê', order: 3 },
        { id: 'top_hs_4', subjectId: 'sub_biochem', name: 'Enzyme & Coenzyme', order: 4 },
        // Mô phôi
        { id: 'top_mp_1', subjectId: 'sub_histo', name: 'Biểu mô & Mô liên kết', order: 1 },
        { id: 'top_mp_2', subjectId: 'sub_histo', name: 'Mô cơ & Mô thần kinh', order: 2 },
        { id: 'top_mp_3', subjectId: 'sub_histo', name: 'Phôi thai đại cương', order: 3 },
        { id: 'top_mp_4', subjectId: 'sub_histo', name: 'Vi thể hệ tuần hoàn', order: 4 },
        // Dược lý
        { id: 'top_dl_1', subjectId: 'sub_pharma', name: 'Dược động học cơ bản', order: 1 },
        { id: 'top_dl_2', subjectId: 'sub_pharma', name: 'Kháng sinh Beta-lactam', order: 2 },
        { id: 'top_dl_3', subjectId: 'sub_pharma', name: 'Thuốc điều trị tăng huyết áp', order: 3 },
        { id: 'top_dl_4', subjectId: 'sub_pharma', name: 'Thuốc giảm đau NSAIDs', order: 4 },
        // Nội khoa
        { id: 'top_nk_1', subjectId: 'sub_internal', name: 'Tim mạch', order: 1 },
        { id: 'top_nk_2', subjectId: 'sub_internal', name: 'Hô hấp', order: 2 },
        { id: 'top_nk_3', subjectId: 'sub_internal', name: 'Tiêu hóa', order: 3 },
        { id: 'top_nk_4', subjectId: 'sub_internal', name: 'Thận – Tiết niệu', order: 4 },
        { id: 'top_nk_5', subjectId: 'sub_internal', name: 'Nội tiết', order: 5 },
        { id: 'top_nk_6', subjectId: 'sub_internal', name: 'Thần kinh', order: 6 },
      ];

      const makeNote = (id, subjectId, topicId, title, tags, status, mastery, reviewOffset, bodyHtml, createdOffset = -20) => ({
        id,
        subjectId,
        topicId,
        title,
        tags,
        content: bodyHtml,
        docType: 'Bài soạn',
        status, // 'not_started' | 'learning' | 'learned'
        mastery, // 0..100
        reviewStage: status === 'learned' ? 2 : 0,
        nextReviewDate: addDaysISO(today, reviewOffset),
        lastReviewedAt: status === 'learned' ? addDaysISO(today, -3) : null,
        createdAt: addDaysISO(today, createdOffset),
        updatedAt: addDaysISO(today, Math.max(createdOffset, -4)),
        attachmentIds: [],
      });

      const notes = [
        makeNote('note_1', 'sub_physio', 'top_sl_1', 'Sinh lý dẫn truyền tim & Điện thế hoạt động', ['tim mạch', 'ECG', 'nút xoang'], 'learned', 88, 0,
          `<h2>1. Hệ thống dẫn truyền tự động</h2><ul><li><strong>Nút xoang (SA):</strong> Nhịp phát chủ đạo 60–100 lần/phút.</li><li><strong>Nút nhĩ – thất (AV):</strong> Dẫn truyền chậm 0,09s giúp nhĩ co tống máu trước thất.</li><li><strong>Bó His & Mạng Purkinje:</strong> Lan truyền nhanh 1,5–4 m/s giúp thất co đồng bộ.</li></ul><blockquote>Ghi nhớ lâm sàng: Sóng P tương ứng khử cực nhĩ; phức bộ QRS là khử cực thất; sóng T là tái cực thất.</blockquote><table><tr><th>Pha</th><th>Kênh ion chính</th><th>Hiện tượng</th></tr><tr><td>Pha 0</td><td>Mở kênh Na+ nhanh</td><td>Khử cực nhanh</td></tr><tr><td>Pha 2</td><td>Ca2+ vào cân bằng K+ ra</td><td>Pha bình nguyên</td></tr><tr><td>Pha 3</td><td>Mở kênh K+ chậm</td><td>Tái cực</td></tr></table>`),
        makeNote('note_2', 'sub_physio', 'top_sl_1', 'Chu chuyển tim & Cung lượng tim', ['chu chuyển tim', 'CO', 'tiền gánh'], 'learned', 82, 0,
          `<h2>Công thức cung lượng tim</h2><p><code>CO = HR × SV</code> (Bình thường ~ 5 L/phút ở người trưởng thành nghỉ ngơi).</p><ul><li><strong>Tiền gánh (Preload):</strong> Thể tích máu cuối tâm trương (quy luật Frank-Starling).</li><li><strong>Hậu gánh (Afterload):</strong> Sức cản mà tâm thất phải vượt qua để tống máu.</li><li><strong>Sức co bóp:</strong> Ảnh hưởng bởi giao cảm và Ca2+ nội bào.</li></ul>`),
        makeNote('note_3', 'sub_physio', 'top_sl_2', 'Cơ học thông khí phổi & Surfactant', ['hô hấp', 'surfactant', 'compliance'], 'learning', 65, 1,
          `<h2>Định luật Laplace ở phế nang</h2><p><code>P = 2T / r</code>. Surfactant do tế bào phế nang typ II tiết ra làm giảm sức căng bề mặt <code>T</code>, ngăn xẹp phế nang nhỏ.</p><ul><li>Độ giãn nở phổi (Compliance) giảm trong xơ phổi, tăng trong khí phế thũng.</li></ul>`),
        makeNote('note_4', 'sub_physio', 'top_sl_3', 'Lọc cầu thận & Độ lọc cầu thận (GFR)', ['thận', 'GFR', 'áp suất lọc'], 'learned', 78, 3,
          `<h2>Áp suất lọc hữu hiệu</h2><p><code>NFP = P_GC - (P_BC + π_GC)</code> ≈ 10 mmHg.</p><ul><li>Tự điều hòa mạch thận duy trì GFR ổn định khi huyết áp trung bình 80–180 mmHg.</li></ul>`),
        makeNote('note_5', 'sub_physio', 'top_sl_4', 'Dẫn truyền synap & Chất dẫn truyền thần kinh', ['synap', 'acetylcholine', 'GABA'], 'learning', 54, 0,
          `<h2>Phân loại chất dẫn truyền</h2><ul><li><strong>Kích thích:</strong> Glutamate, Acetylcholine (tại bản vận động).</li><li><strong>Ức chế:</strong> GABA (não), Glycine (tủy sống).</li></ul>`),
        makeNote('note_6', 'sub_anatomy', 'top_gp_1', 'Đám rối thần kinh cánh tay & Tổn thương lâm sàng', ['giải phẫu', 'C5-T1', 'liệt'], 'learned', 90, 2,
          `<h2>Các ngành tận chính (C5–T1)</h2><table><tr><th>Dây thần kinh</th><th>Dấu hiệu tổn thương</th></tr><tr><td>TK quay</td><td>Bàn tay rủ (Wrist drop)</td></tr><tr><td>TK giữa</td><td>Bàn tay khỉ / Hội chứng ống cổ tay</td></tr><tr><td>TK trụ</td><td>Bàn tay vuốt trụ</td></tr></table>`),
        makeNote('note_7', 'sub_anatomy', 'top_gp_2', 'Hình thể ngoài & Mạch vành nuôi tim', ['tim', 'động mạch vành', 'LAD'], 'learned', 85, 0,
          `<h2>Phân nhánh động mạch vành</h2><ul><li><strong>ĐMV trái:</strong> Chia nhánh liên thất trước (LAD) và nhánh mũ (LCx).</li><li><strong>ĐMV phải (RCA):</strong> Nuôi tâm thất phải, nút xoang (60%) và nút nhĩ thất (80–90%).</li></ul>`),
        makeNote('note_8', 'sub_anatomy', 'top_gp_3', 'Phân thùy phổi & Rốn phổi', ['phổi', 'phế quản', 'rốn phổi'], 'learning', 60, 4,
          `<h2>Đặc điểm phế quản gốc</h2><p>Phế quản gốc phải <strong>ngắn, rộng và dốc hơn</strong> bên trái nên dị vật đường thở dễ rơi vào phổi phải.</p>`),
        makeNote('note_9', 'sub_anatomy', 'top_gp_4', 'Đa giác Willis & Cấp máu não', ['não', 'Willis', 'đột quỵ'], 'not_started', 35, 1,
          `<h2>Cấu trúc đa giác Willis</h2><p>Gồm cặp động mạch não trước, thông trước, cảnh trong, thông sau và động mạch não sau — đảm bảo tuần hoàn bàng hệ nền sọ.</p>`),
        makeNote('note_10', 'sub_biochem', 'top_hs_1', 'Đường phân (Glycolysis) & Điều hòa', ['glucid', 'ATP', 'PFK-1'], 'learned', 76, 5,
          `<h2>3 enzym điều hòa không thuận nghịch</h2><ol><li>Hexokinase / Glucokinase</li><li><strong>Phosphofructokinase-1 (PFK-1)</strong> — bước quyết định tốc độ</li><li>Pyruvate kinase</li></ol>`),
        makeNote('note_11', 'sub_biochem', 'top_hs_2', 'Vận chuyển Lipid & Lipoprotein', ['LDL', 'HDL', 'cholesterol'], 'learning', 58, 0,
          `<h2>Vai trò các Lipoprotein</h2><ul><li><strong>Chylomicron:</strong> Vận chuyển Triglycerid ngoại sinh từ ruột.</li><li><strong>LDL:</strong> Vận chuyển cholesterol đến mô ngoại vi (nguy cơ xơ vữa).</li><li><strong>HDL:</strong> Thu gom cholesterol ngược về gan.</li></ul>`),
        makeNote('note_12', 'sub_biochem', 'top_hs_3', 'Chu trình Urê & Rối loạn chuyển hóa NH3', ['urê', 'amoniac', 'gan'], 'learned', 80, 7,
          `<h2>Ý nghĩa lâm sàng</h2><p>Chu trình Urê xảy ra tại <strong>gan</strong> (ti thể và bào tương), chuyển NH3 độc thành Urê thải qua thận.</p>`),
        makeNote('note_13', 'sub_biochem', 'top_hs_4', 'Động học Enzyme Michaelis-Menten', ['enzyme', 'Km', 'Vmax'], 'not_started', 40, 2,
          `<h2>So sánh ức chế cạnh tranh & không cạnh tranh</h2><p>Ức chế cạnh tranh: <code>Km</code> tăng, <code>Vmax</code> không đổi. Ức chế không cạnh tranh: <code>Km</code> không đổi, <code>Vmax</code> giảm.</p>`),
        makeNote('note_14', 'sub_histo', 'top_mp_1', 'Phân loại biểu mô phủ & Biểu mô tuyến', ['mô học', 'biểu mô'], 'learned', 84, 6,
          `<h2>Đặc điểm chung biểu mô</h2><ul><li>Tế bào xếp sát nhau, ít chất gian bào.</li><li>Không có mạch máu nuôi trực tiếp (dinh dưỡng qua màng đáy).</li></ul>`),
        makeNote('note_15', 'sub_histo', 'top_mp_2', 'Cấu tạo vi thể cơ vân & cơ tim', ['cơ tim', 'vạch bậc thang'], 'learning', 70, 3,
          `<h2>Điểm phân biệt cơ tim</h2><p>Cơ tim có 1–2 nhân nằm giữa, phân nhánh và liên kết qua <strong>vạch bậc thang (intercalated discs)</strong>.</p>`),
        makeNote('note_16', 'sub_histo', 'top_mp_3', 'Phát triển phôi tuần thứ 2 & 3', ['phôi thai', '3 lá phôi'], 'not_started', 30, 5,
          `<h2>Hình thành 3 lá phôi</h2><p>Tuần 3 xuất hiện đường nguyên thủy, biệt hóa thành ngoại bì, trung bì và nội bì.</p>`),
        makeNote('note_17', 'sub_pharma', 'top_dl_1', 'Dược động học ADME & Thời gian bán thải', ['ADME', 't1/2', 'sinh khả dụng'], 'learned', 86, 1,
          `<h2>Công thức cốt lõi</h2><p><code>t1/2 = (0,693 × Vd) / Cl</code>. Sau khoảng 4–5 thời gian bán thải, thuốc đạt nồng độ ổn định (steady state).</p>`),
        makeNote('note_18', 'sub_pharma', 'top_dl_2', 'Phổ tác dụng kháng sinh Beta-lactam', ['kháng sinh', 'penicillin', 'cephalosporin'], 'learned', 79, 0,
          `<h2>Cơ chế tác dụng</h2><p>Ức chế tổng hợp thành tế bào vi khuẩn (gắn vào PBP). Diệt khuẩn phụ thuộc thời gian (T &gt; MIC).</p>`),
        makeNote('note_19', 'sub_pharma', 'top_dl_3', 'Nhóm thuốc điều trị Tăng huyết áp chính', ['ACEi', 'ARB', 'CCB', 'THA'], 'learning', 72, 2,
          `<h2>4 nhóm ưu tiên bước đầu</h2><ul><li>Ưc chế men chuyển (ACEi) — lưu ý ho khan, tăng K+.</li><li>Chẹn thụ thể (ARB).</li><li>Chẹn kênh canxi (CCB - nhóm DHP).</li><li>Lợi tiểu Thiazide / giống Thiazide.</li></ul>`),
        makeNote('note_20', 'sub_pharma', 'top_dl_4', 'Cơ chế & Tác dụng phụ NSAIDs', ['NSAIDs', 'COX-1', 'COX-2'], 'not_started', 45, 4,
          `<h2>Lưu ý an toàn</h2><p>Ức chế COX-1 giảm prostaglandin bảo vệ dạ dày → nguy cơ loét dạ dày tá tràng và suy thận cấp ở bệnh nhân giảm thể tích.</p>`),
        makeNote('note_21', 'sub_internal', 'top_nk_1', 'Tiếp cận chẩn đoán Suy tim (ESC/HFA)', ['suy tim', 'HFrEF', 'NT-proBNP'], 'learned', 83, 0,
          `<h2>Phân loại theo EF</h2><ul><li><strong>HFrEF:</strong> EF ≤ 40%</li><li><strong>HFmrEF:</strong> EF 41–49%</li><li><strong>HFpEF:</strong> EF ≥ 50%</li></ul><p>Tứ trụ điều trị HFrEF: ARNI/ACEi + Chẹn beta + MRA + SGLT2i.</p>`),
        makeNote('note_22', 'sub_internal', 'top_nk_2', 'Phân độ & Điều trị Hen phế quản (GINA)', ['hen', 'ICS-formoterol', 'hô hấp'], 'learning', 68, 3,
          `<h2>Tiếp cận hiện đại</h2><p>Không dùng SABA đơn trị liệu kéo dài. Ưu tiên ICS-formoterol liều thấp cắt cơn và duy trì (Track 1).</p>`),
        makeNote('note_23', 'sub_internal', 'top_nk_3', 'Xuất huyết tiêu hóa trên do loét dạ dày', ['XHTH', 'PPI', 'Forrest'], 'not_started', 50, 2,
          `<h2>Phân loại Forrest nội soi</h2><p>Ia (phun thành tia), Ib (rỉ máu), IIa (mạch máu lộ) → chỉ định cầm máu nội soi + PPI liều cao.</p>`),
        makeNote('note_24', 'sub_internal', 'top_nk_5', 'Chẩn đoán Đái tháo đường & Biến chứng cấp', ['ĐTĐ', 'HbA1c', 'DKA'], 'learned', 85, 6,
          `<h2>Tiêu chuẩn chẩn đoán (ADA)</h2><ul><li>FPG ≥ 126 mg/dL (7,0 mmol/L)</li><li>HbA1c ≥ 6,5%</li><li>OGTT 2 giờ ≥ 200 mg/dL</li></ul>`),
      ];

      // Sample reference files in Library (metadata cards clearly marked)
      const attachments = [
        { id: 'doc_1', subjectId: 'sub_physio', topicId: 'top_sl_1', title: 'Atlas Sơ đồ Điện tâm đồ & Dẫn truyền tim.pdf', docType: 'PDF', fileSize: '4.2 MB', updatedAt: addDaysISO(today, -2), isSample: true, ext: 'pdf' },
        { id: 'doc_2', subjectId: 'sub_anatomy', topicId: 'top_gp_2', title: 'Slide Giải phẫu Trung thất & Mạch vành.pptx', docType: 'Slide', fileSize: '8.7 MB', updatedAt: addDaysISO(today, -5), isSample: true, ext: 'pptx' },
        { id: 'doc_3', subjectId: 'sub_internal', topicId: 'top_nk_1', title: 'Hướng dẫn Chẩn đoán & Điều trị Suy tim 2025.pdf', docType: 'PDF', fileSize: '6.1 MB', updatedAt: addDaysISO(today, -1), isSample: true, ext: 'pdf' },
        { id: 'doc_4', subjectId: 'sub_pharma', topicId: 'top_dl_2', title: 'Bảng phổ tác dụng Kháng sinh tổng hợp.docx', docType: 'Word', fileSize: '1.4 MB', updatedAt: addDaysISO(today, -4), isSample: true, ext: 'docx' },
        { id: 'doc_5', subjectId: 'sub_histo', topicId: 'top_mp_2', title: 'Hình ảnh tiêu bản Cơ tim & Vạch bậc thang.png', docType: 'Hình ảnh', fileSize: '2.9 MB', updatedAt: addDaysISO(today, -8), isSample: true, ext: 'png' },
        { id: 'doc_6', subjectId: 'sub_biochem', topicId: 'top_hs_1', title: 'Sơ đồ tổng hợp Glycolysis & Krebs.pdf', docType: 'Tài liệu tham khảo', fileSize: '3.5 MB', updatedAt: addDaysISO(today, -6), isSample: true, ext: 'pdf' },
        { id: 'doc_7', subjectId: 'sub_internal', topicId: 'top_nk_2', title: 'Tóm tắt GINA - Kiểm soát Hen phế quản.pdf', docType: 'Tài liệu tham khảo', fileSize: '5.0 MB', updatedAt: addDaysISO(today, -3), isSample: true, ext: 'pdf' },
        { id: 'doc_8', subjectId: 'sub_anatomy', topicId: 'top_gp_1', title: 'Flashcard Đám rối cánh tay có màu.png', docType: 'Hình ảnh', fileSize: '3.2 MB', updatedAt: addDaysISO(today, -10), isSample: true, ext: 'png' },
      ];

      // Build 34 calendar events centered around today
      const events = [
        {
          id: 'ev_next_1',
          title: 'Sinh lý dẫn truyền tim & ECG',
          subjectId: 'sub_physio',
          topicId: 'top_sl_1',
          date: today,
          startTime: '19:30',
          endTime: '21:30',
          type: 'new',
          status: 'not_started',
          priority: 'high',
          linkedNoteIds: ['note_1', 'note_2'],
          notes: 'Tập trung hiểu rõ pha 0–4 và cơ chế tạo sóng P, QRS, T.',
          recurrence: 'none',
          agenda: [
            { time: '19:30–19:50', content: 'Đọc tổng quan nút xoang & nút AV' },
            { time: '19:50–20:30', content: 'Học kiến thức chính điện thế hoạt động' },
            { time: '20:30–21:00', content: 'Làm câu hỏi trắc nghiệm ECG cơ bản' },
            { time: '21:00–21:15', content: 'Ôn tập lại phần dễ nhầm' },
            { time: '21:15–21:30', content: 'Tổng kết & ghi nhận mức độ hiểu bài' },
          ],
          reflection: null,
        },
        {
          id: 'ev_next_2',
          title: 'Ôn tập Giải phẫu mạch vành',
          subjectId: 'sub_anatomy',
          topicId: 'top_gp_2',
          date: addDaysISO(today, 1),
          startTime: '08:00',
          endTime: '09:30',
          type: 'review',
          status: 'not_started',
          priority: 'medium',
          linkedNoteIds: ['note_7'],
          notes: 'Vẽ lại sơ đồ cấp máu của LAD, LCx, RCA.',
          recurrence: 'none',
          agenda: [
            { time: '08:00–08:30', content: 'Tự vẽ sơ đồ nhánh vành không nhìn sách' },
            { time: '08:30–09:10', content: 'So sánh vùng nhồi máu cơ tim tương ứng' },
            { time: '09:10–09:30', content: 'Chấm điểm ghi nhớ' },
          ],
          reflection: null,
        },
        {
          id: 'ev_next_3',
          title: 'Luyện đề Dược lý Kháng sinh',
          subjectId: 'sub_pharma',
          topicId: 'top_dl_2',
          date: addDaysISO(today, 2),
          startTime: '20:00',
          endTime: '21:30',
          type: 'practice',
          status: 'not_started',
          priority: 'high',
          linkedNoteIds: ['note_18'],
          notes: 'Làm 40 câu MCQ Beta-lactam.',
          recurrence: 'weekly',
          agenda: [
            { time: '20:00–20:45', content: 'Làm 40 câu trắc nghiệm tính giờ' },
            { time: '20:45–21:30', content: 'Chữa câu sai & cập nhật bài soạn' },
          ],
          reflection: null,
        },
        {
          id: 'ev_next_4',
          title: 'Kiểm tra giữa kỳ Sinh lý tim mạch',
          subjectId: 'sub_physio',
          topicId: 'top_sl_1',
          date: addDaysISO(today, 5),
          startTime: '13:30',
          endTime: '15:00',
          type: 'exam',
          status: 'not_started',
          priority: 'high',
          linkedNoteIds: ['note_1', 'note_2'],
          notes: 'Mang thẻ sinh viên, bút chì 2B. Phòng B204.',
          recurrence: 'none',
          agenda: [{ time: '13:30–15:00', content: 'Thi trắc nghiệm 60 câu (90 phút)' }],
          reflection: null,
        },
        {
          id: 'ev_next_5',
          title: 'Soạn chuyên đề Suy tim ESC',
          subjectId: 'sub_internal',
          topicId: 'top_nk_1',
          date: addDaysISO(today, 3),
          startTime: '19:00',
          endTime: '21:00',
          type: 'note',
          status: 'not_started',
          priority: 'medium',
          linkedNoteIds: ['note_21'],
          notes: 'Bổ sung lưu đồ sử dụng tứ trụ HFrEF.',
          recurrence: 'none',
          agenda: [
            { time: '19:00–20:15', content: 'Tóm tắt khuyến cáo mới' },
            { time: '20:15–21:00', content: 'Hoàn thiện bảng liều thuốc' },
          ],
          reflection: null,
        },
        {
          id: 'ev_next_6',
          title: 'Deadline nộp báo cáo Mô phôi',
          subjectId: 'sub_histo',
          topicId: 'top_mp_2',
          date: addDaysISO(today, 7),
          startTime: '17:00',
          endTime: '18:00',
          type: 'deadline',
          status: 'not_started',
          priority: 'high',
          linkedNoteIds: ['note_15'],
          notes: 'Nộp PDF lên hệ thống LMS.',
          recurrence: 'none',
          agenda: [{ time: '17:00–18:00', content: 'Rà soát định dạng và nộp bài' }],
          reflection: null,
        },
      ];

      // Add historical & full-year academic events (total > 34)
      const extraSpecs = [
        [-28, 'sub_anatomy', 'top_gp_1', 'Học bài Đám rối cánh tay', 'new', 'completed'],
        [-25, 'sub_biochem', 'top_hs_1', 'Soạn sơ đồ Đường phân', 'note', 'completed'],
        [-23, 'sub_physio', 'top_sl_1', 'Ôn tập Chu chuyển tim', 'review', 'completed'],
        [-21, 'sub_histo', 'top_mp_1', 'Soi tiêu bản Biểu mô', 'new', 'completed'],
        [-19, 'sub_pharma', 'top_dl_1', 'Luyện đề Dược động học', 'practice', 'completed'],
        [-17, 'sub_internal', 'top_nk_1', 'Học tiếp cận Suy tim', 'new', 'completed'],
        [-14, 'sub_anatomy', 'top_gp_1', 'Kiểm tra Giải phẫu chi trên', 'exam', 'completed'],
        [-12, 'sub_physio', 'top_sl_3', 'Soạn Sinh lý lọc cầu thận', 'note', 'completed'],
        [-10, 'sub_biochem', 'top_hs_3', 'Ôn tập Chu trình Urê', 'review', 'completed'],
        [-8, 'sub_internal', 'top_nk_2', 'Học phác đồ Hen GINA', 'new', 'completed'],
        [-6, 'sub_pharma', 'top_dl_3', 'Soạn nhóm thuốc THA', 'note', 'completed'],
        [-4, 'sub_physio', 'top_sl_2', 'Luyện đề Hô hấp', 'practice', 'completed'],
        [-3, 'sub_internal', 'top_nk_5', 'Ôn tập tiêu chuẩn ĐTĐ', 'review', 'completed'],
        [-2, 'sub_biochem', 'top_hs_2', 'Học chuyển hóa Lipid', 'new', 'completed'],
        [-1, 'sub_anatomy', 'top_gp_2', 'Soạn mạch vành nuôi tim', 'note', 'completed'],
        [9, 'sub_biochem', 'top_hs_2', 'Ôn tập Lipoprotein', 'review', 'not_started'],
        [12, 'sub_internal', 'top_nk_3', 'Học XHTH trên', 'new', 'not_started'],
        [14, 'sub_pharma', 'top_dl_4', 'Soạn NSAIDs', 'note', 'not_started'],
        [18, 'sub_internal', 'top_nk_1', 'Luyện ca lâm sàng Tim mạch', 'practice', 'not_started'],
        [22, 'sub_anatomy', 'top_gp_4', 'Học đa giác Willis', 'new', 'not_started'],
        [26, 'sub_internal', 'top_nk_2', 'Kiểm tra Nội hô hấp', 'exam', 'not_started'],
      ];

      extraSpecs.forEach(([off, sub, top, title, type, status], idx) => {
        events.push({
          id: `ev_extra_${idx + 1}`,
          title,
          subjectId: sub,
          topicId: top,
          date: addDaysISO(today, off),
          startTime: idx % 2 === 0 ? '19:00' : '08:30',
          endTime: idx % 2 === 0 ? '20:30' : '10:00',
          type,
          status,
          priority: type === 'exam' || type === 'deadline' ? 'high' : 'medium',
          linkedNoteIds: [],
          notes: 'Buổi học theo kế hoạch học kỳ Y khoa.',
          recurrence: 'none',
          agenda: [
            { time: 'Phần 1', content: 'Đọc tổng quan & mục tiêu bài học' },
            { time: 'Phần 2', content: 'Ghi chú kiến thức trọng tâm' },
            { time: 'Phần 3', content: 'Kiểm tra nhanh mức độ nhớ' },
          ],
          reflection: status === 'completed' ? { actualMinutes: 85, understanding: 4, score: 82, note: 'Nắm vững phần cơ chế chính.' } : null,
        });
      });

      // Fixed academic year milestone events so the 12-month year calendar looks vibrant
      const yearEvents = [
        [`${currentYear}-09-05`, 'Khai giảng học kỳ I', 'sub_internal', 'new'],
        [`${currentYear}-10-18`, 'Kiểm tra Giải phẫu đại cương', 'sub_anatomy', 'exam'],
        [`${currentYear}-11-12`, 'Thi giữa kỳ Hóa sinh', 'sub_biochem', 'exam'],
        [`${currentYear}-11-28`, 'Deadline báo cáo Mô phôi', 'sub_histo', 'deadline'],
        [`${currentYear}-12-20`, 'Ôn tập tổng hợp cuối kỳ', 'sub_physio', 'review'],
        [`${currentYear + 1}-01-10`, 'Thi cuối kỳ Sinh lý', 'sub_physio', 'exam'],
        [`${currentYear + 1}-02-15`, 'Bắt đầu học kỳ II', 'sub_internal', 'new'],
        [`${currentYear + 1}-03-22`, 'Luyện đề Dược lý lâm sàng', 'sub_pharma', 'practice'],
        [`${currentYear + 1}-04-19`, 'Thi giữa kỳ Nội khoa', 'sub_internal', 'exam'],
        [`${currentYear + 1}-05-30`, 'Deadline khóa luận nhóm', 'sub_internal', 'deadline'],
      ];
      yearEvents.forEach(([date, title, sub, type], i) => {
        events.push({
          id: `ev_yr_${i}`,
          title,
          subjectId: sub,
          topicId: topics.find(t => t.subjectId === sub)?.id || '',
          date,
          startTime: '08:00',
          endTime: '10:00',
          type,
          status: date < today ? 'completed' : 'not_started',
          priority: type === 'exam' ? 'high' : 'medium',
          linkedNoteIds: [],
          notes: 'Mốc học thuật quan trọng trong năm học.',
          recurrence: 'none',
          agenda: [{ time: '08:00–10:00', content: title }],
          reflection: null,
        });
      });

      // 35 days of realistic study session logs for Dashboard charts & streak
      const studySessions = [];
      const patternMins = [95, 120, 60, 140, 110, 45, 160, 80, 130, 105, 75, 150, 90, 120, 110, 50, 135, 145, 95, 100, 125, 85, 155, 115, 70, 140, 120, 95, 160, 105, 130, 115, 145, 90, 110];
      for (let i = 34; i >= 0; i--) {
        const dIso = addDaysISO(today, -i);
        const sub = subjects[i % subjects.length];
        studySessions.push({
          id: `ss_${i}`,
          date: dIso,
          subjectId: sub.id,
          durationMinutes: patternMins[34 - i],
          understanding: (i % 2 === 0) ? 4 : 5,
          eventId: null,
        });
      }

      const tasks = [
        { id: 't_1', title: 'Hoàn thành 30 câu MCQ Điện tâm đồ', subjectId: 'sub_physio', dueDate: today, done: false },
        { id: 't_2', title: 'Đọc lại phân độ Suy tim ESC', subjectId: 'sub_internal', dueDate: addDaysISO(today, 1), done: false },
        { id: 't_3', title: 'Tổng hợp bảng cơ chế thuốc hạ áp', subjectId: 'sub_pharma', dueDate: addDaysISO(today, 2), done: true },
        { id: 't_4', title: 'Vẽ sơ đồ nhánh ĐMV phải & trái', subjectId: 'sub_anatomy', dueDate: addDaysISO(today, 3), done: false },
      ];

      const milestones = [
        { id: 'ms_1', month: 'Tháng 9', title: 'Bắt đầu học kỳ I', desc: 'Lập kế hoạch & ôn nền tảng Giải phẫu', type: 'new' },
        { id: 'ms_2', month: 'Tháng 10', title: 'Kiểm tra Giải phẫu', desc: 'Hoàn thành chi trên & lồng ngực', type: 'exam' },
        { id: 'ms_3', month: 'Tháng 11', title: 'Thi giữa kỳ', desc: 'Hóa sinh & báo cáo Mô phôi', type: 'deadline' },
        { id: 'ms_4', month: 'Tháng 12', title: 'Thi Sinh lý', desc: 'Trọng tâm Tim mạch & Hô hấp', type: 'exam' },
        { id: 'ms_5', month: 'Tháng 1', title: 'Thi cuối kỳ', desc: 'Tổng ôn & luyện đề toàn bộ môn', type: 'review' },
      ];

      return {
        profile: {
          name: 'Sinh viên Y',
          initials: 'MD',
          academicYear: `${currentYear}–${currentYear + 1}`,
          semester: 'Học kỳ 1',
          defaultIntervals: [1, 3, 7, 14, 30],
        },
        subjects,
        topics,
        notes,
        attachments,
        events,
        studySessions,
        tasks,
        milestones,
        hasDemoData: true,
      };
    }
