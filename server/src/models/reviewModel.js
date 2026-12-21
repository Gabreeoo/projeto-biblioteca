import { all, get, run } from '../config/database.js';

const REVIEW_SELECT = `
  SELECT r.id, r.usuario_id, r.livro_id, r.titulo, r.conteudo, r.nota, r.created_at, r.updated_at,
         l.titulo AS livro_titulo, l.autor AS livro_autor, l.genero AS livro_genero, l.capa AS livro_capa,
         u.nome AS autor_nome, u.email AS autor_email
  FROM resenhas r
  INNER JOIN livros l ON l.id = r.livro_id
  INNER JOIN usuarios u ON u.id = r.usuario_id
`;

export const ReviewModel = {
  findAllByUser(usuarioId) {
    return all(
      `${REVIEW_SELECT} WHERE r.usuario_id = ? ORDER BY r.updated_at DESC, r.id DESC`,
      [usuarioId],
    );
  },

  findFeedByUser(usuarioId) {
    return all(
      `${REVIEW_SELECT}
       WHERE r.usuario_id = ?
          OR r.usuario_id IN (SELECT amigo_id FROM amizades WHERE usuario_id = ?)
       ORDER BY r.updated_at DESC, r.id DESC`,
      [usuarioId, usuarioId],
    );
  },

  findByIdAndUser(id, usuarioId) {
    return get(`${REVIEW_SELECT} WHERE r.id = ? AND r.usuario_id = ?`, [
      id,
      usuarioId,
    ]);
  },

  async create({ usuarioId, livroId, titulo, conteudo, nota }) {
    const result = await run(
      `INSERT INTO resenhas (usuario_id, livro_id, titulo, conteudo, nota)
       VALUES (?, ?, ?, ?, ?)`,
      [usuarioId, livroId, titulo, conteudo, nota],
    );
    return this.findByIdAndUser(result.lastID, usuarioId);
  },

  async update(id, usuarioId, { titulo, conteudo, nota }) {
    const result = await run(
      `UPDATE resenhas
       SET titulo = ?, conteudo = ?, nota = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND usuario_id = ?`,
      [titulo, conteudo, nota, id, usuarioId],
    );
    if (result.changes === 0) return null;
    return this.findByIdAndUser(id, usuarioId);
  },

  async remove(id, usuarioId) {
    const result = await run(
      'DELETE FROM resenhas WHERE id = ? AND usuario_id = ?',
      [id, usuarioId],
    );
    return result.changes > 0;
  },
};
