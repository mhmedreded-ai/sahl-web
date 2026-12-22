#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo -e "${CYAN}${BOLD}═══════════════════════════════════════════${NC}"
echo -e "${CYAN}${BOLD}   SAHL (سهل) - تهيئة بيئة التشغيل${NC}"
echo -e "${CYAN}${BOLD}   Smart Environment Setup (Linux)${NC}"
echo -e "${CYAN}${BOLD}═══════════════════════════════════════════${NC}"

# -----------------------------------------------------------
# 1) Node.js v18+
# -----------------------------------------------------------
echo -e "\n${YELLOW}[1/5] فحص Node.js ...${NC}"
if ! command -v node &>/dev/null; then
    echo -e "${RED}Node.js غير مثبت. جاري التثبيت التلقائي ...${NC}"
    if command -v apt &>/dev/null; then
        sudo apt update && sudo apt install -y nodejs npm
    elif command -v pacman &>/dev/null; then
        sudo pacman -Sy --noconfirm nodejs npm
    else
        echo -e "${RED}لم يتم التعرف على مدير الحزم. يرجى تثبيت Node.js v18+ من:${NC}"
        echo -e "${CYAN}  https://nodejs.org${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ تم تثبيت Node.js${NC}"
else
    NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
    echo -e "${GREEN}✅ Node.js $(node -v)${NC}"
    if [ "$NODE_MAJOR" -lt 18 ]; then
        echo -e "${RED}⚠ الإصدار $NODE_MAJOR قديم. الإصدار v18+ مطلوب.${NC}"
        echo -e "${YELLOW}يرجى الترقية عبر مدير الحزم أو من https://nodejs.org${NC}"
        exit 1
    fi
fi

# -----------------------------------------------------------
# 2) npm
# -----------------------------------------------------------
echo -e "\n${YELLOW}[2/5] فحص npm ...${NC}"
if ! command -v npm &>/dev/null; then
    echo -e "${RED}npm غير مثبت. جاري التثبيت ...${NC}"
    if command -v apt &>/dev/null; then
        sudo apt install -y npm
    elif command -v pacman &>/dev/null; then
        sudo pacman -Sy --noconfirm npm
    else
        echo -e "${RED}يرجى تثبيت npm يدوياً${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ تم تثبيت npm${NC}"
else
    echo -e "${GREEN}✅ npm $(npm -v)${NC}"
fi

# -----------------------------------------------------------
# 3) package.json
# -----------------------------------------------------------
echo -e "\n${YELLOW}[3/5] فحص package.json ...${NC}"
if [ ! -f "package.json" ]; then
    echo -e "${RED}⚠ ملف package.json غير موجود في المسار:${NC}"
    echo -e "${RED}   $PROJECT_DIR${NC}"
    exit 1
fi

DEPS_COUNT=$(node -p "const p=JSON.parse(require('fs').readFileSync('package.json','utf8'));Object.keys(p.dependencies||{}).length+Object.keys(p.devDependencies||{}).length")
echo -e "${GREEN}✅ تم العثور على package.json (عدد المكتبات: $DEPS_COUNT)${NC}"

# -----------------------------------------------------------
# 4) Install dependencies
# -----------------------------------------------------------
echo -e "\n${YELLOW}[4/5] فحص المكتبات (node_modules) ...${NC}"
if [ ! -d "node_modules" ] || [ -z "$(ls -A node_modules 2>/dev/null)" ]; then
    echo -e "${YELLOW}⚠ المكتبات غير موجودة. جاري التثبيت ...${NC}"
    START_TS=$(date +%s)

    if command -v bun &>/dev/null; then
        echo -e "${CYAN}→ باستخدام Bun (أسرع) ...${NC}"
        bun install
    else
        echo -e "${CYAN}→ باستخدام npm install ...${NC}"
        npm install
    fi

    END_TS=$(date +%s)
    echo -e "${GREEN}✅ تم تثبيت جميع المكتبات في $((END_TS - START_TS)) ثانية${NC}"
else
    echo -e "${GREEN}✅ المكتبات موجودة مسبقاً${NC}"
fi

# -----------------------------------------------------------
# 5) Port check and start server
# -----------------------------------------------------------
echo -e "\n${YELLOW}[5/5] فحص المنافذ ...${NC}"

PORT=8080
MAX_PORT=8090

check_port() {
    local p=$1
    if command -v ss &>/dev/null; then
        ss -tlnp 2>/dev/null | grep -qP ":$p\s" && return 1 || return 0
    elif command -v netstat &>/dev/null; then
        netstat -tlnp 2>/dev/null | grep -qP ":$p\s" && return 1 || return 0
    else
        node -e "
            const net = require('net');
            const s = net.createServer();
            s.on('error', () => process.exit(1));
            s.listen($p, '0.0.0.0', () => { s.close(); process.exit(0); });
        " 2>/dev/null && return 0 || return 1
    fi
}

while ! check_port $PORT; do
    echo -e "${YELLOW}⚠ المنفذ $PORT مشغول ← فحص $((PORT + 1)) ...${NC}"
    PORT=$((PORT + 1))
    if [ $PORT -gt $MAX_PORT ]; then
        echo -e "${RED}⚠ لم يتم العثور على منفذ متاح (حتى $MAX_PORT)${NC}"
        exit 1
    fi
done

echo -e "${GREEN}✅ المنفذ $PORT متاح${NC}"

echo ""
echo -e "${CYAN}${BOLD}═══════════════════════════════════════════${NC}"
echo -e "${GREEN}${BOLD}  ✅ البيئة جاهزة! جاري تشغيل الخادم ...${NC}"
echo -e ""
echo -e "${CYAN}  📍 الرابط المحلي:    http://localhost:${PORT}${NC}"
if command -v hostname &>/dev/null; then
    LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
    if [ -n "$LOCAL_IP" ]; then
        echo -e "${CYAN}  🌐 الشبكة المحلية:  http://${LOCAL_IP}:${PORT}${NC}"
    fi
fi
echo -e ""
echo -e "${YELLOW}  🔑 حساب الأدمن:      admin@test.com / admin123${NC}"
echo -e "${CYAN}${BOLD}═══════════════════════════════════════════${NC}"
echo ""

exec npm run dev -- --port "$PORT"
