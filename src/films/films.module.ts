import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FilmsService } from './films.service';
import { FilmsResolver } from './films.resolver';
import { Film, FilmSchema } from './film.schema';
import { Showing, ShowingSchema } from '../showings/showing.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Film.name, schema: FilmSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  providers: [FilmsService, FilmsResolver],
})
export class FilmsModule {}
