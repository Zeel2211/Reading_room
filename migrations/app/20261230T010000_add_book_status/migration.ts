#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1dcfb6afd26df0b4be6779b70dcb8ca2e3818c290c505f593ad3ba67cc84fab8/contract';
import startContract from '../../snapshots/1dcfb6afd26df0b4be6779b70dcb8ca2e3818c290c505f593ad3ba67cc84fab8/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/fc5f044e1acccb707853ad7f316d5d260374e023bcd79286646b46766108febf/contract';
import endContract from '../../snapshots/fc5f044e1acccb707853ad7f316d5d260374e023bcd79286646b46766108febf/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      // Add status column to Book with default 'ready' for existing rows
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Book',
        column: 'status',
        type: 'text',
        temporaryDefault: sql`'ready'`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
