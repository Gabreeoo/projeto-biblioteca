import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import sqlite3 from "sqlite3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, "../../biblioteca.db");

const sqlite = sqlite3.verbose();
const db = new sqlite.Database(DB_PATH);

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

const SEED_BOOKS = [
  {
    titulo: "Dom Casmurro",
    autor: "Machado de Assis",
    genero: "Romance Clássico",
    nota: 5,
    capa: "https://images.tcdn.com.br/img/img_prod/1271663/dom_casmurro_edicao_de_luxo_almofadada_89_1_038fb70c564eb50f71ea49f6027e827a.jpg",
    sinopse:
      "Bentinho narra suas memórias da juventude e o ciúme avassalador por Capitu, deixando no ar o maior enigma da literatura brasileira.",
  },
  {
    titulo: "O Pequeno Príncipe",
    autor: "Antoine de Saint-Exupéry",
    genero: "Fábula",
    nota: 5,
    capa: "https://covers.openlibrary.org/b/isbn/9780156012195-L.jpg",
    sinopse:
      "Um piloto perdido no deserto encontra um jovem príncipe vindo de um pequeno asteroide, revelando lições sobre amizade, amor e essência.",
  },
  {
    titulo: "1984",
    autor: "George Orwell",
    genero: "Ficção Distópica",
    nota: 4,
    capa: "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
    sinopse:
      "Em um regime totalitário onde o Grande Irmão tudo vê, Winston Smith tenta preservar sua memória e liberdade de pensamento.",
  },
  {
    titulo: "A Hora da Estrela",
    autor: "Clarice Lispector",
    genero: "Ficção Literária",
    nota: 4,
    capa: "https://rocco.com.br/wp-content/uploads/2025/08/9786555325911-scaled.jpg",
    sinopse:
      "A história de Macabéa, uma datilógrafa alagoana no Rio de Janeiro, contada pelo narrador Rodrigo S.M. com profunda sensibilidade.",
  },
];

export async function initDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS livros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      autor TEXT NOT NULL,
      genero TEXT NOT NULL DEFAULT '',
      nota INTEGER NOT NULL DEFAULT 5 CHECK (nota >= 1 AND nota <= 5),
      capa TEXT NOT NULL DEFAULT '',
      sinopse TEXT NOT NULL DEFAULT '',
      usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const livroColumns = await all("PRAGMA table_info(livros)");
  const hasUsuarioId = livroColumns.some((col) => col.name === "usuario_id");
  if (!hasUsuarioId) {
    await run(
      "ALTER TABLE livros ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE",
    );
  }

  await run(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      senha_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      revoked_at DATETIME DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS amizades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      amigo_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(usuario_id, amigo_id),
      CHECK (usuario_id != amigo_id),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (amigo_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS solicitacoes_amizade (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      remetente_id INTEGER NOT NULL,
      destinatario_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(remetente_id, destinatario_id),
      CHECK (remetente_id != destinatario_id),
      FOREIGN KEY (remetente_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (destinatario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS resenhas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      livro_id INTEGER NOT NULL,
      titulo TEXT NOT NULL DEFAULT '',
      conteudo TEXT NOT NULL,
      nota INTEGER NOT NULL DEFAULT 5 CHECK (nota >= 1 AND nota <= 5),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (livro_id) REFERENCES livros(id) ON DELETE CASCADE
    )
  `);

  const row = await get("SELECT COUNT(*) AS total FROM livros");
  if (row && row.total === 0) {
    for (const book of SEED_BOOKS) {
      await run(
        "INSERT INTO livros (titulo, autor, genero, nota, capa, sinopse) VALUES (?, ?, ?, ?, ?, ?)",
        [
          book.titulo,
          book.autor,
          book.genero,
          book.nota,
          book.capa,
          book.sinopse,
        ],
      );
    }
  }
}
