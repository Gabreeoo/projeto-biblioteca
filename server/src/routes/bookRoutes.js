import { Router } from 'express';
import { BookController } from '../controllers/bookController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', BookController.list);
router.get('/feed', BookController.feed);
router.get('/:id', BookController.getById);
router.post('/', BookController.create);
router.put('/:id', BookController.update);
router.delete('/:id', BookController.remove);

export default router;
