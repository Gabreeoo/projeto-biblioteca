import { Router } from 'express';
import { ReviewController } from '../controllers/reviewController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', ReviewController.list);
router.get('/feed', ReviewController.feed);
router.post('/', ReviewController.create);
router.put('/:id', ReviewController.update);
router.delete('/:id', ReviewController.remove);

export default router;
