import express from 'express';
import {
  createMeeting,
  joinMeeting,
  getMeetingHistory,
  endMeeting,
  inviteToMeeting,
  getMeetingById
} from '../controllers/meetingController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/create', protect, createMeeting);
router.post('/join', protect, joinMeeting);
router.post('/invite', protect, inviteToMeeting);
router.get('/history', protect, getMeetingHistory);
router.get('/:id', protect, getMeetingById);
router.put('/:id/end', protect, endMeeting);

export default router;