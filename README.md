# HỌC Y CÙNG TUI — Cấu trúc nhiều tệp (Modular)

Tất cả các tệp nằm cùng cấp ở thư mục gốc của repository **`hoc-y-cung-tui`** trên GitHub:

| Tệp | Chức năng | Khi nào cần tải lại lên GitHub? |
|---|---|---|
| `index.html` | Khung HTML, header, thanh điều hướng & modal | Chỉ khi đổi cấu trúc menu / bố cục chính |
| `style.css` | Toàn bộ màu sắc, gradient, font, glassmorphism, dark mode | Khi muốn **đổi màu / giao diện** |
| `data.js` | Danh sách môn học, chủ đề, bài soạn & sự kiện mẫu | Khi muốn **sửa dữ liệu mẫu mặc định** |
| `app.js` | Logic Lịch học, Thư viện, Bài soạn, Tiến độ, Ôn tập, IndexedDB | Khi muốn **thêm/sửa tính năng** |

## Cách đưa lên GitHub lần đầu
1. Giải nén file `hoc-y-cung-tui-modular.zip`.
2. Trên repo **`hoc-y-cung-tui`**, chọn **Add file → Upload files**.
3. Kéo thả cả 4 tệp **`index.html`**, **`style.css`**, **`data.js`**, **`app.js`** (và `README.md`) vào thư mục gốc → nhấn **Commit changes**.
4. Chờ 30–60 giây để GitHub Pages cập nhật. Từ lần sau, sửa tệp nào chỉ cần upload đúng 1 tệp đó!
