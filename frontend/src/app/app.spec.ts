import { App } from './app';

describe('App', () => {
  it('should define App component', () => {
    expect(App).toBeDefined();
  });
});

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
declare function expect(actual: unknown): { toBeDefined(): void };
