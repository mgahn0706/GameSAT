# GameSAT 설문 응답과 웹 OMR 통합

**웹에서는 제출할 때마다 한 건씩 더합니다. Google Forms는 해당 시험의 전체 응답을 다시 채점해 Google 집계만 교체합니다.** 같은 답안을 두 번 제출하면 두 건이며, 같은 시트를 두 번 동기화해도 건수는 그대로입니다.

## 1. 저장 범위와 운영 원칙

- 신규 통계는 시험마다 D1의 `exam_aggregates`에 웹과 Google 각각 최대 한 행으로 저장합니다. 내용은 총건수, 점수별 건수, 문항별 오답 건수입니다. 제출 ID나 사용자 계정이 필요 없습니다. 원본 답안은 채점하는 동안만 Worker 메모리에 있습니다.
- 웹 답안, 필기와 성적표는 현재 탭의 sessionStorage에 유지됩니다. 이전 버전의 로컬 저장 내용은 해당 시험을 읽을 때 탭으로 옮깁니다. Google Forms와 연결된 원본 응답 시트는 관리자가 유지합니다. 스크립트는 시트를 읽기만 하고 이름·이메일·시각은 전송하지 않습니다.
- **한 시험에는 하나의 스크립트 프로젝트만 쓰세요.** 같은 파일의 여러 응답 탭을 같은 시험으로 지정하면 모두 합칩니다. 다른 파일에서 같은 시험을 보내면 마지막으로 성공한 파일의 집계가 적용됩니다. 동일한 원본 행이 여러 탭에 있다면 모두 집계되므로 탭 범위를 확인하세요.
- 기존 점수 분포 및 문항 통계는 읽기 전용 기초 집계로 보존합니다. 과거 출처 구분 없이 합산한 통계에는 Google 응답이 섞였는지 확인할 수 없습니다. 수동으로 합산한 이력이 있다면 해당 중복분을 확인하고 정리한 후 가져오세요.
- 응답자에게는 설문지만 공유하세요. 연결된 시트와 스크립트를 편집할 수 있는 사람은 비밀값에도 접근할 수 있으므로 편집 권한을 관리자에게만 부여하세요.

## 2. D1과 Worker 설정

Node.js 22.12에서 검증했습니다. 저장소 루트에서 실행합니다. Wrangler는 기존 도구를 쓰거나 npx로 실행할 수 있습니다.

```sh
npm ci
npm run test:integration
node -e "console.log(Object.keys(require('./workers/scores.generated.json')).join('\n'))"
cd workers
npx wrangler login
npx wrangler d1 list
```

1. Cloudflare 대시보드 → **Storage & databases → D1 SQL database**에서 기존 DB를 선택하고 이름과 UUID를 확인합니다. DB가 없을 때만 `npx wrangler d1 create gamesat`을 실행합니다.
2. [wrangler.toml](../../workers/wrangler.toml)의 `database_id`, `database_name`을 맞춥니다. 바인딩 이름은 `DB`입니다. `ORIGINS`에는 사이트의 정확한 출처를 쉼표로 구분해 넣습니다. 끝의 슬래시와 경로는 제외합니다. Google 도메인을 추가할 필요는 없습니다.
3. 운영 테이블을 확인하고 기존 DB를 내보낸 뒤 [마이그레이션](../../workers/migrations/0002_aggregates.sql)을 적용합니다. 아래 명령은 workers 폴더 기준입니다. 내보낸 파일은 저장소 밖의 안전한 위치에 보관합니다. DB 이름이 다르면 명령의 gamesat도 바꿉니다.

```sh
npx wrangler d1 execute gamesat --remote --command "SELECT name, sql FROM sqlite_master WHERE type='table'"
npx wrangler d1 export gamesat --remote --output "$HOME/gamesat-before-import.sql"
npx wrangler d1 migrations apply gamesat --remote
```

**이전 개발용 제출 기록 버전을 이미 적용한 경우만** 위 마이그레이션 적용 전 기존 쓰기를 중지하고, 적용 직후 새 Worker를 시작하기 전에 다음 작업을 한 번 실행합니다. `submissions`와 `question_totals`가 모두 존재하고 새 `exam_aggregates`가 비어 있어야 합니다. [전환 SQL](../../workers/retire-prototype.sql)은 기존 Google 집계를 분리하고 웹의 집계를 보존한 뒤 개별 기록, 관련 인덱스와 트리거를 삭제합니다. 운영 전환 후 원본 기록이 포함된 임시 백업도 보관 정책에 따라 정리하세요. 신규 DB와 기존 점수 분포 전용 DB는 이 단계를 건너뜁니다.

```sh
npx wrangler d1 execute gamesat --remote --file=retire-prototype.sql
```

4. 비밀번호 관리 도구에서 무작위 비밀값을 생성합니다. 32바이트 난수의 64자리 16진수 문자열을 권장합니다. 저장소나 셸 명령 인수에 넣지 마세요. 아래 명령의 입력 프롬프트에 붙여 넣습니다. 신규 Worker라면 생성 확인이 표시될 수 있습니다. 비밀값을 교체할 때는 연결된 모든 스크립트의 속성도 교체하세요.

```sh
npx wrangler secret put FORMS_SECRET
npx wrangler deploy
```

5. 배포 출력의 HTTPS 주소를 복사합니다. 사이트 배포 프로젝트 → **Settings → Environment Variables**에서 `NEXT_PUBLIC_STATS_URL`에 Worker 기본 주소만 입력하고 웹을 다시 빌드·배포합니다. 예시는 `https://gamesat-scores.example.workers.dev`입니다. 브라우저에는 이 주소만 공개합니다. D1 바인딩과 비밀값은 프런트엔드에 넣지 않습니다.
6. Worker와 사이트를 같은 배포 작업에서 순서대로 갱신하세요. 새 Worker는 숫자 총점 또는 정오 비트만 보내는 구형 클라이언트를 거절합니다. 이미 열어 둔 구버전 시험 화면은 새로고침해야 합니다. 통계 등록이 실패해도 사이트의 현재 탭의 채점과 성적 표시은 유지됩니다.

시험 추가·정답 변경 후에는 루트에서 `npm run prepareExams`로 Worker용 정답·배점 파일을 재생성한 후 Worker와 웹을 함께 배포합니다. 생성 파일은 Git에 포함되지 않습니다. 웹 집계는 과거 답안을 다시 채점할 수 없습니다. Google은 동기화 때마다 전체를 다시 채점합니다. 정답·배점·문항 구성이 바뀐 시험은 새 ID를 사용하세요.

## 3. 스프레드시트 하나에 연결하기

1. **Google 설문지 → 응답 → Sheets에서 보기**로 응답 파일을 엽니다. 아직 연결하지 않았다면 스프레드시트 아이콘으로 응답 대상을 만듭니다. 기존 연결이 있으면 그대로 사용합니다.
2. 응답 시트의 하단 탭 이름, 1행 제목, 타임스탬프 열, 1번부터 마지막 문제까지의 열을 확인합니다. 이름이나 이메일 열을 선택하지 마세요. 시트의 제출 시각은 날짜/시간 값이어야 합니다.
3. **스프레드시트 → 확장 프로그램 → Apps Script**에서 [Code.gs](./Code.gs) 전체를 붙여 넣고 저장합니다. 기존 프로젝트에 다른 코드가 있다면 별도 스크립트 파일로 추가하고 같은 이름의 함수가 없는지 확인하세요.
4. **프로젝트 설정(톱니바퀴) → 스크립트 속성 → 스크립트 속성 추가**에서 다음 값을 저장합니다.

| 속성 | 입력값 |
| --- | --- |
| API_URL | `https://gamesat-scores.example.workers.dev/imports/google-forms`을 실제 Worker 주소로 변경 |
| FORMS_SECRET | Worker secret과 같은 값 |
| EXAMS_JSON | 아래 JSON 중 맞는 구성을 한 줄로 입력 |

5. **편집기 → 상단 함수 선택 → install → 실행** 후 관리자 계정으로 권한을 승인합니다. 시트와 연결된 설치형 양식 제출 트리거를 만듭니다. 한 파일당 한 관리자만 설치합니다. 같은 계정으로 재실행해도 제출 트리거가 중복되지 않습니다. 웹 앱 배포는 필요 없습니다.
6. **왼쪽 트리거(시계) → forwardResponse**에서 이벤트 소스가 스프레드시트, 이벤트 유형이 양식 제출 시인지 확인합니다. 편집기에서 forwardResponse를 직접 실행하지 마세요. 실제 설문 제출 시 전달되는 이벤트가 필요합니다.
7. 테스트 설문에 답안을 제출합니다. 약 1분 뒤 시작되는 동기화가 끝나면 **프로젝트 설정 → 스크립트 속성**의 `GS_SYNC_pokemon-2027` 등 시험별 속성에서 상태를 확인합니다. 시트에는 추적용 열을 만들지 않습니다. 구버전의 GS_ID, GS_STATUS, GS_SYNC_AT 열 및 GS_JOB_ 속성은 사용하지 않으므로 이전 트리거를 중단한 뒤 정리하세요.

### 열 매핑 예시

첫 열이 시각, 둘째 열이 이메일, 셋째 열부터 20개 답안이 연속이라면 다음과 같습니다. 실제 열은 설문마다 확인하세요. 열 번호는 A=1, B=2부터 시작합니다. 키는 설문 제목이 아닌 응답 탭 이름입니다.

```json
{"설문지 응답 시트1":{"examId":"pokemon-2027","timestamp":1,"firstColumn":3,"count":20}}
```

서로 다른 탭과 비연속 열도 한 프로젝트에 연결할 수 있습니다. 아래 제목은 예시입니다. 열 제목은 첫 행과 정확히 일치해야 하며 같은 제목이 여러 개면 번호를 사용합니다. 배열 순서는 채점할 문항 순서입니다. 열 번호와 제목을 섞어도 됩니다.

```json
{
  "포켓몬 응답": {"examId":"pokemon-2027","firstColumn":4,"count":20},
  "음악 응답": {
    "examId":"kpop-2021",
    "timestamp":"타임스탬프",
    "columns":["문항 1","문항 2",6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],
    "values":{"A":1,"B":2,"C":3,"D":4,"E":5},
    "byQuestion":{"2":{"가수 A":1,"가수 B":2,"가수 C":3,"가수 D":4,"가수 E":5}}
  }
}
```

- 기본적으로 숫자, ①~⑤, 1번~5번, 빈칸(0)을 처리합니다. 선택지 전체가 문자열이면 `values`에 원문과 번호를 넣습니다. `byQuestion`에 지정한 문항은 그 문항의 매핑이 우선합니다. 복수 정답 인정 문항도 응답자는 하나의 번호를 고릅니다. 체크박스 다중 선택 문자열은 임의로 해석하지 않습니다.
- 다른 시험을 다른 스프레드시트에서 관리한다면 동일 코드를 붙이고 해당 파일의 속성만 바꿔 install을 실행합니다. 첫 행은 제목으로 사용합니다. 값이 있는 응답 행에는 날짜 형식의 시각이 필요합니다. 선택지가 모두 비어 있어도 제출된 행은 한 건입니다.

## 4. 새 응답과 과거 응답 동기화

**Apps Script → 편집기 → importHistory → 실행**으로 설정된 모든 시험을 다시 집계합니다. 한 번에 한 시험씩 처리하고 남은 시험은 일회성 트리거로 이어갑니다. 수동으로 답안을 수정하거나 삭제했을 때도 이 함수를 실행하세요. 응답이 모두 삭제된 탭은 빈 집계로 교체되므로 제목과 탭 이름을 먼저 확인하세요.

설문 제출 시 forwardResponse가 해당 시험의 재집계를 예약합니다. 예약 대기 중에 추가된 응답은 같은 실행에서 반영합니다. 250행씩 Worker에 전송해 중간 합계를 구하고 모든 탭이 완료되면 결과를 한 번 저장합니다. 매번 전체를 읽기 때문에 한 시험의 응답 수에 비례해 시간이 걸립니다. 작업이 없으면 시트를 조회하지 않습니다.

| 시험별 속성의 status | 확인 및 조치 |
| --- | --- |
| WAITING | 실행 대기 중입니다. Apps Script → 트리거에서 continueSync를 확인합니다. |
| OK | total과 time에서 마지막 교체 건수와 시각을 확인합니다. |
| question_번호_row_행 / timestamp_row_행 | 해당 행의 선택지 매핑이나 시각 형식을 확인합니다. |
| HTTP_400 / HTTP_401 | 시험 ID·문항 수·매핑 또는 인증 비밀값을 확인합니다. |
| SYNC_ERROR / HTTP_429 / HTTP_5xx | 실행 기록과 사용량을 확인합니다. 일시 오류는 1·5·15·60·240분 뒤 최대 5회 다시 시도합니다. |

설정 오류나 제한 시간 초과는 원인을 해결하고 importHistory를 다시 실행하세요. 저장 요청 전에 실패하면 직전 집계가 유지됩니다. 저장 직후 응답이 유실되어도 같은 스냅샷을 다시 적용할 수 있습니다. 웹은 연결 오류 시 자동 재전송하지 않습니다. 서버에 도착한 제출을 다시 보내면 새 건으로 집계됩니다.

## 5. API와 검증

| 요청 | 본문 및 동작 |
| --- | --- |
| POST /scores/pokemon-2027 | `{"answers":[1,2,3,4,5,0,2,3,4,5,1,2,3,4,5,1,2,3,4,5]}`. 미응답은 0입니다. 서버가 채점하고 단일 SQL로 웹 집계에 더합니다. |
| POST /imports/google-forms/grade | examId와 숫자 답안 배열의 배열인 rows를 보냅니다. 최대 250행이며 D1을 사용하지 않습니다. |
| POST /imports/google-forms | examId, total, histogram, wrong을 보냅니다. 건수·배점·배열 길이와 범위를 검증하고 해당 시험의 Google 집계만 단일 SQL로 교체합니다. |
| GET /stats, GET /questions | 기존 기초 집계와 두 출처를 합산해 점수 분포 및 문항별 오답 건수와 분모를 반환합니다. 최대 5분 캐시합니다. |

Google POST 두 경로는 모두 `Authorization: Bearer <비밀값>`이 필요합니다. histogram의 인덱스는 0점부터 만점까지의 점수이고 wrong의 첫 값은 1번 오답 건수입니다. 서버는 두 제출 경로에 같은 정답·배점·복수 정답·전원 정답 규칙을 씁니다. 미응답은 전원 정답 처리 문항을 제외하고 오답입니다.

**Cloudflare → D1 → 대상 DB → Console**에서 다음을 실행하세요.

```sql
SELECT exam_id, source, total, histogram, wrong_counts
FROM exam_aggregates ORDER BY exam_id, source;
```

1. 같은 시험을 웹에서 두 번 제출하면 website의 total이 2 증가합니다.
2. importHistory를 두 번 실행해 google_form의 total이 시트 응답 행 수와 같고 website가 유지되는지 봅니다.
3. 시트 답안을 수정하고 재실행해 건수는 같고 분포가 바뀌는지 확인합니다.
4. 캐시 만료 후 시험 상세·성적표와 문제 모아보기에서 합산 통계를 확인합니다. 구버전 총점 전용 응답은 문항별 분모에 넣지 않습니다.

점수 분포에서 평균과 중앙값을 구합니다. 예상 석차는 본인보다 높은 점수의 건수에 1을 더합니다. 백분위는 하위 점수 건수와 동점 건수의 절반을 더해 구합니다. 기존 30건 공개 기준과 누적 4·11·23·40·60·77·89·96% 등급컷, 고정 등급컷 우선 규칙을 유지합니다.

루트에서 `npm run test:integration`을 실행하면 메모리 SQLite와 Google 서비스 대역으로 회귀 테스트를 합니다. 로컬 D1은 workers에서 `npx wrangler d1 migrations apply gamesat --local` 후 `npx wrangler dev --local`로 실행합니다. 테스트용 FORMS_SECRET은 Git에서 제외된 workers/.dev.vars에 넣습니다.

## 6. 사용량 관리

웹은 [Cloudflare 요청 제한 바인딩](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)을 사용합니다. 접속 IP를 일시적인 제한 키로 사용하며 D1에 저장하지 않습니다. 기본 설정은 위치별 분당 60회입니다. 같은 네트워크에서 동시에 시험을 제출하는 규모를 고려해 workers/wrangler.toml의 SUBMIT_LIMIT 값을 조정하세요. 사이트 출처 확인은 사용자 인증이 아닙니다.

응답 1,000행이 한 탭에 있다면 전체 갱신에 채점 요청 4회와 저장 요청 1회가 필요합니다. D1 쓰기는 한 행입니다. 매우 큰 시트는 Apps Script 단일 실행 시간 또는 일일 호출 한도에 도달할 수 있습니다. 계정별 사용량을 확인하세요.

- [D1 무료 제공량과 인덱스 비용](https://developers.cloudflare.com/d1/platform/pricing/)에서 일일 읽기 500만 행, 쓰기 10만 행 및 저장 한도를 확인합니다. 무료 한도 초과 시 동기화가 지연될 수 있습니다.
- [Worker 요청·CPU 제한](https://developers.cloudflare.com/workers/platform/limits/), [D1 쿼리 한도](https://developers.cloudflare.com/d1/platform/limits/), [Apps Script 계정별 할당량](https://developers.google.com/apps-script/guides/services/quotas)을 확인합니다.
- Google의 [설치형 트리거](https://developers.google.com/apps-script/guides/triggers/installable)와 [스크립트 속성](https://developers.google.com/apps-script/guides/properties) 안내에서 권한과 설치 방식을 확인할 수 있습니다.
