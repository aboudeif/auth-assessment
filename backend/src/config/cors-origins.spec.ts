import { parseCorsOrigins } from './cors-origins';

describe('parseCorsOrigins', () => {
  it('splits, trims and returns exact origins', () => {
    expect(parseCorsOrigins('http://localhost:5173, https://app.example.com')).toEqual([
      'http://localhost:5173',
      'https://app.example.com',
    ]);
  });

  it.each([
    ['empty value', ''],
    ['only separators', ' , '],
    ['wildcard', '*'],
    ['wildcard among others', 'http://localhost:5173,*'],
    ['not a URL', 'localhost:5173'],
    ['trailing slash', 'http://localhost:5173/'],
    ['with a path', 'https://app.example.com/app'],
  ])('rejects %s', (_label, value) => {
    expect(() => parseCorsOrigins(value)).toThrow();
  });
});
