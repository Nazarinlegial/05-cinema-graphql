import { Field, ID, Int, InputType, ObjectType } from '@nestjs/graphql';
import { IsInt, IsString, Matches, Min } from 'class-validator';
import type { Hall } from './hall.schema';
@InputType('CreateHallInput')
export class CreateHallDto {
  @Field() @IsString() @Matches(/\S/) name!: string;
  @Field(() => Int) @IsInt() @Min(1) rows!: number;
  @Field(() => Int) @IsInt() @Min(1) seatsPerRow!: number;
}
@ObjectType('Hall')
export class HallDto {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field(() => Int) rows: number;
  @Field(() => Int) seatsPerRow: number;
  constructor(data: Hall) {
    this.id = data._id.toString();
    this.name = data.name;
    this.rows = data.rows;
    this.seatsPerRow = data.seatsPerRow;
  }
}
@InputType('SeatInput')
export class SeatDto {
  @Field(() => Int) @IsInt() @Min(1) row!: number;
  @Field(() => Int) @IsInt() @Min(1) seat!: number;
}
export const seatKey = ({ row, seat }: SeatDto) => row + ':' + seat;
export const plan = ({
  rows,
  seatsPerRow,
}: Pick<CreateHallDto, 'rows' | 'seatsPerRow'>): SeatDto[] =>
  Array.from({ length: rows * seatsPerRow }, (_, i) => ({
    row: Math.floor(i / seatsPerRow) + 1,
    seat: (i % seatsPerRow) + 1,
  }));
