import {
  Args,
  ID,
  Mutation,
  Query,
  Resolver,
  Parent,
  ResolveField,
} from '@nestjs/graphql';
import { ObjectIdPipe } from '../object-id';
import { ShowingsService } from './showings.service';
import {
  BookingArgs,
  BookingDto,
  ShowingItemDto,
  ShowingPageDto,
  ShowingsArgs,
  CreateShowingDto,
} from './showing.dto';
import { FilmDto } from '../films/film.dto';
import { HallDto } from '../halls/hall.dto';

@Resolver(() => ShowingItemDto)
export class ShowingsResolver {
  constructor(private readonly service: ShowingsService) {}
  @Query(() => ShowingPageDto) showings(@Args() args: ShowingsArgs) {
    return this.service.list(args);
  }
  @Query(() => ShowingItemDto, { nullable: true }) showing(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.get(id);
  }
  @Query(() => [BookingDto]) bookings() {
    return this.service.allBookings();
  }
  @ResolveField(() => FilmDto) film(@Parent() showing: ShowingItemDto) {
    return new FilmDto(showing.film);
  }
  @ResolveField(() => HallDto) hall(@Parent() showing: ShowingItemDto) {
    return new HallDto(showing.hall);
  }
  @Mutation(() => ShowingItemDto) createShowing(
    @Args('input') input: CreateShowingDto,
  ) {
    return this.service.create(input);
  }
  @Mutation(() => BookingDto) createBooking(@Args() args: BookingArgs) {
    return this.service.book(args);
  }
  @Mutation(() => Boolean) cancelBooking(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.cancel(id);
  }
}
