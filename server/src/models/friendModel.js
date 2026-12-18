import { all, get, run } from '../config/database.js';

export const FriendModel = {
  findAllByUser(usuarioId) {
    return all(
      `SELECT u.id, u.nome, u.email, a.created_at AS amizade_em
       FROM amizades a
       INNER JOIN usuarios u ON u.id = a.amigo_id
       WHERE a.usuario_id = ?
       ORDER BY a.created_at DESC, u.nome ASC`,
      [usuarioId],
    );
  },

  async countByUser(usuarioId) {
    const row = await get(
      'SELECT COUNT(*) AS total FROM amizades WHERE usuario_id = ?',
      [usuarioId],
    );
    return row ? row.total : 0;
  },

  findRelation(usuarioId, amigoId) {
    return get(
      'SELECT id FROM amizades WHERE usuario_id = ? AND amigo_id = ?',
      [usuarioId, amigoId],
    );
  },

  async add(usuarioId, amigoId) {
    await run(
      'INSERT INTO amizades (usuario_id, amigo_id) VALUES (?, ?)',
      [usuarioId, amigoId],
    );
    return get(
      `SELECT u.id, u.nome, u.email, a.created_at AS amizade_em
       FROM amizades a
       INNER JOIN usuarios u ON u.id = a.amigo_id
       WHERE a.usuario_id = ? AND a.amigo_id = ?`,
      [usuarioId, amigoId],
    );
  },

  async remove(usuarioId, amigoId) {
    const result = await run(
      'DELETE FROM amizades WHERE usuario_id = ? AND amigo_id = ?',
      [usuarioId, amigoId],
    );
    return result.changes > 0;
  },
};
