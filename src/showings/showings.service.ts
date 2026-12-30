import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Film } from '../films/film.schema';
import { Hall } from '../halls/hall.schema';
import { plan, seatKey } from '../halls/hall.dto';
import { Showing } from './showing.schema';
import {
  CreateShowingDto,
  ShowingsArgs,
  SortOrder,
  BookingArgs,
  ShowingItemDto,
  ShowingPageDto,
  BookingDto,
} from './showing.dto';

@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
    @InjectModel(Film.name) private readonly films: Model<Film>,
    @InjectModel(Hall.name) private readonly halls: Model<Hall>,
  ) {}
  async create(dto: CreateShowingDto) {
    const startsAt = new Date(dto.startsAt);
    if (
      !Number.isFinite(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    )
      throw new BadRequestException('startsAt має бути в майбутньому');
    const [film, hall] = await Promise.all([
      this.films.findById(dto.filmId).lean(),
      this.halls.findById(dto.hallId).lean(),
    ]);
    if (!film) throw new NotFoundException('filmId — фільм не знайдено');
    if (!hall) throw new NotFoundException('hallId — зал не знайдено');
    const saved = await this.showings.create({
      film: film._id,
      hall: hall._id,
      startsAt,
      price: dto.price,
      seats: plan(hall),
      bookings: [],
    });
    return new ShowingItemDto({ ...saved.toObject(), film, hall });
  }
  private schedule() {
    return this.showings
      .find()
      .populate<{ film: Film; hall: Hall }>(['film', 'hall']);
  }
  async list(args: ShowingsArgs): Promise<ShowingPageDto> {
    const { date, filmId } = args;
    const page = args.page ?? 1,
      limit = args.limit ?? 20,
      sort = args.sort ?? SortOrder.ASC;
    const start = date ? Date.parse(date + 'T00:00:00Z') : undefined;
    const query = {
      ...(filmId && { film: new Types.ObjectId(filmId) }),
      ...(start !== undefined && {
        startsAt: { $gte: new Date(start), $lt: new Date(start + 86400000) },
      }),
    };
    const [rows, total] = await Promise.all([
      this.schedule()
        .where(query)
        .sort({ startsAt: sort, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.showings.countDocuments(query),
    ]);
    return {
      items: rows.map((s) => new ShowingItemDto(s)),
      total,
      page,
      limit,
    };
  }
  async get(id: string) {
    const [s] = await this.schedule().where({ _id: id }).limit(1).exec();
    return s ? new ShowingItemDto(s) : null;
  }
  async book({ showingId: id, seats }: BookingArgs) {
    if (new Set(seats.map(seatKey)).size !== seats.length)
      throw new BadRequestException('Місця не мають повторюватися');
    // Read only immutable dimensions and price. MongoDB checks availability in the write.
    const showing = await this.showings
      .findById(id, 'hall price')
      .populate<{ hall: Pick<Hall, 'rows' | 'seatsPerRow'> }>(
        'hall',
        'rows seatsPerRow',
      )
      .exec();
    if (!showing) throw new NotFoundException('Сеанс не знайдено');
    if (
      seats.some(
        (s) => s.row > showing.hall.rows || s.seat > showing.hall.seatsPerRow,
      )
    )
      throw new BadRequestException('Місце за межами залу');
    if (showing.price * seats.length > 2147483647)
      throw new BadRequestException('Сума перевищує діапазон Int');
    const reservation = {
      _id: new Types.ObjectId(),
      seats,
      totalPrice: showing.price * seats.length,
      createdAt: new Date(),
    };
    const result = await this.showings.updateOne(
      {
        _id: id,
        seats: {
          $all: seats.map(({ row, seat }) => ({
            $elemMatch: { row, seat, bookingId: null },
          })),
        },
      },
      {
        $set: { 'seats.$[chosen].bookingId': reservation._id },
        $push: { bookings: reservation },
      },
      {
        arrayFilters: [
          {
            $or: seats.map(({ row, seat }) => ({
              'chosen.row': row,
              'chosen.seat': seat,
            })),
          },
        ],
      },
    );
    if (!result.matchedCount)
      throw new ConflictException('Одне з місць уже заброньоване');
    return new BookingDto(showing._id, reservation);
  }
  async allBookings() {
    const rows = await this.showings
      .find({ 'bookings.0': { $exists: true } }, 'bookings')
      .lean();
    return rows.flatMap((s) => s.bookings.map((b) => new BookingDto(s._id, b)));
  }
  async cancel(id: string) {
    const bookingId = new Types.ObjectId(id);
    const result = await this.showings.updateOne(
      { 'bookings._id': bookingId },
      {
        $pull: { bookings: { _id: bookingId } },
        $set: { 'seats.$[reserved].bookingId': null },
      },
      { arrayFilters: [{ 'reserved.bookingId': bookingId }] },
    );
    if (!result.matchedCount)
      throw new NotFoundException('Бронювання не знайдено');
    return true;
  }
}
