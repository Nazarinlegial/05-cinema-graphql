import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HallsService } from './halls.service';
import { HallsResolver } from './halls.resolver';
import { Hall, HallSchema } from './hall.schema';
import { Showing, ShowingSchema } from '../showings/showing.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Hall.name, schema: HallSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  providers: [HallsService, HallsResolver],
})
export class HallsModule {}
