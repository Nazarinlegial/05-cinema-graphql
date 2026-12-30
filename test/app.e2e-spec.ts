import { after, before, beforeEach, afterEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { Types } from 'mongoose';
import { configureApp } from '../src/configure-app';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import type {
  BookingDto,
  ShowingItemDto,
  ShowingPageDto,
} from '../src/showings/showing.dto';
import type { FilmDto } from '../src/films/film.dto';
import type { HallDto } from '../src/halls/hall.dto';

interface Data {
  films: FilmDto[];
  film: FilmDto | null;
  halls: HallDto[];
  hall: HallDto | null;
  showings: ShowingPageDto;
  showing: ShowingItemDto | null;
  bookings: BookingDto[];
  createFilm: FilmDto;
  updateFilm: FilmDto;
  createHall: HallDto;
  createShowing: ShowingItemDto;
  createBooking: BookingDto;
}
type Result = { data: Data; errors?: { extensions: { code: string } }[] };
void describe('Cinema GraphQL', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let film: string, hall: string, session: string;
  const missing = new Types.ObjectId().toString();
  const at = '2099-08-01T16:30:00.000Z';
  const first = '{row:1,seat:1}';
  const pair = first + ',{row:1,seat:2}';
  const createFilm =
    'createFilm(input:{title:"Film",durationMinutes:90,releaseYear:2023}){id}';
  const createHall = 'createHall(input:{name:"Main",rows:3,seatsPerRow:5}){id}';
  function addShowing(time = at, f = film, h = hall, price = 12500) {
    return `mutation{createShowing(input:{filmId:"${f}",hallId:"${h}",startsAt:"${time}",price:${price}}){id film{title} hall{name} seats{row seat isBooked} bookings{id}}}`;
  }
  function book(seats: string, id = session) {
    return `mutation{createBooking(showingId:"${id}",seats:[${seats}]){id showingId totalPrice createdAt seats{row seat}}}`;
  }
  async function run(query: string) {
    const response = await http.post('/graphql').send({ query });
    return response.body as Result;
  }
  async function ok(query: string) {
    const r = await run(query);
    expect(r.errors).toBeUndefined();
    return r.data;
  }
  async function fails(q: string, code: string) {
    const r = await run(q);
    expect(r.errors?.[0]?.extensions).toEqual({ code });
    expect(JSON.stringify(r)).not.toMatch(
      /MongoServerError|stacktrace|E11000|CastError/,
    );
  }
  let db: MongoMemoryServer;
  let seq = 0;
  before(async () => {
    db = await MongoMemoryServer.create();
  });
  after(async () => {
    await db?.stop();
  });
  beforeEach(async () => {
    process.env.MONGODB_URI = db.getUri('cinema_test_' + ++seq);
    const { AppModule } = await import('../src/app.module.js');
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue(new ConfigService({ MONGODB_URI: process.env.MONGODB_URI }))
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());

    const data = await ok(`mutation{${createFilm} ${createHall}}`);
    film = data.createFilm.id;
    hall = data.createHall.id;
    session = (await ok(addShowing())).createShowing.id;
  });
  afterEach(async () => {
    await app?.close();
  });
  void it('leaves the previous HTTP endpoints and Swagger disabled', async () => {
    await http.get('/films').expect(404);
    await http.get('/docs').expect(404);
  });
  void it('lists, looks up and edits films and halls, and returns null for unknown IDs', async () => {
    const data = await ok(
      `{films{id} film(id:"${film}"){title} halls{id} hall(id:"${hall}"){name} showing(id:"${session}"){film{title} hall{name} seats{isBooked} bookings{id}}}`,
    );
    expect(data.films).toEqual([{ id: film }]);
    expect(data.halls).toEqual([{ id: hall }]);
    expect(data.film?.title).toBe('Film');
    expect(data.hall?.name).toBe('Main');
    expect(data.showing?.seats).toHaveLength(15);
    expect(data.showing?.bookings).toEqual([]);
    expect(
      await ok(
        `{film(id:"${missing}"){id} hall(id:"${missing}"){id} showing(id:"${missing}"){id}}`,
      ),
    ).toEqual({ film: null, hall: null, showing: null });
    const updated = await ok(
      `mutation{updateFilm(id:"${film}",input:{title:"Other"}){title durationMinutes}}`,
    );
    expect(updated.updateFilm).toEqual({ title: 'Other', durationMinutes: 90 });
  });
  void it('deletes unused records and prevents removal of referenced films or halls', async () => {
    const spare = await ok(
      `mutation{${createFilm} ${createHall.replace('Main', 'Side')}}`,
    );
    expect(
      await ok(
        `mutation{deleteFilm(id:"${spare.createFilm.id}") deleteHall(id:"${spare.createHall.id}")}`,
      ),
    ).toEqual({ deleteFilm: true, deleteHall: true });
    for (const q of [
      createHall,
      `deleteFilm(id:"${film}")`,
      `deleteHall(id:"${hall}")`,
    ])
      await fails('mutation{' + q + '}', 'CONFLICT');
    for (const q of [
      `deleteFilm(id:"${missing}")`,
      `deleteHall(id:"${missing}")`,
      `updateFilm(id:"${missing}",input:{title:"New"}){id}`,
      `cancelBooking(id:"${missing}")`,
    ])
      await fails('mutation{' + q + '}', 'NOT_FOUND');
    await fails(addShowing(at, missing), 'NOT_FOUND');
    await fails(addShowing(at, film, missing), 'NOT_FOUND');
    await fails(book(first, missing), 'NOT_FOUND');
  });
  void it('validates fields, dates, IDs and coordinates before updating', async () => {
    for (const q of [
      '{film(id:"x"){id}}',
      '{showings(page:0){total}}',
      '{showings(limit:101){total}}',
      '{showings(date:"2030-02-30"){total}}',
      '{showings(filmId:"xx"){page}}',
      addShowing('2020-01-01T00:00:00Z'),
      addShowing(at, film, hall, 0),
      addShowing(at, film, hall, 1.5),
      addShowing(at, 'xx'),
      book(first, 'x'),
      book(''),
      book(first + ',' + first),
      book('{row:0,seat:1}'),
      book('{row:4,seat:1}'),
      book('{row:1,seat:6}'),
    ])
      await fails(q, 'BAD_USER_INPUT');
    expect((await ok('{bookings{id}}')).bookings).toEqual([]);
  });
  void it('sorts, filters by UTC day and film, paginates, and batches referenced documents', async () => {
    const twin = (await ok(addShowing())).createShowing.id;
    const later = (await ok(addShowing('2099-08-02T00:00:00Z'))).createShowing
      .id;
    const another = (await ok(`mutation{${createFilm}}`)).createFilm.id;
    await ok(addShowing(at, another));
    const page = (
      await ok(
        `{showings(filmId:"${film}",date:"2099-08-01",limit:1,page:2){items{id} total page limit}}`,
      )
    ).showings;
    expect(page).toEqual({
      items: [{ id: [session, twin].sort()[1] }],
      total: 2,
      page: 2,
      limit: 1,
    });
    const queries: string[] = [];
    const dbConnection = app.get<Connection>(getConnectionToken());
    dbConnection.set('debug', (name: string, method: string) => {
      if (method === 'find') queries.push(name);
    });
    const all = (
      await ok(
        '{showings(sort:DESC){items{id film{title} hall{name}} page total limit}}',
      )
    ).showings;
    dbConnection.set('debug', false);
    expect(all.items[0].id).toBe(later);
    expect(all.items).toHaveLength(4);
    expect(all.items[0].film.title).toBe('Film');
    expect(all.items[0].hall.name).toBe('Main');
    expect(all.page).toBe(1);
    expect(all.limit).toBe(20);
    expect(queries.sort()).toEqual(['films', 'halls', 'showings']);
  });
  void it('prevents partial writes and releases seats on cancellation', async () => {
    const reservation = (await ok(book(pair))).createBooking;
    expect(reservation.totalPrice).toBe(25000);
    expect(reservation.showingId).toBe(session);
    await fails(book(first + ',{row:2,seat:1}'), 'CONFLICT');
    const look = `{showing(id:"${session}"){seats{isBooked} bookings{id}} bookings{id}}`;
    const res = await ok(look);
    expect(res.bookings).toEqual([{ id: reservation.id }]);
    expect(res.showing?.bookings).toEqual(res.bookings);
    expect(res.showing?.seats.filter((s) => s.isBooked)).toHaveLength(2);
    expect(await ok(`mutation{cancelBooking(id:"${reservation.id}")}`)).toEqual(
      { cancelBooking: true },
    );
    const afterCancel = await ok(look);
    expect(afterCancel.bookings).toEqual([]);
    expect(afterCancel.showing?.seats.some((s) => s.isBooked)).toBe(false);
    await ok(book(pair));
  });
  void it('sells a seat once when two buyers submit at the same time', async () => {
    const result = await Promise.all([run(book(first)), run(book(first))]);
    expect(
      result.map((r) => r.errors?.[0]?.extensions.code ?? 'OK').sort(),
    ).toEqual(['CONFLICT', 'OK']);
    expect((await ok('{bookings{id}}')).bookings).toHaveLength(1);
  });
});
