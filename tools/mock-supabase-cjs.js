const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(process.cwd(), "data", "mock-supabase");

async function ensureDir(dir) {
  try {
    await fs.promises.mkdir(dir, { recursive: true });
  } catch (e) {}
}

function createMockSupabaseClient() {
  return {
    storage: {
      from(bucket) {
        return {
          upload: async (filePath, data, opts) => {
            await ensureDir(path.join(DATA_DIR, "storage", bucket));
            const fullPath = path.join(DATA_DIR, "storage", bucket, filePath);
            try {
              await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
              await fs.promises.writeFile(fullPath, data);
              return { error: null };
            } catch (e) {
              return { error: e };
            }
          },
          getPublicUrl: (filePath) => {
            return {
              data: {
                publicUrl: `file://${path.join(DATA_DIR, "storage", bucket, filePath).replace(/\\/g, "/")}`,
              },
            };
          },
        };
      },
    },
    from(table) {
      return {
        insert: (rows) => ({
          select: () => ({
            single: async () => {
              await ensureDir(path.join(DATA_DIR, "tables", table));
              const tablePath = path.join(DATA_DIR, "tables", table);
              const allRows = [];
              try {
                const indexPath = path.join(tablePath, "index.json");
                const existing = JSON.parse(await fs.promises.readFile(indexPath, "utf-8"));
                allRows.push(...existing);
              } catch (e) {}
              const newRows = rows.map((r) => ({ id: String(Date.now() + Math.random()), ...r }));
              allRows.push(...newRows);
              const indexPath = path.join(tablePath, "index.json");
              await fs.promises.writeFile(indexPath, JSON.stringify(allRows, null, 2));
              return { data: newRows[0], error: null };
            },
          }),
        }),
        upsert: (rows, opts) => ({
          select: () => ({
            single: async () => {
              await ensureDir(path.join(DATA_DIR, "tables", table));
              const tablePath = path.join(DATA_DIR, "tables", table);
              const indexPath = path.join(tablePath, "index.json");
              const allRows = [];
              try {
                const existing = JSON.parse(await fs.promises.readFile(indexPath, "utf-8"));
                allRows.push(...existing);
              } catch (e) {}
              rows.forEach((r) => {
                const idx = allRows.findIndex((row) => row.id === r.id || (opts?.onConflict && row[opts.onConflict] === r[opts.onConflict]));
                if (idx >= 0) allRows[idx] = { ...allRows[idx], ...r };
                else allRows.push({ id: String(Date.now() + Math.random()), ...r });
              });
              await fs.promises.writeFile(indexPath, JSON.stringify(allRows, null, 2));
              return { data: rows[0], error: null };
            },
          }),
        }),
        select: (fields) => ({
          eq: (col, val) => ({
            single: async () => {
              const tablePath = path.join(DATA_DIR, "tables", table);
              const indexPath = path.join(tablePath, "index.json");
              try {
                const allRows = JSON.parse(await fs.promises.readFile(indexPath, "utf-8"));
                const filtered = allRows.filter((r) => r[col] === val);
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

module.exports = { createMockSupabaseClient };
