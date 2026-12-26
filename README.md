# 놀링페이퍼

우리 반과 가족이 함께 쓰는 롤링페이퍼. 주소는 <https://rollingpaper.knolquiz.com>입니다.

- 선생님이 만들 때 받는 방식을 고릅니다: 학생마다 한 병, 고른 학생에게만, 반 전체가 한 병.
- 학생은 받는 사람마다 한 장씩 쓰고 스티커를 붙입니다. 친구에게는 쓴 사람이 보이지 않고, 담임 선생님에게는 보입니다.
- 생일, 학기말, 졸업, 전학, 칭찬 같은 상황별 참고 문구를 읽어 보게 하고(글에 바로 붙지는 않습니다), 너무 짧거나, 참고 문구나 다른 글과 똑같으면 저장 전에 한 번 더 묻습니다. 막지는 않습니다.
- 공개하는 선생님이 종이학 유리병, 종이꽃 꽃다발, 종이별 밤하늘, 종이 장식 트리 중 하나를 고르고, 받는 학생은 그 연출로 봅니다.
- 쓴 날짜는 전체로 또는 글마다 따로 보이거나 숨깁니다. 족자 모습, 글 차례, 글 길이, 스티커도 고를 수 있습니다.
- 선생님은 쓰기 멈추기, 학생별 쓰기 제한, 자동 승인, 이름 공개, 로그인 없이 쓰는 링크를 켜고 끌 수 있습니다. 처음에는 모두 꺼져 있습니다.
- 선생님이 확인한 글만 정한 날에 열립니다. 글이 적은 학생은 선생님에게만 알려 줍니다.
- 우리 반 롤링페이퍼는 매년 4월 1일에 지난 학년도 것이 지워집니다. 3월에 선생님에게 알리고, 선생님은 1년 더 보관을 신청하거나 저장합니다. A4로 인쇄할 수 있습니다.

가족 롤링페이퍼는 링크 하나로 함께 씁니다.

- 로그인 없이 만들면 100일 동안 남습니다(`100일 롤링페이퍼`). 만든 사람에게는 관리 링크가 따로 있고, 잃어버리면 되찾을 수 없습니다. 놀퀴즈 아이디로 로그인하면 글과 링크 그대로 계정에 옮깁니다.
- 계정에는 일반 계정 2개, 선생님은 우리 반 것과 합해 40개까지 둡니다. 학생 계정은 만들 수 없고 링크로 쓰고 읽을 수는 있습니다. 일반 계정의 것은 지울 때까지, 선생님 것은 다음 4월 1일까지 남습니다.
- 링크를 아는 사람은 누구나 이름을 적고 쓰고, 모두의 글을 바로 봅니다. 열릴 날을 정하면(깜짝 편지) 그때까지 숨겼다가 연출로 엽니다. 자기 글은 쓴 브라우저에서만 고칩니다.
- `카톡으로 공유하기` 창 하나에 모두 있습니다. 기본은 함께 쓰는 링크이고, 제목과 선물 그림이 있는 카톡 카드로 보냅니다(`kakao.mjs`). 카카오에는 제목, 안내 한 줄, 링크, 우리 사이트의 그림 주소만 주고 파일은 올리지 않습니다. 이미 보낸 카드는 바뀌지 않지만 링크는 늘 최신 모습을 엽니다. 카카오 스크립트는 이 창을 열 때만 부르고, 부르지 못하면 휴대폰의 공유 창이나 링크 복사로 보냅니다. 카카오 앱은 `놀링페이퍼`(ID 1711125)이고, JavaScript SDK 도메인과 제품 링크 웹 도메인에 이 사이트가 등록되어 있습니다.
- 같은 창의 HTML(연출까지 든 파일 하나, 인터넷 없이 열림), 영상(MP4), 이미지는 누르면 `저장하기`와 `보내기`가 나옵니다. 지금까지 모인 글을 담으며, 보낸 뒤에도 롤링페이퍼는 계속됩니다. 우리 반 종이는 링크 없이 `저장하고 보내기`로 엽니다. 모두 보내는 사람의 기기에서 만들고 서버에 올리지 않습니다. 영상은 WebCodecs로 만들어 오래된 브라우저에서는 이미지를 권합니다. 스크립트가 돌지 않는 보기 창(아이폰 파일 앱의 미리보기 등)에서는 HTML 파일의 글만 보입니다.

## 구조

빌드 없는 정적 사이트입니다. `docs/`가 그대로 공개됩니다(GitHub Pages의 `main` / `docs`).

| 파일 | 하는 일 |
|---|---|
| `docs/app.mjs` | 우리 반 화면과 동작, 글쓰기·설정·저장 창 |
| `docs/family.mjs` | 가족 롤링페이퍼 화면과 관리, 계정의 목록, 3월 안내 |
| `docs/scene.mjs` | 글 종이와 족자, 네 연출을 여는 화면. 저장한 HTML 파일도 함께 쓴다 |
| `docs/film.mjs`, `docs/mp4.mjs` | 지금 모습을 담은 영상. 연출을 한 장씩 그려 H.264로 만들고(`jar.mjs`의 `step`) MP4로 묶는다 |
| `docs/keep.mjs`, `docs/keepsake.mjs` | 이미지와 HTML 파일 만들기, 저장한 HTML 파일 안에서 도는 코드 |
| `docs/core.mjs` | 화면 없이 검사하는 규칙 |
| `docs/kakao.mjs`, `docs/art/card/` | 카톡 그림 카드와 그 그림. 그림은 `scripts/stills.mjs`로 다시 그린다 |
| `docs/api.mjs` | 놀스토리 서버 호출 |
| `docs/art.mjs`, `docs/art/` | 코드로 그린 정지 그림과 스티커. `scripts/stills.mjs`, `scripts/stickers.mjs`로 다시 그린다 |
| `docs/jar.mjs`, `docs/crane.mjs` | 받은 글을 여는 3D 유리병 장면. 그 화면에서만 불러온다 |
| `docs/bouquet.mjs` | 종이꽃 꽃다발의 포장지, 줄기, 잎, 안개꽃. 꽃송이는 `crane.mjs`가 그린다 |
| `docs/lens.mjs` | 네 연출에 함께 입히는 깊이 그늘, 빛 번짐, 입자. 느린 기기에서는 먼저 뺀다 |
| `design/parts.md` | 화면 부품, 토큰, 상태 목록 |
| `scripts/textures.mjs` | 종이 결과 나무 축 그림(`docs/art/paper.webp`, `rod.webp`, `knob.webp`) |
| `docs/night.mjs` | 종이별 밤하늘의 하늘, 달, 언덕, 별자리와 빛. 종이별은 `crane.mjs`가 그린다 |
| `docs/tree.mjs` | 크리스마스 트리, 전구, 선물 상자와 눈 내리는 창. 걸린 장식은 `crane.mjs`가 그린다 |
| `docs/fold.mjs`, `docs/sound.mjs` | 저장한 글이 종이학, 종이꽃, 종이별, 종이 장식으로 접히는 움직임, 코드로 만든 소리(처음에는 꺼짐) |
| `docs/vendor/three.mjs` | three.js 0.188.0에서 쓰는 부분만 묶은 파일(MIT, 고지 동봉) |
| `docs/fonts/` | Pretendard와 고를 수 있는 글씨체. 모두 SIL OFL 1.1이고 고지 파일을 함께 둔다. 아래 표를 본다 |
| `docs/knol-login.mjs` | 놀 시리즈 공통 로그인창(리듬 산타에서 가져옴) |

로그인과 저장은 `LUCKYBRIDGE/new-knolstory`의 `/api/v1/rolling`이 맡습니다. 계약은 그 저장소의 `docs/architecture/rollingpaper-account.md`에 있습니다. 이 저장소에는 비밀번호, 계정 ID, 학생 글이 없습니다.

## 글씨체

종이마다 글씨체를 고릅니다(`core.mjs`의 `HANDS`). 모두 SIL Open Font License 1.1이라 상업적으로 쓰고 사이트에 넣어 배포할 수 있으며, 글꼴로 만든 이미지와 영상에는 제한이 없습니다. 글꼴 파일만 따로 팔 수는 없습니다.

| 이름 | 원본과 저작권 | 바꾼 것 |
|---|---|---|
| 손글씨 `pen.woff2` | [나눔손글씨 펜](https://github.com/google/fonts/tree/main/ofl/nanumpenscript), © 2010 NHN Corporation | WOFF2 변환. 예약된 이름을 쓸 수 없어 `Knol Story Pen`으로 바꿈 |
| 둥근 글씨 `round.woff2` | [주아](https://github.com/google/fonts/tree/main/ofl/jua), © 2018 The Jua Project Authors | WOFF2 변환. 예약된 이름 없음. 한글 2,367자이고 없는 글자는 Pretendard로 보인다 |
| 바탕 글씨 `serif.woff2` | [Noto Serif KR](https://github.com/google/fonts/tree/main/ofl/notoserifkr), © Google, Adobe | 한글·라틴·문장부호와 굵기 400만 남기고 `Knol Story Serif`로 바꿈 |
| 반듯한 글씨 | [Pretendard](https://github.com/orioncactus/pretendard), © 2021 Kil Hyung-jin 외 | 배포본 그대로 |

저장한 HTML에는 고른 글꼴과 그 라이선스 전문을 함께 넣습니다. 반듯한 글씨는 파일이 여러 조각이라 넣지 않고 기기의 고딕으로 보입니다.

## 실행과 검사

```bash
npm test
npm run serve
npm run demo   # 로그인 없이 모든 화면 보기. 주소는 scripts/demo.mjs 첫머리에 있다
```

로컬 서버로 시험할 때는 브라우저 `localStorage`의 `rolling-story-origin`에 `http://localhost:<포트>`를 넣습니다. localhost에서만 읽습니다.

## 공개 순서

1. 놀스토리의 DB 변경, API, 웹, Edge를 배포하고 `rolling-origin`으로 켭니다.
2. 이 저장소의 Pages를 켜고 `docs/CNAME`과 DNS에 주소를 연결합니다.
3. 놀퀴즈 홈과 서비스 전환 메뉴에 링크를 넣습니다.

가족 롤링페이퍼는 서버에 `059-rollingpaper-family.sql`이 있어야 합니다. 서버를 먼저 올린 뒤 이 화면을 공개합니다.

스티커와 선생님 설정은 서버에 `057-rollingpaper-options.sql`이 있어야 보입니다. 서버가 `stickers:true`를 주지 않으면 화면이 알아서 숨깁니다.

뒤로 미룬 것: 답장, 교실 TV 슬라이드쇼, 타임캡슐.
