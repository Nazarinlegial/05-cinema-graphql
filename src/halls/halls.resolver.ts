import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ObjectIdPipe } from '../object-id';
import { HallsService } from './halls.service';
import { CreateHallDto, HallDto } from './hall.dto';
@Resolver(() => HallDto)
export class HallsResolver {
  constructor(private readonly service: HallsService) {}
  @Query(() => [HallDto]) halls() {
    return this.service.list();
  }
  @Query(() => HallDto, { nullable: true }) hall(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.get(id);
  }
  @Mutation(() => HallDto) createHall(@Args('input') input: CreateHallDto) {
    return this.service.create(input);
  }

  @Mutation(() => Boolean) deleteHall(
    @Args('id', { type: () => ID }, ObjectIdPipe) id: string,
  ) {
    return this.service.remove(id);
  }
}
