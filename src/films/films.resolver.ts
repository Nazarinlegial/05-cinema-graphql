import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ObjectIdPipe } from '../object-id';
import { FilmsService } from './films.service';
import { CreateFilmDto, FilmDto, UpdateFilmDto } from './film.dto';
@Resolver(() => FilmDto)
export class FilmsResolver {
  constructor(private readonly service: FilmsService) {}
  @Query(() => [FilmDto]) films() {
    return this.service.list();
  }
  @Query(() => FilmDto, { nullable: true }) film(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.get(id);
  }
  @Mutation(() => FilmDto) createFilm(@Args('input') input: CreateFilmDto) {
    return this.service.create(input);
  }
  @Mutation(() => FilmDto) updateFilm(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
    @Args('input') input: UpdateFilmDto,
  ) {
    return this.service.update(id, input);
  }
  @Mutation(() => Boolean) deleteFilm(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.remove(id);
  }
}
