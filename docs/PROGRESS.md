# Progress

> 새 세션(또는 다른 노트북)에서 작업을 이어갈 때 먼저 읽는 문서.
> 작업이 끝날 때마다 갱신한다.

## 목표와 일정

- **목적**: 네이버랩스 Frontend Engineer (3D Graphics) 6개월 체험형 인턴 지원용 데모
- **지원 마감**: 2027-01-03 23:59 (조기 마감 가능) → **2027-01-02 제출 목표**
- **데모가 채워야 할 공고 요건**
  - 필수: three.js 3D 웹앱 경험, 3D 그래픽스 기초(좌표 변환·카메라·조명·재질·그림자), AI 코딩 도구 활용 + 직접 검증
  - 우대: 셰이더(GLSL), glTF 최적화, React/R3F, 컴퓨터 비전, AI 모델 활용

## 일정

| 날짜 | 작업 | 상태 |
|---|---|---|
| 12/29 | 1일차: 사진 → 깊이 추정 → 포인트 클라우드, EXIF FOV | ✅ 완료 |
| 12/30 | 2일차: 포인트 클라우드 → 메시 (경계 끊기, 법선) | ⬜ 다음 |
| 12/31 | 3일차: 가구 배치 (레이캐스팅), 조명·그림자, glTF 가구 | ⬜ |
| 1/1 | 4일차: 셰이더 효과, Vercel 배포, README (AI 도구 활용·검증 사례) | ⬜ |
| 1/2 | 5일차: 지원서 작성·제출 | ⬜ |

## 완료한 것

- Vite + React 19 + TypeScript + R3F 9 + drei + transformers.js 4 프로젝트 구성
- Depth Anything V2 Small을 Web Worker에서 실행 (WebGPU, 실패 시 WASM)
- 역투영으로 포인트 클라우드 생성 (`src/lib/unproject.ts`)
- EXIF 35mm 환산 초점거리 → FOV 자동 계산 (`src/lib/camera.ts`, `src/lib/exif.ts`)
- FOV / 가장 먼 곳 거리 슬라이더
- 단위 테스트 18개 (Vitest)
- 학습 문서: `docs/study/01-photo-to-point-cloud.md`
- 프로젝트 이름 Gonggan, GitHub 공개 레포: https://github.com/yuminmi/Gonggan

## 다음 할 일 (2일차)

1. 깊이 격자 → 삼각형 메시 (인덱스 버퍼)
2. 깊이 불연속(가까운 물체 ↔ 먼 배경 경계)에서는 면을 잇지 않기
3. 법선 계산 (조명용)
4. 포인트 / 메시 표시 전환 토글
5. 테스트 작성, `docs/study/02-...md` 정리

## 결정 사항

- 데모 주제: "사진 한 장으로 방을 3D로 만들고 가구를 배치해 보는 웹앱"
- 깊이 추정은 서버 없이 브라우저에서 실행 (정적 배포, 링크만으로 시연)
- 가구 모델: CC0 glTF (Poly Haven, Kenney 등) 사용, 출처를 README에 기록. 여유 있으면 절차적 모델링으로 1개
- 배포: Vercel
- 데모용 사진: 직접 촬영 권장 (저작권 + EXIF 시연). 인터넷 사진은 테스트용으로만

## 알려진 문제·한계

- 모델 출력은 상대 깊이 → near 0.8m / far 6m **가정**
- 인터넷 사진은 EXIF가 없어 FOV 기본값(65°) 사용 → 광각 사진은 사다리꼴로 왜곡됨, 슬라이더로 보정
- EXIF가 있는 실제 사진으로는 자동 FOV가 아직 **미검증**
- 빌드에 ONNX Runtime WASM(약 28MB) 포함 → 배포 시 확인 필요
- 콘솔 경고 `THREE.Clock deprecated`는 R3F 내부에서 발생 (우리 코드 아님)

## 새 노트북 세팅

```bash
git clone https://github.com/yuminmi/Gonggan.git
cd Gonggan
# Node.js 설치 (WSL이면 nvm 권장), 그다음:
npm install
npm run dev
```

- Claude Code: 로그인, 플러그인 확인 (`/plugin`), Context7 연결
- WSL에서 Claude Code가 node를 못 찾으면 `~/.profile`에 nvm 로드 줄 추가 후 재시작
- git push 로그인: Windows의 Git Credential Manager 사용 가능
  `git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager.exe"`
