import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Showing } from '../showings/showing.schema';
import { Film } from './film.schema';
import { CreateFilmDto, UpdateFilmDto, FilmDto } from './film.dto';
@Injectable()
export class FilmsService {
  constructor(
    @InjectModel(Film.name) private readonly films: Model<Film>,
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
  ) {}
  async create(dto: CreateFilmDto) {
    return new FilmDto(await this.films.create(dto));
  }
  async list() {
    return (await this.films.find().sort({ _id: 1 }).lean()).map(
      (f) => new FilmDto(f),
    );
  }
  async get(id: string) {
    const film = await this.films.findById(id).lean();
    return film ? new FilmDto(film) : null;
  }
  async update(id: string, dto: UpdateFilmDto) {
    const film = await this.films
      .findByIdAndUpdate(
        id,
        { $set: dto },
        { returnDocument: 'after', runValidators: true },
      )
      .lean();
    if (!film) throw new NotFoundException('Фільм не знайдено');
    return new FilmDto(film);
  }
  async remove(id: string) {
    if (await this.showings.exists({ film: id }))
      throw new ConflictException('Для фільму заплановано сеанси');
    if (!(await this.films.deleteOne({ _id: id })).deletedCount)
      throw new NotFoundException('Фільм не знайдено');
    return true;
  }
}
