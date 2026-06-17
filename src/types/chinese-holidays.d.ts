// Ambient declaration for the chinese-holidays npm package (no upstream types).

declare module "chinese-holidays" {
  export type Day = {
    name: string;
    range: [string, string];
    isHoliday(): boolean;
    isWorkingday(): boolean;
    days(): string[];
  };
  export type Book = {
    all(): Day[];
    isHoliday(date: string | Date): boolean;
    isWorkingday(date: string | Date): boolean;
    events(): Day[];
    event(date: string | Date): Day | null;
  };
  export function ready(): Promise<Book>;
  const _default: { ready: typeof ready };
  export default _default;
}
