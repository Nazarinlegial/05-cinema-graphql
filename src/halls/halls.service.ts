import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Showing } from '../showings/showing.schema';
import { Hall } from './hall.schema';
import { CreateHallDto, HallDto } from './hall.dto';
@Injectable()
export class HallsService {
  constructor(
    @InjectModel(Hall.name) private readonly halls: Model<Hall>,
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
  ) {}
  async create(dto: CreateHallDto) {
    if (dto.rows * dto.seatsPerRow > 100000)
      throw new BadRequestException('План залу перевищує 100 000 місць');
    try {
      return new HallDto(await this.halls.create(dto));
    } catch (e) {
      if (e instanceof Error && 'code' in e && e.code === 11000)
        throw new ConflictException('Назва залу вже зайнята');
      throw e;
    }
  }
  async list() {
    return (await this.halls.find().sort({ _id: 1 }).lean()).map(
      (h) => new HallDto(h),
    );
  }
  async get(id: string) {
    const hall = await this.halls.findById(id).lean();
    return hall ? new HallDto(hall) : null;
  }
  async remove(id: string) {
    if (await this.showings.exists({ hall: id }))
      throw new ConflictException('У залі заплановано сеанси');
    if (!(await this.halls.deleteOne({ _id: id })).deletedCount)
      throw new NotFoundException('Зал не знайдено');
    return true;
  }
}
