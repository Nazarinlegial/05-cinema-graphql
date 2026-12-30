import { plainToInstance, Type } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

class Environment {
  @IsString()
  @Matches(/^mongodb(?:\+srv)?:\/\/[^/\s]+\/[^/?\s]+(?:\?\S*)?$/)
  MONGODB_URI!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;
}

export function validate(input: Record<string, unknown>) {
  const values = plainToInstance(Environment, input);
  const errors = validateSync(values);
  if (errors.length)
    throw new Error(
      'Перевірте змінні оточення ' + errors.map((e) => e.property).join(', '),
    );
  return values;
}
