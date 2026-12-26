import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{
 id:text().primaryKey(), track:integer().notNull(), expires:integer().notNull(),
 k0:text().notNull(), k1:text(), car0:integer().notNull(), car1:integer(),
 a0:integer().notNull(),a1:integer(),
 seen0:integer().notNull(), seen1:integer().notNull().default(0),
 ready:integer().notNull().default(0),start:integer().notNull().default(0),
 rules:integer(),hz:integer(),direct:integer(),signal0:text(),signal1:text(),
 round:integer().notNull().default(1),again:integer().notNull().default(0),
 t0:text().notNull().default(''), t1:text().notNull().default(''),
 finished:integer().notNull().default(0),winner:integer(),closed:integer().notNull().default(0)
},t=>[index('expires_idx').on(t.expires)]);
