/** Writes docs/ERD.md from the real database, so the diagram always matches it.  Run: npm run erd */
import { writeFile } from 'node:fs/promises';
import pg from 'pg';

const { POSTGRES_USER: user, POSTGRES_PASSWORD: password, POSTGRES_DB: database, POSTGRES_PORT: port } = process.env;
const db = new pg.Client({ host: 'localhost', port, user, password, database });
await db.connect();
const skip = ['created_by', 'updated_by', 'created_at', 'updated_at'];
const { rows: columns } = await db.query(`
  SELECT c.table_name AS t, c.column_name AS c, c.udt_name AS type,
    (SELECT string_agg(DISTINCT CASE k.contype WHEN 'p' THEN 'PK' WHEN 'f' THEN 'FK' WHEN 'u' THEN 'UK' END, ', ')
     FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
     WHERE k.conrelid = c.table_name::regclass AND a.attname = c.column_name AND (k.contype IN ('p', 'f') OR (k.contype = 'u' AND cardinality(k.conkey) = 1))) AS keys
  FROM information_schema.columns c JOIN pg_tables p ON p.tablename = c.table_name AND p.schemaname = 'public'
  WHERE c.table_schema = 'public' AND c.table_name <> 'schema_migrations' ORDER BY c.table_name, c.ordinal_position`);
const { rows: links } = await db.query(`
  SELECT k.conrelid::regclass::text AS child, k.confrelid::regclass::text AS parent, a.attname AS col, a.attnotnull AS required,
    EXISTS (SELECT 1 FROM pg_constraint u WHERE u.conrelid = k.conrelid AND u.contype = 'u' AND u.conkey = k.conkey) AS one
  FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
  WHERE k.contype = 'f' AND k.connamespace = 'public'::regnamespace AND a.attname <> ALL ($1) ORDER BY 2, 1, 3`, [skip]);
await db.end();

const tables = Map.groupBy(columns, (r) => r.t);
const out = ['# Database diagram', '', `${tables.size} tables. Generated from the live database with \`npm run erd\`.`, '',
  'Every table also has `created_by`, `updated_by` (both FK to users), `created_at` and `updated_at`; they are left out to keep the diagram readable. `files.entity_id` points to a user or a car, depending on `files.entity`.', '', '```mermaid', 'erDiagram'];
for (const l of links) out.push(`  ${l.parent} ${l.required ? '||' : '|o'}--${l.one ? 'o|' : 'o{'} ${l.child} : ${l.col}`);
for (const [name, cols] of tables) out.push(`  ${name} {`, ...cols.filter((c) => !skip.includes(c.c)).map((c) => `    ${c.type} ${c.c}${c.keys ? ` ${c.keys}` : ''}`), '  }');
await writeFile(new URL('../../docs/ERD.md', import.meta.url), out.concat('```', '').join('\n'));
console.log(`docs/ERD.md: ${tables.size} tables, ${links.length} relations`);
