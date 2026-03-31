import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import ejs from 'ejs';
import path from 'path';
import { title } from 'process';
import { drizzle } from "drizzle-orm/libsql";
import { todosTable } from "./src/schema.js";
import { eq } from 'drizzle-orm';

const db = drizzle({
  connection: "file:db.sqlite",
  logger: true,
});
const app = new Hono();

app.get('/', async function (c) {
  const todos = await db.select().from(todosTable).all();
  const html = await ejs.renderFile('./views/index.html', {todos});
  return c.html(html);
});

app.post('/add-todo', async function (c) {
  const body = await c.req.formData();
  await db.insert(todosTable).values({
    title: body.get('title'),
    done: false,
  })
  return c.redirect('/');
});

app.get('/todo/:id', async function (c) {
  const todoId = Number(c.req.param('id'));
  const todo = await db.select().from(todosTable).where(eq(todosTable.id, todoId)).get();
  if(!todo){
    return c.notFound();
  } else {
    const html = await ejs.renderFile('./views/detail.html', {todo});
    return c.html(html);
  };
});

app.post('/done-todo/:id', async function (c) {
  const todoId = Number(c.req.param('id'));
  const todo = await db.select().from(todosTable).where(eq(todosTable.id, todoId)).get();
  await db.update(todosTable).set({ done: !todo.done }).where(eq(todosTable.id, todoId));
  return c.redirect('/');
});

app.post('/update-todo/:id', async function (c) {
  const todoId = Number(c.req.param('id'));
  const body = await c.req.parseBody();
  const todo = await db.select().from(todosTable).where(eq(todosTable.id, todoId)).get();

  if (todo){
    if (todo.title !== body.title){
      await db.update(todosTable).set({title: body.title}).where(eq(todosTable.id, todoId));
    }
    if (todo.priority !== body.priority){
      await db.update(todosTable).set({priority: body.priority}).where(eq(todosTable.id, todoId));
    }
    return c.redirect(c.req.header("Referer"));
  } else {
    return c.notFound();
  };
});

app.post('/delete-todo/:id', async function (c) {
  const todoId = Number(c.req.param('id'));
  const todo = await db.select().from(todosTable).where(eq(todosTable.id, todoId)).get();
  if (!todo) return c.notFound();
  await db.delete(todosTable).where(eq(todosTable.id, todoId));
  return c.redirect('/');
});

serve({ fetch: app.fetch, port: 8080 }, (info) => {
    console.log(`Server spuštěn na adrese http://localhost:${info.port}`);
});