import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import { Film } from '../films/film.schema';
import { Hall } from '../halls/hall.schema';

@Schema({ _id: false })
export class Position {
  @Prop({ required: true, min: 1, validate: Number.isInteger }) row!: number;
  @Prop({ required: true, min: 1, validate: Number.isInteger }) seat!: number;
}
const PositionSchema = SchemaFactory.createForClass(Position);

@Schema({ _id: false })
export class ShowingSeat extends Position {
  @Prop({ type: MongoSchema.Types.ObjectId, default: null })
  bookingId!: Types.ObjectId | null;
}
const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);

@Schema()
export class Reservation {
  _id!: Types.ObjectId;
  @Prop({ type: [PositionSchema], required: true }) seats!: Position[];
  @Prop({ required: true, min: 1, validate: Number.isSafeInteger })
  totalPrice!: number;
  @Prop({ required: true }) createdAt!: Date;
}
const ReservationSchema = SchemaFactory.createForClass(Reservation);

@Schema({ collection: 'showings' })
export class Showing {
  _id!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, required: true, ref: Film.name })
  film!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, required: true, ref: Hall.name })
  hall!: Types.ObjectId;
  @Prop({ required: true }) startsAt!: Date;
  @Prop({ required: true, min: 1, validate: Number.isSafeInteger })
  price!: number;
  @Prop({ type: [ShowingSeatSchema], required: true }) seats!: ShowingSeat[];
  @Prop({ type: [ReservationSchema], required: true, default: [] })
  bookings!: Reservation[];
}
export const ShowingSchema = SchemaFactory.createForClass(Showing);
ShowingSchema.index({ startsAt: 1, _id: 1 });
ShowingSchema.index({ film: 1, startsAt: 1, _id: 1 });
ShowingSchema.index({ 'bookings._id': 1 });
