#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1d572603c883848d0af185640e0782e90a4b7c0afde0bc9982813a9bbbdd7e0a/contract';
import endContract from '../../snapshots/1d572603c883848d0af185640e0782e90a4b7c0afde0bc9982813a9bbbdd7e0a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c9950c6401b27446e273d368ce42387de423e16a436fdf78fb0312b50dfce664/contract';
import startContract from '../../snapshots/c9950c6401b27446e273d368ce42387de423e16a436fdf78fb0312b50dfce664/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Conversation',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ConversationBook',
        columns: [
          col('bookId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Message',
        columns: [
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('conversationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('level', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sources', 'json', { codecRef: { codecId: 'pg/json@1' } }),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ConversationBook',
        constraint: 'ConversationBook_conversationId_bookId_key',
        columns: ['conversationId', 'bookId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ConversationBook',
        constraint: 'ConversationBook_id_key',
        columns: ['id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Message',
        constraint: 'Message_id_key',
        columns: ['id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationBook',
        index: 'ConversationBook_bookId_idx_3eec38a3',
        columns: ['bookId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ConversationBook',
        index: 'ConversationBook_conversationId_idx_669215a6',
        columns: ['conversationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Message',
        index: 'Message_conversationId_idx_669215a6',
        columns: ['conversationId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ConversationBook',
        foreignKey: {
          name: 'ConversationBook_bookId_fkey',
          columns: ['bookId'],
          references: { schema: 'public', table: 'Book', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ConversationBook',
        foreignKey: {
          name: 'ConversationBook_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Message',
        foreignKey: {
          name: 'Message_conversationId_fkey',
          columns: ['conversationId'],
          references: { schema: 'public', table: 'Conversation', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
