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

      const [amigos, solicitacoesRecebidas, solicitacoesEnviadas, resenhas] =
        await Promise.all([
          FriendModel.findAllByUser(req.user.id),
          FriendModel.findIncomingRequests(req.user.id),
          FriendModel.findSentRequests(req.user.id),
          ReviewModel.findAllByUser(req.user.id),
        ]);

      res.json({
        usuario,
        amigosCount: amigos.length,
        amigos,
        solicitacoesRecebidas,
        solicitacoesEnviadas,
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

      const existingSent = await FriendModel.findRequestBetween(
        req.user.id,
        targetUser.id,
      );
      if (existingSent) {
        return res
          .status(409)
          .json({ error: 'Já existe uma solicitação pendente para este usuário.' });
      }

      const reverseRequest = await FriendModel.findRequestBetween(
        targetUser.id,
        req.user.id,
      );
      if (reverseRequest) {
        const amigo = await FriendModel.addMutual(req.user.id, targetUser.id);
        await FriendModel.removeRequest(reverseRequest.id);
        const amigosCount = await FriendModel.countByUser(req.user.id);
        return res.status(201).json({ amigo, amigosCount, autoAccepted: true });
      }

      const solicitacao = await FriendModel.createRequest(
        req.user.id,
        targetUser.id,
      );
      res.status(201).json({ solicitacao, status: 'pendente' });
    } catch (err) {
      console.error('Erro ao enviar solicitação de amizade:', err);
      res.status(500).json({ error: 'Erro interno ao enviar solicitação de amizade.' });
    }
  },

  async acceptFriendRequest(req, res) {
    const solicitacaoId = Number(req.params.solicitacaoId);
    if (!Number.isInteger(solicitacaoId) || solicitacaoId <= 0) {
      return res.status(400).json({ error: 'ID de solicitação inválido.' });
    }

    try {
      const request = await FriendModel.findRequestById(solicitacaoId);
      if (!request || request.destinatario_id !== req.user.id) {
        return res
          .status(404)
          .json({ error: 'Solicitação de amizade não encontrada.' });
      }

      const amigo = await FriendModel.addMutual(
        req.user.id,
        request.remetente_id,
      );
      await FriendModel.removeRequest(request.id);
      const amigosCount = await FriendModel.countByUser(req.user.id);
      res.json({ amigo, amigosCount });
    } catch (err) {
      console.error('Erro ao aceitar solicitação de amizade:', err);
      res.status(500).json({ error: 'Erro interno ao aceitar solicitação.' });
    }
  },

  async removeFriendRequest(req, res) {
    const solicitacaoId = Number(req.params.solicitacaoId);
    if (!Number.isInteger(solicitacaoId) || solicitacaoId <= 0) {
      return res.status(400).json({ error: 'ID de solicitação inválido.' });
    }

    try {
      const request = await FriendModel.findRequestById(solicitacaoId);
      if (
        !request ||
        (request.destinatario_id !== req.user.id &&
          request.remetente_id !== req.user.id)
      ) {
        return res
          .status(404)
          .json({ error: 'Solicitação de amizade não encontrada.' });
      }

      await FriendModel.removeRequest(request.id);
      res.json({ removed: true });
    } catch (err) {
      console.error('Erro ao remover solicitação de amizade:', err);
      res.status(500).json({ error: 'Erro interno ao remover solicitação.' });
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
