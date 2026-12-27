import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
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

export const marcas=sqliteTable('marcas',{
 id:integer().primaryKey({autoIncrement:true}), track:integer().notNull(),
 car:integer().notNull(), initials:text().notNull(), points:integer().notNull(),
 replay:text().notNull().unique()
},t=>[index('marcas_pista').on(t.track,t.points)]);

export const podios=sqliteTable('podios',{
 id:integer().primaryKey({autoIncrement:true}), period:text().notNull(), track:integer().notNull(),
 car:integer().notNull(), initials:text().notNull(), points:integer().notNull(), replay:text().notNull()
},t=>[index('podios_top').on(t.period,t.track,t.points),uniqueIndex('podios_unico').on(t.period,t.replay)]);

// Una fila agregada por día. La aplicación pública no expone consultas a esta tabla.
const count=()=>integer().notNull().default(0);
export const actividad=sqliteTable('actividad',{
 fecha:text().primaryKey(), aperturas:count(), jugadores:count(), historia:count(), derrape:count(),
 online:count(), diario:count(), reto:count(), metas:count(), repeticiones:count(),
 invitaciones:count(), recibidas:count(), tarjetas:count(), llegadas_reto:count(), llegadas_sala:count(),
 whatsapp:count(), instagram:count(), tiktok:count(), reddit:count(), linkedin:count(), youtube:count()
});
