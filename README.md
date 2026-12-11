# LinguaForge — Hệ thống Học Tiếng Anh (Microservices + MVC + Local AI)

Hệ thống học 5 kỹ năng tiếng Anh (**Từ vựng · Nghe · Nói · Đọc · Viết**) thiết kế theo kiến trúc **Polyglot Microservices + MVC** (Database-per-Service SQLite) tích hợp **AI Local 100%** (Hybrid cùng Ollama nếu máy bạn cài Ollama).

---

## 1. Kiến trúc hệ thống (Microservices + MVC)

| Service | Tech Stack & Pattern | Port | Database | Chức năng chính |
|---|---|---|---|---|
| **frontend** | React 19 + Vite + TypeScript | `5173` | — | Giao diện học 5 kỹ năng, trình phát lặp đoạn Audio, bảng điều khiển Local AI |
| **api-gateway** | Node.js Express (MVC) | `4000` | — | Cổng định tuyến `/api/*`, stream upload/range audio, gom trạng thái sức khỏe hệ thống |
| **listening-service** | Node.js Express (MVC) | `4001` | `data/listening.db` | Upload audio, quản lý bài nghe & đoạn đã cắt, stream HTTP 206 Range, lưu lịch sử điểm |
| **vocab-service** | Node.js Express (MVC) | `4002` | `data/vocab.db` | Quản lý bộ từ vựng, thuật toán SRS SM-2, lưu từ từ bài Nghe/Đọc, kiểm tra nghĩa AI |
| **skills-service** | Node.js Express (MVC) | `4003` | `data/skills.db` | Luyện Nói (mic recording), Đọc hiểu (dịch chọn từ + tự luận), Luyện Viết (rubric AI) |
| **ai-local-service** | Python FastAPI (MVC) | `5001` | Local Models | **Faster-Whisper** (nghe & tách đoạn) + **Opus-MT EN-VI** (dịch) + **Multilingual MiniLM** (chấm nghĩa) + **Hybrid Ollama** |

Mỗi microservice đều tách bạch rõ ràng theo **MVC**:
- `models/`: Truy cập SQLite / AI inference engines & schemas
- `views/`: Presenter / Formatter chuẩn hóa JSON response
- `controllers/`: Xử lý điều phối nghiệp vụ HTTP
- `routes/`: Khai báo endpoint REST
- `services/`: Giao tiếp liên dịch vụ (Inter-service HTTP client, SRS SM-2, AI orchestrator)

---

## 2. Quy trình Luyện Nghe — Tách đoạn — Chấm AI Local

1. Mở trang **Luyện Nghe · Tách đoạn** → kéo thả file `.mp3`, `.wav`, `.m4a`, `.mp4`, `.webm` (hoặc chọn nhanh file TOEIC có sẵn trong `E:\tienganh\GIAI ĐOẠN 1`).
2. `listening-service` chuyển file sang `ai-local-service`:
   - **Faster-Whisper** nghe và xuất transcript kèm timestamp từng từ (word-level timestamps + VAD).
   - Thuật toán tách đoạn tự cắt theo câu/dấu ngắt tự nhiên (`6s` / `10s` / `15s`) và tạo 3 cấp độ chỗ trống (`Dễ 25%`, `Vừa 45%`, `Khó 75%`).
   - **Helsinki-NLP/opus-mt-en-vi** tự dịch nghĩa tiếng Việt chuẩn cho từng đoạn.
3. Trên giao diện học:
   - Nghe riêng từng đoạn (`Đoạn 1`, `Đoạn 2`, ...), bật **Lặp đoạn**, chỉnh tốc độ `0.5x – 1.25x`.
   - **Điền từ** (điền chỗ trống hoặc chép chính tả nguyên câu 100%).
   - **Điền nghĩa tiếng Việt**.
   - Bấm **Kiểm tra đúng / sai bằng AI Local**:
     - Chấm từng từ (xanh = đúng, vàng = gần đúng/typo, đỏ = sai/thiếu).
     - Chấm nghĩa tiếng Việt theo **ngữ nghĩa đa ngôn ngữ** (`paraphrase-multilingual-MiniLM-L12-v2`) so khớp cả `VI↔VI` và `VI↔EN` (không đòi hỏi gõ khớp từng chữ).
     - Bấm vào bất kỳ từ nào trong đáp án gốc để lưu ngay vào `vocab-service`!

---

## 3. Khởi chạy 1 lệnh (Windows)

```powershell
cd e:\tienganh\english-learning-platform
.\start-all.ps1
```

Mở trình duyệt tại: **http://127.0.0.1:5173**

Dừng toàn bộ hệ thống:
```powershell
.\stop-all.ps1
```

---

## 4. Tùy chọn nâng cao (GPU CUDA & Hybrid Ollama)

- **Bật Hybrid Ollama (tùy chọn)**: Cài [Ollama](https://ollama.com), chạy `ollama pull qwen2.5:3b`. Hệ thống tự nhận diện tại `http://127.0.0.1:11434` và nâng cấp chấm Nghĩa, Writing (kèm bài viết lại Band 8) và Speaking!
- **Tăng tốc GPU RTX 3050 (tùy chọn)**: Trong `.venv` của `ai-local-service`, bạn có thể cài PyTorch CUDA:
  ```powershell
  services\ai-local-service\.venv\Scripts\pip.exe install --upgrade --force-reinstall torch --index-url https://download.pytorch.org/whl/cu124
  ```
- **Chạy qua Docker Compose (tùy chọn)**: `docker compose up --build`
