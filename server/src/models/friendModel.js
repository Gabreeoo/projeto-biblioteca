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

  async addMutual(usuarioId, amigoId) {
    await run(
      'INSERT OR IGNORE INTO amizades (usuario_id, amigo_id) VALUES (?, ?)',
      [usuarioId, amigoId],
    );
    await run(
      'INSERT OR IGNORE INTO amizades (usuario_id, amigo_id) VALUES (?, ?)',
      [amigoId, usuarioId],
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
      'DELETE FROM amizades WHERE (usuario_id = ? AND amigo_id = ?) OR (usuario_id = ? AND amigo_id = ?)',
      [usuarioId, amigoId, amigoId, usuarioId],
    );
    return result.changes > 0;
  },

  findIncomingRequests(destinatarioId) {
    return all(
      `SELECT s.id, s.remetente_id, s.destinatario_id, s.created_at,
              u.nome, u.email
       FROM solicitacoes_amizade s
       INNER JOIN usuarios u ON u.id = s.remetente_id
       WHERE s.destinatario_id = ?
       ORDER BY s.created_at DESC, s.id DESC`,
      [destinatarioId],
    );
  },

  findSentRequests(remetenteId) {
    return all(
      `SELECT s.id, s.remetente_id, s.destinatario_id, s.created_at,
              u.nome, u.email
       FROM solicitacoes_amizade s
       INNER JOIN usuarios u ON u.id = s.destinatario_id
       WHERE s.remetente_id = ?
       ORDER BY s.created_at DESC, s.id DESC`,
      [remetenteId],
    );
  },

  findRequestBetween(remetenteId, destinatarioId) {
    return get(
      'SELECT * FROM solicitacoes_amizade WHERE remetente_id = ? AND destinatario_id = ?',
      [remetenteId, destinatarioId],
    );
  },

  findRequestById(id) {
    return get('SELECT * FROM solicitacoes_amizade WHERE id = ?', [id]);
  },

  async createRequest(remetenteId, destinatarioId) {
    const result = await run(
      'INSERT INTO solicitacoes_amizade (remetente_id, destinatario_id) VALUES (?, ?)',
      [remetenteId, destinatarioId],
    );
    return get(
      `SELECT s.id, s.remetente_id, s.destinatario_id, s.created_at,
              u.nome, u.email
       FROM solicitacoes_amizade s
       INNER JOIN usuarios u ON u.id = s.destinatario_id
       WHERE s.id = ?`,
      [result.lastID],
    );
  },

  async removeRequest(id) {
    const result = await run(
      'DELETE FROM solicitacoes_amizade WHERE id = ?',
      [id],
    );
    return result.changes > 0;
  },
};
