# CLAUDE.md

@AGENTS.md

## Claude Code'a özel notlar
- Görev başında kapsamı ve doğrulama adımlarını belirle. Dilara'nın verdiği yetkiyle ilerle.
- Bu repoda üç proje skill'i var (`.claude/skills/`):
  - `yetis-gorev`: issue'dan PR'a görev akışı (her görevde kullan)
  - `yetis-istem`: `backend/app/ai/prompts/` altındaki istemleri değiştirirken
  - `yetis-veri`: `backend/data/seed/` ve `backend/eval/data/` dosyalarıyla çalışırken
- Model seçimi: istem yazımı, kalite kapısı mantığı ve zor hata ayıklamada en güçlü model;
  ekran/uç nokta/test yazımında varsayılan model; JSON veri, metin ve şablon işlerinde en hızlı model.
- Uzun çıktı yapıştırma; test hatasında son 30 satırı ve çalıştırılan komutu iste.
- Bir oturum = bir issue. Issue bitince `/clear` ile temiz başla.
