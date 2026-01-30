/// <reference types="vite/client" />

declare module '*.css' {
  const content: { [className: string]: string }
  export default content
}

// React 타입이 node_modules에서 로드되지 않을 때를 위한 최소 선언
declare module 'react' {
  export interface RefObject<T> {
    current: T | null
  }
  export function useRef<T>(initialValue: T): { current: T }
  export function useRef<T>(initialValue: T | null): RefObject<T>
  export function useRef<T = undefined>(): RefObject<T | undefined>
  export function useState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void]
  export function useEffect(effect: () => void | (() => void), deps?: unknown[]): void
  export function useCallback<T>(callback: T, deps: readonly unknown[]): T
  export type ReactNode = unknown
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: Record<string, unknown>
    }
  }
}

declare module 'react/jsx-runtime' {
  export namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: Record<string, unknown>
    }
  }
}
