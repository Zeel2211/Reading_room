#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1d572603c883848d0af185640e0782e90a4b7c0afde0bc9982813a9bbbdd7e0a/contract';
import startContract from '../../snapshots/1d572603c883848d0af185640e0782e90a4b7c0afde0bc9982813a9bbbdd7e0a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/1dcfb6afd26df0b4be6779b70dcb8ca2e3818c290c505f593ad3ba67cc84fab8/contract';
import endContract from '../../snapshots/1dcfb6afd26df0b4be6779b70dcb8ca2e3818c290c505f593ad3ba67cc84fab8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      // User table
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('image', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('emailVerified', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_key',
        columns: ['email'],
      }),

      // Session table
      this.createTable({
        schema: 'public',
        table: 'Session',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('token', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Session',
        constraint: 'Session_token_key',
        columns: ['token'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Session',
        index: 'Session_userId_idx',
        columns: ['userId'],
      }),

      // Add userId to Book (required column to empty table — safe on fresh DB)
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Book',
        column: 'userId',
        type: 'text',
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Book',
        foreignKey: {
          name: 'Book_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),

      // Add userId to Conversation
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Conversation',
        column: 'userId',
        type: 'text',
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Conversation',
        foreignKey: {
          name: 'Conversation_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),

      // Add userId to Message
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Message',
        column: 'userId',
        type: 'text',
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Message',
        foreignKey: {
          name: 'Message_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
