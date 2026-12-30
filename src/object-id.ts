import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { isMongoId } from 'class-validator';
export class ObjectIdPipe implements PipeTransform<string, string> {
  transform(id: string) {
    if (!isMongoId(id))
      throw new BadRequestException(
        'ObjectId має містити 24 шістнадцяткові символи',
      );
    return id;
  }
}
