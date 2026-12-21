import { BookModel } from '../models/bookModel.js';
import { ReviewModel } from '../models/reviewModel.js';

function parseReviewPayload(body = {}, { requireBook = false } = {}) {
  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  const conteudo = typeof body.conteudo === 'string' ? body.conteudo.trim() : '';
  const notaNum = Number(body.nota);
  const nota =
    Number.isInteger(notaNum) && notaNum >= 1 && notaNum <= 5 ? notaNum : null;
  const livroId = Number(body.livroId);

  if (requireBook && (!Number.isInteger(livroId) || livroId <= 0)) {
    return { error: 'Selecione um livro válido para a resenha.' };
  }
  if (!conteudo) {
    return { error: 'O texto da resenha é obrigatório.' };
  }
  if (nota === null) {
    return { error: 'A nota deve ser um número inteiro entre 1 e 5.' };
  }

  return { data: { livroId, titulo, conteudo, nota } };
}

export const ReviewController = {
  async list(req, res) {
    try {
      const resenhas = await ReviewModel.findAllByUser(req.user.id);
      res.json(resenhas);
    } catch (err) {
      console.error('Erro ao listar resenhas:', err);
      res.status(500).json({ error: 'Erro interno ao buscar resenhas.' });
    }
  },

  async feed(req, res) {
    try {
      const resenhas = await ReviewModel.findFeedByUser(req.user.id);
      res.json(resenhas);
    } catch (err) {
      console.error('Erro ao carregar feed de resenhas:', err);
      res.status(500).json({ error: 'Erro interno ao buscar feed de resenhas.' });
    }
  },

  async create(req, res) {
    const { data, error } = parseReviewPayload(req.body, { requireBook: true });
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const book = await BookModel.findByIdAndUser(data.livroId, req.user.id);
      if (!book) {
        return res
          .status(404)
          .json({ error: 'Livro não encontrado na sua biblioteca.' });
      }

      const created = await ReviewModel.create({
        usuarioId: req.user.id,
        livroId: data.livroId,
        titulo: data.titulo,
        conteudo: data.conteudo,
        nota: data.nota,
      });
      res.status(201).json(created);
    } catch (err) {
      console.error('Erro ao criar resenha:', err);
      res.status(500).json({ error: 'Erro interno ao criar resenha.' });
    }
  },

  async update(req, res) {
    const { data, error } = parseReviewPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const updated = await ReviewModel.update(req.params.id, req.user.id, {
        titulo: data.titulo,
        conteudo: data.conteudo,
        nota: data.nota,
      });
      if (!updated) {
        return res.status(404).json({ error: 'Resenha não encontrada.' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Erro ao atualizar resenha:', err);
      res.status(500).json({ error: 'Erro interno ao atualizar resenha.' });
    }
  },

  async remove(req, res) {
    try {
      const removed = await ReviewModel.remove(req.params.id, req.user.id);
      if (!removed) {
        return res.status(404).json({ error: 'Resenha não encontrada.' });
      }
      res.json({ deleted: true });
    } catch (err) {
      console.error('Erro ao excluir resenha:', err);
      res.status(500).json({ error: 'Erro interno ao excluir resenha.' });
    }
  },
};
