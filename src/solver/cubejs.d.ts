declare module 'cubejs' {
  export default class Cube {
    static initSolver(): void;
    static fromString(s: string): Cube;
    move(moves: string): Cube;
    asString(): string;
    solve(maxDepth?: number): string;
  }
}
