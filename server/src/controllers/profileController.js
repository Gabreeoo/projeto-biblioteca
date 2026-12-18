import { FriendModel } from '../models/friendModel.js';
import { ReviewModel } from '../models/reviewModel.js';
import { UserModel } from '../models/userModel.js';

export const ProfileController = {
  async getProfile(req, res) {
    try {
      const usuario = await UserModel.findById(req.user.id);
      if (!usuario) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      const [amigos, resenhas] = await Promise.all([
        FriendModel.findAllByUser(req.user.id),
        ReviewModel.findAllByUser(req.user.id),
      ]);

      res.json({
        usuario,
        amigosCount: amigos.length,
        amigos,
        resenhas,
      });
    } catch (err) {
      console.error('Erro ao carregar perfil:', err);
      res.status(500).json({ error: 'Erro interno ao carregar perfil.' });
    }
  },

  async addFriend(req, res) {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!email) {
      return res.status(400).json({ error: 'Informe o e-mail do amigo.' });
    }

    try {
      const targetUser = await UserModel.findByEmail(email);
      if (!targetUser) {
        return res
          .status(404)
          .json({ error: 'Nenhum usuário encontrado com este e-mail.' });
      }

      if (targetUser.id === req.user.id) {
        return res
          .status(400)
          .json({ error: 'Você não pode adicionar a si mesmo como amigo.' });
      }

      const existing = await FriendModel.findRelation(req.user.id, targetUser.id);
      if (existing) {
        return res
          .status(409)
          .json({ error: 'Este usuário já está na sua lista de amigos.' });
      }

      const amigo = await FriendModel.add(req.user.id, targetUser.id);
      const amigosCount = await FriendModel.countByUser(req.user.id);
      res.status(201).json({ amigo, amigosCount });
    } catch (err) {
      console.error('Erro ao adicionar amigo:', err);
      res.status(500).json({ error: 'Erro interno ao adicionar amigo.' });
    }
  },

  async removeFriend(req, res) {
    const amigoId = Number(req.params.amigoId);
    if (!Number.isInteger(amigoId) || amigoId <= 0) {
      return res.status(400).json({ error: 'ID de amigo inválido.' });
    }

    try {
      const removed = await FriendModel.remove(req.user.id, amigoId);
      if (!removed) {
        return res
          .status(404)
          .json({ error: 'Amigo não encontrado na sua lista.' });
      }

      const amigosCount = await FriendModel.countByUser(req.user.id);
      res.json({ removed: true, amigosCount });
    } catch (err) {
      console.error('Erro ao remover amigo:', err);
      res.status(500).json({ error: 'Erro interno ao remover amigo.' });
    }
  },
};
