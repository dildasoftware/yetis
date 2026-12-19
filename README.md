# Yetiş

Devamsızlık yapan ortaokul öğrencisine kaçırdığı dersin kısa, denetlenmiş telafi paketini
internet olsa da olmasa da ulaştıran sistem. Tema: Eğitim Eşitliğinde Yapay Zekâ.

> Bu README T-27 kapsamında tamamlanacak (sahibi: Sümeyye).

## Hızlı başlangıç
1. `cp .env.example backend/.env` (demo modu varsayılan, anahtar gerekmez)
2. Sunucu: `cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`
3. Arayüz: `cd frontend && npm install && npm run dev` → http://localhost:5173

## Belgeler
- `docs/Yetis-Proje-Dokumantasyonu.pdf` — tüm tasarım, kurallar, görevler
- `AGENTS.md` — yapay zekâ araçları ve ekip için çalışma kuralları
- `docs/gorev-kartlari.md` — kişi başı görevler ve oturum başlangıç istemleri
- `docs/prompts/` — ürünün yapay zekâ istem taslakları

## Veri ve gizlilik
Tüm veriler sentetiktir. Yapay zekâya öğrenci bilgisi gönderilmez.
