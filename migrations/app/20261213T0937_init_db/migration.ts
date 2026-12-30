#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/49933ad964455a07bc5153688ba3b69c7bdc79b8d7e3a18b6a6496b58231258e/contract';
import endContract from '../../snapshots/49933ad964455a07bc5153688ba3b69c7bdc79b8d7e3a18b6a6496b58231258e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Chunks',
        columns: [
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('embedding', 'vector(1536)', {
            notNull: true,
            codecRef: { codecId: 'pg/vector@1', typeParams: { length: 1536 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
