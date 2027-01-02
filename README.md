# 바리공주의 전설
윈도우즈 프로그래밍 텀프로젝트로 작성한 게임입니다. 서비스 종료된 플래시 게임인 `바리공주의 전설`을 클론코딩하였습니다.

**[▶ 브라우저에서 바로 하기](https://develup4.github.io/princess_bari/)** (PC, 안드로이드, 아이폰)

![image](https://user-images.githubusercontent.com/8960704/223046273-8e986ed8-4019-477d-a55c-6aca5a7d5ded.png)

## 게임 방법
몬스터 20마리를 모두 쓰러뜨리면 클리어입니다. 몬스터를 쓰러뜨리면 경험치가 쌓이고, 레벨이 오르면 체력과 공격력이 20%씩 오릅니다.

| | 이동 | 점프 | 공격 |
|---|---|---|---|
| 키보드 | ← → | ↑ | Z (공격 중에 한 번 더 누르면 연속 공격) |
| 터치 (웹) | ◀ ▶ | ▲ | Z |

점프해서 위층 발판에 올라갈 수 있고, 발판 끝에서 걸어 나가면 아래로 떨어집니다. 웹에서는 Esc나 P로 일시정지하고 M으로 소리를 끕니다. 다른 탭이나 앱으로 나가면 저절로 멈추고, 최고 기록은 그 브라우저에 남습니다.

## 실행 방법
| 버전 | 방법 |
|---|---|
| 웹 | https://develup4.github.io/princess_bari/ 접속. 내 컴퓨터에서는 `cd web && python3 -m http.server` 후 http://localhost:8000 |
| 윈도우 (원작) | [`original/debug/PrincessBari.exe`](original/debug) 실행 (같은 폴더의 BMP, WAV 필요) |

## 폴더 구조
```
princess_bari/
├── original/               원작 (2026-12-29까지 손으로 작성한 그대로, 고치지 않음)
│   ├── README.md               원래 README
│   ├── PrincessBari.sln        Visual Studio 솔루션
│   ├── PrincessBari/           소스 코드 (C++, WinAPI)
│   └── debug/                  실행 파일과 그림(BMP), 배경음(WAV)
├── web/                    웹 버전 (JavaScript, Canvas)
│   ├── index.html, game.js, input.js, web.js
│   ├── assets/                 original/debug 에서 만든 PNG, mp3
│   └── tools/build_assets.py   assets/ 를 다시 만드는 스크립트
├── tests/                  게임 규칙 테스트 (node --test "tests/*.test.mjs")
└── .github/workflows/      웹 배포(pages.yml), 테스트(test.yml), 원본 보호(protect-original.yml)
```

웹 버전은 원작의 게임 규칙과 그림을 그대로 옮긴 것입니다. 자세한 내용은 [web/README.md](web/README.md)를 참고하세요.

## 원본 보관
[`original/`](original)은 2026년 12월 29일까지 손으로 작성한 코드를 한 글자도 바꾸지 않고 보관한 곳입니다. 원본의 마지막 커밋은 `01f92d8`입니다. 이 폴더가 조금이라도 바뀌면 `Protect original` 검사가 실패하고, `CODEOWNERS`로 저장소 주인의 리뷰가 필요하게 해 두었습니다. 새로 고칠 것은 바깥 폴더에 만드세요.

## 배포
`main`에 `web/`이 바뀌어 올라오면 GitHub Actions가 GitHub Pages에 배포합니다. 처음 한 번은 저장소 **Settings > Pages > Build and deployment > Source**를 **GitHub Actions**로 바꿔야 합니다.

## 기술스택
- 원작: C++, WinAPI (GDI)
- 웹: JavaScript, Canvas 2D

# License
MIT license
