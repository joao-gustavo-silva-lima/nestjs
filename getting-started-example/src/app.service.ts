import { Injectable } from '@nestjs/common';
import { Cat } from './app.interfaces.js';

@Injectable()
export class AppService {
  private readonly cats: Cat[] = [];

  create(cat: Cat) {
    this.cats.push(cat);
  }

  findAll() {
    return [...this.cats];
  }
}
