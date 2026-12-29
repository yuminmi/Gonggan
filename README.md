# Gonggan (공간)

**Lifting a single photo into 3D space**

방 사진 한 장을 브라우저에서 3D 공간으로 복원하고, 그 안에 가구를 배치해 보는 웹앱입니다.

`three.js` · `React Three Fiber` · `Depth Anything V2` · `TypeScript`

> 🚧 개발 중입니다. 아래 "진행 상황"에 구현된 기능과 예정된 기능을 구분해 두었습니다.

---

## 동작 방식

```
사진 ─▶ 깊이 추정 (Depth Anything V2 Small, 브라우저 내 실행)
     ─▶ 역투영 (핀홀 카메라 모델, EXIF 기반 FOV)
     ─▶ 3D 포인트 클라우드 렌더링 (three.js / R3F)
```

- **서버 없이 브라우저에서 동작합니다.** 모델은 transformers.js로 WebGPU(미지원 시 WASM)에서 실행되고, Web Worker로 분리해 UI가 멈추지 않습니다.
- **카메라 시야각 자동 계산**: 사진 EXIF의 35mm 환산 초점거리로 FOV를 계산합니다. 정보가 없으면 기본값을 쓰고 슬라이더로 조정할 수 있습니다.

## 진행 상황

- [x] 사진 한 장 → 깊이 추정 → 3D 포인트 클라우드
- [x] EXIF 기반 FOV 자동 계산, FOV / 깊이 범위 조정
- [ ] 포인트 클라우드 → 메시 변환
- [ ] 가구 배치 (레이캐스팅), 조명·그림자
- [ ] 셰이더 효과, 배포

## 실행

Node.js LTS 버전에서 개발했습니다 (v26.15.1).

```bash
npm install
npm run dev        # http://localhost:5173
```

| 명령 | 설명 |
|---|---|
| `npm test` | 단위 테스트 (Vitest) |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | 린트 (oxlint) |
| `npm run build` | 프로덕션 빌드 |

첫 실행 시 깊이 추정 모델을 Hugging Face에서 내려받습니다.

## 한계

- 모델 출력은 **상대 깊이**이므로, 실제 거리(미터)는 가정한 범위(가까운 곳 0.8m ~ 먼 곳 6m, 조정 가능)에 맞춰 추정합니다.
- 사진 한 장이라 가려진 영역(가구 뒤 등)은 복원되지 않습니다.

## 문서

- [01. 사진 한 장 → 3D 포인트 클라우드](docs/study/01-photo-to-point-cloud.md): 핀홀 카메라, 역투영, 좌표계, 역깊이, 색 공간 등 개념 정리

## 사용한 모델

- [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) (ONNX 변환본, `onnx-community`)
