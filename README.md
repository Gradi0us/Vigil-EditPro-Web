# Vigil EditPro — Web Demo (Public Build)

Trình biên tập video chạy **100% trên trình duyệt**: không có máy chủ, video của bạn **không được tải lên đâu cả** — mọi xử lý diễn ra ngay trên máy bạn bằng **WebGPU + WebCodecs + AI (ONNX/Transformers.js)**.

> Đây là **bản build công khai đã làm rối code** (không kèm mã nguồn). Mã nguồn gốc nằm ở repo riêng (private).

## Dùng thử

Mở trang web (GitHub Pages của repo này) bằng **Chrome / Edge / Safari 26+** trên máy có GPU. Lần đầu chạy một tính năng AI (nhận dạng giọng nói, dịch, lồng tiếng) sẽ tải model về — cần mạng cho lần đầu, sau đó chạy offline.

## Tính năng chính

- Che / làm mờ / mosaic vùng nhạy cảm, xoá logo–vật thể bằng AI (LaMa), chỉnh màu & LUT real-time (WebGPU).
- **Thay chữ in trên hình:** tự tìm mọi cụm chữ, dịch (NLLB-200) và vẽ đè đúng vị trí; sửa/căn/bỏ từng cụm.
- **Phụ đề & lồng tiếng offline:** nhận dạng giọng nói (PhoWhisper tiếng Việt / Whisper), dịch, đọc lại bằng giọng neural thật (Piper / Kokoro); sửa phụ đề từng dòng.
- Cắt In/Out, Auto Jump-Cut, xuất **MP4 (H.264 + AAC)** đủ tiếng.

## Lưu ý kỹ thuật

Trang cần **SharedArrayBuffer** (đa luồng). GitHub Pages không đặt được header COOP/COEP nên trang dùng `coi-serviceworker.js` để bật client-side — lần tải đầu có thể tự nạp lại một lần, đó là bình thường.
