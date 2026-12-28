import {
    fetchAllUsers,
    fetchUserById,
    updateUserById,
} from '#controllers/users.controller.js';

import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', fetchAllUsers);
router.get('/:id', authenticate, fetchUserById);
router.put('/:id', authenticate, updateUserById);
// router.delete('/:id', deleteUser);

export default router;
