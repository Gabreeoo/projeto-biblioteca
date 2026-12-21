import { all, get, run } from '../config/database.js';

export const BookModel = {
  findAllByUser(usuarioId) {
    return all('SELECT * FROM livros WHERE usuario_id = ? ORDER BY id DESC', [
      usuarioId,
    ]);
  },

  findFeedByUser(usuarioId) {
    return all(
      `SELECT l.*, u.nome AS usuario_nome, u.email AS usuario_email
       FROM livros l
       INNER JOIN usuarios u ON u.id = l.usuario_id
       WHERE l.usuario_id = ?
          OR l.usuario_id IN (SELECT amigo_id FROM amizades WHERE usuario_id = ?)
       ORDER BY l.id DESC`,
      [usuarioId, usuarioId],
    );
  },

  findByIdAndUser(id, usuarioId) {
    return get('SELECT * FROM livros WHERE id = ? AND usuario_id = ?', [
      id,
      usuarioId,
    ]);
  },

  async create({ titulo, autor, genero, nota, capa, sinopse, usuarioId }) {
    const result = await run(
      'INSERT INTO livros (titulo, autor, genero, nota, capa, sinopse, usuario_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [titulo, autor, genero, nota, capa, sinopse, usuarioId],
    );
    return this.findByIdAndUser(result.lastID, usuarioId);
  },

  async update(id, usuarioId, { titulo, autor, genero, nota, capa, sinopse }) {
    const result = await run(
      `UPDATE livros
       SET titulo = ?, autor = ?, genero = ?, nota = ?, capa = ?, sinopse = ?
       WHERE id = ? AND usuario_id = ?`,
      [titulo, autor, genero, nota, capa, sinopse, id, usuarioId],
    );
    if (result.changes === 0) return null;
    return this.findByIdAndUser(id, usuarioId);
  },

  async remove(id, usuarioId) {
    const result = await run(
      'DELETE FROM livros WHERE id = ? AND usuario_id = ?',
      [id, usuarioId],
    );
    return result.changes > 0;
  },
};
