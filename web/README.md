# 바리공주의 전설 (웹)

PC, 안드로이드, 아이폰 브라우저에서 바로 실행되는 버전입니다. 빌드 과정과 외부 라이브러리가 없습니다.

- **실행:** 이 폴더에서 `python3 -m http.server` 후 http://localhost:8000 을 엽니다. 파일을 더블클릭해 직접 열면 모듈을 불러오지 못해 동작하지 않습니다.
- **배포:** `main`에 push하면 [`.github/workflows/pages.yml`](../.github/workflows/pages.yml)이 이 폴더를 그대로 GitHub Pages에 올립니다.
- `game.js`: 게임 규칙. `original/PrincessBari`의 `Bari`, `Monster`, `Map`, `Control`을 그대로 옮겼습니다. 수치와 판정, 40ms 프레임도 원작과 같습니다.
- `web.js`: 그리기, 소리, 키보드와 터치 입력. 그리는 순서와 좌표는 원작 `Control::Render()`를 따릅니다.
- `assets/`: `tools/build_assets.py`가 `original/debug`의 BMP, WAV로 만든 PNG와 mp3. 원작의 투명색 RGB(250, 16, 16)를 투명하게 바꿨습니다. 다시 만들려면 저장소 최상위에서 `python3 web/tools/build_assets.py` (Pillow, ffmpeg 필요).

원작과 달라진 점은 화면 밖 동작뿐입니다. 클리어하거나 쓰러지면 창이 닫히는 대신 결과와 "다시 하기"가 나오고, 폰용 터치 버튼과 남은 몬스터 수 표시를 더했습니다.
