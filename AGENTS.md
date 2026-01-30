# Agent 지침 (qorn)

AI 에이전트가 이 프로젝트에서 코드를 작성·수정할 때 따를 규칙입니다.

---

## 디자인 / UI

- **UI 컴포넌트와 스타일은 shadcn/ui를 사용한다.**
  - 버튼, 입력, 카드, 다이얼로그, 탭 등 공통 UI는 `@/components/ui`의 shadcn 컴포넌트를 사용한다.
  - 필요한 컴포넌트가 없으면 CLI로 추가한다: `pnpm dlx shadcn@latest add <컴포넌트명>`
  - 스타일은 Tailwind CSS + shadcn 테마 변수(`bg-background`, `text-foreground`, `primary`, `muted` 등)를 사용한다.
  - 아이콘은 `lucide-react`를 사용한다 (components.json의 `iconLibrary: "lucide"`).
- shadcn 컴포넌트 경로: `@/components/ui/*`, 유틸: `@/lib/utils`의 `cn()` 사용.
