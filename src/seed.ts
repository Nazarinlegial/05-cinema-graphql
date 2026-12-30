import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppModule } from './app.module';
import { Film } from './films/film.schema';
import { Hall } from './halls/hall.schema';
import { plan } from './halls/hall.dto';
import { Showing } from './showings/showing.schema';

const id = (n: number) => new Types.ObjectId(n.toString(16).padStart(24, '0'));
async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const films = app.get<Model<Film>>(getModelToken(Film.name));
    const halls = app.get<Model<Hall>>(getModelToken(Hall.name));
    const showings = app.get<Model<Showing>>(getModelToken(Showing.name));
    const movies = [
      { title: 'Мої думки тихі', durationMinutes: 104, releaseYear: 2019 },
      { title: 'Земля', durationMinutes: 79, releaseYear: 1930 },
    ];
    const rooms = [
      { name: 'Велика зала', rows: 7, seatsPerRow: 12 },
      { name: 'Мала зала', rows: 3, seatsPerRow: 6 },
    ];
    for (let i = 0; i < 2; i++) {
      await films.updateOne(
        { _id: id(i + 1) },
        { $setOnInsert: movies[i] },
        { upsert: true },
      );
      await halls.updateOne(
        { _id: id(i + 3) },
        { $setOnInsert: rooms[i] },
        { upsert: true },
      );
    }
    for (let i = 0; i < 4; i++) {
      const price = 12000 + i * 500;
      const seats = plan(rooms[i % 2]).map(({ row, seat }, j) => ({
        row,
        seat,
        bookingId: !i && !j ? id(9) : null,
      }));
      const bookings =
        i === 0
          ? [
              {
                _id: id(9),
                seats: [{ row: 1, seat: 1 }],
                totalPrice: price,
                createdAt: new Date(),
              },
            ]
          : [];
      await showings.updateOne(
        { _id: id(5 + i) },
        {
          $setOnInsert: {
            film: id(1 + (i % 2)),
            hall: id(3 + (i % 2)),
            startsAt: new Date(Date.UTC(2099, 6, i + 1, 17)),
            price,
            seats,
            bookings,
          },
        },
        { upsert: true },
      );
    }
  } finally {
    await app.close();
  }
}
void seed();
