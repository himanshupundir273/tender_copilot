/**
 * Supabase Mock - Local File-System Based Storage & DB Simulation
 * Used when real Supabase is not available (no Docker/PostgreSQL)
 * Provides the same API interface as @supabase/supabase-js but backed by JSON files
 */
import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data", "mock-supabase");

async function ensureDir(dir: string) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {}
}

export function createMockSupabaseClient(): any {
  return {
    storage: {
      from(bucket: string): any {
        return {
          upload: async (filePath: string, data: Buffer, opts?: any) => {
            await ensureDir(path.join(DATA_DIR, "storage", bucket));
            const fullPath = path.join(DATA_DIR, "storage", bucket, filePath);
            try {
              await fs.mkdir(path.dirname(fullPath), { recursive: true });
              await fs.writeFile(fullPath, data);
              return { error: null };
            } catch (e) {
              return { error: e };
            }
          },
          getPublicUrl: (filePath: string) => {
            return {
              data: {
                publicUrl: `file://${path.join(DATA_DIR, "storage", bucket, filePath).replace(/\\/g, "/")}`,
              },
            };
          },
        };
      },
    },
    from(table: string): any {
      return {
        insert: (rows: any[]) => ({
          select: () => ({
            single: async () => {
              await ensureDir(path.join(DATA_DIR, "tables", table));
              const tablePath = path.join(DATA_DIR, "tables", table);
              const allRows: any[] = [];
              try {
                const indexPath = path.join(tablePath, "index.json");
                const existing = JSON.parse(await fs.readFile(indexPath, "utf-8"));
                allRows.push(...existing);
              } catch (e) {}
              const newRows = rows.map((r) => ({ id: String(Date.now() + Math.random()), ...r }));
              allRows.push(...newRows);
              const indexPath = path.join(tablePath, "index.json");
              await fs.writeFile(indexPath, JSON.stringify(allRows, null, 2));
              return { data: newRows[0], error: null };
            },
          }),
        }),
        upsert: (rows: any[], opts?: any) => ({
          select: () => ({
            single: async () => {
              await ensureDir(path.join(DATA_DIR, "tables", table));
              const tablePath = path.join(DATA_DIR, "tables", table);
              const indexPath = path.join(tablePath, "index.json");
              const allRows: any[] = [];
              try {
                const existing = JSON.parse(await fs.readFile(indexPath, "utf-8"));
                allRows.push(...existing);
              } catch (e) {}
              rows.forEach((r) => {
                const idx = allRows.findIndex((row) => row.id === r.id || (opts?.onConflict && row[opts.onConflict] === r[opts.onConflict]));
                if (idx >= 0) allRows[idx] = { ...allRows[idx], ...r };
                else allRows.push({ id: String(Date.now() + Math.random()), ...r });
              });
              await fs.writeFile(indexPath, JSON.stringify(allRows, null, 2));
              return { data: rows[0], error: null };
            },
          }),
        }),
        select: (fields?: string) => ({
          eq: (col: string, val: any) => ({
            single: async () => {
              const tablePath = path.join(DATA_DIR, "tables", table);
              const indexPath = path.join(tablePath, "index.json");
              try {
                const allRows = JSON.parse(await fs.readFile(indexPath, "utf-8"));
                const filtered = allRows.filter((r: any) => r[col] === val);
                return { data: filtered.length === 1 ? filtered[0] : (filtered.length === 0 ? null : filtered), error: null };
              } catch (e) {
                return { data: null, error: e };
              }
            },
          }),
        }),
      };
    },
  };
}
