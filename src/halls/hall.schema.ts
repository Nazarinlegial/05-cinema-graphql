import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
@Schema({ collection: 'halls' })
export class Hall {
  _id!: Types.ObjectId;
  @Prop({ required: true, unique: true, trim: true }) name!: string;
  @Prop({ required: true, min: 1, validate: Number.isInteger }) rows!: number;
  @Prop({ required: true, min: 1, validate: Number.isInteger })
  seatsPerRow!: number;
}
export const HallSchema = SchemaFactory.createForClass(Hall);
