import 'reflect-metadata';
import { validate } from './database';
const uri = 'mongodb://localhost:27017/cinema';
it.each([
  {},
  { MONGODB_URI: 'postgres://localhost/test' },
  { MONGODB_URI: 'mongodb://localhost' },
])('rejects invalid database settings %j', (value) => {
  expect(() => validate(value)).toThrow('MONGODB_URI');
});
it('checks the HTTP port', () => {
  expect(validate({ MONGODB_URI: uri }).PORT).toBe(3000);
  expect(() => validate({ MONGODB_URI: uri, PORT: 65536 })).toThrow('PORT');
});
