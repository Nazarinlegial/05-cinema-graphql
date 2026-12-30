import {
  ArgsType,
  Field,
  InputType,
  Int,
  ObjectType,
  ID,
  registerEnumType,
  GraphQLISODateTime,
} from '@nestjs/graphql';
import {
  IsMongoId,
  IsDate,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsISO8601,
  Matches,
  IsEnum,
  ArrayNotEmpty,
  ArrayUnique,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import type { Types } from 'mongoose';
import type { Film } from '../films/film.schema';
import type { Hall } from '../halls/hall.schema';
import type { Showing, Reservation } from './showing.schema';
import { SeatDto, seatKey } from '../halls/hall.dto';

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}
registerEnumType(SortOrder, { name: 'SortOrder' });
@ArgsType()
export class ShowingsArgs {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsMongoId()
  filmId?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @Matches(/^\d{4}-\d\d-\d\d$/)
  @IsISO8601({ strict: true })
  date?: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;
  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
  @Field(() => SortOrder, { nullable: true, defaultValue: SortOrder.ASC })
  @IsOptional()
  @IsEnum(SortOrder)
  sort: SortOrder = SortOrder.ASC;
}
@InputType('CreateShowingInput')
export class CreateShowingDto {
  @Field(() => ID) @IsMongoId() filmId!: string;
  @Field(() => ID) @IsMongoId() hallId!: string;
  @Field(() => GraphQLISODateTime) @IsDate() startsAt!: Date;
  @Field(() => Int) @IsInt() @Min(1) price!: number;
}
@ArgsType()
export class BookingArgs {
  @Field(() => ID) @IsMongoId() showingId!: string;
  @Field(() => [SeatDto])
  @ArrayNotEmpty()
  @ArrayUnique<SeatDto>(seatKey)
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats!: SeatDto[];
}
@ObjectType()
class BookedSeat {
  @Field(() => Int) row!: number;
  @Field(() => Int) seat!: number;
}
@ObjectType()
class Seat extends BookedSeat {
  @Field() isBooked!: boolean;
}
@ObjectType('Booking')
export class BookingDto {
  @Field(() => ID) id: string;
  @Field(() => ID) showingId: string;
  @Field(() => [BookedSeat]) seats: BookedSeat[];
  @Field(() => Int) totalPrice: number;
  @Field(() => GraphQLISODateTime) createdAt: Date;
  constructor(showingId: Types.ObjectId, b: Reservation) {
    this.id = b._id.toString();
    this.showingId = showingId.toString();
    this.seats = b.seats;
    this.totalPrice = b.totalPrice;
    this.createdAt = b.createdAt;
  }
}
type Populated = Omit<Showing, 'film' | 'hall'> & { film: Film; hall: Hall };
@ObjectType('Showing')
export class ShowingItemDto {
  @Field(() => ID) id: string;
  @Field(() => Int) price: number;
  @Field(() => GraphQLISODateTime) startsAt: Date;
  @Field(() => [Seat]) seats: Seat[];
  @Field(() => [BookingDto]) bookings: BookingDto[];
  film: Film;
  hall: Hall;
  constructor(s: Populated) {
    this.id = s._id.toString();
    this.price = s.price;
    this.startsAt = s.startsAt;
    this.film = s.film;
    this.hall = s.hall;
    this.seats = s.seats.map(({ row, seat, bookingId }) => ({
      row,
      seat,
      isBooked: bookingId != null,
    }));
    this.bookings = s.bookings.map((b) => new BookingDto(s._id, b));
  }
}
@ObjectType('ShowingPage')
export class ShowingPageDto {
  @Field(() => [ShowingItemDto]) items!: ShowingItemDto[];
  @Field(() => Int) total!: number;
  @Field(() => Int) page!: number;
  @Field(() => Int) limit!: number;
}
