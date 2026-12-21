import { BookModel } from '../models/bookModel.js';

function parseBookPayload(body = {}) {
  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  const autor = typeof body.autor === 'string' ? body.autor.trim() : '';
  const genero = typeof body.genero === 'string' ? body.genero.trim() : '';
  const capa = typeof body.capa === 'string' ? body.capa.trim() : '';
  const sinopse = typeof body.sinopse === 'string' ? body.sinopse.trim() : '';
  const notaNum = Number(body.nota);
  const nota = Number.isInteger(notaNum) && notaNum >= 1 && notaNum <= 5 ? notaNum : null;

  if (!titulo || !autor) {
    return { error: 'Título e autor são obrigatórios.' };
  }
  if (nota === null) {
    return { error: 'A nota deve ser um número inteiro entre 1 e 5.' };
  }

  return { data: { titulo, autor, genero, nota, capa, sinopse } };
}

export const BookController = {
  async list(req, res) {
    try {
      const livros = await BookModel.findAllByUser(req.user.id);
      res.json(livros);
    } catch (err) {
      console.error('Erro ao listar livros:', err);
      res.status(500).json({ error: 'Erro interno ao buscar livros.' });
    }
  },

  async feed(req, res) {
    try {
      const livros = await BookModel.findFeedByUser(req.user.id);
      res.json(livros);
    } catch (err) {
      console.error('Erro ao carregar feed de livros:', err);
      res.status(500).json({ error: 'Erro interno ao buscar feed.' });
    }
  },

  async getById(req, res) {
    try {
      const livro = await BookModel.findByIdAndUser(req.params.id, req.user.id);
      if (!livro) {
        return res.status(404).json({ error: 'Livro não encontrado.' });
      }
      res.json(livro);
    } catch (err) {
      console.error('Erro ao buscar livro:', err);
      res.status(500).json({ error: 'Erro interno ao buscar livro.' });
    }
  },

  async create(req, res) {
    const { data, error } = parseBookPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const created = await BookModel.create({
        ...data,
        usuarioId: req.user.id,
      });
      res.status(201).json(created);
    } catch (err) {
      console.error('Erro ao criar livro:', err);
      res.status(500).json({ error: 'Erro interno ao criar livro.' });
    }
  },

  async update(req, res) {
    const { data, error } = parseBookPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const updated = await BookModel.update(req.params.id, req.user.id, data);
      if (!updated) {
        return res.status(404).json({ error: 'Livro não encontrado.' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Erro ao atualizar livro:', err);
      res.status(500).json({ error: 'Erro interno ao atualizar livro.' });
    }
  },

  async remove(req, res) {
    try {
      const deleted = await BookModel.remove(req.params.id, req.user.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Livro não encontrado.' });
      }
      res.json({ deleted: true, id: Number(req.params.id) });
    } catch (err) {
      console.error('Erro ao excluir livro:', err);
      res.status(500).json({ error: 'Erro interno ao excluir livro.' });
    }
  },
};
