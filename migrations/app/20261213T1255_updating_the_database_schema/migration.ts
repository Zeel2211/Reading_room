#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/49933ad964455a07bc5153688ba3b69c7bdc79b8d7e3a18b6a6496b58231258e/contract';
import startContract from '../../snapshots/49933ad964455a07bc5153688ba3b69c7bdc79b8d7e3a18b6a6496b58231258e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c9950c6401b27446e273d368ce42387de423e16a436fdf78fb0312b50dfce664/contract';
import endContract from '../../snapshots/c9950c6401b27446e273d368ce42387de423e16a436fdf78fb0312b50dfce664/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Book',
        columns: [
          col('bookName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Chunks',
        column: 'bookId',
        type: 'int4',
      }),
      this.addUnique({
        schema: 'public',
        table: 'Book',
        constraint: 'Book_id_key',
        columns: ['id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Chunks',
        constraint: 'Chunks_id_key',
        columns: ['id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Chunks',
        index: 'Chunks_bookId_idx_3eec38a3',
        columns: ['bookId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Chunks',
        foreignKey: {
          name: 'Chunks_bookId_fkey',
          columns: ['bookId'],
          references: { schema: 'public', table: 'Book', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
