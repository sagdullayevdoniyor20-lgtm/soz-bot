#!/usr/bin/env bash
# soz-bot ni serverda (Ubuntu/Debian) doimiy ishlaydigan qilib o'rnatadi.
# Ishga tushirish: repozitoriya papkasida `bash server/ornatish.sh`.
# Qayta ishga tushirsa ham bo'ladi: bor narsani buzmaydi.
set -euo pipefail

PAPKA="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PAPKA"

SUDO=""
if [ "$(id -u)" -ne 0 ]; then SUDO="sudo"; fi

# 1. Node.js 22.13 yoki yangirog'i (node:sqlite uchun). Yo'q bo'lsa, Node 24 o'rnatiladi.
node_yetarlimi() {
  command -v node >/dev/null 2>&1 || return 1
  node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)'
}
if ! node_yetarlimi; then
  echo ">> Node.js 24 o'rnatilmoqda..."
  $SUDO apt-get update
  $SUDO apt-get install -y ca-certificates curl
  curl -fsSL https://deb.nodesource.com/setup_24.x | $SUDO -E bash -
  $SUDO apt-get install -y nodejs
fi
echo ">> Node.js: $(node --version)"

# 2. Sozlamalar (.env). Tokenni faqat shu faylga yozing, hech kimga yubormang.
if [ ! -f .env ] || ! grep -q '^BOT_TOKEN=.\+' .env || ! grep -q '^KANAL_ID=.\+' .env; then
  echo "!! .env fayli to'ldirilmagan."
  echo "   cp .env.example .env && nano .env  — BOT_TOKEN va KANAL_ID ni yozing, keyin qayta ishga tushiring."
  exit 1
fi
chmod 600 .env

# 3. Baza: GitHub Actions yuborgan darslar tarixi (holat/darslar.db) bir marta ko'chiriladi,
#    shunda so'zlar boshidan boshlanmaydi. soz.db bor bo'lsa, unga tegilmaydi.
if [ ! -f soz.db ]; then
  cp holat/darslar.db soz.db
  echo ">> Darslar tarixi holat/darslar.db dan ko'chirildi."
fi

# 4. Testlar (tarmoqqa chiqmaydi).
npm test >/dev/null && echo ">> Testlar o'tdi."

# 5. systemd xizmati: server qayta yonganda bot o'zi ishga tushadi, yiqilsa 10 soniyada qayta turadi.
FOYDALANUVCHI="$(id -un)"
NODE="$(command -v node)"
$SUDO tee /etc/systemd/system/soz-bot.service >/dev/null <<EOF
[Unit]
Description=soz-bot: kanalga ingliz tili darslari
After=network-online.target
Wants=network-online.target

[Service]
User=$FOYDALANUVCHI
WorkingDirectory=$PAPKA
ExecStart=$NODE bot.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
$SUDO systemctl daemon-reload
$SUDO systemctl enable soz-bot >/dev/null 2>&1
$SUDO systemctl restart soz-bot
sleep 3
$SUDO systemctl --no-pager --lines=8 status soz-bot || true
echo ">> Tayyor. Loglar: journalctl -u soz-bot -f"
