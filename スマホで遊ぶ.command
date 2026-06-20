#!/bin/zsh
GAME_DIR="$(cd "$(dirname "$0")" && pwd)"
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)
PORT=8765

echo ""
echo "========================================"
echo "  押すなよボタン — スマホ接続モード"
echo "========================================"
echo ""
if [ -z "$IP" ]; then
  echo "Wi-Fiのアドレスを取得できませんでした。"
  echo "Macとスマホが同じWi-Fiにつながっているか確認してください。"
  echo ""
else
  echo "スマホで次のアドレスを開いてください："
  echo ""
  echo "  http://$IP:$PORT"
  echo ""
  echo "遊んでいる間、この画面は閉じないでください。"
  echo "終了するときは Control + C を押します。"
  echo ""
fi
python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$GAME_DIR"
