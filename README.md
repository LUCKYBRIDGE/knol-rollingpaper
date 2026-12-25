# 놀 롤링페이퍼

우리 반이 함께 쓰는 롤링페이퍼. 주소는 `rollingpaper.knolquiz.com`(아직 공개 전)입니다.

- 선생님이 하나를 만들면 학급 학생 모두의 종이가 한 번에 생깁니다.
- 학생은 친구마다 한 장씩 씁니다. 친구에게는 쓴 사람이 보이지 않고, 담임 선생님에게는 보입니다.
- 선생님이 확인한 글만 정한 날에 열립니다. 글이 적은 학생은 선생님에게만 알려 줍니다.
- 선생님이 지우지 않으면 학급과 학생 계정이 있는 동안 남습니다. A4로 인쇄할 수 있습니다.

## 구조

빌드 없는 정적 사이트입니다. `docs/`가 그대로 공개됩니다(GitHub Pages의 `main` / `docs`).

| 파일 | 하는 일 |
|---|---|
| `docs/app.mjs` | 화면과 동작 |
| `docs/core.mjs` | 화면 없이 검사하는 규칙 |
| `docs/api.mjs` | 놀스토리 서버 호출 |
| `docs/art.mjs`, `docs/art/` | 코드로 그린 그림(SVG)과 종이 무늬 |
| `docs/fonts/` | Pretendard, 놀스토리 손글씨(나눔펜 변환본). 둘 다 SIL OFL, 고지 파일 동봉 |
| `docs/knol-login.mjs` | 놀 시리즈 공통 로그인창(리듬 산타에서 가져옴) |

로그인과 저장은 `LUCKYBRIDGE/new-knolstory`의 `/api/v1/rolling`이 맡습니다. 계약은 그 저장소의 `docs/architecture/rollingpaper-account.md`에 있습니다. 이 저장소에는 비밀번호, 계정 ID, 학생 글이 없습니다.

## 실행과 검사

```bash
npm test
npm run serve
```

로컬 서버로 시험할 때는 브라우저 `localStorage`의 `rolling-story-origin`에 `http://localhost:<포트>`를 넣습니다. localhost에서만 읽습니다.

## 공개 순서

1. 놀스토리의 DB 변경, API, 웹, Edge를 배포하고 `rolling-origin`으로 켭니다.
2. 이 저장소의 Pages를 켜고 `docs/CNAME`과 DNS에 주소를 연결합니다.
3. 놀퀴즈 홈과 서비스 전환 메뉴에 링크를 넣습니다.

2차로 미룬 것: 학급 밖 사람이 쓰는 링크, 답장, 스티커, 교실 TV 슬라이드쇼, 타임캡슐.
