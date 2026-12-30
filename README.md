# 팜노트 · 딸기 농장일지

딸기 고설재배를 위한 한국어 농장일지입니다. Supabase 계정으로 일지를 저장하고 다른 기기에서 조회할 수 있습니다. Supabase 환경변수가 없으면 기존 LocalStorage 모드로 실행됩니다.

## 설치 및 실행

Node.js 24 LTS를 권장합니다.

```powershell
cd C:\park
npm.cmd install
npm.cmd run dev
```

http://localhost:3000 에 접속하세요. 서버는 `Ctrl + C`로 종료합니다. PowerShell 보안 정책을 변경할 필요가 없습니다. macOS/Linux에서는 `npm` 명령을 사용하세요.

## Netlify 배포

`netlify.toml`에 Node.js 24, 빌드 명령 `npm run build -- --webpack`, 게시 디렉터리 `.next`를 지정했습니다. Netlify의 자동 Next.js 어댑터가 로그인·일지 API를 서버 함수로 배포합니다. 정적 파일 전용 배포나 `next export`는 사용하지 않습니다.

1. GitHub 저장소에 프로젝트 소스코드를 업로드합니다. `.env.local`, `node_modules`, `.next`, 테스트 결과물은 제외합니다. `.env.example`은 실제 값이 없는 예시로 포함합니다.
2. Netlify에서 기존 프로젝트 가져오기를 선택하고 GitHub 저장소를 연결합니다.
3. 프로젝트 루트를 기본 디렉터리로 사용합니다. 설정이 자동으로 읽혔는지 확인하세요.
   - 빌드 명령: `npm run build -- --webpack`
   - 게시 디렉터리: `.next`
   - Node.js: `24`
4. **첫 배포 전에** Netlify 환경변수에 다음 두 값을 등록합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

이 프로젝트는 `NEXT_PUBLIC_` 설정을 빌드 시에도 사용하므로 빌드 환경에 값이 있어야 합니다. 서버 함수 실행에도 사용할 수 있도록 런타임/Functions 범위에도 적용하세요. 초기에는 배포할 컨텍스트 전체에 두 값을 설정하면 됩니다. 값은 현재 PC의 `.env.local`에서 직접 복사하고 GitHub나 `netlify.toml`에는 넣지 않습니다. Secret key나 service_role 키는 필요하지 않습니다.

5. 배포 후 제공되는 HTTPS 주소를 확인합니다. 인증을 사용하는 운영 주소를 Supabase Authentication의 Site URL에 등록하세요. 사이트 주소가 정해지기 전에는 이 값을 임의로 바꾸지 않습니다.
6. 배포 주소에서 회원가입·이메일 인증·로그인·일지 저장·수정·삭제·새로고침을 확인합니다. Supabase Table Editor에서도 저장 결과를 확인하세요.
7. 안드로이드 Chrome에서 같은 HTTPS 주소를 열고 **휴대폰에 설치** 안내로 PWA를 설치합니다.

환경변수를 변경했으면 다시 빌드·배포해야 합니다. 설정 이후에도 로그인 화면 대신 LocalStorage 모드가 나타나면, 빌드 시 두 환경변수가 적용됐는지 먼저 확인하세요. Netlify 빌드 결과와 실제 배포 URL은 Netlify 배포 로그에서 확인합니다.

개인정보가 포함될 수 있으므로 GitHub 저장소는 비공개로 시작하는 것을 권장합니다. GitHub 업로드만으로 Netlify 서비스가 배포되지는 않습니다. 기존에 연결된 자동 배포가 있는 저장소라면 푸시가 배포를 시작할 수 있습니다.

참고: [Netlify의 Next.js 지원](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/), [netlify.toml 설정](https://docs.netlify.com/build/configure-builds/file-based-configuration/).

## Supabase 설정

프로젝트 루트 `.env.local`에 아래 두 공개 설정을 넣습니다. 현재 작업 폴더에는 제공받은 값이 설정되어 있습니다. 이 파일은 Git에서 제외됩니다.

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

환경변수를 바꾼 뒤에는 개발 서버를 다시 시작하세요. `.env.example`에는 값 형식만 들어 있습니다. Secret key나 service_role 키는 필요하지 않습니다.

Supabase에는 앞서 안내한 SQL로 생성한 `public.journals` 테이블이 있어야 합니다.

- 기본 컬럼: `id`, `user_id`, `entry_date`, `crop_id`, `method_id`, `house`, `zone`, `stage`, `task`, `content`, `worker`
- 선택 컬럼: `duration_minutes`, `cost`, `memo`, `crop_data`
- 시각: `created_at`, `updated_at`과 수정 시각 갱신 트리거
- `user_id`는 `auth.users(id)`를 참조합니다.
- RLS를 켜고 `authenticated` 역할에 조회·추가·수정·삭제 권한을 부여합니다. 소유자 조건은 `auth.uid() = user_id`입니다.
- `anon` 역할에는 일지 접근 권한을 부여하지 않습니다.

Supabase Authentication에서 이메일 로그인이 활성화되어 있어야 합니다. 이메일 인증을 사용할 경우 Site URL을 개발 환경에서는 `http://localhost:3000`, 배포 후에는 실제 서비스 주소로 설정하세요. 앱에서 회원가입 → 인증 메일 확인 → 앱으로 돌아와 이메일·비밀번호 로그인 순서로 이용합니다. 자동 이메일 인증 해제나 공개 쓰기 정책은 필요하지 않습니다.

비밀번호는 8~128자를 사용합니다. 이메일 발송 횟수 등 Supabase의 제한에 도달하면 잠시 기다린 뒤 다시 시도하세요. 비밀번호 재설정과 계정 삭제 UI는 현재 포함하지 않습니다.

## 저장 방식과 사진

### 계정 모드

- 브라우저는 같은 사이트의 `/api/auth`, `/api/journals`에 요청합니다.
- Next.js 서버는 내장 `fetch`로 Supabase Auth 및 PostgREST API에 연결합니다. 추가 Supabase SDK 설치는 필요하지 않습니다.
- 사용자 로그인 토큰은 HttpOnly·SameSite=Lax 쿠키로 보관하고, 프로덕션에서는 Secure 속성을 사용합니다.
- 토큰 검증 및 필요한 세션 갱신 후 사용자의 토큰으로 DB를 요청합니다. service_role 권한은 사용하지 않습니다.
- 변경 요청은 Origin을 검사합니다. 서버가 확인한 사용자의 ID만 DB 소유자로 사용하며, 테이블의 RLS도 함께 적용됩니다.
- DB 조회·응답에는 캐시를 사용하지 않습니다. 계정 변경·로그아웃 시 이전 계정의 화면 상태를 폐기합니다.
- 로그인 상태는 새로고침 후에도 유지됩니다. 탭 간 계정 변경 알림과 창 포커스 복귀 시 세션 확인을 지원합니다.
- 일지는 DB에 저장하며, 사진 첨부 UI는 제공하지 않습니다. 사진 파일과 Base64 문자열 모두 DB·API 전송에서 제외됩니다.
- 서버 저장 실패 시 작성 폼을 유지합니다. 자동으로 LocalStorage에 저장했다고 표시하지 않습니다.
- 다른 기기에서 변경한 기록은 화면 상단의 새로고침 버튼이나 페이지 새로고침으로 확인합니다. 실시간 구독과 오프라인 저장 대기열은 없습니다.

### LocalStorage 모드

두 Supabase 환경변수를 모두 설정하지 않으면 로그인 없는 브라우저 저장 모드로 실행됩니다. 기존 사진 선택·압축·저장이 유지되며, 같은 브라우저와 접속 주소에서만 데이터를 볼 수 있습니다. 브라우저 데이터 삭제 또는 시크릿 창 종료 시 데이터가 사라질 수 있습니다.

일지 저장 키는 `farmnote.journals.v1`이고 형식은 `{ version: 1, entries: Journal[] }`입니다. 예전 배열 형식과 누락된 선택 필드에는 기본값을 적용합니다. 손상된 데이터는 경고하고 원본 덮어쓰기를 막습니다.

## 기존 기록 가져오기 및 백업

로그인 후 왼쪽 **팜노트 사용 안내 → 기존 브라우저 기록 가져오기 → 브라우저 기록 확인**을 선택하세요. 본인의 기록인지 확인한 뒤 **내 계정으로 가져오기**를 누릅니다.

- 계정의 기존 기록에 추가합니다. 같은 ID의 기록은 덮어쓰지 않습니다.
- 사진은 제외하며, 원래 브라우저 데이터와 사진은 지우지 않습니다.
- JSON 백업 파일도 선택해서 가져올 수 있습니다. 한 번에 최대 500개를 처리합니다.
- 현재 앱에서 생성한 UUID 형식의 일지 ID를 사용합니다. 다른 ID 형식의 임의 데이터는 거부합니다.
- **기록 내보내기**는 현재 목록을 JSON으로 보관합니다. **브라우저 원본 백업**에는 기존에 첨부했던 사진도 포함됩니다.
- LocalStorage 모드에서 파일 복원은 확인 후 전체 교체입니다. 계정 모드의 가져오기는 추가 방식입니다.

JSON 파일에는 작업자·작업 내용 등이 포함되므로 직접 보관하고 관리하세요.

## 주요 기능

- 오늘 날짜, 이번 달 작성 건수·수확량·입력한 작업 비용 요약
- 날짜 내림차순 일지, 내용·하우스·구역·작업자 검색
- 날짜·하우스·생육 단계·작업 종류 복합 필터
- 월별 기록 달력과 날짜별 상세 조회
- 일지 작성·수정·삭제 확인, 필수 입력 검증, 저장 중 중복 요청 방지
- 관수·양액 선택 기록: 여부·시각·횟수, EC(mS/cm), pH(0~14), 배액·배지 상태·메모
- 잎·꽃·열매 상태와 병해충 의심 여부·관찰·조치 기록
- 수확 날짜·수확량·kg/상자/g 단위, 선택 상품·비상품 수량·출하 메모
- 큰 입력 영역, 모바일 하단 탐색, 반응형 화면, 로딩·실패·빈 결과·완료 상태

EC와 pH는 비워둘 수 있습니다. 수확량은 수확 날짜 기준으로 집계하고, 일지 건수·비용은 일지 날짜를 기준으로 합니다. 서로 다른 단위를 환산하거나 합치지 않습니다. 임의의 농업 조언이나 병해충 확정 진단은 제공하지 않습니다.

## 안드로이드 설치 · PWA

팜노트는 설치용 manifest와 아이콘을 제공합니다. 설치하면 홈 화면의 **팜노트** 아이콘으로 주소창 없는 독립 앱 창을 열 수 있습니다.

1. Next.js 서버 기능을 지원하는 호스팅에 **HTTPS 주소로 배포**합니다. 이 작업에서는 배포까지 수행하지 않았습니다.
2. 호스팅 환경에도 두 Supabase 환경변수를 등록하고, Supabase 인증 Site URL을 배포 주소로 설정합니다.
3. 안드로이드 Chrome에서 배포 주소를 열어 로그인 화면 또는 메뉴의 **휴대폰에 설치**를 선택합니다.
4. 설치 버튼이 제공되면 **팜노트 설치**를 누릅니다. 버튼이 없으면 Chrome의 **⋮ 메뉴 → 홈 화면에 추가 또는 설치**를 선택합니다. 메뉴 이름은 브라우저 버전에 따라 다를 수 있습니다.

설치 취소는 정상적으로 처리하며, 앱의 독립 창에서 실행 중이면 설치 안내 버튼을 숨깁니다. PC의 `localhost` 주소는 휴대폰 자신의 주소이므로 그대로 사용할 수 없습니다. 일반 HTTP 사설 IP 주소도 휴대폰의 정식 PWA 설치 주소로 사용하지 않습니다.

PC에서 프로덕션 설정을 확인하려면 다음과 같이 실행하세요.

```powershell
npm.cmd run build -- --webpack
npm.cmd start
```

Chrome에서 http://localhost:3000 을 열고 개발자 도구의 **Application → Manifest / Service workers**를 확인할 수 있습니다. 서비스 워커는 프로덕션의 보안 컨텍스트(HTTPS 또는 PC localhost)에서만 등록하며 `npm run dev`에서는 등록하지 않습니다.

추가한 파일은 다음과 같습니다.

- `app/manifest.ts`: 앱 이름, 한국어, 시작 주소, 독립 실행, 테마색, Android 아이콘
- `public/icons/`: 192px·512px 아이콘, Android maskable 512px 아이콘, Apple용 180px 아이콘, 원본 SVG
- `components/pwa-provider.tsx`: 설치 가능 이벤트, 설치 안내·취소·완료 처리, 서비스 워커 등록
- `public/sw.js`: 공개 정적 자산만 저장하는 서비스 워커
- `public/offline.html`: 큰 글자와 재시도 버튼을 갖춘 오프라인 안내
- `next.config.ts`: 서비스 워커 스크립트의 업데이트용 캐시 방지 헤더

**오프라인에서 계정 로그인과 일지 조회·저장은 지원하지 않습니다.** 서비스 워커는 오프라인 안내 HTML과 일반 앱 아이콘만 저장합니다. 로그인·일지 API, 다른 출처 요청, 변경 요청은 가로채지 않습니다. 앱 화면 HTML과 JS/CSS도 서비스 워커 캐시에 저장하지 않아 기록 노출과 오래된 화면 재사용을 피합니다. 오프라인 중 다시 열면 연결 안내를 표시하고, 연결이 회복되면 실제 앱을 다시 요청합니다.

오프라인 화면 또는 캐시 대상 아이콘을 변경하면 `public/sw.js`의 `CACHE_NAME` 버전을 올리세요. 업데이트 시 `farmnote-static-`으로 시작하는 이전 캐시만 정리합니다. 아이콘 PNG는 프로젝트에 포함되어 있으며, 필요할 때 `node scripts/generate-pwa-icons.cjs`로 다시 생성할 수 있습니다.

## 모바일 가독성과 터치 조작

화면 너비 1,023px 이하에서는 휴대폰·작은 태블릿에 맞는 큰 화면 구성을 사용합니다.

- 기본 본문 18px, 주요 안내 16px, 화면 제목 26~28px로 표시합니다.
- 주요 버튼·입력창은 높이 56px 이상이며 새 일지 작성 버튼은 64px입니다.
- 요약 카드·검색·필터·기본 입력·EC/pH 등 측정 입력은 한 열로 배치합니다.
- 작업 종류는 넓은 선택 버튼을 사용하며 359px 이하에서는 한 열로 표시합니다.
- 필수 입력을 별표 대신 ‘필수’ 글자로 안내합니다. 선택 항목은 ‘선택’으로 표시합니다.
- 옅은 글자색을 진하게 조정하고, 한국어 단어 단위 줄바꿈과 시스템 한글 글꼴을 적용했습니다.
- 모바일 장식 배너를 숨겨 일지 작성과 실제 기록에 집중할 수 있게 했습니다.
- 작성·상세 화면은 전체 화면으로 표시하며 하단 저장 버튼을 크게 제공합니다.
- 일지 상세는 본문만 스크롤하고, 제목과 하단 삭제·수정 버튼은 내용 길이에 관계없이 같은 위치에 유지합니다.
- 삭제 확인은 별도의 중앙 팝업으로 표시합니다. 취소하면 상세의 스크롤 위치와 삭제 버튼 포커스를 유지하고, 삭제 실패는 확인창 안에서 안내합니다.
- 브라우저 확대를 제한하지 않습니다. 모바일에서도 핀치 확대를 사용할 수 있습니다.

Chrome 모바일 모드에서 변경이 보이지 않으면 개발 서버를 다시 시작하고 강력 새로고침(`Ctrl + Shift + R`)을 실행하세요.

## 구조

```text
app/
  api/auth/route.ts           # 로그인·회원가입·세션 확인·로그아웃
  api/journals/route.ts       # 사용자별 일지 CRUD·일괄 가져오기
  page.tsx                   # 환경에 따른 앱 진입
components/
  farm-entry.tsx             # 로그인 및 회원가입, 계정 전환
  farm-app.tsx               # 농장 홈, 탐색, 달력, 백업·이전
  use-journal-store.ts       # 서버/브라우저 저장 상태 관리
  journal-form.tsx           # 작업별 입력 및 비동기 저장
  journal-list.tsx           # 검색·필터·목록
  journal-detail.tsx         # 상세·수정·삭제 확인
lib/
  types.ts                   # 공통·작물별 Zod 및 TypeScript 타입
  journal.ts                 # 기존 저장 복원·검색·정렬·집계
  journal-mapping.ts         # DB 컬럼 매핑·검증·사진 제외
  supabase-http.ts           # Supabase REST 요청·오류 변환
  server-session.ts          # 서버 세션·쿠키·Origin 검사
  api-client.ts              # 같은 사이트 API 요청
  photos.ts                  # LocalStorage 모드 사진 압축
 templates/strawberry.ts     # 딸기 단계·작업·고설재배 설정
 tests/                     # 단위 테스트와 브라우저 테스트
```

작물별 설정은 `templates/`에 추가하고 레지스트리에 등록합니다. 현재 UI는 딸기·고설재배로 고정되어 있으며, 다른 작물을 지원하려면 작물 전환 및 해당 입력 렌더러도 추가해야 합니다. 공통 컬럼과 `crop_data`를 분리해 확장할 수 있습니다.

## 검증 명령

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build -- --webpack
```

단위 테스트는 TypeScript를 `.test-build/`에 컴파일한 뒤 Node.js 기본 테스트 러너로 실행합니다. 구문 검사만 하려면 `npm.cmd run check:syntax`를 사용하세요.

```powershell
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

브라우저 테스트는 테스트용 환경변수로 3100 포트에 개발 서버를 시작하고, 앱 API를 모의 응답으로 대체합니다. 실제 Supabase 계정을 생성하거나 운영 DB를 수정하지 않습니다. 이 테스트는 UI 흐름 검증이며 실제 Supabase 및 RLS 검증을 대신하지 않습니다.

로컬 서버 접속이 제한된 환경에서도 설치된 Google Chrome으로 브라우저 테스트를 실행할 수 있습니다.

```powershell
npm.cmd run test:e2e:offline
```

이 명령은 실제 프로덕션 빌드를 만든 다음, 로컬 HTML·JS·CSS 파일을 Playwright 요청 가로채기로 Chrome에 전달합니다. 웹 서버나 로컬 TCP 접속 없이 실행하며, API는 모의 응답을 사용합니다. 현재 설정된 Supabase 환경변수와 설치된 Google Chrome이 필요합니다. 운영 DB를 수정하지 않으며 실제 Supabase 통신을 검증하는 테스트는 아닙니다.

일지 상세 개선 후 **단위 테스트 19개, 브라우저 테스트 20개, 전체 타입 검사, Webpack 프로덕션 빌드가 통과**했습니다. 검증에는 manifest·실제 PNG 크기, 워커의 API/개인 화면 캐시 제외, 연결 실패·복구, 이전 캐시 정리, 설치 안내와 취소·완료 처리가 포함됩니다. 모바일 검증에는 320px·390px·768px 화면의 글자 크기, 터치 높이, 한 열 배치, 가로 넘침, 저장 버튼 노출 검사가 포함됩니다. 상세 화면은 390px·1280px에서 짧은/긴 내용의 하단 버튼 고정, 중앙 삭제 확인, 취소·Escape·포커스 복원, 삭제 실패·재시도, 창 종료 후 스크롤 잠금 해제를 검사합니다. 화면 캡처는 버전 관리에서 제외된 `test-results/`에 저장됩니다.

브라우저 UI 테스트에서는 서비스 워커를 차단하고 등록 요청을 모의 처리합니다. 워커 동작은 독립된 테스트 환경에서 검증합니다. 실제 안드로이드 설치와 브라우저의 서비스 워커 수명 주기는 HTTPS 배포 후 추가 확인해야 합니다.

현재 관리 환경에서는 외부 Supabase 연결이 `EACCES`로 차단되어 실제 계정 로그인과 DB 저장은 확인하지 못했습니다. 이 부분은 네트워크 접근이 가능한 실행 환경에서 확인해야 합니다. 시스템 보안 설정은 변경하지 않았습니다.

참고: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Supabase 비밀번호 로그인](https://supabase.com/docs/guides/auth/passwords), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
