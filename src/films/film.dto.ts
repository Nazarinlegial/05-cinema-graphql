import {
  Field,
  ID,
  Int,
  InputType,
  ObjectType,
  PartialType,
} from '@nestjs/graphql';
import { IsString, IsInt, Matches, Min } from 'class-validator';
import type { Film } from './film.schema';
@InputType('CreateFilmInput')
export class CreateFilmDto {
  @Field() @IsString() @Matches(/\S/) title!: string;
  @Field(() => Int) @IsInt() @Min(1) durationMinutes!: number;
  @Field(() => Int) @IsInt() @Min(1) releaseYear!: number;
}
@InputType('UpdateFilmInput')
export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
@ObjectType('Film')
export class FilmDto {
  @Field(() => ID) id: string;
  @Field() title: string;
  @Field(() => Int) durationMinutes: number;
  @Field(() => Int) releaseYear: number;
  constructor(data: Film) {
    this.id = data._id.toString();
    this.title = data.title;
    this.durationMinutes = data.durationMinutes;
    this.releaseYear = data.releaseYear;
  }
}
