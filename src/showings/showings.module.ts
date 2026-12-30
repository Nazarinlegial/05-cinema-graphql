import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ShowingsService } from './showings.service';
import { ShowingsResolver } from './showings.resolver';
import { Showing, ShowingSchema } from './showing.schema';
import { Film, FilmSchema } from '../films/film.schema';
import { Hall, HallSchema } from '../halls/hall.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Showing.name, schema: ShowingSchema },
      { name: Film.name, schema: FilmSchema },
      { name: Hall.name, schema: HallSchema },
    ]),
  ],
  providers: [ShowingsService, ShowingsResolver],
})
export class ShowingsModule {}
